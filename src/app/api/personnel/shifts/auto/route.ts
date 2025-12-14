import { NextResponse } from 'next/server';
import { shiftDB } from '@/app/personnel/backend/shifts';
import { employeeDB } from '@/app/personnel/backend/employees';
import { shiftPresetDB } from '@/app/personnel/backend/shiftPresets';

// POST: Otomatik vardiya oluşturma
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { presetId, dates, startDate, endDate, employeeIds, onlyShiftWorkers } = body;

    if (!presetId) {
      return NextResponse.json(
        { success: false, message: 'presetId gerekli.' },
        { status: 400 }
      );
    }

    // Build date list from either explicit dates[] or start/end range
    let dateList: string[] = Array.isArray(dates) ? dates : [];
    if ((!dateList || dateList.length === 0) && startDate && endDate) {
      const start = new Date(`${startDate}T00:00:00Z`);
      const end = new Date(`${endDate}T00:00:00Z`);
      if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
        return NextResponse.json(
          { success: false, message: 'Geçerli tarih aralığı gerekli.' },
          { status: 400 }
        );
      }
      const cur = new Date(start);
      dateList = [];
      while (cur <= end) {
        dateList.push(cur.toISOString().slice(0, 10));
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
    }

    if (!dateList || dateList.length === 0) {
      return NextResponse.json(
        { success: false, message: 'dates ya da startDate/endDate gerekli.' },
        { status: 400 }
      );
    }

    const presetIdInt = parseInt(presetId);
    if (isNaN(presetIdInt)) {
      return NextResponse.json(
        { success: false, message: 'Geçersiz Preset ID.' },
        { status: 400 }
      );
    }

    const preset = shiftPresetDB.getById(presetIdInt);
    if (!preset) {
      return NextResponse.json(
        { success: false, message: 'Preset bulunamadı.' },
        { status: 404 }
      );
    }

    // Resolve employees; default: ACTIVE employees, optionally only shift workers
    let baseEmployees = employeeDB.getAll();
    baseEmployees = baseEmployees.filter(e => e.status === 'ACTIVE');
    if (onlyShiftWorkers) {
      baseEmployees = baseEmployees.filter((e: any) => (e.isShiftWorker ?? 0) === 1);
    }
    const selectedIds: number[] = employeeIds && Array.isArray(employeeIds) ? employeeIds : baseEmployees.map(e => e.id);
    const employees = selectedIds.map((id: number) => ({ id }));

    const result = shiftDB.autoPlan(employees, dateList, { startTime: preset.startTime, endTime: preset.endTime, name: preset.name });

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error('POST /api/personnel/shifts/auto error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Otomatik vardiya oluşturulamadı.' },
      { status: 500 }
    );
  }
}
