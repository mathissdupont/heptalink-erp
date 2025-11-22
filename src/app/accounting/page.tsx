// app/accounting/page.tsx
"use client";
import React, { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { TrendingUp, TrendingDown, Wallet, Plus, Minus, X, PieChart, Calendar, CreditCard, Download, Filter, Edit, Trash2, AlertTriangle } from 'lucide-react';

type Transaction = {
  id: number;
  date: string;
  type: 'Gelir' | 'Gider';
  category: string;
  desc: string;
  method: string;
  amount: number;
};

export default function AccountingPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [activeView, setActiveView] = useState<'table' | 'categories'>('table');

  const [transactions, setTransactions] = useState<Transaction[]>([
    { id: 1, date: '2025-11-22', type: 'Gelir', category: 'Satış', desc: 'Günlük Market Satışları', method: 'Kredi Kartı', amount: 15450 },
    { id: 2, date: '2025-11-22', type: 'Gider', category: 'Personel', desc: 'Ahmet Y. Avans', method: 'Banka', amount: 2000 },
    { id: 3, date: '2025-11-21', type: 'Gelir', category: 'Satış', desc: 'Toptan Sipariş - ABC Ltd.', method: 'Havale', amount: 48000 },
    { id: 4, date: '2025-11-21', type: 'Gider', category: 'Fatura', desc: 'Elektrik Faturası', method: 'Otomatik Ödeme', amount: 3200 },
    { id: 5, date: '2025-11-20', type: 'Gider', category: 'Tedarik', desc: 'Hammadde Alımı', method: 'Nakit', amount: 12500 },
    { id: 6, date: '2025-11-20', type: 'Gelir', category: 'Hizmet', desc: 'Teknik Destek Hizmeti', method: 'Kredi Kartı', amount: 6800 },
    { id: 7, date: '2025-11-19', type: 'Gider', category: 'Personel', desc: 'Maaş Ödemesi', method: 'Banka', amount: 77000 },
  ]);

  const [formData, setFormData] = useState({
    type: 'Gelir', category: '', desc: '', method: 'Nakit', amount: ''
  });

  // Modal açarken tipi belirle (Gelir mi Gider mi butona basıldı?)
  const openModal = (type: 'Gelir' | 'Gider') => {
    setFormData({ ...formData, type: type, category: '', desc: '', amount: '' });
    setIsModalOpen(true);
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const newTrans: Transaction = {
      id: Date.now(),
      date: new Date().toISOString().split('T')[0], // Bugünün tarihi
      type: formData.type as 'Gelir' | 'Gider',
      category: formData.category,
      desc: formData.desc,
      method: formData.method,
      amount: Number(formData.amount)
    };
    setTransactions([newTrans, ...transactions]); // En üste ekle
    setIsModalOpen(false);
    setFormData({ type: 'Gelir', category: '', desc: '', method: 'Nakit', amount: '' });
  };

  // İşlem Düzenleme Modal Aç
  const handleEditTransaction = (trans: Transaction) => {
    setSelectedTransaction(trans);
    setFormData({
      type: trans.type,
      category: trans.category,
      desc: trans.desc,
      method: trans.method,
      amount: String(trans.amount)
    });
    setIsEditModalOpen(true);
  };

  // İşlem Düzenleme Kaydet
  const handleUpdateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTransaction) return;
    setTransactions(transactions.map(trans => trans.id === selectedTransaction.id ? {
      ...trans,
      type: formData.type as 'Gelir' | 'Gider',
      category: formData.category,
      desc: formData.desc,
      method: formData.method,
      amount: Number(formData.amount)
    } : trans));
    setIsEditModalOpen(false);
    setSelectedTransaction(null);
    setFormData({ type: 'Gelir', category: '', desc: '', method: 'Nakit', amount: '' });
  };

  // İşlem Silme Modal Aç
  const handleDeleteTransaction = (trans: Transaction) => {
    setSelectedTransaction(trans);
    setIsDeleteModalOpen(true);
  };

  // İşlem Silme Onayla
  const confirmDeleteTransaction = () => {
    if (!selectedTransaction) return;
    setTransactions(transactions.filter(trans => trans.id !== selectedTransaction.id));
    setIsDeleteModalOpen(false);
    setSelectedTransaction(null);
  };

  // Canlı hesaplamalar
  const totalIncome = transactions.filter(t => t.type === 'Gelir').reduce((acc, t) => acc + Number(t.amount), 0);
  const totalExpense = transactions.filter(t => t.type === 'Gider').reduce((acc, t) => acc + Number(t.amount), 0);

  // Kategori bazlı analiz
  const categoryBreakdown = transactions.reduce((acc: any, t) => {
    if (!acc[t.type]) acc[t.type] = {};
    if (!acc[t.type][t.category]) acc[t.type][t.category] = 0;
    acc[t.type][t.category] += t.amount;
    return acc;
  }, {});

  return (
    <DashboardLayout title="Finansal Genel Bakış">
      {/* Summary Cards - Canlı verilerle */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden hover:shadow-md transition">
          <div className="absolute right-0 top-0 w-24 h-24 bg-green-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-green-600">
                <TrendingUp size={20} />
                <span className="text-sm font-bold uppercase tracking-wider">Toplam Gelir</span>
              </div>
              <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full font-bold">+12.5%</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">₺{totalIncome.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">Bu ayki toplam gelir</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden hover:shadow-md transition">
          <div className="absolute right-0 top-0 w-24 h-24 bg-red-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-red-600">
                <TrendingDown size={20} />
                <span className="text-sm font-bold uppercase tracking-wider">Toplam Gider</span>
              </div>
              <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded-full font-bold">+8.2%</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">₺{totalExpense.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">Bu ayki toplam gider</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-2xl shadow-lg text-white relative overflow-hidden">
           <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-blue-400">
                <Wallet size={20} />
                <span className="text-sm font-bold uppercase tracking-wider">Net Kasa</span>
              </div>
              <Calendar size={18} className="text-white/60" />
            </div>
            <p className="text-3xl font-bold">₺{(totalIncome - totalExpense).toLocaleString()}</p>
            <p className="text-xs text-white/70 mt-1">Mevcut net durum</p>
          </div>
        </div>
      </div>

      {/* Quick Actions & View Toggle */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex gap-3 flex-1">
          <button onClick={() => openModal('Gelir')} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-4 rounded-xl shadow-lg shadow-green-200 transition flex items-center justify-center gap-2 font-bold text-lg">
            <Plus className="bg-green-500 rounded-full p-0.5" size={24} /> Gelir Ekle
          </button>
          <button onClick={() => openModal('Gider')} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-4 rounded-xl shadow-lg shadow-red-200 transition flex items-center justify-center gap-2 font-bold text-lg">
            <Minus className="bg-red-500 rounded-full p-0.5" size={24} /> Gider Ekle
          </button>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setActiveView('table')}
            className={`px-5 py-3 rounded-xl font-bold transition border ${activeView === 'table' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
          >
            Tablo
          </button>
          <button 
            onClick={() => setActiveView('categories')}
            className={`px-5 py-3 rounded-xl font-bold transition border flex items-center gap-2 ${activeView === 'categories' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
          >
            <PieChart size={18} /> Kategoriler
          </button>
        </div>
      </div>

      {/* Transaction Table / Category View */}
      {activeView === 'table' ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-gray-800">Son İşlemler</h2>
                <p className="text-sm text-gray-500 mt-0.5">Tüm gelir ve gider hareketleri</p>
              </div>
              <button className="p-2.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition">
                <Download size={20} />
              </button>
          </div>
          <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Tarih</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Kategori</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Açıklama</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Yöntem</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">Tutar</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">Aksiyon</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {transactions.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4 text-sm text-gray-600 font-mono">{t.date}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      t.type === 'Gelir' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'
                    }`}>
                      {t.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">{t.desc}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-sm text-gray-500">
                      <CreditCard size={14} />
                      {t.method}
                    </div>
                  </td>
                  <td className={`px-6 py-4 text-sm font-bold text-right ${t.type === 'Gelir' ? 'text-green-600' : 'text-red-600'}`}>
                      {t.type === 'Gelir' ? '+' : '-'}{Number(t.amount).toLocaleString()} ₺
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => handleEditTransaction(t)} className="p-1.5 border rounded-lg hover:bg-blue-50 text-gray-500 hover:text-blue-600 transition" title="Düzenle">
                        <Plus size={16}/>
                      </button>
                      <button onClick={() => handleDeleteTransaction(t)} className="p-1.5 border rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition" title="Sil">
                        <X size={16}/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      ) : (
        // Kategori Bazlı Analiz Görünümü
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          {/* Gelir Kategorileri */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b bg-green-50 border-green-100">
              <div className="flex items-center gap-2 text-green-700">
                <TrendingUp size={20} />
                <h3 className="font-bold text-lg">Gelir Kategorileri</h3>
              </div>
              <p className="text-sm text-green-600 mt-1">Toplam: ₺{totalIncome.toLocaleString()}</p>
            </div>
            <div className="p-6 space-y-4">
              {categoryBreakdown['Gelir'] && Object.entries(categoryBreakdown['Gelir']).map(([cat, amount]: any) => {
                const percentage = ((amount / totalIncome) * 100).toFixed(1);
                return (
                  <div key={cat}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-bold text-gray-700">{cat}</span>
                      <span className="text-sm font-bold text-green-600">₺{amount.toLocaleString()} ({percentage}%)</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: `${percentage}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Gider Kategorileri */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b bg-red-50 border-red-100">
              <div className="flex items-center gap-2 text-red-700">
                <TrendingDown size={20} />
                <h3 className="font-bold text-lg">Gider Kategorileri</h3>
              </div>
              <p className="text-sm text-red-600 mt-1">Toplam: ₺{totalExpense.toLocaleString()}</p>
            </div>
            <div className="p-6 space-y-4">
              {categoryBreakdown['Gider'] && Object.entries(categoryBreakdown['Gider']).map(([cat, amount]: any) => {
                const percentage = ((amount / totalExpense) * 100).toFixed(1);
                return (
                  <div key={cat}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-bold text-gray-700">{cat}</span>
                      <span className="text-sm font-bold text-red-600">₺{amount.toLocaleString()} ({percentage}%)</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-red-500 rounded-full transition-all duration-500" style={{ width: `${percentage}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className={`px-6 py-4 border-b flex justify-between items-center rounded-t-2xl ${formData.type === 'Gelir' ? 'bg-gradient-to-r from-green-50 to-green-100 border-green-200' : 'bg-gradient-to-r from-red-50 to-red-100 border-red-200'}`}>
              <div>
                <h3 className={`font-bold text-lg ${formData.type === 'Gelir' ? 'text-green-800' : 'text-red-800'}`}>
                  {formData.type} Ekle
                </h3>
                <p className="text-xs text-gray-600 mt-0.5">Finansal kayıt oluştur</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/50 rounded-lg transition"><X size={20} className="text-gray-600" /></button>
            </div>
            <form onSubmit={handleAddTransaction} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">İşlem Tipi</label>
                <div className="flex bg-gray-100 p-1 rounded-lg">
                  <button type="button" onClick={() => setFormData({...formData, type: 'Gelir'})} className={`flex-1 py-1.5 rounded-md text-sm font-medium transition ${formData.type === 'Gelir' ? 'bg-white shadow text-green-700' : 'text-gray-500'}`}>Gelir</button>
                  <button type="button" onClick={() => setFormData({...formData, type: 'Gider'})} className={`flex-1 py-1.5 rounded-md text-sm font-medium transition ${formData.type === 'Gider' ? 'bg-white shadow text-red-700' : 'text-gray-500'}`}>Gider</button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                <select className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                   value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}>
                   <option value="">Seçiniz</option>
                   {formData.type === 'Gelir' ? (
                     <>
                       <option value="Satış">Satış</option>
                       <option value="Hizmet">Hizmet</option>
                     </>
                   ) : (
                     <>
                       <option value="Personel">Personel (Maaş/Avans)</option>
                       <option value="Fatura">Fatura (Elektrik/Su)</option>
                       <option value="Tedarik">Tedarik</option>
                     </>
                   )}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama</label>
                <input required type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                   value={formData.desc} onChange={(e) => setFormData({...formData, desc: e.target.value})} />
              </div>
              <div>
                 <label className="block text-sm font-medium text-gray-700 mb-1">Tutar (₺)</label>
                 <input required type="number" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                   value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} />
              </div>
              <button type="submit" className={`w-full py-3 rounded-xl text-white font-bold shadow-lg mt-2 ${formData.type === 'Gelir' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
                Kaydet
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- İŞLEM DÜZENLEME MODALI --- */}
      {isEditModalOpen && selectedTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setIsEditModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className={`px-6 py-4 border-b flex justify-between items-center rounded-t-2xl ${formData.type === 'Gelir' ? 'bg-gradient-to-r from-green-50 to-green-100 border-green-200' : 'bg-gradient-to-r from-red-50 to-red-100 border-red-200'}`}>
              <div>
                <h3 className={`font-bold text-lg ${formData.type === 'Gelir' ? 'text-green-800' : 'text-red-800'}`}>
                  İşlem Düzenle
                </h3>
                <p className="text-xs text-gray-600 mt-0.5">#{selectedTransaction.id} - {selectedTransaction.date}</p>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-white/50 rounded-lg transition"><X size={20} className="text-gray-600" /></button>
            </div>
            <form onSubmit={handleUpdateTransaction} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">İşlem Tipi</label>
                <div className="flex bg-gray-100 p-1 rounded-lg">
                  <button type="button" onClick={() => setFormData({...formData, type: 'Gelir'})} className={`flex-1 py-1.5 rounded-md text-sm font-medium transition ${formData.type === 'Gelir' ? 'bg-white shadow text-green-700' : 'text-gray-500'}`}>Gelir</button>
                  <button type="button" onClick={() => setFormData({...formData, type: 'Gider'})} className={`flex-1 py-1.5 rounded-md text-sm font-medium transition ${formData.type === 'Gider' ? 'bg-white shadow text-red-700' : 'text-gray-500'}`}>Gider</button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                <select className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                   value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}>
                   <option value="">Seçiniz</option>
                   {formData.type === 'Gelir' ? (
                     <>
                       <option value="Satış">Satış</option>
                       <option value="Hizmet">Hizmet</option>
                     </>
                   ) : (
                     <>
                       <option value="Personel">Personel (Maaş/Avans)</option>
                       <option value="Fatura">Fatura (Elektrik/Su)</option>
                       <option value="Tedarik">Tedarik</option>
                     </>
                   )}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama</label>
                <input required type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                   value={formData.desc} onChange={(e) => setFormData({...formData, desc: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ödeme Yöntemi</label>
                <select className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                   value={formData.method} onChange={(e) => setFormData({...formData, method: e.target.value})}>
                   <option value="Nakit">Nakit</option>
                   <option value="Kredi Kartı">Kredi Kartı</option>
                   <option value="Banka">Banka Transferi</option>
                   <option value="Havale">Havale</option>
                   <option value="Otomatik Ödeme">Otomatik Ödeme</option>
                </select>
              </div>
              <div>
                 <label className="block text-sm font-medium text-gray-700 mb-1">Tutar (₺)</label>
                 <input required type="number" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                   value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} />
              </div>
              <button type="submit" className={`w-full py-3 rounded-xl text-white font-bold shadow-lg mt-2 ${formData.type === 'Gelir' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
                Değişiklikleri Kaydet
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- İŞLEM SİLME ONAY MODALI --- */}
      {isDeleteModalOpen && selectedTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setIsDeleteModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-red-50 to-red-100">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-red-500 flex items-center justify-center text-white">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-red-800">İşlem Silme Onayı</h3>
                  <p className="text-xs text-gray-600 mt-0.5">Bu işlem geri alınamaz!</p>
                </div>
              </div>
              <button onClick={() => setIsDeleteModalOpen(false)} className="p-2 hover:bg-white/50 rounded-lg transition"><X size={20} className="text-gray-600" /></button>
            </div>
            
            <div className="p-6">
              <div className="bg-gray-50 p-4 rounded-xl mb-6 border border-gray-200">
                <p className="text-sm text-gray-600 mb-2">Silmek istediğiniz işlem:</p>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-900">{selectedTransaction.desc}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${selectedTransaction.type === 'Gelir' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {selectedTransaction.category}
                      </span>
                      <span className="ml-2">{selectedTransaction.date}</span>
                    </p>
                  </div>
                  <p className={`text-lg font-bold ${selectedTransaction.type === 'Gelir' ? 'text-green-600' : 'text-red-600'}`}>
                    {selectedTransaction.type === 'Gelir' ? '+' : '-'}₺{selectedTransaction.amount.toLocaleString()}
                  </p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-6">Bu finansal işlemi sistemden kalıcı olarak silmek istediğinizden emin misiniz?</p>
              <div className="flex gap-3">
                <button onClick={() => setIsDeleteModalOpen(false)} className="flex-1 py-2.5 border border-gray-300 rounded-lg font-bold text-gray-700 hover:bg-gray-50 transition">
                  İptal
                </button>
                <button onClick={confirmDeleteTransaction} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold transition">
                  Sil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}