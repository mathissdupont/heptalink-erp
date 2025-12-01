import { NextResponse } from 'next/server';
import { employeeDB } from '@/app/personnel/backend/employees';

export const GET = async () => {
  try {
    const stats = employeeDB.getStats();
    return NextResponse.json(stats);
  } catch (error) {
    console.error('GET /api/personnel/stats error:', error);
    return NextResponse.json({ message: 'İstatistikler getirilemedi.' }, { status: 500 });
  }
};
