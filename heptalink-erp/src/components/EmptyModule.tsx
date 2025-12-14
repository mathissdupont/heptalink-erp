import React from 'react';
import { Construction, Users } from 'lucide-react';

interface EmptyModuleProps {
  moduleName: string;
  assignee?: string; // Bu modülü kim yapacaksa onun adı yazılabilir
}

export default function EmptyModule({ moduleName, assignee = "Yazılım Ekibi" }: EmptyModuleProps) {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-center p-8 bg-white rounded-2xl border border-gray-200 border-dashed">
      <div className="bg-blue-50 p-6 rounded-full mb-6 animate-pulse">
        <Construction size={64} className="text-blue-600" />
      </div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">{moduleName} Modülü</h2>
      <p className="text-gray-500 max-w-md mb-8">
        Bu modül şu anda geliştirme aşamasındadır. Dosya yapısı oluşturuldu ancak içerik henüz entegre edilmedi.
      </p>
      
      <div className="flex items-center gap-3 bg-gray-50 px-5 py-3 rounded-xl border border-gray-200">
        <div className="bg-white p-2 rounded-full shadow-sm">
          <Users size={20} className="text-gray-600" />
        </div>
        <div className="text-left">
          <p className="text-xs text-gray-500 font-semibold uppercase">Sorumlu Ekip</p>
          <p className="text-sm font-bold text-gray-800">{assignee}</p>
        </div>
      </div>
    </div>
  );
}