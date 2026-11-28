import { Dirent } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IScanner, Session, AgentType, PlatformInfo } from '../types.js';
import { detectPlatform } from '../utils/platform.js';

export interface WalkedFile {
  path: string;
  size: number;
  mtime: number;
}

export abstract class BaseScanner implements IScanner {
  abstract readonly agent: AgentType;
  protected platform: PlatformInfo;

  constructor() {
    this.platform = detectPlatform();
  }

  abstract getDisplayName(): string;
  abstract discover(): Promise<Session[]>;
  abstract delete(session: Session): Promise<boolean>;

  protected async dirExists(dirPath: string): Promise<boolean> {
    try {
      const stat = await fs.stat(dirPath);
      return stat.isDirectory();
    } catch {
      return false;
    }
  }

  protected async fileExists(filePath: string): Promise<boolean> {
    try {
      const stat = await fs.stat(filePath);
      return stat.isFile();
    } catch {
      return false;
    }
  }

  protected async readJsonFile<T>(filePath: string): Promise<T | null> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(content) as T;
    } catch {
      return null;
    }
  }

  protected async findFilesRecursive(
    root: string,
    extensions: string[],
    maxDepth = 5,
  ): Promise<string[]> {
    const results: string[] = [];
    const extSet = new Set(extensions.map((e) => e.toLowerCase()));

    async function walk(dir: string, depth: number) {
      if (depth > maxDepth) return;
      let entries: Dirent[];
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(fullPath, depth + 1);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (extSet.has(ext)) {
            results.push(fullPath);
          }
        }
      }
    }

    await walk(root, 0);
    return results;
  }

  protected async walkFilesWithStats(
    root: string,
    maxDepth = 8,
  ): Promise<WalkedFile[]> {
    const results: WalkedFile[] = [];

    async function walk(dir: string, depth: number) {
      if (depth > maxDepth) return;
      let entries: Dirent[];
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(fullPath, depth + 1);
        } else if (entry.isFile()) {
          try {
            const stat = await fs.stat(fullPath);
            results.push({
              path: fullPath,
              size: stat.size,
              mtime: stat.mtimeMs,
            });
          } catch {
            // ignore transient/locked files
          }
        }
      }
    }

    await walk(root, 0);
    return results;
  }

  protected async getDirSize(dirPath: string, maxDepth = 8): Promise<number> {
    const files = await this.walkFilesWithStats(dirPath, maxDepth);
    return files.reduce((sum, f) => sum + f.size, 0);
  }

  protected async getFileStats(
    filePath: string,
  ): Promise<{ mtime: number; size: number }> {
    try {
      const stat = await fs.stat(filePath);
      return { mtime: stat.mtimeMs, size: stat.size };
    } catch {
      return { mtime: 0, size: 0 };
    }
  }

  /**
   * Decodes a local `file://` URI or plain path into a local filesystem path.
   * Returns `null` for remote URIs (e.g. `vscode-remote://`, `ssh://`) or empty inputs.
   */
  protected decodeLocalWorkspacePath(uriOrPath: string): string | null {
    const trimmed = uriOrPath.trim();
    if (!trimmed) return null;

    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
      if (!trimmed.toLowerCase().startsWith('file://')) {
        return null;
      }
      try {
        return fileURLToPath(trimmed);
      } catch {
        const decoded = decodeURIComponent(
          trimmed.replace(/^file:\/\/\//i, '').replace(/^file:\/\//i, ''),
        );
        if (!decoded) return null;
        if (/^[a-zA-Z]:/.test(decoded)) {
          return decoded.replace(/\//g, path.sep);
        }
        return '/' + decoded;
      }
    }

    if (path.isAbsolute(trimmed) || /^[a-zA-Z]:[\\/]/.test(trimmed)) {
      return trimmed;
    }

    return null;
  }

  /**
   * Evaluates whether local workspace directories associated with a session still exist.
   * Marks `isOrphanWorkspace = true` only when at least one local workspace path was recorded
   * and none of the recorded local paths exist on disk anymore.
   */
  protected async checkWorkspaceStatus(
    candidates: string[],
  ): Promise<{ workspacePath?: string; isOrphanWorkspace?: boolean }> {
    const localPaths: string[] = [];
    for (const candidate of candidates) {
      const decoded = this.decodeLocalWorkspacePath(candidate);
      if (decoded && !localPaths.includes(decoded)) {
        localPaths.push(decoded);
      }
    }

    if (localPaths.length === 0) {
      return {};
    }

    for (const p of localPaths) {
      if (await this.dirExists(p)) {
        return { workspacePath: p, isOrphanWorkspace: false };
      }
    }

    return { workspacePath: localPaths[0], isOrphanWorkspace: true };
  }
}
