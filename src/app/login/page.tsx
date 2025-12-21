"use client";
import React, { useState } from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { getDashboardPathByRole } from "@/lib/auth";

// Beyaz logonuz olduğu için aşağıda ona özel bir kutu tasarladım.
const LOGO_PATH = "/images/logo-white.png"; 

const API_URL = process.env.NEXT_PUBLIC_AUTH_API_URL || "http://localhost:5006";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo =
    searchParams.get("returnTo") ||
    searchParams.get("next") ||
    "/admin/dashboard";

  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      if (!res.ok) {
        if (res.status === 401) {
          setError("E-posta veya şifre hatalı.");
        } else if (res.status === 422) {
          setError("Lütfen geçerli bir e-posta ve şifre giriniz.");
        } else {
          setError("Giriş yapılırken bir hata oluştu.");
        }
        setIsLoading(false);
        return;
      }

      const data = await res.json();
      if (!data.access_token) {
        setError("Sunucudan geçersiz yanıt alındı.");
        setIsLoading(false);
        return;
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("token", data.access_token);
        localStorage.setItem("admin_token", data.access_token);
        localStorage.setItem("access_token", data.access_token);
        localStorage.setItem("admin_user", JSON.stringify(data.user));
        
        const fallback = getDashboardPathByRole(data.user?.role);
        router.replace(returnTo || fallback);
      }
      
      router.replace(returnTo);
    } catch (err) {
      console.error("Login error:", err);
      setError("Sunucuya bağlanırken bir hata oluştu.");
      setIsLoading(false);
    }
  };

  return (
    // ZEMİN: Koyu renk yerine çok açık gri (Slate-50)
    <div className="min-h-screen flex items-center justify-center bg-slate-50 relative overflow-hidden font-sans selection:bg-cyan-500/20 selection:text-cyan-700">
      
      {/* --- Arkaplan Efektleri (Light Mode Uyumlu) --- */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* Grid Pattern - Çok silik gri */}
        <div 
          className="absolute inset-0 opacity-[0.4]" 
          style={{ 
            backgroundImage: `linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px)`, 
            backgroundSize: '40px 40px' 
          }} 
        />
        
        {/* Arkada Yüzen Renkli Bloblar - Daha pastel tonlar */}
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-cyan-400/10 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '8s' }}></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-400/10 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '10s' }}></div>
      </div>

      <div className="w-full max-w-[420px] p-6 relative z-10">
        
        {/* --- KART TASARIMI --- */}
        {/* Beyaz zemin, ince border, yumuşak gölge */}
        <div className="bg-white/80 backdrop-blur-xl border border-white/60 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] ring-1 ring-slate-900/5 overflow-hidden">
          
          {/* Üst Dekor Çizgisi (Opsiyonel, ince bir dokunuş) */}
          <div className="h-1 w-full bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-30"></div>

          <div className="p-8 pt-10">
            
            {/* --- LOGO ALANI --- */}
            <div className="flex flex-col items-center justify-center mb-8">
              <div className="relative group">
                {/* Logo Arkası Hafif Gölge */}
                <div className="absolute -inset-2 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-3xl blur-lg opacity-20 group-hover:opacity-30 transition duration-500"></div>
                
                {/* LOGO KUTUSU (iOS App Icon Tarzı) */}
                {/* Logo beyaz olduğu için burada Gradient zemin kullandık. */}
                <div className="relative flex items-center justify-center w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl shadow-lg shadow-blue-500/20 p-3 transform group-hover:scale-105 transition-transform duration-500">
                  <Image
                    src={LOGO_PATH}
                    alt="Heptalink Logo"
                    width={80} 
                    height={80}
                    className="object-contain w-full h-full drop-shadow-md"
                    priority 
                  />
                </div>
              </div>
              
              <div className="mt-6 text-center">
                {/* Başlık Rengi: Koyu Slate */}
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Heptalink<span className="text-cyan-600">.</span></h1>
                <p className="text-slate-500 text-sm mt-1 font-medium">Kurumsal Yönetim Paneli</p>
              </div>
            </div>

            {/* Hata Mesajı */}
            {error && (
              <div className="mb-6 bg-red-50 border border-red-100 rounded-xl p-3 flex items-start gap-3 text-red-600 text-sm animate-in slide-in-from-top-2">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              
              {/* Email Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 ml-1 uppercase tracking-wider">E-posta</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-slate-400 group-focus-within:text-cyan-600 transition-colors duration-300" />
                  </div>
                  <input
                    type="email"
                    required
                    className="w-full bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 rounded-xl py-3.5 pl-11 pr-4 
                    focus:outline-none focus:bg-white focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 
                    transition-all duration-300 hover:border-slate-300"
                    placeholder="ornek@heptapus.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center ml-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Şifre</label>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-cyan-600 transition-colors duration-300" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    className="w-full bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 rounded-xl py-3.5 pl-11 pr-12 
                    focus:outline-none focus:bg-white focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 
                    transition-all duration-300 hover:border-slate-300"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Options */}
              <div className="flex items-center justify-between text-sm pt-1">
                <label className="flex items-center gap-2 cursor-pointer group select-none">
                  {/* Checkbox Kutusu */}
                  <div className="relative flex items-center justify-center w-5 h-5 border border-slate-300 rounded bg-white group-hover:border-cyan-500 transition-colors">
                    <input type="checkbox" className="peer sr-only" />
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 opacity-0 peer-checked:opacity-100 transition-all scale-50 peer-checked:scale-100" />
                    {/* Checkbox Seçili Kenarlığı */}
                    <div className="absolute inset-0 rounded border border-cyan-500 opacity-0 peer-checked:opacity-100 transition-opacity"></div>
                  </div>
                  <span className="text-slate-500 group-hover:text-slate-700 transition-colors font-medium">Beni hatırla</span>
                </label>
                <a href="#" className="text-cyan-600 hover:text-cyan-700 transition-colors font-semibold text-xs">
                  Şifremi unuttum?
                </a>
              </div>

              {/* Submit Button */}
              {/* Buton aynı kalabilir, gradient beyaz üstünde de güzel durur */}
              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 p-[1px] focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-white disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-cyan-500/20 transition-shadow hover:shadow-cyan-500/40"
              >
                <div className="relative w-full bg-gradient-to-r from-cyan-600 to-blue-600 px-4 py-3.5 rounded-[10px] transition-all group-hover:brightness-105 flex items-center justify-center gap-2">
                    {/* Shine Effect */}
                    <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent z-10"></div>
                    
                    {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                        <>
                        <span className="font-bold text-white tracking-wide">Giriş Yap</span>
                        <ArrowRight size={18} className="text-white group-hover:translate-x-1 transition-transform" />
                        </>
                    )}
                </div>
              </button>
            </form>
          </div>

          {/* Footer - Light Mode */}
          <div className="bg-slate-50/50 p-4 text-center border-t border-slate-100 backdrop-blur-md">
            <p className="text-slate-500 text-xs">
              Hesabınız yok mu?{" "}
              <a href="#" className="text-cyan-600 hover:text-cyan-700 font-semibold transition-colors">
                Yönetici ile iletişime geçin
              </a>
            </p>
          </div>
        </div>

        {/* En Alt Copyright - Light */}
        <div className="text-center mt-8 opacity-60 hover:opacity-100 transition-opacity duration-500">
            <p className="text-[10px] text-slate-400 uppercase tracking-[0.2em] font-medium">
                Heptalink by Heptapus Group &copy; 2025
            </p>
        </div>
      </div>
    </div>
  );
}