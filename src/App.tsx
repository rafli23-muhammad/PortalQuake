import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  FileText,
  Gauge,
  GitCompare,
  Globe2,
  Menu,
  Pause,
  Play,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Waves,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  INDONESIAN_CITIES,
  PORTAL_SECTIONS,
  RISK_CATEGORIES,
  RiskCategoryId,
  SITE_CLASSES,
  SiteClass,
  STRUCTURAL_SYSTEMS,
  StructuralSystemId,
} from './data/seismicIndonesia';
import { analyzeQuakePortal, QuakePortalInput } from './engine/seismicFrameEngine';
import { QuakePortalCanvas } from './components/QuakePortalCanvas';
import { SeismicChartsPanel } from './components/SeismicChartsPanel';
import { CityCompareView } from './components/CityCompareView';
import { QuakeReportView } from './components/QuakeReportView';
import { SeismicValidationView } from './components/SeismicValidationView';
import { MitigationView } from './components/MitigationView';
import { QuakeScenarioView, SavedQuakeScenario } from './components/QuakeScenarioView';

type TabId = 'simulator' | 'cities' | 'mitigasi' | 'validasi' | 'skenario' | 'report';

const QUAKE_SCENARIO_KEY = 'portalquake_scenarios_v1';

const INITIAL_INPUT: QuakePortalInput = {
  numBays: 1,
  numStories: 1,
  spanL: 6.0,
  heightH: 4.0,
  supportType: 'fixed',
  beamSectionId: 'WF-300',
  colSectionId: 'HB-300',
  deadLoad: 12.0,
  liveLoad: 5.0,
  cityId: 'yogyakarta',
  siteClass: 'SD',
  systemId: 'SRPMK',
  riskCategory: 'II',
  dampingRatioPct: 5,
  quakeScale: 1.0,
};

interface QuakePreset {
  id: string;
  label: string;
  patch: Partial<QuakePortalInput>;
}

const QUAKE_PRESETS: QuakePreset[] = [
  {
    id: 'jogja-std',
    label: 'Jogja • 2 Kolom 1 Balok',
    patch: { ...INITIAL_INPUT },
  },
  {
    id: 'padang-se',
    label: 'Padang Megathrust (Tanah SE)',
    patch: {
      numBays: 1,
      numStories: 2,
      spanL: 6.0,
      heightH: 4.0,
      cityId: 'padang',
      siteClass: 'SE',
      systemId: 'SRPMM',
      beamSectionId: 'WF-300',
      colSectionId: 'HB-300',
      dampingRatioPct: 5,
      quakeScale: 1.3,
    },
  },
  {
    id: 'jakarta-3lt',
    label: 'Jakarta • Portal 3 Lantai',
    patch: {
      numBays: 2,
      numStories: 3,
      spanL: 6.0,
      heightH: 3.6,
      cityId: 'jakarta',
      siteClass: 'SD',
      systemId: 'SRPMK',
      beamSectionId: 'WF-350',
      colSectionId: 'HB-350',
      dampingRatioPct: 5,
      quakeScale: 1.0,
    },
  },
  {
    id: 'palu-damper',
    label: 'Palu + Peredam Damper 15%',
    patch: {
      numBays: 1,
      numStories: 1,
      spanL: 7.0,
      heightH: 4.5,
      cityId: 'palu',
      siteClass: 'SE',
      systemId: 'SRPMK',
      dampingRatioPct: 15,
      quakeScale: 1.2,
    },
  },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('simulator');
  const [mobileNav, setMobileNav] = useState(false);

  const [input, setInput] = useState<QuakePortalInput>(INITIAL_INPUT);
  const [activePresetId, setActivePresetId] = useState<string>('jogja-std');
  const [selectedElementId, setSelectedElementId] = useState<number>(3);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [frameIdx, setFrameIdx] = useState<number>(48);
  const [toast, setToast] = useState<string | null>(null);

  const [savedScenarios, setSavedScenarios] = useState<SavedQuakeScenario[]>(() => {
    try {
      const raw = localStorage.getItem(QUAKE_SCENARIO_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    const seed1 = INITIAL_INPUT;
    const seed2: QuakePortalInput = {
      ...INITIAL_INPUT,
      cityId: 'padang',
      siteClass: 'SE',
      numStories: 2,
      systemId: 'SRPMM',
      quakeScale: 1.2,
    };
    const r1 = analyzeQuakePortal(seed1);
    const r2 = analyzeQuakePortal(seed2);
    return [
      {
        id: 'q-seed-1',
        name: 'Jogja SD • 2 Kolom 1 Balok',
        savedAt: 'Preset Awal',
        input: seed1,
        summary: {
          cityLabel: 'Yogyakarta (SD)',
          geometryLabel: '1B × 1Lt (6×4m)',
          kds: r1.seismic.kds,
          baseShearKn: r1.seismic.baseShearVKn,
          driftMm: r1.summary.maxRoofDriftMm,
          dcr: r1.summary.maxDcr,
          perf: r1.summary.performanceLevel,
          safe: r1.summary.overallSafe,
        },
      },
      {
        id: 'q-seed-2',
        name: 'Padang SE • 2 Lantai SRPMM',
        savedAt: 'Preset Awal',
        input: seed2,
        summary: {
          cityLabel: 'Padang (SE)',
          geometryLabel: '1B × 2Lt (6×4m)',
          kds: r2.seismic.kds,
          baseShearKn: r2.seismic.baseShearVKn,
          driftMm: r2.summary.maxRoofDriftMm,
          dcr: r2.summary.maxDcr,
          perf: r2.summary.performanceLevel,
          safe: r2.summary.overallSafe,
        },
      },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem(QUAKE_SCENARIO_KEY, JSON.stringify(savedScenarios));
    } catch {
      // ignore quota
    }
  }, [savedScenarios]);

  const result = useMemo(() => analyzeQuakePortal(input), [input]);

  const validSelectedId = useMemo(() => {
    if (result.members.some((m) => m.elementId === selectedElementId)) {
      return selectedElementId;
    }
    return result.members.find((m) => m.type === 'beam')?.elementId ?? 1;
  }, [result.members, selectedElementId]);

  const accTimeRef = useRef<number>(0);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying || activeTab !== 'simulator') {
      lastTsRef.current = null;
      return;
    }
    let rafId = 0;
    const totalFrames = result.timeHistory.length;

    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dtMs = Math.min(100, ts - lastTsRef.current);
      lastTsRef.current = ts;
      accTimeRef.current += dtMs * speed;

      const stepMs = 50;
      if (accTimeRef.current >= stepMs) {
        const advance = Math.floor(accTimeRef.current / stepMs);
        accTimeRef.current -= advance * stepMs;
        setFrameIdx((prev) => (prev + advance) % totalFrames);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed, activeTab, result.timeHistory.length]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2300);
  };

  const updateInput = <K extends keyof QuakePortalInput>(key: K, val: QuakePortalInput[K]) => {
    setActivePresetId('custom');
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const applyPreset = (p: QuakePreset) => {
    setInput((prev) => ({ ...prev, ...p.patch }));
    setActivePresetId(p.id);
    setFrameIdx(0);
    setIsPlaying(true);
    showToast(`Skenario "${p.label}" aktif — Simulasi gempa dimulai`);
  };

  const currentFrame = result.timeHistory[frameIdx] ?? result.timeHistory[0];

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'simulator', label: 'Simulator Gempa', icon: <Waves className="w-4 h-4" aria-hidden="true" /> },
    { id: 'cities', label: 'Studi 8 Kota RI', icon: <Globe2 className="w-4 h-4" aria-hidden="true" /> },
    { id: 'mitigasi', label: 'Mitigasi & Perkuatan', icon: <Wrench className="w-4 h-4" aria-hidden="true" /> },
    { id: 'validasi', label: 'Validasi & Rumus SNI', icon: <BookOpenCheck className="w-4 h-4" aria-hidden="true" /> },
    { id: 'skenario', label: 'Bandingkan Skenario', icon: <GitCompare className="w-4 h-4" aria-hidden="true" /> },
    { id: 'report', label: 'Laporan SNI 1726', icon: <FileText className="w-4 h-4" aria-hidden="true" /> },
  ];

  return (
    <div className="min-h-screen flex bg-[#F4F7FB] text-[#0F172A]">
      {/* Live Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 bg-[#0C4A6E] text-white border border-sky-400/40 px-4 py-2.5 rounded-xl shadow-xl text-xs font-medium flex items-center gap-2 pq-animate"
        >
          <Radio className="w-4 h-4 text-sky-300 animate-pulse shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Mobile Sidebar Backdrop */}
      {mobileNav && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={() => setMobileNav(false)}
        />
      )}

      {/* Clean Light Sidebar */}
      <aside
        aria-label="Navigasi PortalQuake"
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-60 shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          mobileNav ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="px-5 py-5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0284C7] to-[#0C4A6E] flex items-center justify-center shadow-sm">
                <Activity className="w-5 h-5 text-white stroke-[2.4]" aria-hidden="true" />
              </div>
              <div>
                <div className="font-mono text-sm font-extrabold tracking-wider text-[#0C4A6E] leading-tight">
                  PORTALQUAKE
                </div>
                <div className="text-[10px] font-mono font-semibold text-sky-600">
                  SEISMIC LAB • SNI 1726
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileNav(false)}
              aria-label="Tutup menu"
              className="lg:hidden p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNav(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#E0F2FE] text-[#0C4A6E] border border-sky-300/80 shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#0284C7]" />
                  )}
                  <span className={active ? 'text-[#0284C7]' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Light Telemetry Summary Card */}
        <div className="p-4 border-t border-slate-200 space-y-2.5 text-[11px] font-mono">
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-slate-500 uppercase font-bold">
              <span>Telemetry Aktif</span>
              <span className="text-emerald-600 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                LIVE
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Zona</span>
              <span className="text-slate-900 font-bold">
                {result.seismic.cityName} (KDS {result.seismic.kds})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Periode T₁</span>
              <span className="text-sky-700 font-bold">{result.seismic.T1} s</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Geser V</span>
              <span className="text-amber-700 font-bold">{result.seismic.baseShearVKn} kN</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Status</span>
              <span
                className={`font-bold ${
                  result.summary.overallSafe ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {result.summary.overallSafe ? '✓ AMAN' : '✗ BAHAYA'}
              </span>
            </div>
          </div>
          <div className="text-[10px] text-center text-slate-400">
            Newmark-Beta • DSM 2D Solver
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Crisp Light Top Bar */}
        <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 md:px-6 py-3">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNav(true)}
                aria-label="Buka menu navigasi"
                className="lg:hidden p-2 rounded-lg bg-slate-100 text-slate-700 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg md:text-xl font-extrabold text-[#0C4A6E] tracking-tight truncate">
                  {activeTab === 'simulator'
                    ? 'Simulator Gempa & Dinamika Portal 2D'
                    : activeTab === 'cities'
                      ? 'Studi Banding Zona Gempa Indonesia'
                      : activeTab === 'mitigasi'
                        ? 'Mitigasi & Perkuatan Seismik Portal'
                        : activeTab === 'validasi'
                          ? 'Validasi Solver & Langkah Hitung SNI 1726'
                          : activeTab === 'skenario'
                            ? 'Bandingkan Skenario Gempa'
                            : 'Laporan Evaluasi Seismik SNI 1726'}
                </h1>
                <p className="text-xs text-slate-600 truncate">
                  Portal {input.numBays === 1 && input.numStories === 1
                    ? '2 Kolom – 1 Balok'
                    : `${input.numBays} Bentang × ${input.numStories} Lantai`} • {result.seismic.cityName} (Tanah {input.siteClass}) • {input.systemId}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying((p) => !p);
                  if (activeTab !== 'simulator') setActiveTab('simulator');
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer ${
                  isPlaying
                    ? 'bg-amber-500 hover:bg-amber-600 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Jeda Simulasi
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Jalankan Gempa
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 md:px-6 py-4 max-w-[1440px] w-full mx-auto space-y-4">
          {activeTab === 'simulator' && (
            <div className="space-y-4 pq-animate">
              {/* Quick Preset Bar */}
              <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 shadow-2xs flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-bold text-[#0C4A6E] flex items-center gap-1 mr-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                    Skenario Cepat:
                  </span>
                  {QUAKE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        activePresetId === p.id
                          ? 'bg-sky-50 border-[#0284C7] text-[#0369A1]'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-300 hover:bg-sky-50/40'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4 Seismic KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                <div className="pq-card p-3.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-semibold">
                    <span>Level Kinerja Struktur</span>
                    {result.summary.overallSafe ? (
                      <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-red-600" aria-hidden="true" />
                    )}
                  </div>
                  <div
                    className={`mt-1.5 text-sm font-extrabold ${
                      result.summary.overallSafe ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {result.summary.performanceLevel}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-600">
                    DCR Maks = <strong className="text-slate-900">{result.summary.maxDcr.toFixed(2)}</strong> (batas ≤ 1.00)
                  </div>
                </div>

                <div className="pq-card p-3.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-semibold">
                    <span>Geser Dasar Gempa (V)</span>
                    <Zap className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  </div>
                  <div className="mt-1.5 text-lg font-extrabold font-mono text-amber-700">
                    {result.seismic.baseShearVKn} kN
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-600">
                    Cs = {result.seismic.Cs} • W = {result.seismic.totalWeightKn} kN
                  </div>
                </div>

                <div className="pq-card p-3.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-semibold">
                    <span>Simpangan Inelastik (Drift)</span>
                    <Gauge className="w-4 h-4 text-sky-600" aria-hidden="true" />
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-lg font-extrabold font-mono text-[#0369A1]">
                      {result.summary.maxRoofDriftMm} mm
                    </span>
                    <span className="text-xs font-mono font-semibold text-slate-600">
                      ({result.summary.maxDriftRatioPct}%)
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-600">
                    Batas izin SNI: ≤ {result.summary.allowableDriftRatioPct}%
                  </div>
                </div>

                <div className="pq-card p-3.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-semibold">
                    <span>Periode Alami & Spektrum</span>
                    <Activity className="w-4 h-4 text-violet-600" aria-hidden="true" />
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-lg font-extrabold font-mono text-slate-900">
                      T₁ = {result.seismic.T1} s
                    </span>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800">
                      KDS {result.seismic.kds}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-slate-600">
                    PGA = {result.seismic.pgaG}g • Redaman ζ = {input.dampingRatioPct}%
                  </div>
                </div>
              </div>

              {/* Main Split: Left Parameters + Right Shake Table & Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left Control Panel */}
                <div className="lg:col-span-3 pq-card overflow-hidden">
                  <div className="pq-header px-4 py-2.5 flex items-center gap-2 text-sm font-semibold text-white">
                    <SlidersHorizontal className="w-4 h-4 text-sky-200" aria-hidden="true" />
                    Parameter Portal & Gempa
                  </div>
                  <div className="p-3.5 space-y-3 text-xs bg-white">
                    <div>
                      <label htmlFor="city-select" className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Lokasi Kota (SNI 1726)
                      </label>
                      <select
                        id="city-select"
                        value={input.cityId}
                        onChange={(e) => updateInput('cityId', e.target.value)}
                        className="w-full rounded-lg bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-900 cursor-pointer"
                      >
                        {INDONESIAN_CITIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} (Ss={c.ss}g • {c.riskLabel})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="site-select" className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Kelas Tanah
                        </label>
                        <select
                          id="site-select"
                          value={input.siteClass}
                          onChange={(e) => updateInput('siteClass', e.target.value as SiteClass)}
                          className="w-full rounded-lg bg-white border border-slate-300 px-2 py-1.5 text-xs font-medium text-slate-900 cursor-pointer"
                        >
                          {SITE_CLASSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.id} ({s.id === 'SC' ? 'Keras' : s.id === 'SD' ? 'Sedang' : 'Lunak'})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="sys-select" className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Sistem Rangka
                        </label>
                        <select
                          id="sys-select"
                          value={input.systemId}
                          onChange={(e) => updateInput('systemId', e.target.value as StructuralSystemId)}
                          className="w-full rounded-lg bg-white border border-slate-300 px-2 py-1.5 text-xs font-medium text-slate-900 cursor-pointer"
                        >
                          {STRUCTURAL_SYSTEMS.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.id} (R={s.R})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="risk-select" className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Kategori Risiko Gedung
                      </label>
                      <select
                        id="risk-select"
                        value={input.riskCategory}
                        onChange={(e) => updateInput('riskCategory', e.target.value as RiskCategoryId)}
                        className="w-full rounded-lg bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-900 cursor-pointer"
                      >
                        {RISK_CATEGORIES.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Sliders */}
                    <div className="pt-2 border-t border-slate-200 space-y-2.5">
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-700 font-semibold">Skala Intensitas Gempa</span>
                          <span className="font-mono text-amber-700 font-bold">{input.quakeScale.toFixed(1)}×</span>
                        </div>
                        <input
                          type="range"
                          aria-label="Skala intensitas gempa"
                          min={0.5}
                          max={2.0}
                          step={0.1}
                          value={input.quakeScale}
                          onChange={(e) => updateInput('quakeScale', Number(e.target.value))}
                          className="w-full h-1.5 accent-amber-600 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-700 font-semibold">Rasio Redaman / Damper (ζ)</span>
                          <span className="font-mono text-emerald-700 font-bold">{input.dampingRatioPct}%</span>
                        </div>
                        <input
                          type="range"
                          aria-label="Rasio redaman damper"
                          min={2}
                          max={15}
                          step={1}
                          value={input.dampingRatioPct}
                          onChange={(e) => updateInput('dampingRatioPct', Number(e.target.value))}
                          className="w-full h-1.5 accent-emerald-600 cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Portal Geometry */}
                    <div className="pt-2 border-t border-slate-200 space-y-2.5">
                      <div className="text-[11px] font-bold text-[#0C4A6E] uppercase tracking-wider">
                        Geometri Portal 2D
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Bentang</label>
                          <select
                            value={input.numBays}
                            onChange={(e) => updateInput('numBays', Number(e.target.value))}
                            className="w-full rounded-lg bg-white border border-slate-300 px-2 py-1.5 text-xs text-slate-900 cursor-pointer"
                          >
                            <option value={1}>1 Bentang (2 Kolom)</option>
                            <option value={2}>2 Bentang (3 Kolom)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jumlah Lantai</label>
                          <select
                            value={input.numStories}
                            onChange={(e) => updateInput('numStories', Number(e.target.value))}
                            className="w-full rounded-lg bg-white border border-slate-300 px-2 py-1.5 text-xs text-slate-900 cursor-pointer"
                          >
                            <option value={1}>1 Lantai</option>
                            <option value={2}>2 Lantai</option>
                            <option value={3}>3 Lantai</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Panjang L (m)</label>
                          <input
                            type="number"
                            min={3}
                            max={12}
                            step={0.5}
                            value={input.spanL}
                            onChange={(e) => updateInput('spanL', Math.max(3, Number(e.target.value)))}
                            className="w-full rounded-lg bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tinggi H (m)</label>
                          <input
                            type="number"
                            min={2.5}
                            max={7}
                            step={0.25}
                            value={input.heightH}
                            onChange={(e) => updateInput('heightH', Math.max(2.5, Number(e.target.value)))}
                            className="w-full rounded-lg bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Penampang Balok</label>
                        <select
                          value={input.beamSectionId}
                          onChange={(e) => updateInput('beamSectionId', e.target.value)}
                          className="w-full rounded-lg bg-white border border-slate-300 px-2 py-1.5 text-xs text-slate-900 cursor-pointer"
                        >
                          {PORTAL_SECTIONS.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Penampang Kolom</label>
                        <select
                          value={input.colSectionId}
                          onChange={(e) => updateInput('colSectionId', e.target.value)}
                          className="w-full rounded-lg bg-white border border-slate-300 px-2 py-1.5 text-xs text-slate-900 cursor-pointer"
                        >
                          {PORTAL_SECTIONS.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">DL (kN/m)</label>
                          <input
                            type="number"
                            min={2}
                            max={60}
                            value={input.deadLoad}
                            onChange={(e) => updateInput('deadLoad', Math.max(0, Number(e.target.value)))}
                            className="w-full rounded-lg bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tumpuan</label>
                          <select
                            value={input.supportType}
                            onChange={(e) => updateInput('supportType', e.target.value as 'fixed' | 'pinned')}
                            className="w-full rounded-lg bg-white border border-slate-300 px-2 py-1.5 text-xs text-slate-900 cursor-pointer"
                          >
                            <option value="fixed">Jepit</option>
                            <option value="pinned">Sendi</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Main Visual + Charts */}
                <div className="lg:col-span-9 space-y-4">
                  <QuakePortalCanvas
                    input={input}
                    result={result}
                    frameIdx={frameIdx}
                    isPlaying={isPlaying}
                    speed={speed}
                    onTogglePlay={() => setIsPlaying((p) => !p)}
                    onReset={() => {
                      setFrameIdx(0);
                      setIsPlaying(true);
                    }}
                    onChangeFrame={(idx) => {
                      setIsPlaying(false);
                      setFrameIdx(idx);
                    }}
                    onChangeSpeed={setSpeed}
                    selectedElementId={validSelectedId}
                    onSelectElement={setSelectedElementId}
                  />

                  <SeismicChartsPanel
                    result={result}
                    currentTimeSec={currentFrame.t}
                    selectedElementId={validSelectedId}
                    onSelectElement={setSelectedElementId}
                  />
                </div>
              </div>

              {/* Bottom Tables */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="pq-card overflow-hidden">
                  <div className="pq-header px-4 py-2.5 text-sm font-semibold text-white">
                    Kontrol Simpangan Antar Lantai (Story Drift SNI 1726)
                  </div>
                  <div className="overflow-x-auto bg-white">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#F8FAFC] text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-4 font-bold">Lantai</th>
                          <th className="py-2.5 px-3 text-right font-bold">Fx (kN)</th>
                          <th className="py-2.5 px-3 text-right font-bold">Drift (mm)</th>
                          <th className="py-2.5 px-3 text-right font-bold">Rasio / Izin</th>
                          <th className="py-2.5 px-4 text-center font-bold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {result.storyDrifts.map((s) => (
                          <tr key={s.story} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-bold text-slate-900">Lantai {s.story}</td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-amber-700">{s.lateralForceKn}</td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-sky-700">{s.inelasticDriftMm}</td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                              {s.driftRatioPct}% / {s.allowableRatioPct}%
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  s.safe
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-red-50 text-red-700 border-red-200'
                                }`}
                              >
                                {s.safe ? (
                                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                                )}
                                {s.safe ? 'Aman' : 'Over-Drift'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="pq-card overflow-hidden">
                  <div className="pq-header px-4 py-2.5 text-sm font-semibold text-white">
                    Pemeriksaan Elemen Portal (1.2D + 1.0L + 1.0E)
                  </div>
                  <div className="overflow-x-auto bg-white">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#F8FAFC] text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-4 font-bold">Elemen</th>
                          <th className="py-2.5 px-3 text-right font-bold">M_maks</th>
                          <th className="py-2.5 px-3 text-right font-bold">V_maks</th>
                          <th className="py-2.5 px-3 w-32 font-bold">DCR</th>
                          <th className="py-2.5 px-4 text-center font-bold">Sendi Plastis</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {result.members.map((m) => (
                          <tr
                            key={m.elementId}
                            onClick={() => setSelectedElementId(m.elementId)}
                            className={`cursor-pointer transition-colors ${
                              m.elementId === validSelectedId
                                ? 'bg-sky-50/90'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="py-2 px-4 font-bold text-slate-900">{m.label}</td>
                            <td className="py-2 px-3 text-right font-mono font-semibold text-sky-700">
                              {m.maxAbsM.toFixed(1)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-semibold text-amber-700">
                              {m.maxAbsV.toFixed(1)}
                            </td>
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      m.dcr > 1
                                        ? 'bg-red-500'
                                        : m.dcr > 0.75
                                          ? 'bg-amber-500'
                                          : 'bg-emerald-500'
                                    }`}
                                    style={{ width: `${Math.min(100, m.dcr * 100)}%` }}
                                  />
                                </div>
                                <span className="font-mono font-bold text-slate-900 w-8 text-right">
                                  {m.dcr.toFixed(2)}
                                </span>
                              </div>
                            </td>
                            <td className="py-2 px-4 text-center">
                              {m.hingeStart || m.hingeEnd ? (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                                  Terdeteksi
                                </span>
                              ) : (
                                <span className="text-[10px] font-semibold text-emerald-700">
                                  Elastik
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'cities' && (
            <CityCompareView
              input={input}
              onSelectCity={(cityId) => {
                updateInput('cityId', cityId);
                setActiveTab('simulator');
                setFrameIdx(0);
                setIsPlaying(true);
                const c = INDONESIAN_CITIES.find((x) => x.id === cityId);
                showToast(`Zona gempa diganti ke ${c?.name ?? cityId}`);
              }}
            />
          )}

          {activeTab === 'mitigasi' && (
            <MitigationView
              input={input}
              baseline={result}
              onApplyDamper={(damp) => {
                updateInput('dampingRatioPct', damp);
                setActiveTab('simulator');
                showToast(`Viscous Damper ζ = ${damp}% diterapkan pada portal!`);
              }}
              onUpgradeSections={() => {
                setInput((p) => ({
                  ...p,
                  beamSectionId: 'WF-400',
                  colSectionId: 'HB-350',
                }));
                setActivePresetId('custom');
                setActiveTab('simulator');
                showToast('Profil portal ditingkatkan ke WF 400 / H-Beam 350!');
              }}
            />
          )}

          {activeTab === 'validasi' && (
            <SeismicValidationView input={input} result={result} />
          )}

          {activeTab === 'skenario' && (
            <QuakeScenarioView
              currentInput={input}
              result={result}
              scenarios={savedScenarios}
              onSave={(name) => {
                const item: SavedQuakeScenario = {
                  id: `q-${Date.now()}`,
                  name,
                  savedAt: new Date().toLocaleString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                  input: { ...input },
                  summary: {
                    cityLabel: `${result.seismic.cityName} (${input.siteClass})`,
                    geometryLabel: `${input.numBays}B × ${input.numStories}Lt (${input.spanL}×${input.heightH}m)`,
                    kds: result.seismic.kds,
                    baseShearKn: result.seismic.baseShearVKn,
                    driftMm: result.summary.maxRoofDriftMm,
                    dcr: result.summary.maxDcr,
                    perf: result.summary.performanceLevel,
                    safe: result.summary.overallSafe,
                  },
                };
                setSavedScenarios((prev) => [item, ...prev]);
                showToast(`Skenario "${name}" tersimpan!`);
              }}
              onLoad={(sc) => {
                setInput({ ...sc.input });
                setActivePresetId('custom');
                setActiveTab('simulator');
                setFrameIdx(0);
                setIsPlaying(true);
                showToast(`Skenario "${sc.name}" dimuat ke Simulator`);
              }}
              onDelete={(id) => {
                setSavedScenarios((prev) => prev.filter((x) => x.id !== id));
                showToast('Skenario dihapus');
              }}
              onImport={(items) => {
                setSavedScenarios(items);
                showToast(`${items.length} skenario gempa di-import`);
              }}
            />
          )}

          {activeTab === 'report' && <QuakeReportView input={input} result={result} />}
        </main>
      </div>
    </div>
  );
}

export default App;
