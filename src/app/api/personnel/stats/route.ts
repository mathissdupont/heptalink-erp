import { NextResponse } from 'next/server';
import { employeeDB } from '@/app/personnel/backend/employees';

export const GET = async () => {
  try {
    const stats = employeeDB.getStats();
    return NextResponse.json({
      success: true,
      data: stats
    });
  } catch (error: any) {
    console.error('GET /api/personnel/stats error:', error);
    return NextResponse.json({
      success: false,
      message: error?.message || 'İstatistikler getirilemedi.'
    }, { status: 500 });
  }
};
