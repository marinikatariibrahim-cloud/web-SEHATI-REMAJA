import { useEffect, useState } from 'react';
import { AdminPanelView } from './components/AdminPanelView';
import { ArchitectureGuideView } from './components/ArchitectureGuideView';
import { ComprehensiveScreeningView } from './components/ComprehensiveScreeningView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { QuickScreeningView } from './components/QuickScreeningView';
import { RuangCurhatView } from './components/RuangCurhatView';
import { TriageResultView } from './components/TriageResultView';
import type { AppRoute, ScreeningResult } from './types';
import { recordScreeningStat } from './utils/api';
import { loadHistory, saveScreeningResult } from './utils/storage';

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'cepat') return 'quick';
    if (params.get('mode') === 'lengkap') return 'comprehensive';
    if (params.get('mode') === 'curhat') return 'curhat';
    if (params.get('mode') === 'admin') return 'admin';
    return 'home';
  });

  const [history, setHistory] = useState<ScreeningResult[]>(() => loadHistory());
  const [activeResult, setActiveResult] = useState<ScreeningResult | null>(() => loadHistory()[0] ?? null);
  // Admin Bearer token kept strictly in JS memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [route]);

  const handleCompleteScreening = (result: ScreeningResult) => {
    const updated = saveScreeningResult(result);
    setHistory(updated);
    setActiveResult(result);
    void recordScreeningStat(result);
    setRoute('result');
  };

  const handleViewResult = (result: ScreeningResult) => {
    setActiveResult(result);
    setRoute('result');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FAF8] text-[#1C2A25]">
      <Header
        activeRoute={route}
        onNavigate={setRoute}
        isAdminAuthenticated={Boolean(adminToken)}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 pt-6 md:pt-10 pb-24 md:pb-14">
        {route === 'home' && (
          <HomeView
            history={history}
            onNavigate={setRoute}
            onViewResult={handleViewResult}
          />
        )}

        {route === 'quick' && (
          <QuickScreeningView
            onComplete={handleCompleteScreening}
            onBackHome={() => setRoute('home')}
          />
        )}

        {route === 'comprehensive' && (
          <ComprehensiveScreeningView
            onComplete={handleCompleteScreening}
            onBackHome={() => setRoute('home')}
          />
        )}

        {route === 'result' && activeResult && (
          <TriageResultView
            result={activeResult}
            onRetake={() =>
              setRoute(activeResult.type === 'cepat' ? 'quick' : 'comprehensive')
            }
            onOpenCurhat={() => setRoute('curhat')}
            onBackHome={() => setRoute('home')}
          />
        )}

        {route === 'curhat' && <RuangCurhatView latestResult={activeResult} />}

        {route === 'guide' && <ArchitectureGuideView onNavigate={setRoute} />}

        {route === 'admin' && (
          <AdminPanelView token={adminToken} onAuthChange={setAdminToken} />
        )}
      </main>

      <footer className="hidden md:block border-t border-[#DCE6E0] bg-white/60 no-print">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4 text-xs text-[#556A61]">
          <span>
            Sehati Remaja — Ruang skrining kesehatan &amp; konseling ramah remaja putri &amp; putra.
          </span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setRoute('guide')}
              className="hover:text-[#1C2A25] transition-colors cursor-pointer"
            >
              Sitemap &amp; Skor
            </button>
            <button
              type="button"
              onClick={() => setRoute('admin')}
              className="text-[#3B6B5C] hover:text-[#1C2A25] font-semibold transition-colors cursor-pointer"
            >
              Dasbor Pemilik Web
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
