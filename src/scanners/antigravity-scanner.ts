import Database from 'better-sqlite3';
import fs from 'node:fs/promises';
import path from 'node:path';
import { BaseScanner } from './base-scanner.js';
import type {
  AgentType,
  Session,
  SessionDetail,
  StorageBreakdown,
  TokenUsage,
} from '../types.js';

interface SummaryRow {
  conversation_id: string;
  title?: string;
  preview?: string;
  step_count?: number;
  last_modified_time?: string | number;
  workspace_uris?: string;
  status?: string;
  source?: string;
  parent_conversation_id?: string;
}

const MEDIA_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.bmp',
  '.ico',
  '.svg',
  '.mp4',
  '.webm',
  '.mov',
  '.avi',
  '.mkv',
  '.mp3',
  '.wav',
  '.ogg',
  '.m4a',
  '.pdf',
]);

const IGNORED_BRAIN_DIRS = new Set(['tempmediastorage']);

export class AntigravityScanner extends BaseScanner {
  readonly agent: AgentType = 'antigravity';

  getDisplayName(): string {
    return 'Antigravity';
  }

  get dataDir(): string {
    return (
      process.env.ANTIGRAVITY_DATA_DIR ||
      path.join(this.platform.homeDir, '.gemini', 'antigravity')
    );
  }

  private get summariesDbPath(): string {
    return path.join(this.dataDir, 'conversation_summaries.db');
  }

  private get conversationsDir(): string {
    return path.join(this.dataDir, 'conversations');
  }

  private get brainDir(): string {
    return path.join(this.dataDir, 'brain');
  }

  private get annotationsDir(): string {
    return path.join(this.dataDir, 'annotations');
  }

  async discover(): Promise<Session[]> {
    if (!(await this.dirExists(this.dataDir))) return [];

    const summaryMap = await this.readSummariesMap();
    const convDbFiles = await this.readConversationDbMap();
    const brainDirs = await this.readBrainIds();

    const allIds = new Set<string>([
      ...summaryMap.keys(),
      ...convDbFiles.keys(),
      ...brainDirs,
    ]);

    if (allIds.size === 0) return [];

    const summariesDbSize = await this.getSqliteBundleSize(this.summariesDbPath);
    const perSessionSummaryShare =
      allIds.size > 0 ? Math.round(summariesDbSize / allIds.size) : 0;

    const sessions: Session[] = [];

    for (const id of allIds) {
      const summary = summaryMap.get(id);
      const convBundle = convDbFiles.get(id);
      const brainPath = path.join(this.brainDir, id);
      const hasBrain = brainDirs.has(id);
      const annotationPath = path.join(this.annotationsDir, `${id}.pbtxt`);
      const annotationStats = await this.getFileStats(annotationPath);

      const breakdown = await this.computeStorageBreakdown(
        convBundle?.totalSize || 0,
        annotationStats.size,
        perSessionSummaryShare,
        hasBrain ? brainPath : null,
      );

      const totalSize =
        breakdown.transcriptBytes +
        breakdown.mediaBytes +
        breakdown.checkpointBytes;

      if (totalSize === 0 && !summary) continue;

      const workspaceUris = this.parseWorkspaceUris(summary?.workspace_uris);
      const wsStatus = await this.checkWorkspaceStatus(workspaceUris);

      const lastModified = await this.resolveLastModified(
        summary,
        convBundle?.mtime || 0,
        hasBrain ? brainPath : null,
        annotationStats.mtime,
      );

      const name = await this.resolveSessionName(
        id,
        summary,
        wsStatus.workspacePath,
        hasBrain ? brainPath : null,
      );

      const primaryPath = convBundle?.dbPath
        ? convBundle.dbPath
        : hasBrain
          ? brainPath
          : this.summariesDbPath;

      sessions.push({
        id,
        name,
        agent: 'antigravity',
        path: primaryPath,
        lastModified,
        size: totalSize,
        workspacePath: wsStatus.workspacePath,
        isOrphanWorkspace: wsStatus.isOrphanWorkspace,
        storageBreakdown: breakdown,
        source: 'desktop',
      });
    }

    sessions.sort((a, b) => b.lastModified - a.lastModified);
    return sessions;
  }

  async inspect(session: Session): Promise<SessionDetail> {
    const detail: SessionDetail = { session, rawFiles: [] };
    const id = session.id;

    const convDbPath = path.join(this.conversationsDir, `${id}.db`);
    if (await this.fileExists(convDbPath)) {
      detail.rawFiles!.push(convDbPath);
    }

    const annotationPath = path.join(this.annotationsDir, `${id}.pbtxt`);
    if (await this.fileExists(annotationPath)) {
      detail.rawFiles!.push(annotationPath);
    }

    const brainPath = path.join(this.brainDir, id);
    const transcriptPath = path.join(
      brainPath,
      '.system_generated',
      'logs',
      'transcript.jsonl',
    );

    if (await this.fileExists(transcriptPath)) {
      detail.rawFiles!.push(transcriptPath);
      await this.populateFromTranscript(transcriptPath, detail);
    }

    // List notable artifacts/media in brain/<id>
    if (await this.dirExists(brainPath)) {
      const walked = await this.walkFilesWithStats(brainPath, 4);
      for (const f of walked) {
        if (detail.rawFiles!.length >= 25) break;
        const rel = path.relative(brainPath, f.path).replace(/\\/g, '/');
        if (rel.startsWith('.system_generated/')) continue;
        detail.rawFiles!.push(f.path);
      }
    }

    // Fallback or supplement from conversation_summaries.db
    if (
      (!detail.firstUserMessage || detail.messageCount === undefined) &&
      (await this.fileExists(this.summariesDbPath))
    ) {
      this.populateFromSummariesDb(id, detail);
    }

    if (detail.rawFiles!.length === 0) {
      detail.rawFiles!.push(session.path);
    }

    return detail;
  }

  async delete(session: Session): Promise<boolean> {
    const id = session.id;
    let removedAny = false;

    // 1. Delete conversations/<id>.db (+ -wal / -shm)
    for (const suffix of ['.db', '.db-wal', '.db-shm']) {
      const p = path.join(this.conversationsDir, `${id}${suffix}`);
      if (await this.fileExists(p)) {
        try {
          await fs.unlink(p);
          removedAny = true;
        } catch {
          // continue best-effort
        }
      }
    }

    // 2. Delete brain/<id> directory
    const brainPath = path.join(this.brainDir, id);
    if (await this.dirExists(brainPath)) {
      try {
        await fs.rm(brainPath, { recursive: true, force: true });
        removedAny = true;
      } catch {
        // continue best-effort
      }
    }

    // 3. Delete annotations/<id>.pbtxt
    const annotationPath = path.join(this.annotationsDir, `${id}.pbtxt`);
    if (await this.fileExists(annotationPath)) {
      try {
        await fs.unlink(annotationPath);
        removedAny = true;
      } catch {
        // continue best-effort
      }
    }

    // 4. Clean rows from conversation_summaries.db
    if (await this.fileExists(this.summariesDbPath)) {
      let db: Database.Database | null = null;
      try {
        db = new Database(this.summariesDbPath);
        const tx = db.transaction(() => {
          let changes = 0;
          if (this.tableExists(db!, 'conversation_summaries')) {
            changes += db!
              .prepare('DELETE FROM conversation_summaries WHERE conversation_id = ?')
              .run(id).changes;
          }
          if (this.tableExists(db!, 'conversation_parents')) {
            changes += db!
              .prepare(
                'DELETE FROM conversation_parents WHERE conversation_id = ? OR parent_id = ?',
              )
              .run(id, id).changes;
          }
          if (this.tableExists(db!, 'conversations_fts')) {
            changes += db!
              .prepare('DELETE FROM conversations_fts WHERE conversation_id = ?')
              .run(id).changes;
          }
          return changes;
        });
        if (tx() > 0) removedAny = true;
      } catch {
        // best-effort if DB is locked by running IDE
      } finally {
        db?.close();
      }
    }

    return removedAny;
  }

  private async readSummariesMap(): Promise<Map<string, SummaryRow>> {
    const map = new Map<string, SummaryRow>();
    if (!(await this.fileExists(this.summariesDbPath))) return map;

    let db: Database.Database | null = null;
    try {
      db = new Database(this.summariesDbPath, {
        readonly: true,
        fileMustExist: true,
      });
      if (!this.tableExists(db, 'conversation_summaries')) return map;

      const rows = db
        .prepare('SELECT * FROM conversation_summaries')
        .all() as SummaryRow[];
      for (const row of rows) {
        if (row.conversation_id) {
          map.set(row.conversation_id, row);
        }
      }
    } catch {
      // ignore unreadable DB
    } finally {
      db?.close();
    }
    return map;
  }

  private async readConversationDbMap(): Promise<
    Map<string, { dbPath: string; totalSize: number; mtime: number }>
  > {
    const map = new Map<
      string,
      { dbPath: string; totalSize: number; mtime: number }
    >();
    if (!(await this.dirExists(this.conversationsDir))) return map;

    try {
      const entries = await fs.readdir(this.conversationsDir);
      for (const entry of entries) {
        const match = entry.match(/^(.+?)\.db(-wal|-shm)?$/);
        if (!match) continue;
        const id = match[1];
        const fullPath = path.join(this.conversationsDir, entry);
        const stats = await this.getFileStats(fullPath);

        const existing = map.get(id) || {
          dbPath: path.join(this.conversationsDir, `${id}.db`),
          totalSize: 0,
          mtime: 0,
        };
        existing.totalSize += stats.size;
        if (stats.mtime > existing.mtime) existing.mtime = stats.mtime;
        map.set(id, existing);
      }
    } catch {
      // skip
    }
    return map;
  }

  private async readBrainIds(): Promise<Set<string>> {
    const ids = new Set<string>();
    if (!(await this.dirExists(this.brainDir))) return ids;

    try {
      const entries = await fs.readdir(this.brainDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        if (entry.name.startsWith('.')) continue;
        if (IGNORED_BRAIN_DIRS.has(entry.name.toLowerCase())) continue;
        ids.add(entry.name);
      }
    } catch {
      // skip
    }
    return ids;
  }

  private async computeStorageBreakdown(
    convDbBundleSize: number,
    annotationSize: number,
    summaryShare: number,
    brainPath: string | null,
  ): Promise<StorageBreakdown> {
    let transcriptBytes = convDbBundleSize + annotationSize + summaryShare;
    let mediaBytes = 0;
    let checkpointBytes = 0;

    if (brainPath) {
      const files = await this.walkFilesWithStats(brainPath, 8);
      for (const file of files) {
        const rel = path.relative(brainPath, file.path).replace(/\\/g, '/');
        const lowerRel = rel.toLowerCase();
        const ext = path.extname(file.path).toLowerCase();

        if (lowerRel.startsWith('.system_generated/logs/')) {
          transcriptBytes += file.size;
        } else if (
          lowerRel.startsWith('.user_uploaded/') ||
          lowerRel.startsWith('browser_sandbox/') ||
          lowerRel.startsWith('media/') ||
          lowerRel.startsWith('screenshots/') ||
          lowerRel.startsWith('recordings/') ||
          MEDIA_EXTENSIONS.has(ext)
        ) {
          mediaBytes += file.size;
        } else {
          // .system_generated/steps/**, markdown artifacts, scratch/**, etc.
          checkpointBytes += file.size;
        }
      }
    }

    return { transcriptBytes, mediaBytes, checkpointBytes };
  }

  private parseWorkspaceUris(raw?: string): string[] {
    if (!raw || !raw.trim()) return [];
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      if (raw.startsWith('file://') || path.isAbsolute(raw)) {
        return [raw];
      }
    }
    return [];
  }

  private async resolveLastModified(
    summary: SummaryRow | undefined,
    convMtime: number,
    brainPath: string | null,
    annotationMtime: number,
  ): Promise<number> {
    if (summary?.last_modified_time) {
      const ts = this.parseTimestamp(summary.last_modified_time);
      if (ts > 0) return ts;
    }

    let best = Math.max(convMtime, annotationMtime);
    if (brainPath) {
      const transcriptPath = path.join(
        brainPath,
        '.system_generated',
        'logs',
        'transcript.jsonl',
      );
      const tStats = await this.getFileStats(transcriptPath);
      if (tStats.mtime > best) best = tStats.mtime;
      if (best === 0) {
        const bStats = await this.getFileStats(brainPath);
        if (bStats.mtime > best) best = bStats.mtime;
      }
    }

    return best || Date.now();
  }

  private async resolveSessionName(
    id: string,
    summary: SummaryRow | undefined,
    workspacePath: string | undefined,
    brainPath: string | null,
  ): Promise<string> {
    const wsLabel = workspacePath ? path.basename(workspacePath) : '';
    const title = summary?.title?.trim() || '';
    const preview = summary?.preview?.trim() || '';

    if (title) {
      return wsLabel && !title.includes(wsLabel) ? `${wsLabel}: ${title}` : title;
    }

    if (brainPath) {
      const transcriptPath = path.join(
        brainPath,
        '.system_generated',
        'logs',
        'transcript.jsonl',
      );
      const firstPrompt = await this.readFirstUserPrompt(transcriptPath);
      if (firstPrompt) {
        const clean = firstPrompt.slice(0, 60);
        return wsLabel ? `${wsLabel}: ${clean}` : clean;
      }
    }

    if (preview) {
      const clean = preview.replace(/\s+/g, ' ').slice(0, 60);
      return wsLabel ? `${wsLabel}: ${clean}` : clean;
    }

    if (wsLabel) {
      return `${wsLabel} (${id.slice(0, 8)})`;
    }

    return `Session ${id.slice(0, 8)}`;
  }

  private async readFirstUserPrompt(transcriptPath: string): Promise<string> {
    try {
      const content = await fs.readFile(transcriptPath, 'utf-8');
      const lines = content.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const entry = JSON.parse(trimmed) as Record<string, unknown>;
          if (entry.type === 'USER_INPUT') {
            const text = this.cleanUserContent(this.extractText(entry.content));
            if (text) return text;
          }
        } catch {
          continue;
        }
      }
    } catch {
      // ignore
    }
    return '';
  }

  private async populateFromTranscript(
    transcriptPath: string,
    detail: SessionDetail,
  ): Promise<void> {
    try {
      const content = await fs.readFile(transcriptPath, 'utf-8');
      const lines = content.split('\n').filter((l) => l.trim());

      const userMessages: string[] = [];
      let assistantCount = 0;
      const preview: string[] = [];
      let totalInput = 0;
      let totalOutput = 0;
      let totalCacheRead = 0;
      let totalCacheCreate = 0;

      for (const line of lines) {
        let entry: Record<string, unknown>;
        try {
          entry = JSON.parse(line);
        } catch {
          continue;
        }

        if (entry.type === 'USER_INPUT') {
          const text = this.cleanUserContent(this.extractText(entry.content));
          if (text) {
            userMessages.push(text);
            if (preview.length < 10) {
              preview.push(`[user] ${text.slice(0, 120)}`);
            }
          }
        } else if (entry.type === 'PLANNER_RESPONSE') {
          assistantCount++;
          const text = this.extractText(
            entry.content ?? entry.response ?? entry.text,
          );
          if (text && preview.length < 10) {
            preview.push(`[assistant] ${text.slice(0, 120)}`);
          } else if (
            !text &&
            Array.isArray(entry.tool_calls) &&
            entry.tool_calls.length > 0 &&
            preview.length < 10
          ) {
            preview.push(
              `[assistant] (${entry.tool_calls.length} tool call${entry.tool_calls.length > 1 ? 's' : ''})`,
            );
          }

          totalInput += this.num(entry.input_tokens);
          totalOutput += this.num(entry.output_tokens);
          totalCacheRead += this.num(
            entry.cache_read_tokens ?? entry.cache_read_input_tokens,
          );
          totalCacheCreate += this.num(
            entry.cache_creation_tokens ?? entry.cache_creation_input_tokens,
          );
        }
      }

      detail.messageCount = userMessages.length + assistantCount;
      detail.firstUserMessage = userMessages[0];
      detail.lastUserMessage = userMessages[userMessages.length - 1];
      detail.preview = preview;

      if (
        totalInput > 0 ||
        totalOutput > 0 ||
        totalCacheRead > 0 ||
        totalCacheCreate > 0
      ) {
        const usage: TokenUsage = {
          input: totalInput,
          output: totalOutput,
          total: totalInput + totalOutput + totalCacheRead + totalCacheCreate,
        };
        if (totalCacheRead > 0) usage.cacheRead = totalCacheRead;
        if (totalCacheCreate > 0) usage.cacheCreate = totalCacheCreate;
        detail.tokenUsage = usage;
      }
    } catch {
      // best effort
    }
  }

  private populateFromSummariesDb(id: string, detail: SessionDetail): void {
    let db: Database.Database | null = null;
    try {
      db = new Database(this.summariesDbPath, {
        readonly: true,
        fileMustExist: true,
      });

      if (this.tableExists(db, 'conversation_summaries')) {
        const row = db
          .prepare(
            'SELECT title, preview, step_count FROM conversation_summaries WHERE conversation_id = ?',
          )
          .get(id) as SummaryRow | undefined;

        if (row) {
          if (detail.messageCount === undefined && typeof row.step_count === 'number') {
            detail.messageCount = row.step_count;
          }
          if (!detail.firstUserMessage && row.preview) {
            detail.firstUserMessage = row.preview;
          }
          if ((!detail.preview || detail.preview.length === 0) && row.preview) {
            detail.preview = [row.preview.slice(0, 120)];
          }
        }
      }

      if (!detail.firstUserMessage && this.tableExists(db, 'conversations_fts')) {
        const ftsRow = db
          .prepare(
            'SELECT user_body, agent_body FROM conversations_fts WHERE conversation_id = ? LIMIT 1',
          )
          .get(id) as { user_body?: string; agent_body?: string } | undefined;
        if (ftsRow?.user_body) {
          const clean = this.cleanUserContent(ftsRow.user_body);
          detail.firstUserMessage = clean.slice(0, 200);
        }
      }
    } catch {
      // skip
    } finally {
      db?.close();
    }
  }

  private cleanUserContent(raw: string): string {
    if (!raw) return '';
    const match = raw.match(/<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/i);
    const extracted = match ? match[1] : raw;
    return extracted.replace(/\s+/g, ' ').trim();
  }

  private extractText(value: unknown): string {
    if (typeof value === 'string') return value;
    if (!value || typeof value !== 'object') return '';
    if (Array.isArray(value)) {
      return value
        .map((item) => this.extractText(item))
        .filter(Boolean)
        .join(' ');
    }
    const obj = value as Record<string, unknown>;
    for (const key of ['text', 'content', 'message', 'prompt', 'response']) {
      const text = this.extractText(obj[key]);
      if (text) return text;
    }
    return '';
  }

  private parseTimestamp(val: string | number): number {
    if (typeof val === 'number') {
      return val > 1_000_000_000_000 ? val : val * 1000;
    }
    const parsed = Date.parse(val);
    if (Number.isFinite(parsed)) return parsed;
    const isoAttempt = Date.parse(val.replace(' ', 'T'));
    return Number.isFinite(isoAttempt) ? isoAttempt : 0;
  }

  private num(val: unknown): number {
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string') {
      const n = Number(val);
      if (Number.isFinite(n)) return n;
    }
    return 0;
  }

  private async getSqliteBundleSize(dbPath: string): Promise<number> {
    let total = 0;
    for (const suffix of ['', '-wal', '-shm']) {
      const stats = await this.getFileStats(`${dbPath}${suffix}`);
      total += stats.size;
    }
    return total;
  }

  private tableExists(db: Database.Database, table: string): boolean {
    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(table);
    return Boolean(row);
  }
}
