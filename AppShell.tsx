import React from 'react';
import {
  BatteryCharging,
  Bot,
  CalendarDays,
  Calculator,
  Home,
  LogOut,
  RotateCcw,
  Sparkles,
  UserCircle2,
  Wallet,
} from 'lucide-react';
import { DompetMascot } from './DompetMascot';
import { formatDateID, todayISO } from '../utils/formatters';

export type AppNavTab = 'beranda' | 'perencanaan' | 'runway' | 'simulasi' | 'insight' | 'profil';

interface AppShellProps {
  activeTab: AppNavTab;
  onSelectTab: (tab: AppNavTab) => void;
  displayName: string;
  isDemoMode: boolean;
  reducedMotion: boolean;
  onResetDemo: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeBg: string;
  activeText: string;
}> = [
  {
    id: 'beranda',
    label: 'Beranda',
    icon: Home,
    activeBg: 'bg-[#F4EEFC]',
    activeText: 'text-[#5C4591]',
  },
  {
    id: 'perencanaan',
    label: 'Perencanaan',
    icon: CalendarDays,
    activeBg: 'bg-[#EBF5FE]',
    activeText: 'text-[#1E5C8A]',
  },
  {
    id: 'runway',
    label: 'Fund Runway',
    icon: BatteryCharging,
    activeBg: 'bg-[#E9F8F1]',
    activeText: 'text-[#1C6B4B]',
  },
  {
    id: 'simulasi',
    label: 'Simulasi',
    icon: Calculator,
    activeBg: 'bg-[#FFF0E8]',
    activeText: 'text-[#8B3E22]',
  },
  {
    id: 'insight',
    label: 'Insight',
    icon: Bot,
    activeBg: 'bg-[#FEF8E2]',
    activeText: 'text-[#7A5B0C]',
  },
  {
    id: 'profil',
    label: 'Profil',
    icon: UserCircle2,
    activeBg: 'bg-[#F4EEFC]',
    activeText: 'text-[#5C4591]',
  },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  displayName,
  isDemoMode,
  reducedMotion,
  onResetDemo,
  onLogout,
  children,
}) => {
  const todayFormatted = formatDateID(todayISO(), true);

  return (
    <div className={`min-h-screen bg-[#FAF9F6] text-[#302B3A] ${reducedMotion ? 'reduce-motion' : ''}`}>
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-[272px] lg:shrink-0 lg:flex-col lg:justify-between bg-white border-r border-[#EAE4F3] p-5 sticky top-0 h-screen overflow-y-auto">
          <div className="space-y-6">
            {/* Decorative Mascot & Brand Header */}
            <div className="relative rounded-3xl bg-gradient-to-br from-[#F4EEFC] via-[#FFF7E8] to-[#EBF5FE] border border-[#E5DFF2] p-4 overflow-hidden">
              <div className="absolute -right-3 -top-3 w-14 h-14 rounded-full bg-[#F6D77A]/35" />
              <div className="flex items-center gap-3 relative z-10">
                <DompetMascot mood="happy" size={50} showCoins={false} />
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold text-[#302B3A] leading-tight">
                    DompetSadar
                  </p>
                  <p className="text-xs font-bold text-[#5C4591] truncate">{displayName}</p>
                </div>
              </div>
              {/* Mini Calendar + Book/Coin Accent */}
              <div className="mt-3 pt-2.5 border-t border-[#E5DFF2]/80 flex items-center justify-between text-[11px] font-bold text-[#5A5568]">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5 text-[#1E5C8A]" />
                  {todayFormatted}
                </span>
                <span className="inline-flex items-center gap-1 text-[#7A5B0C]">
                  <Sparkles className="w-3.5 h-3.5 text-[#F6D77A]" />
                  Siklus Aktif
                </span>
              </div>
            </div>

            {/* Menu List */}
            <nav aria-label="Menu utama" className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-extrabold transition-all ${
                      active
                        ? `${item.activeBg} ${item.activeText} shadow-xs`
                        : 'text-[#5A5568] hover:bg-[#FAF9F6] hover:text-[#302B3A]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom sidebar info + Logout */}
          <div className="space-y-3 pt-4 border-t border-[#EDE8F5]">
            <div className="rounded-2xl bg-[#FFF7E8] border border-[#F4E3BC] p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F6D77A]/60 flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4 text-[#7A5B0C]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#302B3A] truncate">
                  {isDemoMode ? 'Mode Demo Sasa' : 'Akun Tersinkron'}
                </p>
                <p className="text-[11px] text-[#777384] truncate">
                  {isDemoMode ? 'Terpisah dari akun asli' : 'Cloud Firestore aktif'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-[#E5DFF2] hover:bg-[#FDECEC] hover:border-[#ED9D9D] text-xs font-extrabold text-[#5A5568] hover:text-[#8F2929] transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>{isDemoMode ? 'Keluar Mode Demo' : 'Logout'}</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-8">
          {/* Mobile Compact Header */}
          <header className="lg:hidden sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#EAE4F3] px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <DompetMascot mood="happy" size={34} showCoins={false} />
              <div className="min-w-0">
                <p className="font-display font-bold text-base text-[#302B3A] leading-none">
                  DompetSadar
                </p>
                <p className="text-[11px] font-bold text-[#777384] truncate mt-0.5">{displayName}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-full bg-white border border-[#E5DFF2] text-xs font-bold text-[#5A5568] whitespace-nowrap"
            >
              {isDemoMode ? 'Keluar Demo' : 'Logout'}
            </button>
          </header>

          {/* Demo Mode Notice Banner */}
          {isDemoMode && (
            <div className="bg-[#FEF8E2] border-b border-[#F5E4AE] px-4 sm:px-6 py-2.5">
              <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-2 font-bold text-[#7A5B0C]">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    Mode Demonstrasi Aktif — Menggunakan data simulasi <strong>Sasa Pratama</strong> (terpisah dari akun pribadi).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E8D28C] hover:bg-[#FFF7E8] text-xs font-extrabold text-[#7A5B0C] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Data Demo</span>
                </button>
              </div>
            </div>
          )}

          {/* Main Page Body */}
          <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#EAE4F3] px-1.5 py-1.5"
      >
        <div className="grid grid-cols-6 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl min-h-[46px] transition-colors ${
                  active ? `${item.activeBg} ${item.activeText}` : 'text-[#777384]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] font-extrabold mt-0.5 truncate max-w-full">
                  {item.label === 'Fund Runway' ? 'Runway' : item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
