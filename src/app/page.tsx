"use client";

import React from 'react';
import Link from 'next/link';
import { 
  ArrowRight, 
  Layers, 
  ShieldCheck, 
  Zap, 
  BarChart3, 
  Globe, 
  ChevronRight,
  Database
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* --- NAVBAR --- */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg text-white">
              <Layers size={24} strokeWidth={2.5} />
            </div>
            <span className="text-2xl font-black text-slate-900 tracking-tighter italic">HEPTALINK</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <a href="#features" className="hover:text-indigo-600 transition">Özellikler</a>
            <a href="#solutions" className="hover:text-indigo-600 transition">Çözümler</a>
            <a href="#about" className="hover:text-indigo-600 transition">Hakkımızda</a>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-bold text-slate-700 hover:text-indigo-600 transition px-4 py-2">
              Giriş Yap
            </Link>
            <Link href="/register" className="bg-slate-900 text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-indigo-600 transition shadow-lg shadow-slate-200 active:scale-95">
              Ücretsiz Dene
            </Link>
          </div>
        </div>
      </nav>

      {/* --- HERO SECTION --- */}
      <header className="pt-40 pb-24 px-6 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 opacity-30 pointer-events-none">
          <div className="absolute top-20 left-1/4 w-72 h-72 bg-indigo-400 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-teal-300 rounded-full blur-[150px]" />
        </div>

        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-indigo-50 border border-indigo-100 text-indigo-700 px-4 py-1.5 rounded-full text-xs font-bold mb-8 animate-bounce">
            <Zap size={14} fill="currentColor" /> Yeni Nesil ERP & CRM Çözümü
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-slate-900 leading-[1.1] tracking-tight mb-8">
            İşletmenizi <span className="text-indigo-600">Tek Bir Kanaldan</span> Yönetin.
          </h1>
          <p className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto mb-10 leading-relaxed font-medium">
            Heptalink; personel, stok, satış ve finans süreçlerinizi modüler mimariyle birbirine bağlayan, ölçeklenebilir bir ekosistemdir.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register" className="w-full sm:w-auto bg-indigo-600 text-white px-10 py-5 rounded-2xl text-lg font-bold hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 flex items-center justify-center gap-2 group">
              Hemen Başlayın <ArrowRight className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="/demo" className="w-full sm:w-auto bg-white border border-slate-200 text-slate-700 px-10 py-5 rounded-2xl text-lg font-bold hover:bg-slate-50 transition-all flex items-center justify-center gap-2">
              Demo Talep Et
            </Link>
          </div>
        </div>
      </header>

      {/* --- FEATURE CARDS --- */}
      <section id="features" className="py-24 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-3">Neden Heptalink?</h2>
            <p className="text-3xl md:text-4xl font-black text-slate-900">Karmaşıklığı Basitliğe Dönüştürün</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-10 rounded-[32px] bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-all hover:shadow-2xl hover:shadow-indigo-50/50 group">
              <div className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-indigo-100 group-hover:-rotate-6 transition-transform">
                <ShieldCheck size={28} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-4">Güvenli Altyapı</h3>
              <p className="text-slate-500 leading-relaxed italic text-sm">Verileriniz banka düzeyinde şifreleme ile korunur. Yetkilendirme sistemiyle tam kontrol sizde.</p>
            </div>

            <div className="p-10 rounded-[32px] bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-all hover:shadow-2xl hover:shadow-indigo-50/50 group">
              <div className="w-14 h-14 bg-teal-500 text-white rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-teal-100 group-hover:-rotate-6 transition-transform">
                <BarChart3 size={28} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-4">Gerçek Zamanlı Analiz</h3>
              <p className="text-slate-500 leading-relaxed italic text-sm">Satış, stok ve personel verilerini canlı takip edin. Karar verme süreçlerinizi hızlandırın.</p>
            </div>

            <div className="p-10 rounded-[32px] bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-all hover:shadow-2xl hover:shadow-indigo-50/50 group">
              <div className="w-14 h-14 bg-indigo-900 text-white rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-slate-200 group-hover:-rotate-6 transition-transform">
                <Database size={28} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-4">Modüler Bağlantı</h3>
              <p className="text-slate-500 leading-relaxed italic text-sm">&quot;Hepta&quot; yapısı sayesinde farklı birimler tek veri tabanında kusursuz bir uyumla çalışır.</p>
            </div>
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="py-20 px-6 bg-slate-900 text-white overflow-hidden relative">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-10 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Layers size={24} className="text-indigo-400" />
              <span className="text-xl font-black italic tracking-tighter">HEPTALINK</span>
            </div>
            <p className="text-slate-400 text-sm max-w-xs leading-relaxed font-medium text-center md:text-left">
              Geleceğin işletme yönetim sistemi. Şimdi işletmenizi bir üst seviyeye taşıma zamanı.
            </p>
          </div>
          
          <div className="flex flex-wrap justify-center gap-8 text-sm font-semibold text-slate-400">
            <a href="#" className="hover:text-white transition">Gizlilik Politikası</a>
            <a href="#" className="hover:text-white transition">Kullanım Şartları</a>
            <a href="#" className="hover:text-white transition">Destek</a>
            <a href="#" className="hover:text-white transition">Kariyer</a>
          </div>

          <div className="flex items-center gap-4">
             <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-indigo-600 transition cursor-pointer">
                <Globe size={18} />
             </div>
             <span className="text-xs font-bold text-slate-500 tracking-widest">© 2025 HEPTALINK INC.</span>
          </div>
        </div>
        <div className="absolute bottom-0 right-0 opacity-5 translate-y-1/2 translate-x-1/4 select-none">
            <h1 className="text-[20vw] font-black italic">HEPTA</h1>
        </div>
      </footer>

    </div>
  );
}