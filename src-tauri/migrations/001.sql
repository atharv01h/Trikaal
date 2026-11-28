-- Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
CREATE TABLE IF NOT EXISTS profiles(id INTEGER PRIMARY KEY, name TEXT NOT NULL, payload TEXT NOT NULL);
CREATE VIRTUAL TABLE IF NOT EXISTS library USING fts5(title,body,source);
PRAGMA user_version=1;
