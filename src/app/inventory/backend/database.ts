import Database from "better-sqlite3";
import path from "path";

// SQLite dosyanın gerçek yolu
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

export default db;
