import React from 'react';
import { Download } from 'lucide-react';
import { downloadCsv } from '../utils/csvExport';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { QuakeAnalysisResult } from '../engine/seismicFrameEngine';
import { evalResponseSpectrumSa } from '../data/seismicIndonesia';

interface SeismicChartsPanelProps {
  result: QuakeAnalysisResult;
  currentTimeSec: number;
  selectedElementId: number;
  onSelectElement: (id: number) => void;
}

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#0F172A',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '11px',
  fontFamily: "'JetBrains Mono', monospace",
};

export const SeismicChartsPanel: React.FC<SeismicChartsPanelProps> = ({
  result,
  currentTimeSec,
  selectedElementId,
  onSelectElement,
}) => {
  const { seismic } = result;
  const saAtT1 = Number(
    evalResponseSpectrumSa(seismic.T1, seismic.Sds, seismic.Sd1, seismic.T0, seismic.Ts).toFixed(3)
  );

  const activeMember =
    result.members.find((m) => m.elementId === selectedElementId) ??
    result.members.find((m) => m.type === 'beam') ??
    result.members[0];

  const thData = result.timeHistory.filter((_, idx) => idx % 2 === 0);

  return (
    <div className="space-y-4">
      {/* Row 1: Response Spectrum SNI 1726 + Time-History Drift */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* 1. Response Spectrum SNI 1726 */}
        <div className="pq-card overflow-hidden">
          <div className="pq-header px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Spektrum Respons Gempa SNI 1726:2019
              </h3>
              <p className="text-[11px] text-sky-100/85">
                {seismic.cityName} • SDS = {seismic.Sds}g • SD1 = {seismic.Sd1}g • KDS {seismic.kds}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-white">
                T₁ = {seismic.T1}s → Sa = {saAtT1}g
              </span>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    `portalquake-spektrum-${seismic.cityName.toLowerCase()}.csv`,
                    ['Periode T (s)', 'Percepatan Spektral Sa (g)'],
                    result.spectrum.map((pt) => [pt.T, pt.Sa])
                  )
                }
                title="Download tabel Spektrum SNI 1726 ke CSV/Excel"
                className="inline-flex items-center gap-1 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
              >
                <Download className="w-3 h-3" aria-hidden="true" />
                CSV
              </button>
            </div>
          </div>
          <div className="p-3.5 h-[225px] bg-white">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={result.spectrum} margin={{ top: 10, right: 16, left: -12, bottom: 2 }}>
                <defs>
                  <linearGradient id="specGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="T"
                  type="number"
                  domain={[0, 3]}
                  tick={{ fontSize: 10, fill: '#475569' }}
                  unit="s"
                />
                <YAxis tick={{ fontSize: 10, fill: '#475569' }} unit="g" />
                <Tooltip
                  formatter={(v: number) => [`${v.toFixed(3)} g`, 'Spektrum Sa(T)']}
                  labelFormatter={(t) => `Periode T = ${Number(t).toFixed(2)} s`}
                  contentStyle={TOOLTIP_STYLE}
                />
                <ReferenceLine
                  x={seismic.T1}
                  stroke="#D97706"
                  strokeDasharray="4 3"
                  strokeWidth={1.8}
                />
                <Area
                  type="monotone"
                  dataKey="Sa"
                  stroke="#0284C7"
                  strokeWidth={2.4}
                  fill="url(#specGrad)"
                />
                <ReferenceDot
                  x={seismic.T1}
                  y={saAtT1}
                  r={5}
                  fill="#D97706"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Time-History Roof Drift */}
        <div className="pq-card overflow-hidden">
          <div className="pq-header px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Riwayat Waktu Goyangan Atap (Time-History)
              </h3>
              <p className="text-[11px] text-sky-100/85">
                Integrasi Newmark-Beta • Puncak Dinamik ±{result.summary.peakDynamicDispMm} mm
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-white">
                t = {currentTimeSec.toFixed(2)} s
              </span>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    `portalquake-time-history-${seismic.cityName.toLowerCase()}.csv`,
                    ['Waktu t (s)', 'Akselerogram ag (g)', 'Goyangan Atap (mm)', 'Geser Dasar Dinamik (kN)'],
                    result.timeHistory.map((pt) => [pt.t, pt.accelG, pt.roofDispMm, pt.baseShearKn])
                  )
                }
                title="Download data Time-History ke CSV/Excel"
                className="inline-flex items-center gap-1 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
              >
                <Download className="w-3 h-3" aria-hidden="true" />
                CSV
              </button>
            </div>
          </div>
          <div className="p-3.5 h-[225px] bg-white">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={thData} margin={{ top: 10, right: 16, left: -10, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="t"
                  type="number"
                  domain={[0, 12]}
                  tick={{ fontSize: 10, fill: '#475569' }}
                  unit="s"
                />
                <YAxis tick={{ fontSize: 10, fill: '#475569' }} unit="mm" />
                <Tooltip
                  formatter={(v: number) => [`${v.toFixed(2)} mm`, 'Simpangan Atap']}
                  labelFormatter={(t) => `Waktu t = ${Number(t).toFixed(2)} s`}
                  contentStyle={TOOLTIP_STYLE}
                />
                <ReferenceLine y={0} stroke="#94A3B8" />
                <ReferenceLine x={currentTimeSec} stroke="#DC2626" strokeWidth={2} />
                <Line
                  type="monotone"
                  dataKey="roofDispMm"
                  stroke="#059669"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Member Diagrams (M, V) + Pushover Capacity Curve */}
      <div className="pq-card overflow-hidden">
        <div className="pq-header px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">
              Diagram Gaya Dalam Gempa (1.2D + 1.0L + 1.0E) & Kurva Pushover
            </h3>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-amber-400/25 border border-amber-300/40 text-amber-100">
              {activeMember.label} • DCR {activeMember.dcr.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Pilih elemen portal untuk grafik gaya dalam"
              value={activeMember.elementId}
              onChange={(e) => onSelectElement(Number(e.target.value))}
              className="bg-slate-900/60 text-white border border-white/25 rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              {result.members.map((m) => (
                <option key={m.elementId} value={m.elementId} className="text-slate-900 bg-white">
                  {m.label} (DCR {m.dcr.toFixed(2)})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  `portalquake-gaya-${activeMember.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
                  ['Posisi x (m)', 'Momen M (kN.m)', 'Geser V (kN)', 'Aksial N (kN)', 'Lendutan (mm)'],
                  activeMember.points.map((pt) => [pt.x, pt.M, pt.V, pt.N, pt.defl])
                )
              }
              title="Download gaya dalam elemen ke CSV/Excel"
              className="inline-flex items-center gap-1 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              CSV
            </button>
          </div>
        </div>

        <div className="p-4 bg-white grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* Momen Gempa */}
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#0C4A6E]">Momen Lentur (M)</span>
              <span className="text-[11px] font-mono font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                Maks {activeMember.maxAbsM.toFixed(1)} kN·m
              </span>
            </div>
            <div className="h-[175px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activeMember.points} margin={{ top: 4, right: 8, left: -14, bottom: 0 }}>
                  <defs>
                    <linearGradient id="qM" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284C7" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0284C7" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="x" tick={{ fontSize: 10, fill: '#475569' }} unit="m" />
                  <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
                  <ReferenceLine y={0} stroke="#64748B" />
                  <Tooltip
                    formatter={(v: number) => [`${v.toFixed(2)} kN·m`, 'Momen (M)']}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Area type="monotone" dataKey="M" stroke="#0284C7" strokeWidth={2.2} fill="url(#qM)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Geser Gempa */}
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#0C4A6E]">Gaya Geser (V)</span>
              <span className="text-[11px] font-mono font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                Maks {activeMember.maxAbsV.toFixed(1)} kN
              </span>
            </div>
            <div className="h-[175px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activeMember.points} margin={{ top: 4, right: 8, left: -14, bottom: 0 }}>
                  <defs>
                    <linearGradient id="qV" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D97706" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#D97706" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="x" tick={{ fontSize: 10, fill: '#475569' }} unit="m" />
                  <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
                  <ReferenceLine y={0} stroke="#64748B" />
                  <Tooltip
                    formatter={(v: number) => [`${v.toFixed(2)} kN`, 'Geser (V)']}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Area type="linear" dataKey="V" stroke="#D97706" strokeWidth={2.2} fill="url(#qV)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Kurva Kapasitas Pushover */}
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 md:col-span-2 xl:col-span-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#0C4A6E]">Kurva Pushover (V vs Δ)</span>
              <span className="text-[11px] font-mono font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                V_gempa = {seismic.baseShearVKn} kN
              </span>
            </div>
            <div className="h-[175px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={result.pushover} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="qPush" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="dispMm" type="number" tick={{ fontSize: 10, fill: '#475569' }} unit="mm" />
                  <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
                  <Tooltip
                    formatter={(v: number) => [`${v.toFixed(1)} kN`, 'Kapasitas Geser Dasar']}
                    labelFormatter={(d) => `Perpindahan Atap = ${d} mm`}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <ReferenceLine
                    y={seismic.baseShearVKn}
                    stroke="#059669"
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                  />
                  <Area
                    type="monotone"
                    dataKey="baseShearKn"
                    stroke="#7C3AED"
                    strokeWidth={2.2}
                    fill="url(#qPush)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
