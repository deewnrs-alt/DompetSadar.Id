import React from 'react';
import { DompetMascot } from './DompetMascot';

export const HeroSceneIllustration: React.FC = () => {
  return (
    <div className="relative w-full max-w-lg mx-auto aspect-[4/3] rounded-[2rem] bg-gradient-to-br from-[#FFF7E8] via-[#F4EEFC] to-[#EBF5FE] border border-[#E5DFF2] p-6 shadow-sm overflow-hidden flex items-center justify-center">
      {/* Decorative soft pastel shapes */}
      <div className="absolute -top-10 -left-10 w-36 h-36 rounded-full bg-[#D8C8F4]/40" />
      <div className="absolute -bottom-12 -right-8 w-44 h-44 rounded-full bg-[#A8DCC5]/35" />
      <div className="absolute top-6 right-10 w-14 h-14 rounded-2xl rotate-12 bg-[#F6D77A]/40" />

      {/* Mini Kalender card */}
      <div className="absolute top-5 left-5 bg-white/95 rounded-2xl border border-[#DCE8F5] px-3.5 py-2.5 shadow-sm animate-dompet-float">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-[#9BCBF3]/35 flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1E5C8A" strokeWidth="2.2">
              <rect x="3" y="4" width="18" height="18" rx="4" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#777384] leading-none">Siklus Masuk</p>
            <p className="text-xs font-extrabold text-[#302B3A] tabular-nums mt-0.5">30 Hari Lagi</p>
          </div>
        </div>
      </div>

      {/* Mini Buku Kuliah + Kalkulator card */}
      <div
        className="absolute bottom-5 left-6 bg-white/95 rounded-2xl border border-[#D4EFE2] px-3.5 py-2.5 shadow-sm animate-dompet-float"
        style={{ animationDelay: '0.6s' }}
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-[#A8DCC5]/45 flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1C6B4B" strokeWidth="2.2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#777384] leading-none">Safe-to-Spend</p>
            <p className="text-xs font-extrabold text-[#1C6B4B] tabular-nums mt-0.5">Rp500.000</p>
          </div>
        </div>
      </div>

      {/* Mini Grafik & Kalkulator card */}
      <div
        className="absolute bottom-6 right-5 bg-white/95 rounded-2xl border border-[#F5E5B8] px-3.5 py-2.5 shadow-sm animate-dompet-float"
        style={{ animationDelay: '1.1s' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex items-end gap-1 h-7">
            <span className="w-2 h-3 rounded-sm bg-[#9BCBF3]" />
            <span className="w-2 h-5 rounded-sm bg-[#B9A2E8]" />
            <span className="w-2 h-7 rounded-sm bg-[#A8DCC5]" />
            <span className="w-2 h-4 rounded-sm bg-[#F6D77A]" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#777384] leading-none">Cek Check-Out</p>
            <p className="text-xs font-extrabold text-[#302B3A] mt-0.5">Simulasi Aman</p>
          </div>
        </div>
      </div>

      {/* Center Mascot */}
      <div className="relative z-10 animate-dompet-float" style={{ animationDelay: '0.2s' }}>
        <DompetMascot mood="waving" size={200} showCoins />
      </div>
    </div>
  );
};

export const FeatureSpotIllustration: React.FC<{
  variant: 'cycle' | 'allocation' | 'runway' | 'simulator' | 'ai' | 'recap' | 'profile';
  size?: number;
}> = ({ variant, size = 76 }) => {
  switch (variant) {
    case 'cycle':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <rect x="10" y="16" width="60" height="52" rx="14" fill="#EBF5FE" stroke="#302B3A" strokeWidth="2.5" />
          <path d="M10 30H70" stroke="#302B3A" strokeWidth="2.5" />
          <rect x="22" y="10" width="6" height="12" rx="3" fill="#9BCBF3" stroke="#302B3A" strokeWidth="2" />
          <rect x="52" y="10" width="6" height="12" rx="3" fill="#9BCBF3" stroke="#302B3A" strokeWidth="2" />
          <rect x="20" y="38" width="14" height="10" rx="3" fill="#9BCBF3" />
          <rect x="38" y="38" width="22" height="10" rx="3" fill="#D8C8F4" />
          <circle cx="56" cy="57" r="11" fill="#F6D77A" stroke="#302B3A" strokeWidth="2.2" />
          <path d="M56 52V62M51 57H61" stroke="#302B3A" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'allocation':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <circle cx="40" cy="40" r="26" fill="#E9F8F1" stroke="#302B3A" strokeWidth="2.5" />
          <path d="M40 14A26 26 0 0 1 66 40H40V14Z" fill="#A8DCC5" stroke="#302B3A" strokeWidth="2.2" />
          <path d="M40 40H66A26 26 0 0 1 25 61L40 40Z" fill="#F6D77A" stroke="#302B3A" strokeWidth="2.2" />
          <path d="M40 40L25 61A26 26 0 0 1 40 14V40Z" fill="#B9A2E8" stroke="#302B3A" strokeWidth="2.2" />
          <circle cx="40" cy="40" r="10" fill="#FAF9F6" stroke="#302B3A" strokeWidth="2.2" />
        </svg>
      );
    case 'runway':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <rect x="12" y="24" width="50" height="32" rx="10" fill="#F4EEFC" stroke="#302B3A" strokeWidth="2.5" />
          <rect x="62" y="33" width="6" height="14" rx="3" fill="#B9A2E8" stroke="#302B3A" strokeWidth="2.2" />
          <rect x="18" y="30" width="12" height="20" rx="4" fill="#A8DCC5" />
          <rect x="33" y="30" width="12" height="20" rx="4" fill="#9BCBF3" />
          <rect x="48" y="30" width="8" height="20" rx="4" fill="#F6D77A" />
          <circle cx="22" cy="17" r="7" fill="#F6D77A" stroke="#302B3A" strokeWidth="2" />
          <path d="M22 14V17.5L24.5 19" stroke="#302B3A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'simulator':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <rect x="12" y="18" width="56" height="36" rx="8" fill="#FFF0E8" stroke="#302B3A" strokeWidth="2.5" />
          <path d="M8 58H72" stroke="#302B3A" strokeWidth="3" strokeLinecap="round" />
          <rect x="20" y="26" width="18" height="20" rx="4" fill="#F5B99F" stroke="#302B3A" strokeWidth="2" />
          <rect x="42" y="26" width="18" height="8" rx="3" fill="#A8DCC5" />
          <rect x="42" y="38" width="18" height="8" rx="3" fill="#ED9D9D" />
        </svg>
      );
    case 'ai':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <path
            d="M14 24C14 17.3726 19.3726 12 26 12H54C60.6274 12 66 17.3726 66 24V44C66 50.6274 60.6274 56 54 56H34L20 66V56C16.6863 56 14 53.3137 14 50V24Z"
            fill="#F4EEFC"
            stroke="#302B3A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="30" cy="34" r="4" fill="#B9A2E8" />
          <circle cx="40" cy="34" r="4" fill="#A8DCC5" />
          <circle cx="50" cy="34" r="4" fill="#F6D77A" />
          <path d="M58 14L60 19L65 20L61 23L62 28L58 25L54 28L55 23L51 20L56 19L58 14Z" fill="#F6D77A" stroke="#302B3A" strokeWidth="1.6" />
        </svg>
      );
    case 'recap':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <rect x="14" y="14" width="52" height="52" rx="14" fill="#FEF8E2" stroke="#302B3A" strokeWidth="2.5" />
          <rect x="23" y="40" width="8" height="16" rx="3" fill="#9BCBF3" stroke="#302B3A" strokeWidth="1.8" />
          <rect x="36" y="30" width="8" height="26" rx="3" fill="#B9A2E8" stroke="#302B3A" strokeWidth="1.8" />
          <rect x="49" y="23" width="8" height="33" rx="3" fill="#A8DCC5" stroke="#302B3A" strokeWidth="1.8" />
        </svg>
      );
    case 'profile':
      return (
        <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
          <rect x="14" y="16" width="52" height="48" rx="12" fill="#FFF7E8" stroke="#302B3A" strokeWidth="2.5" />
          <circle cx="32" cy="36" r="8" fill="#D8C8F4" stroke="#302B3A" strokeWidth="2" />
          <path d="M22 54C22 48 26 45 32 45C38 45 42 48 42 54" stroke="#302B3A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M46 32H58M46 40H58M46 48H54" stroke="#302B3A" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
};
