import { getPersonnelDB } from './connection';
import { Shift, ShiftType } from './database';

export const shiftDB = {
  // Çakışma kontrolü
  hasOverlap(employeeId: number, date: string, startTime: string, endTime: string): boolean {
    const db = getPersonnelDB();
    const rows = db.prepare(`
      SELECT 1 FROM shifts
      WHERE employeeId = ? AND date = ?
        AND NOT (
          endTime <= ? OR startTime >= ?
        )
      LIMIT 1
    `).all(employeeId, date, startTime, endTime);
    return rows.length > 0;
  },
  // Tüm vardiyaları getir
  getAll(filters?: { employeeId?: number; date?: string }): Shift[] {
    const db = getPersonnelDB();
    let query = 'SELECT * FROM shifts WHERE 1=1';
    const params: any[] = [];

    if (filters?.employeeId) {
      query += ' AND employeeId = ?';
      params.push(filters.employeeId);
    }

    if (filters?.date) {
      query += ' AND date = ?';
      params.push(filters.date);
    }

    query += ' ORDER BY date DESC, startTime DESC';

    return db.prepare(query).all(...params) as Shift[];
  },

  // Vardiya oluştur
  create(data: Omit<Shift, 'id' | 'createdAt' | 'updatedAt'>): Shift {
    const db = getPersonnelDB();

    // Çakışma kontrolü
    if (this.hasOverlap(data.employeeId, data.date, data.startTime, data.endTime)) {
      throw new Error('SHIFT_OVERLAP');
    }

    const stmt = db.prepare(`
      INSERT INTO shifts (employeeId, date, startTime, endTime, type, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.employeeId,
      data.date,
      data.startTime,
      data.endTime,
      data.type,
      data.notes || null
    );

    return db.prepare('SELECT * FROM shifts WHERE id = ?').get(result.lastInsertRowid) as Shift;
  },

  // Vardiya güncelle
  update(id: number, data: Partial<Omit<Shift, 'id' | 'employeeId' | 'createdAt' | 'updatedAt'>>): Shift {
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
      UPDATE shifts
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    stmt.run(...values);
    return db.prepare('SELECT * FROM shifts WHERE id = ?').get(id) as Shift;
  },

  // Preset'e göre bir çalışana vardiya oluştur
  createFromPreset(employeeId: number, date: string, preset: { startTime: string; endTime: string; name?: string }): Shift {
    return this.create({
      employeeId,
      date,
      startTime: preset.startTime,
      endTime: preset.endTime,
      type: ShiftType.CUSTOM,
      notes: preset.name || 'Preset'
    });
  },

  // Otomatik vardiya oluşturma (basit dağıtım)
  autoPlan(employees: { id: number; name?: string }[], dates: string[], preset: { startTime: string; endTime: string; name?: string }): { created: Shift[]; skipped: Array<{ employeeId: number; date: string; reason: string }>; } {
    const created: Shift[] = [];
    const skipped: Array<{ employeeId: number; date: string; reason: string }> = [];

    for (const date of dates) {
      for (const emp of employees) {
        if (this.hasOverlap(emp.id, date, preset.startTime, preset.endTime)) {
          skipped.push({ employeeId: emp.id, date, reason: 'overlap' });
          continue;
        }
        try {
          const s = this.createFromPreset(emp.id, date, preset);
          created.push(s);
        } catch (e: any) {
          skipped.push({ employeeId: emp.id, date, reason: e.message || 'error' });
        }
      }
    }
    return { created, skipped };
  },

  // Vardiya sil
  delete(id: number): void {
    const db = getPersonnelDB();
    db.prepare('DELETE FROM shifts WHERE id = ?').run(id);
  },

  // Çalışanın vardiyalarını getir
  getByEmployee(employeeId: number, startDate?: string, endDate?: string): Shift[] {
    const db = getPersonnelDB();
    let query = 'SELECT * FROM shifts WHERE employeeId = ?';
    const params: any[] = [employeeId];

    if (startDate && endDate) {
      query += ' AND date BETWEEN ? AND ?';
      params.push(startDate, endDate);
    }

    query += ' ORDER BY date ASC';

    return db.prepare(query).all(...params) as Shift[];
  },
};
