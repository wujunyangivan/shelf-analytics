import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'shelflens.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS analyses (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      file_type TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      store_name TEXT,
      store_location TEXT,
      notes TEXT,
      shelf_summary TEXT,
      total_facings INTEGER,
      estimated_capacity INTEGER,
      empty_positions INTEGER,
      error_message TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      analyzed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      analysis_id TEXT NOT NULL,
      brand TEXT NOT NULL,
      product_name TEXT NOT NULL,
      facings INTEGER DEFAULT 0,
      stock_level TEXT,
      shelf_position TEXT,
      confidence REAL,
      FOREIGN KEY (analysis_id) REFERENCES analyses(id) ON DELETE CASCADE
    );
  `);
}

export type Analysis = {
  id: string;
  filename: string;
  original_name: string;
  file_type: string;
  status: 'pending' | 'analyzing' | 'complete' | 'error';
  store_name: string | null;
  store_location: string | null;
  notes: string | null;
  shelf_summary: string | null;
  total_facings: number | null;
  estimated_capacity: number | null;
  empty_positions: number | null;
  error_message: string | null;
  created_at: string;
  analyzed_at: string | null;
};

export type Product = {
  id: string;
  analysis_id: string;
  brand: string;
  product_name: string;
  facings: number;
  stock_level: 'full' | 'partial' | 'low' | 'empty' | null;
  shelf_position: string | null;
  confidence: number | null;
};
