import { getPersonnelDB } from './connection';
import { Employee, EmployeeStatus } from './database';

export const employeeDB = {
  // Tüm çalışanları getir
  getAll(filters?: { status?: EmployeeStatus; department?: string }): Employee[] {
    const db = getPersonnelDB();
    let query = 'SELECT * FROM employees WHERE 1=1';
    const params: any[] = [];

    if (filters?.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters?.department) {
      query += ' AND department = ?';
      params.push(filters.department);
    }

    query += ' ORDER BY createdAt DESC';

    return db.prepare(query).all(...params) as Employee[];
  },

  // ID ile çalışan getir
  getById(id: number): Employee | undefined {
    const db = getPersonnelDB();
    return db.prepare('SELECT * FROM employees WHERE id = ?').get(id) as Employee | undefined;
  },

  // Yeni çalışan ekle
  create(data: Omit<Employee, 'id' | 'createdAt' | 'updatedAt'>): Employee {
    const db = getPersonnelDB();
    const stmt = db.prepare(`
      INSERT INTO employees (
        firstName, lastName, email, phone, department, position,
        salary, startDate, status, workType, isShiftWorker, avatar, address, city, country
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.firstName,
      data.lastName,
      data.email,
      data.phone || null,
      data.department,
      data.position,
      data.salary,
      data.startDate,
      data.status || EmployeeStatus.ACTIVE,
      data.workType || 'Tam Zamanlı',
      data.isShiftWorker ? 1 : 0,
      data.avatar || null,
      data.address || null,
      data.city || null,
      data.country || 'Türkiye'
    );

    return this.getById(result.lastInsertRowid as number)!;
  },

  // Çalışan güncelle
  update(id: number, data: Partial<Omit<Employee, 'id' | 'createdAt' | 'updatedAt'>>): Employee {
    const db = getPersonnelDB();
    const fields: string[] = [];
    const values: any[] = [];

    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    });

    fields.push('updatedAt = datetime("now")');
    values.push(id);

    const stmt = db.prepare(`
      UPDATE employees
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return this.getById(id)!;
  },

  // Çalışan sil
  delete(id: number): void {
    const db = getPersonnelDB();
    db.prepare('DELETE FROM employees WHERE id = ?').run(id);
  },

  // İstatistikler
  getStats() {
    const db = getPersonnelDB();
    const total = db.prepare('SELECT COUNT(*) as count FROM employees').get() as { count: number };
    const active = db.prepare('SELECT COUNT(*) as count FROM employees WHERE status = ?').get(EmployeeStatus.ACTIVE) as { count: number };
    const onLeave = db.prepare('SELECT COUNT(*) as count FROM employees WHERE status = ?').get(EmployeeStatus.ON_LEAVE) as { count: number };
    const terminated = db.prepare('SELECT COUNT(*) as count FROM employees WHERE status = ?').get(EmployeeStatus.TERMINATED) as { count: number };

    return {
      total: total.count,
      active: active.count,
      onLeave: onLeave.count,
      terminated: terminated.count,
    };
  },
};
