import { getPersonnelDB } from './connection';

// Enum types
export enum EmployeeStatus {
  ACTIVE = 'ACTIVE',
  ON_LEAVE = 'ON_LEAVE',
  TERMINATED = 'TERMINATED',
  SUSPENDED = 'SUSPENDED'
}

export enum ShiftType {
  MORNING = 'MORNING',
  EVENING = 'EVENING',
  NIGHT = 'NIGHT',
  FULL_DAY = 'FULL_DAY',
  CUSTOM = 'CUSTOM'
}

export enum LeaveStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED'
}

export enum LeaveType {
  ANNUAL = 'ANNUAL',
  SICK = 'SICK',
  UNPAID = 'UNPAID',
  MATERNITY = 'MATERNITY',
  PATERNITY = 'PATERNITY'
}

// Type definitions
export interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  department: string;
  position: string;
  salary: number;
  startDate: string;
  endDate?: string;
  status: EmployeeStatus;
  workType?: string;
  isShiftWorker?: number; // 0/1
  avatar?: string;
  address?: string;
  city?: string;
  country?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Shift {
  id: number;
  employeeId: number;
  date: string;
  startTime: string;
  endTime: string;
  type: ShiftType;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShiftPreset {
  id: number;
  name: string;
  startTime: string;
  endTime: string;
  color?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Leave {
  id: number;
  employeeId: number;
  startDate: string;
  endDate: string;
  type: LeaveType;
  status: LeaveStatus;
  reason?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Database initialization
export function initializePersonnelDB() {
  const db = getPersonnelDB();

  // Employees table
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      department TEXT NOT NULL,
      position TEXT NOT NULL,
      salary REAL NOT NULL,
      startDate TEXT NOT NULL,
      endDate TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      workType TEXT DEFAULT 'Tam Zamanlı',
      isShiftWorker INTEGER NOT NULL DEFAULT 0,
      avatar TEXT,
      address TEXT,
      city TEXT,
      country TEXT DEFAULT 'Türkiye',
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_employees_email ON employees(email);
    CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status);
    CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department);
  `);

  // Backfill columns if database was created before workType/isShiftWorker
  try {
    const cols = db.prepare(`PRAGMA table_info(employees)`).all() as Array<{ name: string }>;
    const names = new Set(cols.map(c => c.name));
    if (!names.has('workType')) {
      db.exec(`ALTER TABLE employees ADD COLUMN workType TEXT DEFAULT 'Tam Zamanlı'`);
    }
    if (!names.has('isShiftWorker')) {
      db.exec(`ALTER TABLE employees ADD COLUMN isShiftWorker INTEGER NOT NULL DEFAULT 0`);
    }
  } catch (e) {
    console.warn('Employees column backfill warning:', e);
  }

  // Shifts table
  db.exec(`
    CREATE TABLE IF NOT EXISTS shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeId INTEGER NOT NULL,
      date TEXT NOT NULL,
      startTime TEXT NOT NULL,
      endTime TEXT NOT NULL,
      type TEXT NOT NULL,
      notes TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_shifts_employeeId ON shifts(employeeId);
    CREATE INDEX IF NOT EXISTS idx_shifts_date ON shifts(date);
  `);

  // Leaves table
  db.exec(`
    CREATE TABLE IF NOT EXISTS leaves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeId INTEGER NOT NULL,
      startDate TEXT NOT NULL,
      endDate TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      reason TEXT,
      approvedBy TEXT,
      approvedAt TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_leaves_employeeId ON leaves(employeeId);
    CREATE INDEX IF NOT EXISTS idx_leaves_status ON leaves(status);
    CREATE INDEX IF NOT EXISTS idx_leaves_startDate ON leaves(startDate);
  `);

  // Shift Presets table
  db.exec(`
    CREATE TABLE IF NOT EXISTS shift_presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      startTime TEXT NOT NULL,
      endTime TEXT NOT NULL,
      color TEXT DEFAULT '#3B82F6',
      isActive INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_shift_presets_isActive ON shift_presets(isActive);
  `);

  // Insert default presets if not exist
  const presetCount = db.prepare('SELECT COUNT(*) as count FROM shift_presets').get() as { count: number };
  
  if (presetCount.count === 0) {
    db.exec(`
      INSERT INTO shift_presets (name, startTime, endTime, color) VALUES
      ('Sabah Vardiyası', '08:00', '16:00', '#FBBF24'),
      ('Öğle Vardiyası', '12:00', '20:00', '#FB923C'),
      ('Akşam Vardiyası', '16:00', '00:00', '#F97316'),
      ('Gece Vardiyası', '00:00', '08:00', '#3B82F6'),
      ('Tam Gün', '09:00', '18:00', '#10B981')
    `);
  }

  console.log('✅ Personnel database tables initialized');
}