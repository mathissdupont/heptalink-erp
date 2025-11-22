// app/page.tsx
import DashboardLayout from '@/components/DashboardLayout';
import Link from 'next/link';

export default function Home() {
  return (
    <DashboardLayout title="Heptalink ERP - Yönetici Paneli">
      {/* Üst Özet Kartları (KPIs) - PDF Sayfa 16 Referanslı */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {/* Finansal Özet */}
        <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white p-6 rounded-xl shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-100 text-sm font-medium mb-1">Toplam Ciro (Ay)</p>
              <h3 className="text-3xl font-bold">₺450.000</h3>
            </div>
            <span className="bg-white/20 p-2 rounded-lg text-xl">💰</span>
          </div>
          <p className="text-blue-200 text-xs mt-4">+ Geçen aya göre %12 artış</p>
        </div>

        {/* Personel Özeti */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Aktif Personel</p>
              <h3 className="text-3xl font-bold text-gray-800">42<span className="text-sm text-gray-400 font-normal">/45</span></h3>
            </div>
            <span className="bg-orange-100 text-orange-600 p-2 rounded-lg text-xl">👥</span>
          </div>
          <div className="mt-4 flex gap-2">
            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">12 Vardiyada</span>
            <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">3 İzinli</span>
          </div>
        </div>

        {/* Stok Uyarısı */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 border-l-4 border-l-red-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Kritik Stok</p>
              <h3 className="text-3xl font-bold text-red-600">5 <span className="text-sm text-gray-400 font-normal">Ürün</span></h3>
            </div>
            <span className="bg-red-100 text-red-600 p-2 rounded-lg text-xl">⚠️</span>
          </div>
          <p className="text-gray-400 text-xs mt-4">Acil sipariş oluşturulmalı</p>
        </div>

        {/* Açık İş Emirleri / Arıza */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Bekleyen Arıza</p>
              <h3 className="text-3xl font-bold text-gray-800">2</h3>
            </div>
            <span className="bg-purple-100 text-purple-600 p-2 rounded-lg text-xl">🔧</span>
          </div>
          <p className="text-gray-400 text-xs mt-4">Bakım ekibi atandı</p>
        </div>
      </div>

      {/* Modül Hızlı Erişim Kartları */}
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Hızlı Erişim Modülleri</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Personel Modülü Linki */}
        <Link href="/personnel" className="group block">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-blue-300 transition cursor-pointer h-full">
            <div className="h-12 w-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
              👔
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Personel Yönetimi</h3>
            <p className="text-gray-500 text-sm">Çalışan listesi, vardiya planlama, izin takibi ve performans yönetimi.</p>
          </div>
        </Link>

        {/* Envanter Modülü Linki */}
        <Link href="/inventory" className="group block">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-indigo-300 transition cursor-pointer h-full">
            <div className="h-12 w-12 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
              📦
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Varlık & Stok</h3>
            <p className="text-gray-500 text-sm">Ürün stok takibi, demirbaş zimmetleme ve QR kod işlemleri.</p>
          </div>
        </Link>

        {/* Muhasebe Modülü Linki */}
        <Link href="/accounting" className="group block">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-green-300 transition cursor-pointer h-full">
            <div className="h-12 w-12 bg-green-100 text-green-600 rounded-lg flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
              💸
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Muhasebe</h3>
            <p className="text-gray-500 text-sm">Gelir-gider takibi, faturalandırma ve nakit akış raporları.</p>
          </div>
        </Link>
      </div>

      {/* Son Aktiviteler Tablosu (Opsiyonel Dashboard Widget) */}
      <div className="mt-8 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Son Sistem Aktiviteleri</h3>
        <div className="space-y-4">
          {[
            { time: '10:42', user: 'Ahmet Y.', action: 'Stok Girişi Yaptı', detail: 'Laptop Dell (5 Adet)', type: 'success' },
            { time: '09:15', user: 'Ayşe D.', action: 'Fatura Oluşturdu', detail: 'FTR-2025-001', type: 'info' },
            { time: '08:30', user: 'Sistem', action: 'Kritik Stok Uyarısı', detail: 'Vida M5 stok seviyesi düşük', type: 'warning' },
          ].map((log, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-400 font-mono">{log.time}</span>
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    <span className="font-bold">{log.user}</span> {log.action}
                  </p>
                  <p className="text-xs text-gray-500">{log.detail}</p>
                </div>
              </div>
              <span className={`h-2 w-2 rounded-full ${
                log.type === 'success' ? 'bg-green-500' : log.type === 'warning' ? 'bg-red-500' : 'bg-blue-500'
              }`}></span>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}