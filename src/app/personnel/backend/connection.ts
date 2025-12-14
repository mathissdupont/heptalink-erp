import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { initializePersonnelDB } from './database';

// Database dosya yolu
const DB_PATH = path.join(process.cwd(), 'src/app/personnel/backend/db/personnel.db');

// Singleton pattern ile database connection
let db: Database.Database | null = null;

export function getPersonnelDB(): Database.Database {
  if (!db) {
    // Ensure directory exists for DB file
    const dir = path.dirname(DB_PATH);
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    } catch (e) {
      console.error('❌ Failed to create DB directory:', dir, e);
    }

    db = new Database(DB_PATH, { verbose: process.env.NODE_ENV === 'development' ? console.log : undefined });
    db.pragma('journal_mode = WAL'); // Write-Ahead Logging için performans
    console.log('✅ Personnel Database (SQLite) connected successfully');
    // Ensure schema is initialized (idempotent)
    try {
      initializePersonnelDB();
    } catch (err) {
      console.error('❌ Failed to initialize Personnel DB schema:', err);
    }
  }
  return db;
}

// Connection testi
export function testPersonnelConnection(): boolean {
  try {
    const database = getPersonnelDB();
    database.prepare('SELECT 1').get();
    return true;
  } catch (error) {
    console.error('❌ Personnel Database connection failed:', error);
    return false;
  }
}

// Graceful shutdown
export function disconnectPersonnelDB() {
  if (db) {
    db.close();
    db = null;
    console.log('✅ Personnel Database disconnected');
  }
}