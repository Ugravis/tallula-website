/** Applied in order, once each. Never edit a released entry: add a new one. */
export const MIGRATIONS: string[] = [
  `
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;

  CREATE TABLE users (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, signature TEXT NOT NULL DEFAULT '',
    password TEXT, invite_hash TEXT, invite_expires INTEGER, created_at INTEGER NOT NULL, last_seen INTEGER
  ) STRICT;
  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE story_versions (
    id INTEGER PRIMARY KEY, body TEXT NOT NULL, words INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '',
    author TEXT NOT NULL, created_at INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE texts (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL) STRICT;
  CREATE TABLE text_history (
    id INTEGER PRIMARY KEY, key TEXT NOT NULL, value TEXT NOT NULL, author TEXT NOT NULL, created_at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX text_history_key ON text_history(key, id);

  CREATE TABLE comments (
    id INTEGER PRIMARY KEY, scope TEXT NOT NULL CHECK (scope IN ('book', 'passage')),
    parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
    block_id TEXT, start_at INTEGER, end_at INTEGER, quote TEXT,
    name TEXT NOT NULL, body TEXT NOT NULL, staff INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
    reason TEXT NOT NULL DEFAULT '', visitor TEXT, created_at INTEGER NOT NULL, reviewed_at INTEGER
  ) STRICT;
  CREATE INDEX comments_list ON comments(scope, status, created_at);
  CREATE INDEX comments_block ON comments(block_id);
  CREATE INDEX comments_parent ON comments(parent_id);
  CREATE TABLE reports (
    comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE, visitor TEXT NOT NULL,
    created_at INTEGER NOT NULL, PRIMARY KEY (comment_id, visitor)
  ) STRICT;
  CREATE TABLE bans (visitor TEXT PRIMARY KEY, name TEXT NOT NULL, created_at INTEGER NOT NULL) STRICT;

  CREATE TABLE perfumes (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, notes TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
    visitor TEXT, created_at INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE views (
    id INTEGER PRIMARY KEY, day TEXT NOT NULL, hour INTEGER NOT NULL, path TEXT NOT NULL,
    visitor TEXT NOT NULL, source TEXT NOT NULL, device TEXT NOT NULL
  ) STRICT;
  CREATE INDEX views_day ON views(day);
  CREATE TABLE readings (
    id TEXT PRIMARY KEY, day TEXT NOT NULL, visitor TEXT NOT NULL, furthest INTEGER NOT NULL, seconds INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX readings_day ON readings(day);
  `,
  `ALTER TABLE perfumes ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;`,
  `
  CREATE TABLE hearts (
    comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE, reader TEXT NOT NULL,
    visitor TEXT, created_at INTEGER NOT NULL, PRIMARY KEY (comment_id, reader)
  ) STRICT;
  `,
  `ALTER TABLE reports ADD COLUMN reason TEXT NOT NULL DEFAULT '';`,
];
