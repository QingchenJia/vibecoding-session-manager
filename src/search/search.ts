import fs from 'node:fs/promises';
import path from 'node:path';
import Database from 'better-sqlite3';
import { ScannerRegistry } from '../scanners/registry.js';
import { detectPlatform } from '../utils/platform.js';
import type {
  AgentType,
  Session,
  SessionGroup,
  SearchResult,
  SearchMatch,
} from '../types.js';

export interface SearchOptions {
  query: string;
  agent?: AgentType;
  since?: number; // milliseconds ago
  limit?: number;
}

export async function searchSessions(
  options: SearchOptions,
): Promise<SearchResult[]> {
  const registry = new ScannerRegistry();
  const platform = detectPlatform();
  const results: SearchResult[] = [];
  const terms = options.query.toLowerCase().split(/\s+/).filter(Boolean);

  let groups: SessionGroup[];
  if (options.agent) {
    const sessions = await registry.discoverByAgent(options.agent);
    groups = sessions.length > 0 ? [{ agent: options.agent, sessions }] : [];
  } else {
    groups = await registry.discoverAll();
  }

  if (options.since) {
    const cutoff = Date.now() - options.since;
    for (const g of groups) {
      g.sessions = g.sessions.filter((s) => s.lastModified >= cutoff);
    }
    groups = groups.filter((g) => g.sessions.length > 0);
  }

  for (const group of groups) {
    for (const session of group.sessions) {
      const matches = await searchInSession(
        session,
        group.agent,
        terms,
        platform,
      );
      if (matches.length > 0) {
        results.push({ session, matches });
      }
    }
  }

  results.sort((a, b) => b.session.lastModified - a.session.lastModified);

  if (options.limit) {
    return results.slice(0, options.limit);
  }
  return results;
}

async function searchInSession(
  session: Session,
  agent: AgentType,
  terms: string[],
  platform: ReturnType<typeof detectPlatform>,
): Promise<SearchMatch[]> {
  if (agent === 'claude') return searchCC(session, terms);
  if (agent === 'codex') return searchCodex(session, terms, platform);
  if (agent === 'antigravity') return searchAntigravity(session, terms, platform);
  if (agent === 'copilot') return searchCopilot(session, terms);
  if (agent === 'reasonix') return searchReasonix(session, terms);
  if (agent === 'opencode') return searchOpenCode(session, terms);
  if (agent === 'gemini') return searchGemini(session, terms);
  return [];
}

async function searchCC(
  session: Session,
  terms: string[],
): Promise<SearchMatch[]> {
  const matches: SearchMatch[] = [];
  try {
    const content = await fs.readFile(session.path, 'utf-8');
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      let entry: Record<string, unknown>;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      if (entry.type !== 'user') continue;
      const msg = entry.message as Record<string, unknown> | undefined;
      const text = (msg?.content as string) || '';
      if (textMatches(text, terms)) {
        matches.push({ line: i + 1, content: text, snippet: snippetFor(text, terms) });
      }
    }
  } catch {
    /* skip */
  }
  return matches;
}

async function searchCodex(
  session: Session,
  terms: string[],
  platform: ReturnType<typeof detectPlatform>,
): Promise<SearchMatch[]> {
  const matches: SearchMatch[] = [];
  const codexDir = process.env.CODEX_HOME || path.join(platform.homeDir, '.codex');
  let rolloutPathToScan =
    session.path.endsWith('.jsonl') &&
    path.basename(session.path) !== 'session_index.jsonl'
      ? session.path
      : '';

  const stateDbPath = path.join(codexDir, 'state_5.sqlite');
  try {
    const db = new Database(stateDbPath, { readonly: true, fileMustExist: true });
    const row = db
      .prepare(
        'SELECT first_user_message, rollout_path FROM threads WHERE id = ?',
      )
      .get(session.id) as Record<string, unknown> | undefined;
    db.close();

    if (row?.first_user_message) {
      const text = row.first_user_message as string;
      if (textMatches(text, terms)) {
        matches.push({ line: 0, content: text, snippet: snippetFor(text, terms) });
      }
    }

    if (typeof row?.rollout_path === 'string' && row.rollout_path) {
      const rp = path.isAbsolute(row.rollout_path)
        ? row.rollout_path
        : path.join(codexDir, row.rollout_path);
      rolloutPathToScan = rp;
    }
  } catch {
    /* state_5.sqlite unavailable, fall back to rolloutPathToScan */
  }

  if (rolloutPathToScan) {
    try {
      const rc = await fs.readFile(rolloutPathToScan, 'utf-8');
      const lines = rc.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        let entry: Record<string, unknown>;
        try {
          entry = JSON.parse(line);
        } catch {
          continue;
        }
        if (entry.type === 'response_item' && entry.payload) {
          const payload = entry.payload as Record<string, unknown>;
          if (payload.role === 'user' && Array.isArray(payload.content)) {
            for (const block of payload.content as Array<Record<string, unknown>>) {
              if (
                (block.type === 'input_text' || typeof block.text === 'string') &&
                typeof block.text === 'string'
              ) {
                if (textMatches(block.text, terms)) {
                  matches.push({
                    line: i + 1,
                    content: block.text,
                    snippet: snippetFor(block.text, terms),
                  });
                }
              }
            }
          }
        }
      }
    } catch {
      /* skip */
    }
  }

  return matches;
}

async function searchAntigravity(
  session: Session,
  terms: string[],
  platform: ReturnType<typeof detectPlatform>,
): Promise<SearchMatch[]> {
  const matches: SearchMatch[] = [];
  const dataDir =
    process.env.ANTIGRAVITY_DATA_DIR ||
    path.join(platform.homeDir, '.gemini', 'antigravity');

  const transcriptPath = path.join(
    dataDir,
    'brain',
    session.id,
    '.system_generated',
    'logs',
    'transcript.jsonl',
  );

  try {
    const content = await fs.readFile(transcriptPath, 'utf-8');
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      let entry: Record<string, unknown>;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      if (entry.type !== 'USER_INPUT') continue;
      const rawText = getReasonixText(entry.content);
      const cleanMatch = rawText.match(
        /<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/i,
      );
      const text = (cleanMatch ? cleanMatch[1] : rawText).trim();
      if (text && textMatches(text, terms)) {
        matches.push({
          line: i + 1,
          content: text,
          snippet: snippetFor(text, terms),
        });
      }
    }
  } catch {
    /* transcript not found, fall back to summaries DB */
  }

  if (matches.length === 0) {
    const summariesDb = path.join(dataDir, 'conversation_summaries.db');
    let db: Database.Database | null = null;
    try {
      db = new Database(summariesDb, { readonly: true, fileMustExist: true });
      if (sqliteTableExists(db, 'conversations_fts')) {
        const rows = db
          .prepare(
            'SELECT user_body FROM conversations_fts WHERE conversation_id = ?',
          )
          .all(session.id) as Array<{ user_body?: string }>;
        let idx = 0;
        for (const r of rows) {
          idx++;
          const text = (r.user_body || '').trim();
          if (text && textMatches(text, terms)) {
            matches.push({
              line: idx,
              content: text,
              snippet: snippetFor(text, terms),
            });
          }
        }
      }
      if (matches.length === 0 && sqliteTableExists(db, 'conversation_summaries')) {
        const row = db
          .prepare(
            'SELECT title, preview FROM conversation_summaries WHERE conversation_id = ?',
          )
          .get(session.id) as { title?: string; preview?: string } | undefined;
        const combined = [row?.title, row?.preview].filter(Boolean).join(' — ');
        if (combined && textMatches(combined, terms)) {
          matches.push({
            line: 1,
            content: combined,
            snippet: snippetFor(combined, terms),
          });
        }
      }
    } catch {
      /* skip */
    } finally {
      db?.close();
    }
  }

  return matches;
}

async function searchCopilot(
  session: Session,
  terms: string[],
): Promise<SearchMatch[]> {
  const matches: SearchMatch[] = [];
  try {
    const content = await fs.readFile(session.path, 'utf-8');
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      let entry: Record<string, unknown>;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      const role = entry.role as string;
      const text = (entry.content as string) || '';
      if (role !== 'user' || !text) continue;
      if (textMatches(text, terms)) {
        matches.push({ line: i + 1, content: text, snippet: snippetFor(text, terms) });
      }
    }
  } catch {
    /* skip */
  }
  return matches;
}

async function searchReasonix(
  session: Session,
  terms: string[],
): Promise<SearchMatch[]> {
  const matches: SearchMatch[] = [];
  try {
    const content = await fs.readFile(session.path, 'utf-8');
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      let entry: Record<string, unknown>;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      const role = getReasonixRole(entry);
      const text = getReasonixText(entry);
      if (role !== 'user' || !text) continue;
      if (textMatches(text, terms)) {
        matches.push({ line: i + 1, content: text, snippet: snippetFor(text, terms) });
      }
    }
  } catch {
    /* skip */
  }
  return matches;
}

async function searchOpenCode(
  session: Session,
  terms: string[],
): Promise<SearchMatch[]> {
  if (session.path.endsWith('.db')) return searchOpenCodeDb(session, terms);
  return searchGenericJsonSession(session.path, terms);
}

async function searchOpenCodeDb(
  session: Session,
  terms: string[],
): Promise<SearchMatch[]> {
  const matches: SearchMatch[] = [];
  try {
    const db = new Database(session.path, {
      readonly: true,
      fileMustExist: true,
    });
    const messageRoles = new Map<string, string>();
    let line = 0;

    if (sqliteTableExists(db, 'message')) {
      const rows = db
        .prepare(
          'SELECT * FROM message WHERE session_id = ? ORDER BY time_created, id',
        )
        .all(session.id) as Record<string, unknown>[];
      for (const row of rows) {
        line++;
        const data = parseJson(row.data);
        const role =
          getGenericRole(data as Record<string, unknown>) || getGenericRole(row);
        const id = typeof row.id === 'string' ? row.id : '';
        if (id && role) messageRoles.set(id, role);
        const text = getReasonixText(data);
        if (role === 'user' && textMatches(text, terms)) {
          matches.push({ line, content: text, snippet: snippetFor(text, terms) });
        }
      }
    }

    if (matches.length === 0 && sqliteTableExists(db, 'part')) {
      const rows = db
        .prepare(
          'SELECT * FROM part WHERE session_id = ? ORDER BY time_created, id',
        )
        .all(session.id) as Record<string, unknown>[];
      for (const row of rows) {
        line++;
        const data = parseJson(row.data);
        const messageId =
          typeof row.message_id === 'string' ? row.message_id : '';
        const role =
          getGenericRole(data as Record<string, unknown>) ||
          messageRoles.get(messageId);
        const text = getReasonixText(data);
        if (role === 'user' && textMatches(text, terms)) {
          matches.push({ line, content: text, snippet: snippetFor(text, terms) });
        }
      }
    }

    db.close();
  } catch {
    /* skip */
  }
  return matches;
}

async function searchGemini(
  session: Session,
  terms: string[],
): Promise<SearchMatch[]> {
  return searchGenericJsonSession(session.path, terms);
}

async function searchGenericJsonSession(
  filePath: string,
  terms: string[],
): Promise<SearchMatch[]> {
  const matches: SearchMatch[] = [];
  try {
    const data = JSON.parse(await fs.readFile(filePath, 'utf-8'));
    const arrays = findMessageArrays(unwrapJson(data));
    let line = 0;
    for (const arr of arrays) {
      for (const item of arr) {
        line++;
        const role = getGenericRole(item as Record<string, unknown>);
        const text = getReasonixText(item);
        if (role === 'user' && textMatches(text, terms)) {
          matches.push({ line, content: text, snippet: snippetFor(text, terms) });
        }
      }
      if (matches.length > 0) break;
    }
  } catch {
    /* skip */
  }
  return matches;
}

function getReasonixRole(entry: Record<string, unknown>): string | null {
  const role =
    entry.role ?? (entry.message as Record<string, unknown> | undefined)?.role;
  if (typeof role === 'string') return role;
  if (entry.type === 'user' || entry.type === 'assistant') return entry.type;
  return null;
}

function getGenericRole(
  entry: Record<string, unknown> | null | undefined,
): string | null {
  if (!entry || typeof entry !== 'object') return null;
  const role =
    entry.role ??
    (entry.message as Record<string, unknown> | undefined)?.role ??
    entry.type;
  if (role === 'user') return 'user';
  if (role === 'assistant' || role === 'model') return 'assistant';
  return null;
}

function getReasonixText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  if (Array.isArray(value)) {
    return value.map(getReasonixText).filter(Boolean).join(' ');
  }
  const obj = value as Record<string, unknown>;
  for (const key of ['content', 'text', 'message', 'prompt', 'response']) {
    const text = getReasonixText(obj[key]);
    if (text) return text;
  }
  return '';
}

function unwrapJson(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value;
  const obj = value as Record<string, unknown>;
  return obj.data ?? obj.session ?? obj.chat ?? value;
}

function findMessageArrays(data: unknown): unknown[][] {
  if (Array.isArray(data)) return [data];
  if (!data || typeof data !== 'object') return [];
  const obj = data as Record<string, unknown>;
  const arrays: unknown[][] = [];
  for (const key of [
    'history',
    'messages',
    'conversation',
    'turns',
    'records',
    'parts',
  ]) {
    if (Array.isArray(obj[key])) arrays.push(obj[key] as unknown[]);
  }
  return arrays;
}

function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function sqliteTableExists(db: Database.Database, table: string): boolean {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(table);
  return Boolean(row);
}

function textMatches(text: string, terms: string[]): boolean {
  const lower = text.toLowerCase();
  return terms.every((term) => lower.includes(term));
}

function snippetFor(text: string, terms: string[]): string {
  const lower = text.toLowerCase();
  const idx = Math.max(0, lower.indexOf(terms[0]) - 40);
  return text.slice(idx, idx + 150);
}
