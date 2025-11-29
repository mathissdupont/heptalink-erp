PRAGMA foreign_keys = ON;

---------------------------------------------------
-- 1) ACCOUNTS (Hesap Planı)
---------------------------------------------------
CREATE TABLE IF NOT EXISTS accounts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT    NOT NULL UNIQUE,          -- "100", "320.01" vb.
  name          TEXT    NOT NULL,                 -- "Kasa", "Alıcılar" vb.
  type          TEXT    NOT NULL,                 -- ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE
  is_active     INTEGER NOT NULL DEFAULT 1,       -- 1: aktif, 0: pasif
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

---------------------------------------------------
-- 2) INVOICES (Fatura başlıkları)
---------------------------------------------------
CREATE TABLE IF NOT EXISTS invoices (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_no      TEXT    NOT NULL UNIQUE,
  customer_name   TEXT    NOT NULL,
  customer_tax_no TEXT,
  issue_date      TEXT    NOT NULL,               -- "2025-11-29" gibi
  due_date        TEXT,
  subtotal        REAL    NOT NULL DEFAULT 0,
  tax_total       REAL    NOT NULL DEFAULT 0,
  grand_total     REAL    NOT NULL DEFAULT 0,
  status          TEXT    NOT NULL DEFAULT 'DRAFT', -- DRAFT / SENT / PAID / CANCELLED
  created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

---------------------------------------------------
-- 3) INVOICE ITEMS (Fatura Kalemleri)
---------------------------------------------------
CREATE TABLE IF NOT EXISTS invoice_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id   INTEGER NOT NULL,                  -- FK -> invoices.id
  line_no      INTEGER NOT NULL,                  -- 1,2,3...
  description  TEXT    NOT NULL,
  quantity     REAL    NOT NULL DEFAULT 1,
  unit_price   REAL    NOT NULL DEFAULT 0,
  line_total   REAL    NOT NULL DEFAULT 0,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);

---------------------------------------------------
-- 4) TRANSACTIONS (Muhasebe Hareketleri)
---------------------------------------------------
CREATE TABLE IF NOT EXISTS transactions (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id      INTEGER NOT NULL,               -- FK -> accounts.id
  invoice_id      INTEGER,                        -- FK -> invoices.id (nullable)
  tx_date         TEXT    NOT NULL,               -- "2025-11-29" gibi
  description     TEXT,
  amount          REAL    NOT NULL,               -- Tutar (pozitif)
  direction       TEXT    NOT NULL,               -- "DEBIT" veya "CREDIT"
  created_by_user INTEGER,                        -- ileride users tablosuna FK olacak
  created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (account_id) REFERENCES accounts(id),
  FOREIGN KEY (invoice_id) REFERENCES invoices(id)
);
