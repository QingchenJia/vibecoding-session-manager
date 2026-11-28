import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import Database from 'better-sqlite3';
import { CodexScanner } from '../src/scanners/codex-scanner.js';
import { Doctor } from '../src/doctor/doctor.js';

async function withCodexEnv<T>(
  fn: (ctx: { root: string; codexDir: string }) => Promise<T>,
): Promise<T> {
  const prevCodexHome = process.env.CODEX_HOME;
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vibe-codex-desktop-'));
  const codexDir = path.join(root, '.codex');
  await fs.mkdir(codexDir, { recursive: true });
  process.env.CODEX_HOME = codexDir;

  try {
    return await fn({ root, codexDir });
  } finally {
    if (prevCodexHome === undefined) delete process.env.CODEX_HOME;
    else process.env.CODEX_HOME = prevCodexHome;
    await fs.rm(root, { recursive: true, force: true });
  }
}

test('discovers Codex Desktop threads, media/checkpoint breakdown, orphan workspaces, and cleans all desktop stores on delete', async () => {
  await withCodexEnv(async ({ root, codexDir }) => {
    const liveProject = path.join(root, 'workspaces', 'desktop-app');
    const deletedProject = path.join(root, 'workspaces', 'deleted-service');
    await fs.mkdir(liveProject, { recursive: true });

    const desktopId = '01a182b9-3f08-7150-b7a6-5af63b2026de';
    const orphanId = '01a19999-aaaa-7bbb-8ccc-deadbeef0001';

    // Rollout files
    const sessionsDayDir = path.join(codexDir, 'sessions', '2026', '11', '28');
    const archivedDir = path.join(codexDir, 'archived_sessions');
    await fs.mkdir(sessionsDayDir, { recursive: true });
    await fs.mkdir(archivedDir, { recursive: true });

    const rolloutPath = path.join(
      sessionsDayDir,
      `rollout-2026-11-28T10-00-00-${desktopId}.jsonl`,
    );
    const orphanRolloutPath = path.join(
      sessionsDayDir,
      `rollout-2026-11-20T10-00-00-${orphanId}.jsonl`,
    );
    const archivedSnapshotPath = path.join(
      archivedDir,
      `rollout-2026-11-27T09-00-00-${desktopId}.jsonl`,
    );

    await fs.writeFile(
      rolloutPath,
      [
        JSON.stringify({ type: 'session_meta', payload: { cwd: liveProject } }),
        JSON.stringify({
          type: 'response_item',
          payload: {
            role: 'user',
            content: [{ type: 'input_text', text: 'Build desktop tray menu' }],
          },
        }),
        JSON.stringify({
          type: 'event_msg',
          payload: {
            type: 'token_count',
            info: {
              total_token_usage: {
                input_tokens: 1000,
                cached_input_tokens: 400,
                output_tokens: 250,
              },
            },
          },
        }),
      ].join('\n') + '\n',
      'utf-8',
    );
    await fs.writeFile(
      orphanRolloutPath,
      JSON.stringify({ type: 'session_meta', payload: { cwd: deletedProject } }) + '\n',
      'utf-8',
    );
    await fs.writeFile(archivedSnapshotPath, Buffer.alloc(1500, 7));

    // Codex Desktop generated_images, browser, computer-use assets
    const imgDir = path.join(codexDir, 'generated_images', desktopId);
    const browserDir = path.join(codexDir, 'browser', 'sessions');
    const cuDir = path.join(codexDir, 'computer-use', 'sessions');
    await fs.mkdir(imgDir, { recursive: true });
    await fs.mkdir(browserDir, { recursive: true });
    await fs.mkdir(cuDir, { recursive: true });

    await fs.writeFile(path.join(imgDir, 'exec-shot1.png'), Buffer.alloc(6000, 1));
    await fs.writeFile(path.join(browserDir, `${desktopId}.toml`), 'url = "http://localhost:3000"\n');
    await fs.writeFile(path.join(cuDir, `${desktopId}.toml`), 'display = 1\n');

    // state_5.sqlite
    const stateDb = new Database(path.join(codexDir, 'state_5.sqlite'));
    stateDb.exec(`
      CREATE TABLE threads (
        id TEXT PRIMARY KEY,
        rollout_path TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        updated_at_ms INTEGER,
        source TEXT NOT NULL,
        cwd TEXT NOT NULL,
        title TEXT NOT NULL,
        name TEXT,
        tokens_used INTEGER NOT NULL DEFAULT 0,
        first_user_message TEXT NOT NULL DEFAULT '',
        originator TEXT
      );
      CREATE TABLE thread_spawn_edges (
        parent_thread_id TEXT NOT NULL,
        child_thread_id TEXT NOT NULL PRIMARY KEY,
        status TEXT NOT NULL
      );
    `);
    stateDb
      .prepare(
        `INSERT INTO threads (id, rollout_path, created_at, updated_at, updated_at_ms, source, cwd, title, tokens_used, first_user_message, originator)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        desktopId,
        rolloutPath,
        1790000000,
        1790000100,
        1790000100000,
        'desktop',
        liveProject,
        'Tray menu UI',
        1250,
        'Build desktop tray menu',
        'Codex Desktop',
      );
    stateDb
      .prepare(
        `INSERT INTO threads (id, rollout_path, created_at, updated_at, updated_at_ms, source, cwd, title, tokens_used, first_user_message, originator)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        orphanId,
        orphanRolloutPath,
        1780000000,
        1780000100,
        1780000100000,
        'desktop',
        deletedProject,
        'Legacy microservice fix',
        300,
        'Fix legacy service',
        'codex_work_desktop',
      );
    stateDb.close();

    // sqlite/codex.db (Codex Desktop catalog) & thread_history_1.sqlite
    await fs.mkdir(path.join(codexDir, 'sqlite'), { recursive: true });
    const desktopDb = new Database(path.join(codexDir, 'sqlite', 'codex.db'));
    desktopDb.exec(`
      CREATE TABLE local_thread_catalog_hosts (host_id TEXT PRIMARY KEY, host_kind TEXT NOT NULL);
      CREATE TABLE local_thread_catalog (
        host_id TEXT NOT NULL,
        thread_id TEXT NOT NULL,
        display_title TEXT NOT NULL,
        source_created_at REAL NOT NULL,
        source_updated_at REAL NOT NULL,
        cwd TEXT,
        PRIMARY KEY (host_id, thread_id)
      );
      CREATE TABLE thread_timeline_ledger (
        host_id TEXT NOT NULL,
        thread_id TEXT NOT NULL,
        sequence INTEGER NOT NULL,
        record_id TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        PRIMARY KEY (host_id, thread_id, sequence)
      );
    `);
    desktopDb.prepare('INSERT INTO local_thread_catalog_hosts VALUES (?, ?)').run('local', 'local');
    desktopDb
      .prepare('INSERT INTO local_thread_catalog VALUES (?, ?, ?, ?, ?, ?)')
      .run('local', desktopId, 'Tray menu UI', 1790000000, 1790000100, liveProject);
    desktopDb
      .prepare('INSERT INTO thread_timeline_ledger VALUES (?, ?, ?, ?, ?)')
      .run('local', desktopId, 1, 'rec-1', '{}');
    desktopDb.close();

    const historyDb = new Database(path.join(codexDir, 'thread_history_1.sqlite'));
    historyDb.exec(`
      CREATE TABLE thread_turns (thread_id TEXT NOT NULL, turn_id TEXT NOT NULL, PRIMARY KEY (thread_id, turn_id));
      CREATE TABLE thread_items (thread_id TEXT NOT NULL, turn_id TEXT NOT NULL, item_id TEXT NOT NULL, PRIMARY KEY (thread_id, turn_id, item_id));
    `);
    historyDb.prepare('INSERT INTO thread_turns VALUES (?, ?)').run(desktopId, 'turn-1');
    historyDb.prepare('INSERT INTO thread_items VALUES (?, ?, ?)').run(desktopId, 'turn-1', 'item-1');
    historyDb.close();

    const scanner = new CodexScanner();
    const sessions = await scanner.discover();
    assert.equal(sessions.length, 2);

    const desktopSession = sessions.find((s) => s.id === desktopId)!;
    const orphanSession = sessions.find((s) => s.id === orphanId)!;

    assert.equal(desktopSession.source, 'desktop');
    assert.equal(desktopSession.workspacePath, liveProject);
    assert.equal(desktopSession.isOrphanWorkspace, false);
    assert.ok(desktopSession.storageBreakdown);
    assert.ok(desktopSession.storageBreakdown.mediaBytes > 6000);
    assert.ok(desktopSession.storageBreakdown.checkpointBytes >= 1500);

    assert.equal(orphanSession.workspacePath, deletedProject);
    assert.equal(orphanSession.isOrphanWorkspace, true);

    // Inspect desktop session extracts cached_input_tokens as cacheRead
    const detail = await scanner.inspect(desktopSession);
    assert.deepEqual(detail.tokenUsage, {
      input: 600,
      cacheRead: 400,
      output: 250,
      total: 1250,
    });
    assert.ok(detail.rawFiles?.some((f) => f.includes('exec-shot1.png')));

    // Doctor reports Codex orphan workspace warning
    const doctorResults = await new Doctor().runAll();
    const codexCheck = doctorResults.find((r) => r.agent === 'codex')!;
    assert.ok(
      codexCheck.issues.some((i) => i.includes('deleted local project folders')),
    );

    // Delete cleans up rollout, archived snapshot, media, browser/computer-use, state_5, codex.db, and thread_history_1
    assert.equal(await scanner.delete(desktopSession), true);
    await assert.rejects(fs.stat(rolloutPath));
    await assert.rejects(fs.stat(archivedSnapshotPath));
    await assert.rejects(fs.stat(imgDir));
    await assert.rejects(fs.stat(path.join(browserDir, `${desktopId}.toml`)));
    await assert.rejects(fs.stat(path.join(cuDir, `${desktopId}.toml`)));

    const verifyDesktopDb = new Database(
      path.join(codexDir, 'sqlite', 'codex.db'),
      { readonly: true },
    );
    const catalogLeft = verifyDesktopDb
      .prepare('SELECT count(*) as c FROM local_thread_catalog WHERE thread_id = ?')
      .get(desktopId) as { c: number };
    verifyDesktopDb.close();
    assert.equal(catalogLeft.c, 0);
  });
});
