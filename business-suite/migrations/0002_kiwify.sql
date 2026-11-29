CREATE TABLE kiwify_orders (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK(status IN ('paid','refunded','chargedback')),
  amount_cents INTEGER NOT NULL CHECK(amount_cents >= 0),
  approved_date TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
