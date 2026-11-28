import Database from 'better-sqlite3';
import fs from 'node:fs/promises';
import path from 'node:path';
import { BaseScanner } from './base-scanner.js';
import type {
  Session,
  AgentType,
  SessionDetail,
  StorageBreakdown,
  TokenUsage,
} from '../types.js';

interface CodexSessionEntry {
  id: string;
  thread_name: string;
  updated_at: string;
}

interface ThreadAssetEntry {
  mediaBytes: number;
  checkpointBytes: number;
  mediaFiles: string[];
  archivedRolloutFiles: string[];
}

export class CodexScanner extends BaseScanner {
  readonly agent: AgentType = 'codex';

  getDisplayName(): string {
    return 'Codex (OpenAI)';
  }

  get codexDir(): string {
    return process.env.CODEX_HOME || path.join(this.platform.homeDir, '.codex');
  }

  private get indexPath(): string {
    return path.join(this.codexDir, 'session_index.jsonl');
  }

  private get stateDbPath(): string {
    return path.join(this.codexDir, 'state_5.sqlite');
  }

  private get desktopDbPath(): string {
    return path.join(this.codexDir, 'sqlite', 'codex.db');
  }

  private get historyDbPath(): string {
    return path.join(this.codexDir, 'thread_history_1.sqlite');
  }

  async discover(): Promise<Session[]> {
    if (!(await this.dirExists(this.codexDir))) return [];

    const sessions: Session[] = [];
    const seen = new Set<string>();

    // Pre-scan per-thread Codex Desktop media & archived rollout assets once
    const assetMap = await this.scanThreadAssets();
    const activeRolloutMap = await this.scanRolloutMap(
      path.join(this.codexDir, 'sessions'),
    );

    // Source 1: state_5.sqlite (authoritative store for Codex Desktop & modern CLI)
    const stateSessions = await this.discoverFromStateDb(
      seen,
      activeRolloutMap,
      assetMap,
    );
    sessions.push(...stateSessions);

    // Source 2: sqlite/codex.db (Codex Desktop local_thread_catalog)
    const catalogSessions = await this.discoverFromDesktopCatalog(
      seen,
      activeRolloutMap,
      assetMap,
    );
    sessions.push(...catalogSessions);

    // Source 3: session_index.jsonl (VS Code plugin / legacy index)
    const indexSessions = await this.discoverFromSessionIndex(
      seen,
      activeRolloutMap,
      assetMap,
    );
    sessions.push(...indexSessions);

    // Source 4: ~/.codex/sessions/ & ~/.codex/archived_sessions/ rollout files
    const fsSessions = await this.discoverFromRolloutFiles(
      seen,
      activeRolloutMap,
      assetMap,
    );
    sessions.push(...fsSessions);

    // Distribute shared SQLite sizes into per-session transcript & checkpoint breakdown
    const primaryDbBytes = await this.getDbBundleTotal([
      path.join(this.codexDir, 'state_5.sqlite'),
      path.join(this.codexDir, 'logs_2.sqlite'),
    ]);
    const snapshotDbBytes = await this.getDbBundleTotal([
      this.historyDbPath,
      this.desktopDbPath,
    ]);

    if (sessions.length > 0 && (primaryDbBytes > 0 || snapshotDbBytes > 0)) {
      const perTranscriptShare = Math.round(primaryDbBytes / sessions.length);
      const perCheckpointShare = Math.round(snapshotDbBytes / sessions.length);

      for (const s of sessions) {
        const bd: StorageBreakdown = s.storageBreakdown || {
          transcriptBytes: s.size,
          mediaBytes: 0,
          checkpointBytes: 0,
        };
        bd.transcriptBytes += perTranscriptShare;
        bd.checkpointBytes += perCheckpointShare;
        s.storageBreakdown = bd;
        s.size = bd.transcriptBytes + bd.mediaBytes + bd.checkpointBytes;
      }
    }

    sessions.sort((a, b) => b.lastModified - a.lastModified);
    return sessions;
  }

  private async discoverFromStateDb(
    seen: Set<string>,
    activeRolloutMap: Map<string, { path: string; size: number; mtime: number }>,
    assetMap: Map<string, ThreadAssetEntry>,
  ): Promise<Session[]> {
    if (!(await this.fileExists(this.stateDbPath))) return [];

    const sessions: Session[] = [];
    let db: Database.Database | null = null;
    try {
      db = new Database(this.stateDbPath, { readonly: true, fileMustExist: true });
      if (!this.tableExists(db, 'threads')) return [];

      const cols = this.getTableColumns(db, 'threads');
      const selectCols = [
        'id',
        'rollout_path',
        'updated_at',
        'cwd',
        'title',
        'first_user_message',
      ].filter((c) => cols.has(c));
      for (const optCol of ['updated_at_ms', 'name', 'originator', 'source', 'archived']) {
        if (cols.has(optCol)) selectCols.push(optCol);
      }

      const rows = db
        .prepare(`SELECT ${selectCols.join(', ')} FROM threads`)
        .all() as Array<Record<string, unknown>>;
      db.close();
      db = null;

      for (const row of rows) {
        const id = typeof row.id === 'string' ? row.id : '';
        if (!id || seen.has(id)) continue;
        seen.add(id);

        const resolvedRollout = await this.resolveRolloutInfo(
          id,
          typeof row.rollout_path === 'string' ? row.rollout_path : '',
          activeRolloutMap,
        );
        const assets = assetMap.get(id);
        const breakdown: StorageBreakdown = {
          transcriptBytes: resolvedRollout.size,
          mediaBytes: assets?.mediaBytes || 0,
          checkpointBytes: assets?.checkpointBytes || 0,
        };

        const cwd = typeof row.cwd === 'string' ? row.cwd.trim() : '';
        const wsStatus = cwd ? await this.checkWorkspaceStatus([cwd]) : {};

        const lastModified = this.resolveTimestamp(
          row.updated_at_ms,
          row.updated_at,
          resolvedRollout.mtime,
        );

        const originator = typeof row.originator === 'string' ? row.originator : '';
        const isDesktop = originator.toLowerCase().includes('desktop');

        const displayName = this.pickThreadName(row, wsStatus.workspacePath, id);
        const sessionPath =
          resolvedRollout.path || this.stateDbPath;

        sessions.push({
          id,
          name: displayName,
          agent: 'codex',
          path: sessionPath,
          lastModified,
          size:
            breakdown.transcriptBytes +
            breakdown.mediaBytes +
            breakdown.checkpointBytes,
          workspacePath: wsStatus.workspacePath,
          isOrphanWorkspace: wsStatus.isOrphanWorkspace,
          storageBreakdown: breakdown,
          source: isDesktop ? 'desktop' : 'cli',
        });
      }
    } catch {
      // ignore unreadable DB
    } finally {
      db?.close();
    }

    return sessions;
  }

  private async discoverFromDesktopCatalog(
    seen: Set<string>,
    activeRolloutMap: Map<string, { path: string; size: number; mtime: number }>,
    assetMap: Map<string, ThreadAssetEntry>,
  ): Promise<Session[]> {
    if (!(await this.fileExists(this.desktopDbPath))) return [];

    const sessions: Session[] = [];
    let db: Database.Database | null = null;
    try {
      db = new Database(this.desktopDbPath, { readonly: true, fileMustExist: true });
      if (!this.tableExists(db, 'local_thread_catalog')) return [];

      const localHosts = new Set<string>();
      if (this.tableExists(db, 'local_thread_catalog_hosts')) {
        const hostRows = db
          .prepare('SELECT host_id, host_kind FROM local_thread_catalog_hosts')
          .all() as Array<{ host_id: string; host_kind: string }>;
        for (const h of hostRows) {
          if (h.host_kind === 'local') localHosts.add(h.host_id);
        }
      }

      const rows = db
        .prepare(
          'SELECT host_id, thread_id, display_title, source_updated_at, cwd FROM local_thread_catalog',
        )
        .all() as Array<Record<string, unknown>>;
      db.close();
      db = null;

      for (const row of rows) {
        const id = typeof row.thread_id === 'string' ? row.thread_id : '';
        if (!id || seen.has(id)) continue;
        seen.add(id);

        const hostId = typeof row.host_id === 'string' ? row.host_id : '';
        const isLocalHost = localHosts.size === 0 || localHosts.has(hostId);

        const rollout = activeRolloutMap.get(id);
        const assets = assetMap.get(id);
        const breakdown: StorageBreakdown = {
          transcriptBytes: rollout?.size || 0,
          mediaBytes: assets?.mediaBytes || 0,
          checkpointBytes: assets?.checkpointBytes || 0,
        };

        const cwd = typeof row.cwd === 'string' ? row.cwd.trim() : '';
        const wsStatus =
          isLocalHost && cwd ? await this.checkWorkspaceStatus([cwd]) : {};

        const lastModified = this.resolveTimestamp(
          undefined,
          row.source_updated_at,
          rollout?.mtime || 0,
        );

        const title =
          typeof row.display_title === 'string' ? row.display_title.trim() : '';
        const wsBase = wsStatus.workspacePath
          ? path.basename(wsStatus.workspacePath)
          : '';
        const name = title || wsBase || `Session ${id.slice(0, 8)}`;

        sessions.push({
          id,
          name,
          agent: 'codex',
          path: rollout?.path || this.desktopDbPath,
          lastModified,
          size:
            breakdown.transcriptBytes +
            breakdown.mediaBytes +
            breakdown.checkpointBytes,
          workspacePath: wsStatus.workspacePath,
          isOrphanWorkspace: wsStatus.isOrphanWorkspace,
          storageBreakdown: breakdown,
          source: 'desktop',
        });
      }
    } catch {
      // ignore
    } finally {
      db?.close();
    }

    return sessions;
  }

  private async discoverFromSessionIndex(
    seen: Set<string>,
    activeRolloutMap: Map<string, { path: string; size: number; mtime: number }>,
    assetMap: Map<string, ThreadAssetEntry>,
  ): Promise<Session[]> {
    const indexPath = this.indexPath;
    if (!(await this.fileExists(indexPath))) return [];

    const sessions: Session[] = [];
    try {
      const content = await fs.readFile(indexPath, 'utf-8');
      const lines = content.split('\n').filter((line) => line.trim());

      for (const line of lines) {
        const entry = this.parseEntry(line);
        if (!entry || seen.has(entry.id)) continue;

        const lastModified = new Date(entry.updated_at).getTime();
        if (isNaN(lastModified)) continue;

        seen.add(entry.id);
        const rollout = activeRolloutMap.get(entry.id);
        const assets = assetMap.get(entry.id);
        let wsStatus: { workspacePath?: string; isOrphanWorkspace?: boolean } = {};
        if (rollout) {
          const meta = await this.readSessionMeta(rollout.path);
          if (meta.cwd) wsStatus = await this.checkWorkspaceStatus([meta.cwd]);
        }

        const breakdown: StorageBreakdown = {
          transcriptBytes: rollout?.size || 0,
          mediaBytes: assets?.mediaBytes || 0,
          checkpointBytes: assets?.checkpointBytes || 0,
        };

        sessions.push({
          id: entry.id,
          name: entry.thread_name || `Session ${entry.id.slice(0, 8)}`,
          agent: 'codex',
          path: rollout?.path || indexPath,
          lastModified,
          size:
            breakdown.transcriptBytes +
            breakdown.mediaBytes +
            breakdown.checkpointBytes,
          workspacePath: wsStatus.workspacePath,
          isOrphanWorkspace: wsStatus.isOrphanWorkspace,
          storageBreakdown: breakdown,
          source: 'vscode',
        });
      }
    } catch {
      // index read failed, continue
    }
    return sessions;
  }

  private async discoverFromRolloutFiles(
    seen: Set<string>,
    activeRolloutMap: Map<string, { path: string; size: number; mtime: number }>,
    assetMap: Map<string, ThreadAssetEntry>,
  ): Promise<Session[]> {
    const sessions: Session[] = [];

    // Active sessions dir
    for (const [id, rollout] of activeRolloutMap) {
      if (seen.has(id)) continue;
      seen.add(id);

      const meta = await this.readSessionMeta(rollout.path);
      const wsStatus = meta.cwd
        ? await this.checkWorkspaceStatus([meta.cwd])
        : {};
      const assets = assetMap.get(id);
      const breakdown: StorageBreakdown = {
        transcriptBytes: rollout.size,
        mediaBytes: assets?.mediaBytes || 0,
        checkpointBytes: assets?.checkpointBytes || 0,
      };

      sessions.push({
        id,
        name: meta.name || `Session ${id.slice(0, 8)}`,
        agent: 'codex',
        path: rollout.path,
        lastModified: rollout.mtime || Date.now(),
        size:
          breakdown.transcriptBytes +
          breakdown.mediaBytes +
          breakdown.checkpointBytes,
        workspacePath: wsStatus.workspacePath,
        isOrphanWorkspace: wsStatus.isOrphanWorkspace,
        storageBreakdown: breakdown,
        source: 'cli',
      });
    }

    // Archived sessions dir (if not already represented in active DB/rollouts)
    const archivedDir = path.join(this.codexDir, 'archived_sessions');
    if (await this.dirExists(archivedDir)) {
      const archivedFiles = await this.findFilesRecursive(archivedDir, ['.jsonl']);
      for (const filePath of archivedFiles) {
        const id = this.extractSessionId(path.basename(filePath));
        if (!id || seen.has(id)) continue;
        seen.add(id);

        const stats = await this.getFileStats(filePath);
        const meta = await this.readSessionMeta(filePath);
        const wsStatus = meta.cwd
          ? await this.checkWorkspaceStatus([meta.cwd])
          : {};
        const assets = assetMap.get(id);
        const breakdown: StorageBreakdown = {
          transcriptBytes: 0,
          mediaBytes: assets?.mediaBytes || 0,
          checkpointBytes: assets?.checkpointBytes || stats.size,
        };

        sessions.push({
          id,
          name: meta.name ? `${meta.name} (archived)` : `Session ${id.slice(0, 8)}`,
          agent: 'codex',
          path: filePath,
          lastModified: stats.mtime || Date.now(),
          size:
            breakdown.transcriptBytes +
            breakdown.mediaBytes +
            breakdown.checkpointBytes,
          workspacePath: wsStatus.workspacePath,
          isOrphanWorkspace: wsStatus.isOrphanWorkspace,
          storageBreakdown: breakdown,
          source: 'desktop',
        });
      }
    }

    return sessions;
  }

  private async scanRolloutMap(
    dir: string,
  ): Promise<Map<string, { path: string; size: number; mtime: number }>> {
    const map = new Map<string, { path: string; size: number; mtime: number }>();
    if (!(await this.dirExists(dir))) return map;

    const files = await this.findFilesRecursive(dir, ['.jsonl']);
    for (const filePath of files) {
      const id = this.extractSessionId(path.basename(filePath));
      if (!id) continue;
      const stats = await this.getFileStats(filePath);
      const existing = map.get(id);
      if (!existing || stats.mtime >= existing.mtime) {
        map.set(id, { path: filePath, size: stats.size, mtime: stats.mtime });
      }
    }
    return map;
  }

  private async scanThreadAssets(): Promise<Map<string, ThreadAssetEntry>> {
    const map = new Map<string, ThreadAssetEntry>();
    const ensure = (id: string): ThreadAssetEntry => {
      let entry = map.get(id);
      if (!entry) {
        entry = {
          mediaBytes: 0,
          checkpointBytes: 0,
          mediaFiles: [],
          archivedRolloutFiles: [],
        };
        map.set(id, entry);
      }
      return entry;
    };

    // 1. generated_images/<threadId>/** & attachments/<threadId>/**
    for (const subDir of ['generated_images', 'attachments']) {
      const root = path.join(this.codexDir, subDir);
      if (!(await this.dirExists(root))) continue;
      try {
        const entries = await fs.readdir(root, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
          const threadId = entry.name;
          const files = await this.walkFilesWithStats(
            path.join(root, threadId),
            6,
          );
          if (files.length === 0) continue;
          const target = ensure(threadId);
          for (const f of files) {
            target.mediaBytes += f.size;
            target.mediaFiles.push(f.path);
          }
        }
      } catch {
        // skip
      }
    }

    // 2. browser/sessions/<threadId>* & computer-use/sessions/<threadId>*
    for (const subDir of [
      path.join('browser', 'sessions'),
      path.join('computer-use', 'sessions'),
    ]) {
      const root = path.join(this.codexDir, subDir);
      if (!(await this.dirExists(root))) continue;
      try {
        const entries = await fs.readdir(root, { withFileTypes: true });
        for (const entry of entries) {
          const fullPath = path.join(root, entry.name);
          const threadId = entry.isDirectory()
            ? entry.name
            : path.basename(entry.name, path.extname(entry.name));
          if (!threadId || threadId.startsWith('.')) continue;

          const target = ensure(threadId);
          if (entry.isDirectory()) {
            const files = await this.walkFilesWithStats(fullPath, 6);
            for (const f of files) {
              target.mediaBytes += f.size;
              target.mediaFiles.push(f.path);
            }
          } else if (entry.isFile()) {
            const stats = await this.getFileStats(fullPath);
            target.mediaBytes += stats.size;
            target.mediaFiles.push(fullPath);
          }
        }
      } catch {
        // skip
      }
    }

    // 3. archived_sessions/**/*.jsonl -> checkpointBytes
    const archivedDir = path.join(this.codexDir, 'archived_sessions');
    if (await this.dirExists(archivedDir)) {
      const files = await this.findFilesRecursive(archivedDir, ['.jsonl']);
      for (const filePath of files) {
        const id = this.extractSessionId(path.basename(filePath));
        if (!id) continue;
        const stats = await this.getFileStats(filePath);
        const target = ensure(id);
        target.checkpointBytes += stats.size;
        target.archivedRolloutFiles.push(filePath);
      }
    }

    return map;
  }

  private async resolveRolloutInfo(
    id: string,
    rolloutPathFromDb: string,
    activeRolloutMap: Map<string, { path: string; size: number; mtime: number }>,
  ): Promise<{ path: string; size: number; mtime: number }> {
    if (rolloutPathFromDb) {
      const candidate = path.isAbsolute(rolloutPathFromDb)
        ? rolloutPathFromDb
        : path.join(this.codexDir, rolloutPathFromDb);
      if (await this.fileExists(candidate)) {
        const stats = await this.getFileStats(candidate);
        return { path: candidate, size: stats.size, mtime: stats.mtime };
      }
    }
    const mapped = activeRolloutMap.get(id);
    if (mapped) return mapped;
    return { path: '', size: 0, mtime: 0 };
  }

  private pickThreadName(
    row: Record<string, unknown>,
    workspacePath: string | undefined,
    id: string,
  ): string {
    const customName = typeof row.name === 'string' ? row.name.trim() : '';
    const title = typeof row.title === 'string' ? row.title.trim() : '';
    const wsName = workspacePath ? path.basename(workspacePath) : '';
    const firstMsg =
      typeof row.first_user_message === 'string'
        ? row.first_user_message.replace(/\s+/g, ' ').trim()
        : '';

    if (customName) return customName;
    if (title) return wsName && !title.includes(wsName) ? `${wsName}: ${title}` : title;
    if (wsName && firstMsg) return `${wsName}: ${firstMsg.slice(0, 48)}`;
    if (wsName) return wsName;
    if (firstMsg) return firstMsg.slice(0, 60);
    return `Session ${id.slice(0, 8)}`;
  }

  private resolveTimestamp(
    msVal: unknown,
    secOrMsVal: unknown,
    fallbackMtime: number,
  ): number {
    if (typeof msVal === 'number' && msVal > 0) return msVal;
    if (typeof secOrMsVal === 'number' && secOrMsVal > 0) {
      return secOrMsVal > 1_000_000_000_000 ? secOrMsVal : secOrMsVal * 1000;
    }
    return fallbackMtime || Date.now();
  }

  private extractSessionId(filename: string): string | null {
    const match = filename.match(
      /^rollout-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-(.+)\.jsonl$/,
    );
    return match ? match[1] : null;
  }

  private async readSessionMeta(
    filePath: string,
  ): Promise<{ name: string; cwd: string }> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const firstLine = content.split('\n').find((l) => l.trim());
      if (!firstLine) return { name: '', cwd: '' };

      const entry = JSON.parse(firstLine);
      if (entry.type === 'session_meta' && entry.payload?.cwd) {
        const cwd = String(entry.payload.cwd);
        return { name: path.basename(cwd), cwd };
      }
      return { name: '', cwd: '' };
    } catch {
      return { name: '', cwd: '' };
    }
  }

  async inspect(session: Session): Promise<SessionDetail> {
    const detail: SessionDetail = { session, rawFiles: [] };

    const isRolloutPath =
      session.path.endsWith('.jsonl') &&
      path.basename(session.path) !== 'session_index.jsonl';
    if (isRolloutPath && (await this.fileExists(session.path))) {
      detail.rawFiles!.push(session.path);
    } else if (await this.fileExists(session.path)) {
      detail.rawFiles!.push(session.path);
    }

    // Try state_5.sqlite for metadata + rollout_path
    let rolloutToRead = isRolloutPath ? session.path : '';
    if (await this.fileExists(this.stateDbPath)) {
      let db: Database.Database | null = null;
      try {
        db = new Database(this.stateDbPath, { readonly: true, fileMustExist: true });
        if (this.tableExists(db, 'threads')) {
          const cols = this.getTableColumns(db, 'threads');
          const selectCols = [
            'first_user_message',
            'title',
            'rollout_path',
            'tokens_used',
            'cwd',
          ].filter((c) => cols.has(c));
          const row = db
            .prepare(`SELECT ${selectCols.join(', ')} FROM threads WHERE id = ?`)
            .get(session.id) as Record<string, unknown> | undefined;

          if (row) {
            if (typeof row.first_user_message === 'string' && row.first_user_message) {
              detail.firstUserMessage = row.first_user_message;
            }
            detail.tokenUsage = this.parseTokenUsage(row.tokens_used);
            const rp = typeof row.rollout_path === 'string' ? row.rollout_path : '';
            if (rp) {
              const fullRp = path.isAbsolute(rp) ? rp : path.join(this.codexDir, rp);
              if (await this.fileExists(fullRp)) {
                rolloutToRead = fullRp;
                if (!detail.rawFiles!.includes(fullRp)) {
                  detail.rawFiles!.push(fullRp);
                }
              }
            }
          }
        }
      } catch {
        // skip
      } finally {
        db?.close();
      }
    }

    if (rolloutToRead) {
      await this.populateRolloutDetail(rolloutToRead, detail);
    }

    // Attach desktop media & archived files to rawFiles
    const assetMap = await this.scanThreadAssets();
    const assets = assetMap.get(session.id);
    if (assets) {
      for (const f of [...assets.mediaFiles, ...assets.archivedRolloutFiles]) {
        if (detail.rawFiles!.length >= 25) break;
        if (!detail.rawFiles!.includes(f)) {
          detail.rawFiles!.push(f);
        }
      }
    }

    return detail;
  }

  private async populateRolloutDetail(
    rolloutPath: string,
    detail: SessionDetail,
  ): Promise<void> {
    try {
      const rc = await fs.readFile(rolloutPath, 'utf-8');
      const lines = rc.split('\n').filter((l) => l.trim());
      let msgCount = 0;
      const userMessages: string[] = [];
      const preview: string[] = [];
      let lastInputTokens = 0;
      let lastOutputTokens = 0;
      let lastCachedTokens = 0;

      for (const l of lines) {
        try {
          const e = JSON.parse(l);
          if (e.type === 'session_meta' && !detail.firstUserMessage) {
            detail.firstUserMessage = e.payload?.cwd || undefined;
          }
          if (e.type === 'response_item' && e.payload?.content) {
            const role = e.payload.role || '?';
            for (const c of e.payload.content) {
              if (c.text) {
                msgCount++;
                if (role === 'user') userMessages.push(String(c.text));
                if (preview.length < 10) {
                  preview.push(`[${role}] ${String(c.text).slice(0, 120)}`);
                }
              }
            }
          }
          if (e.type === 'event_msg' && e.payload?.type === 'token_count') {
            const total = e.payload?.info?.total_token_usage;
            if (total) {
              lastInputTokens = (total.input_tokens as number) || 0;
              lastOutputTokens = (total.output_tokens as number) || 0;
              lastCachedTokens =
                (total.cached_input_tokens as number) ||
                (total.cache_read_input_tokens as number) ||
                0;
            }
          }
        } catch {
          continue;
        }
      }

      if (userMessages.length > 0) {
        detail.firstUserMessage = userMessages[0];
        detail.lastUserMessage = userMessages[userMessages.length - 1];
      }
      detail.messageCount = msgCount;
      detail.preview = preview;

      if (lastInputTokens > 0 || lastOutputTokens > 0 || lastCachedTokens > 0) {
        const uncachedInput =
          lastCachedTokens > 0 && lastInputTokens >= lastCachedTokens
            ? lastInputTokens - lastCachedTokens
            : lastInputTokens;
        const usage: TokenUsage = {
          input: uncachedInput,
          output: lastOutputTokens,
          total: uncachedInput + lastOutputTokens + lastCachedTokens,
        };
        if (lastCachedTokens > 0) usage.cacheRead = lastCachedTokens;
        detail.tokenUsage = usage;
      }
    } catch {
      // skip
    }
  }

  async delete(session: Session): Promise<boolean> {
    // 1. Remove from session_index.jsonl if it exists
    const indexPath = this.indexPath;
    if (await this.fileExists(indexPath)) {
      try {
        const content = await fs.readFile(indexPath, 'utf-8');
        const lines = content.split('\n').filter((line) => line.trim());
        const filtered = lines.filter((line) => {
          const entry = this.parseEntry(line);
          return !entry || entry.id !== session.id;
        });
        await fs.writeFile(
          indexPath,
          filtered.join('\n') + (filtered.length > 0 ? '\n' : ''),
          'utf-8',
        );
      } catch {
        // best-effort on index, still try to clean data
      }
    }

    // 2. Clean up SQLite databases, rollout files, and desktop media/session assets
    await this.cleanSessionData(session.id);
    return true;
  }

  private async cleanSessionData(threadId: string): Promise<void> {
    const logsDbPath = path.join(this.codexDir, 'logs_2.sqlite');

    // Clean state_5.sqlite — the authoritative thread store
    if (await this.fileExists(this.stateDbPath)) {
      let db: Database.Database | null = null;
      try {
        db = new Database(this.stateDbPath);
        if (this.tableExists(db, 'threads')) {
          db.prepare('DELETE FROM threads WHERE id = ?').run(threadId);
        }
        if (this.tableExists(db, 'thread_spawn_edges')) {
          db.prepare(
            'DELETE FROM thread_spawn_edges WHERE parent_thread_id = ? OR child_thread_id = ?',
          ).run(threadId, threadId);
        }
        if (this.tableExists(db, 'agent_job_items')) {
          db.prepare(
            'UPDATE agent_job_items SET assigned_thread_id = NULL WHERE assigned_thread_id = ?',
          ).run(threadId);
        }
      } catch {
        // Best-effort
      } finally {
        db?.close();
      }
    }

    // Clean logs_2.sqlite — conversation log entries
    if (await this.fileExists(logsDbPath)) {
      let db: Database.Database | null = null;
      try {
        db = new Database(logsDbPath);
        if (this.tableExists(db, 'logs')) {
          db.prepare('DELETE FROM logs WHERE thread_id = ?').run(threadId);
        }
      } catch {
        // Best-effort
      } finally {
        db?.close();
      }
    }

    // Clean thread_history_1.sqlite — desktop turn & item projection store
    if (await this.fileExists(this.historyDbPath)) {
      let db: Database.Database | null = null;
      try {
        db = new Database(this.historyDbPath);
        for (const table of [
          'thread_items',
          'thread_turns',
          'thread_history_projection_state',
          'thread_realtime_items',
        ]) {
          if (this.tableExists(db, table)) {
            db.prepare(`DELETE FROM ${table} WHERE thread_id = ?`).run(threadId);
          }
        }
      } catch {
        // Best-effort
      } finally {
        db?.close();
      }
    }

    // Clean sqlite/codex.db — Codex Desktop catalog, timeline ledger & inbox
    if (await this.fileExists(this.desktopDbPath)) {
      let db: Database.Database | null = null;
      try {
        db = new Database(this.desktopDbPath);
        for (const table of [
          'local_thread_catalog',
          'thread_timeline_ledger',
          'local_thread_catalog_scan_entries',
          'live_visualization_suggestions',
          'active_chat_turns',
          'inbox_items',
          'automation_runs',
        ]) {
          if (this.tableExists(db, table)) {
            db.prepare(`DELETE FROM ${table} WHERE thread_id = ?`).run(threadId);
          }
        }
      } catch {
        // Best-effort
      } finally {
        db?.close();
      }
    }

    // Clean sessions & archived_sessions directories — rollout files with thread ID
    for (const dirName of ['sessions', 'archived_sessions']) {
      const dir = path.join(this.codexDir, dirName);
      if (await this.dirExists(dir)) {
        try {
          const files = await this.findFilesRecursive(dir, ['.jsonl']);
          for (const file of files) {
            if (path.basename(file).includes(threadId)) {
              await fs.unlink(file);
            }
          }
        } catch {
          // Best-effort
        }
      }
    }

    // Clean per-thread desktop media & browser/computer-use artifacts
    for (const subDir of ['generated_images', 'attachments']) {
      const targetDir = path.join(this.codexDir, subDir, threadId);
      if (await this.dirExists(targetDir)) {
        try {
          await fs.rm(targetDir, { recursive: true, force: true });
        } catch {
          // Best-effort
        }
      }
    }

    for (const subDir of [
      path.join('browser', 'sessions'),
      path.join('computer-use', 'sessions'),
    ]) {
      const root = path.join(this.codexDir, subDir);
      if (!(await this.dirExists(root))) continue;
      try {
        const entries = await fs.readdir(root);
        for (const entry of entries) {
          const base = path.basename(entry, path.extname(entry));
          if (entry === threadId || base === threadId) {
            await fs.rm(path.join(root, entry), { recursive: true, force: true });
          }
        }
      } catch {
        // Best-effort
      }
    }
  }

  private parseTokenUsage(raw: unknown): TokenUsage | undefined {
    if (raw === null || raw === undefined) return undefined;
    if (typeof raw === 'number' && raw > 0) {
      return { input: raw, output: 0, total: raw };
    }
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (typeof parsed === 'number' && parsed > 0) {
          return { input: parsed, output: 0, total: parsed };
        }
        if (typeof parsed === 'object' && parsed !== null) {
          const input = (parsed.input_tokens || parsed.input || 0) as number;
          const output = (parsed.output_tokens || parsed.output || 0) as number;
          const cacheRead = (parsed.cache_read_input_tokens ||
            parsed.cacheRead ||
            undefined) as number | undefined;
          if (input > 0 || output > 0) {
            return {
              input,
              output,
              total: input + output + (cacheRead || 0),
              cacheRead,
            };
          }
        }
      } catch {
        // not JSON
      }
      const num = Number(raw);
      if (!isNaN(num) && num > 0) {
        return { input: num, output: 0, total: num };
      }
    }
    return undefined;
  }

  private parseEntry(line: string): CodexSessionEntry | null {
    try {
      return JSON.parse(line) as CodexSessionEntry;
    } catch {
      return null;
    }
  }

  private async getDbBundleTotal(dbPaths: string[]): Promise<number> {
    let total = 0;
    for (const dbPath of dbPaths) {
      for (const suffix of ['', '-wal', '-shm']) {
        const stats = await this.getFileStats(`${dbPath}${suffix}`);
        total += stats.size;
      }
    }
    return total;
  }

  private tableExists(db: Database.Database, table: string): boolean {
    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(table);
    return Boolean(row);
  }

  private getTableColumns(db: Database.Database, table: string): Set<string> {
    try {
      const rows = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{
        name: string;
      }>;
      return new Set(rows.map((r) => r.name));
    } catch {
      return new Set();
    }
  }
}
