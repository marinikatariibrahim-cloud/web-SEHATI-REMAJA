import {
  ClipboardList,
  Compass,
  HeartHandshake,
  Home,
  Lock,
  Timer,
} from 'lucide-react';
import type { AppRoute } from '../types';

interface HeaderProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  isAdminAuthenticated?: boolean;
}

const NAV_ITEMS: { route: AppRoute; label: string; mobileLabel: string; icon: typeof Home }[] = [
  { route: 'home', label: 'Beranda', mobileLabel: 'Beranda', icon: Home },
  { route: 'quick', label: 'Cek 3 Menit', mobileLabel: '3 Menit', icon: Timer },
  { route: 'comprehensive', label: 'Skrining Lengkap', mobileLabel: 'Lengkap', icon: ClipboardList },
  { route: 'curhat', label: 'Ruang Curhat', mobileLabel: 'Curhat', icon: HeartHandshake },
  { route: 'guide', label: 'Peta & Skor', mobileLabel: 'Panduan', icon: Compass },
];

export function Header({ activeRoute, onNavigate, isAdminAuthenticated }: HeaderProps) {
  const effectiveRoute = activeRoute === 'result' ? 'quick' : activeRoute;

  return (
    <>
      <header className="sticky top-0 z-30 h-[56px] md:h-[68px] bg-[#FFFFFF]/92 backdrop-blur-md border-b border-[#DCE6E0]">
        <div className="max-w-6xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-xl md:text-[22px] font-bold tracking-tight text-[#1C2A25] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6B5C] rounded"
          >
            Sehati Remaja
          </button>

          {/* Zone 2: Clean single-line text links (desktop) */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#465A52]"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = effectiveRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b ${
                    isActive
                      ? 'text-[#1C2A25] border-[#3B6B5C] font-semibold'
                      : 'border-transparent hover:text-[#1C2A25] hover:border-[#B9CBC2]'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6B5C] rounded-sm`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Owner / Admin Panel access button (no emergency hotline) */}
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`min-h-[40px] md:min-h-[42px] px-3.5 md:px-4 py-2 rounded-xl text-xs md:text-sm font-semibold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#3B6B5C] ${
              activeRoute === 'admin' || isAdminAuthenticated
                ? 'bg-[#3B6B5C] text-white hover:bg-[#2F574A]'
                : 'border border-[#C9D8D0] bg-[#FAF6EE] text-[#354640] hover:bg-[#F1EAD9]'
            }`}
            aria-label="Buka Dasbor Pemilik Web"
          >
            <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>{isAdminAuthenticated ? 'Dasbor Admin' : 'Admin'}</span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation (56px height) */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#DCE6E0] pb-safe"
      >
        <div className="grid grid-cols-5 h-[56px]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = effectiveRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B6B5C] ${
                  isActive ? 'text-[#2F574A]' : 'text-[#5A6D65]'
                }`}
              >
                <Icon className="w-[20px] h-[20px]" strokeWidth={isActive ? 2.2 : 1.75} />
                <span
                  className={`text-[10px] mt-1 tracking-tight whitespace-nowrap ${
                    isActive ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
