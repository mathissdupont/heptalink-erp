import { NextResponse } from 'next/server';
import { shiftPresetDB } from '@/app/personnel/backend/shiftPresets';

// GET: Tüm shift presetlerini listele
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get('activeOnly') === 'true';

    const presets = shiftPresetDB.getAll(activeOnly);
    
    return NextResponse.json({
      success: true,
      data: presets,
      count: presets.length,
    });
  } catch (error: any) {
    console.error('GET /api/personnel/shift-presets error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Vardiya şablonları getirilemedi.' },
      { status: 500 }
    );
  }
}

// POST: Yeni shift preset oluştur
export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    if (!body.name || !body.startTime || !body.endTime) {
      return NextResponse.json(
        { success: false, message: 'Ad, başlangıç ve bitiş saati zorunludur.' },
        { status: 400 }
      );
    }

    const newPreset = shiftPresetDB.create({
      name: body.name,
      startTime: body.startTime,
      endTime: body.endTime,
      color: body.color || '#3B82F6',
      isActive: body.isActive !== undefined ? body.isActive : true,
    });

    return NextResponse.json({
      success: true,
      data: newPreset,
      message: 'Vardiya şablonu başarıyla oluşturuldu.',
    }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/personnel/shift-presets error:', error);
    
    if (error.message?.includes('UNIQUE constraint failed')) {
      return NextResponse.json(
        { success: false, message: 'Bu isimde bir vardiya şablonu zaten var.' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { success: false, message: 'Vardiya şablonu oluşturulamadı.' },
      { status: 500 }
    );
  }
}

// PUT: Shift preset güncelle
export async function PUT(req: Request) {
  try {
    const body = await req.json();
    
    if (!body.id) {
      return NextResponse.json(
        { success: false, message: 'Preset ID gerekli.' },
        { status: 400 }
      );
    }

    const id = parseInt(body.id);
    if (isNaN(id)) {
      return NextResponse.json(
        { success: false, message: 'Geçersiz Preset ID.' },
        { status: 400 }
      );
    }

    const updatedPreset = shiftPresetDB.update(id, {
      name: body.name,
      startTime: body.startTime,
      endTime: body.endTime,
      color: body.color,
      isActive: body.isActive,
    });

    return NextResponse.json({
      success: true,
      data: updatedPreset,
      message: 'Vardiya şablonu güncellendi.',
    });
  } catch (error: any) {
    console.error('PUT /api/personnel/shift-presets error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Vardiya şablonu güncellenemedi.' },
      { status: 500 }
    );
  }
}

// DELETE: Shift preset sil
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Preset ID gerekli.' },
        { status: 400 }
      );
    }

    const presetId = parseInt(id);
    if (isNaN(presetId)) {
      return NextResponse.json(
        { success: false, message: 'Geçersiz Preset ID.' },
        { status: 400 }
      );
    }

    shiftPresetDB.delete(presetId);

    return NextResponse.json({
      success: true,
      message: 'Vardiya şablonu başarıyla silindi.',
    });
  } catch (error: any) {
    console.error('DELETE /api/personnel/shift-presets error:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Vardiya şablonu silinemedi.' },
      { status: 500 }
    );
  }
}
