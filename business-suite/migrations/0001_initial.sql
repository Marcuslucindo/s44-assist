CREATE TABLE clients (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL CHECK(json_valid(data)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE records (
  kind TEXT NOT NULL,
  id TEXT NOT NULL,
  client_id TEXT REFERENCES clients(id) ON DELETE RESTRICT,
  data TEXT NOT NULL CHECK(json_valid(data)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(kind,id)
);
CREATE INDEX records_by_client ON records(client_id);
CREATE TABLE shares (
  token TEXT PRIMARY KEY,
  deck_id TEXT NOT NULL UNIQUE,
  payload TEXT NOT NULL CHECK(json_valid(payload))
);
