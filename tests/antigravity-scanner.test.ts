import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import Database from 'better-sqlite3';
import { AntigravityScanner } from '../src/scanners/antigravity-scanner.js';
import { searchSessions } from '../src/search/search.js';
import { SkillRegistry } from '../src/skills/skill-registry.js';
import { Doctor } from '../src/doctor/doctor.js';

async function withAntigravityEnv<T>(
  fn: (ctx: { root: string; dataDir: string; configDir: string }) => Promise<T>,
): Promise<T> {
  const prevData = process.env.ANTIGRAVITY_DATA_DIR;
  const prevConfig = process.env.ANTIGRAVITY_CONFIG_DIR;
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vibe-agy-'));
  const dataDir = path.join(root, '.gemini', 'antigravity');
  const configDir = path.join(root, '.gemini', 'config');

  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(configDir, { recursive: true });
  process.env.ANTIGRAVITY_DATA_DIR = dataDir;
  process.env.ANTIGRAVITY_CONFIG_DIR = configDir;

  try {
    return await fn({ root, dataDir, configDir });
  } finally {
    if (prevData === undefined) delete process.env.ANTIGRAVITY_DATA_DIR;
    else process.env.ANTIGRAVITY_DATA_DIR = prevData;
    if (prevConfig === undefined) delete process.env.ANTIGRAVITY_CONFIG_DIR;
    else process.env.ANTIGRAVITY_CONFIG_DIR = prevConfig;
    await fs.rm(root, { recursive: true, force: true });
  }
}

test('discovers Antigravity sessions, decodes workspace URIs, detects orphans, and computes media/checkpoint breakdown', async () => {
  await withAntigravityEnv(async ({ root, dataDir }) => {
    const activeWorkspace = path.join(root, 'projects', 'active-app');
    const deletedWorkspace = path.join(root, 'projects', 'deleted-legacy-app');
    await fs.mkdir(activeWorkspace, { recursive: true });

    await fs.mkdir(path.join(dataDir, 'conversations'), { recursive: true });
    await fs.mkdir(path.join(dataDir, 'annotations'), { recursive: true });

    // Create conversation_summaries.db
    const summariesDbPath = path.join(dataDir, 'conversation_summaries.db');
    const db = new Database(summariesDbPath);
    db.exec(`
      CREATE TABLE conversation_summaries (
        conversation_id TEXT PRIMARY KEY,
        title TEXT NOT NULL DEFAULT '',
        preview TEXT NOT NULL DEFAULT '',
        step_count INTEGER NOT NULL DEFAULT 0,
        last_modified_time DATETIME NOT NULL,
        workspace_uris TEXT NOT NULL
      );
      CREATE TABLE conversation_parents (
        conversation_id TEXT PRIMARY KEY,
        parent_id TEXT NOT NULL
      );
      CREATE VIRTUAL TABLE conversations_fts USING fts5(
        conversation_id UNINDEXED,
        title,
        user_body,
        agent_body
      );
    `);

    const activeId = '11111111-2222-3333-4444-555555555555';
    const orphanId = '99999999-8888-7777-6666-555555555555';

    db.prepare(
      `INSERT INTO conversation_summaries (conversation_id, title, preview, step_count, last_modified_time, workspace_uris)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      activeId,
      'Implement OAuth login',
      'Add OAuth callback handler',
      12,
      '2026-11-28T08:00:00Z',
      JSON.stringify([pathToFileURL(activeWorkspace).href]),
    );

    db.prepare(
      `INSERT INTO conversation_summaries (conversation_id, title, preview, step_count, last_modified_time, workspace_uris)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      orphanId,
      'Old prototype cleanup',
      'Remove deprecated GraphQL endpoint',
      4,
      '2026-10-01T08:00:00Z',
      JSON.stringify([pathToFileURL(deletedWorkspace).href]),
    );

    db.prepare(
      `INSERT INTO conversations_fts (conversation_id, title, user_body, agent_body)
       VALUES (?, ?, ?, ?)`,
    ).run(
      orphanId,
      'Old prototype cleanup',
      'Remove deprecated GraphQL endpoint from prototype',
      'Removed endpoint.',
    );
    db.close();

    // Populate trajectory DB, transcript, media, and checkpoints for activeId
    await fs.writeFile(
      path.join(dataDir, 'conversations', `${activeId}.db`),
      Buffer.alloc(2048, 1),
    );
    await fs.writeFile(
      path.join(dataDir, 'annotations', `${activeId}.pbtxt`),
      'starred: true\n',
      'utf-8',
    );

    const activeBrain = path.join(dataDir, 'brain', activeId);
    const logsDir = path.join(activeBrain, '.system_generated', 'logs');
    const stepDir = path.join(activeBrain, '.system_generated', 'steps', '1');
    const uploadsDir = path.join(activeBrain, '.user_uploaded');
    await fs.mkdir(logsDir, { recursive: true });
    await fs.mkdir(stepDir, { recursive: true });
    await fs.mkdir(uploadsDir, { recursive: true });

    const transcriptLines = [
      JSON.stringify({
        step_index: 0,
        type: 'USER_INPUT',
        content: '<USER_REQUEST>\nImplement Google OAuth2 callback flow\n</USER_REQUEST>',
      }),
      JSON.stringify({
        step_index: 1,
        type: 'PLANNER_RESPONSE',
        content: 'Implemented the OAuth2 callback route and tests.',
        input_tokens: 1200,
        cache_read_tokens: 300,
        output_tokens: 450,
      }),
    ];
    await fs.writeFile(
      path.join(logsDir, 'transcript.jsonl'),
      transcriptLines.join('\n') + '\n',
      'utf-8',
    );
    await fs.writeFile(
      path.join(uploadsDir, 'ui-mockup.png'),
      Buffer.alloc(4096, 2),
    );
    await fs.writeFile(
      path.join(activeBrain, 'recording.webm'),
      Buffer.alloc(8192, 3),
    );
    await fs.writeFile(
      path.join(stepDir, 'output.txt'),
      'Step 1 command output snapshot',
      'utf-8',
    );
    await fs.writeFile(
      path.join(activeBrain, 'walkthrough.md'),
      '# Walkthrough\nAll tests pass.',
      'utf-8',
    );

    // Populate orphan session trajectory DB
    await fs.writeFile(
      path.join(dataDir, 'conversations', `${orphanId}.db`),
      Buffer.alloc(1024, 4),
    );

    const scanner = new AntigravityScanner();
    const sessions = await scanner.discover();
    assert.equal(sessions.length, 2);

    const active = sessions.find((s) => s.id === activeId)!;
    const orphan = sessions.find((s) => s.id === orphanId)!;

    assert.ok(active);
    assert.equal(active.workspacePath, activeWorkspace);
    assert.equal(active.isOrphanWorkspace, false);
    assert.ok(active.storageBreakdown);
    assert.equal(active.storageBreakdown.mediaBytes, 4096 + 8192);
    assert.ok(active.storageBreakdown.checkpointBytes > 0);
    assert.ok(active.storageBreakdown.transcriptBytes > 2048);

    assert.ok(orphan);
    assert.equal(orphan.workspacePath, deletedWorkspace);
    assert.equal(orphan.isOrphanWorkspace, true);

    // Inspect active session
    const detail = await scanner.inspect(active);
    assert.equal(detail.messageCount, 2);
    assert.equal(detail.firstUserMessage, 'Implement Google OAuth2 callback flow');
    assert.deepEqual(detail.tokenUsage, {
      input: 1200,
      cacheRead: 300,
      output: 450,
      total: 1950,
    });

    // Search across Antigravity transcript and FTS fallback
    const oauthHits = await searchSessions({
      query: 'OAuth2 callback',
      agent: 'antigravity',
    });
    assert.equal(oauthHits.length, 1);
    assert.equal(oauthHits[0].session.id, activeId);

    const graphqlHits = await searchSessions({
      query: 'deprecated GraphQL',
      agent: 'antigravity',
    });
    assert.equal(graphqlHits.length, 1);
    assert.equal(graphqlHits[0].session.id, orphanId);

    // Doctor flags the orphan workspace session
    const doctorResults = await new Doctor().runAll();
    const agyCheck = doctorResults.find((r) => r.agent === 'antigravity')!;
    assert.ok(agyCheck);
    assert.ok(
      agyCheck.issues.some((issue) => issue.includes('deleted local project folders')),
    );

    // Delete active session cleans up DB, brain, annotations, and summaries row
    assert.equal(await scanner.delete(active), true);
    await assert.rejects(
      fs.stat(path.join(dataDir, 'conversations', `${activeId}.db`)),
    );
    await assert.rejects(fs.stat(activeBrain));
    await assert.rejects(
      fs.stat(path.join(dataDir, 'annotations', `${activeId}.pbtxt`)),
    );

    const remaining = await scanner.discover();
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].id, orphanId);
  });
});

test('SkillRegistry supports registering and deregistering Antigravity skills', async () => {
  await withAntigravityEnv(async ({ configDir }) => {
    const skillDir = path.join(configDir, 'skills', 'agy-demo-skill');
    await fs.mkdir(skillDir, { recursive: true });
    await fs.writeFile(
      path.join(skillDir, 'SKILL.md'),
      '---\nname: agy-demo-skill\ndescription: Demo skill for Antigravity\n---\n# Demo\n',
      'utf-8',
    );

    const registry = new SkillRegistry();
    const skills = await registry.discoverAll();
    const found = skills.find((s) => s.name === 'agy-demo-skill');
    assert.ok(found);
    assert.ok(found.registeredIn.includes('antigravity'));

    const removed = await registry.deregister('agy-demo-skill', 'antigravity');
    assert.equal(removed.success, true);
    await assert.rejects(fs.stat(skillDir));
  });
});
