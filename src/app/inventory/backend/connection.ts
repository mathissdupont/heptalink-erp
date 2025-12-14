import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(
  process.cwd(),
  "src",
  "app",
  "inventory",
  "backend",
  "db",
  "heptalink_inventory.db"
);

const db = new Database(dbPath);
db.pragma("foreign_keys = ON");

export default db;
