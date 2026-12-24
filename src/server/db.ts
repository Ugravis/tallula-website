import "server-only";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync, type SQLInputValue, type StatementSync } from "node:sqlite";
import { MIGRATIONS } from "./migrations";

type Row = Record<string, unknown>;

/** Thin layer over node:sqlite: cached statements, typed rows, nested-safe transactions. */
export class Database {
  private readonly raw: DatabaseSync;
  private readonly cache = new Map<string, StatementSync>();
  private depth = 0;

  constructor(path: string) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.raw = new DatabaseSync(path);
    this.raw.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;");
    this.migrate();
  }

  /** Rows are copied: SQLite hands out objects without a prototype, which React refuses to send to the browser. */
  all<T = Row>(sql: string, ...args: SQLInputValue[]): T[] {
    return this.stmt(sql).all(...args).map((r) => ({ ...r })) as T[];
  }
  get<T = Row>(sql: string, ...args: SQLInputValue[]): T | undefined {
    const row = this.stmt(sql).get(...args);
    return row && ({ ...row } as T);
  }
  run(sql: string, ...args: SQLInputValue[]): number {
    return Number(this.stmt(sql).run(...args).changes);
  }
  tx<T>(work: () => T): T {
    if (this.depth > 0) return work();
    this.raw.exec("BEGIN IMMEDIATE");
    this.depth++;
    try {
      const out = work();
      this.raw.exec("COMMIT");
      return out;
    } catch (e) {
      this.raw.exec("ROLLBACK");
      throw e;
    } finally {
      this.depth--;
    }
  }
  backupTo(path: string): void {
    this.raw.prepare("VACUUM INTO ?").run(path);
  }
  close(): void {
    this.raw.close();
  }

  private stmt(sql: string): StatementSync {
    let s = this.cache.get(sql);
    if (!s) this.cache.set(sql, (s = this.raw.prepare(sql)));
    return s;
  }
  private migrate(): void {
    const { user_version: done } = this.raw.prepare("PRAGMA user_version").get() as { user_version: number };
    for (let v = done; v < MIGRATIONS.length; v++) {
      this.tx(() => {
        // Another process may have migrated while we waited for the lock
        const { user_version: now } = this.raw.prepare("PRAGMA user_version").get() as { user_version: number };
        if (now > v) return;
        this.raw.exec(MIGRATIONS[v]!);
        this.raw.exec(`PRAGMA user_version = ${v + 1}`);
      });
    }
  }
}

const store = globalThis as typeof globalThis & { __db?: Database };
export const db = (): Database => (store.__db ??= new Database(process.env.DATABASE_PATH ?? "./data/site.db"));
