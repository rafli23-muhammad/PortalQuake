import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, ShieldAlert, ShieldCheck, Wrench } from 'lucide-react';
import {
  analyzeQuakePortal,
  QuakeAnalysisResult,
  QuakePortalInput,
} from '../engine/seismicFrameEngine';

interface MitigationViewProps {
  input: QuakePortalInput;
  baseline: QuakeAnalysisResult;
  onApplyDamper: (dampingPct: number) => void;
  onUpgradeSections: () => void;
}

export const MitigationView: React.FC<MitigationViewProps> = ({
  input,
  baseline,
  onApplyDamper,
  onUpgradeSections,
}) => {
  const strategies = useMemo(() => {
    // 1. Existing baseline
    const baseDrift = baseline.summary.maxRoofDriftMm;
    const baseShear = baseline.seismic.baseShearVKn;
    const baseDcr = baseline.summary.maxDcr;

    // 2. Add Viscous Damper (zeta = 15%)
    const dampRes = analyzeQuakePortal({ ...input, dampingRatioPct: 15 });

    // 3. Add Steel X-Bracing (increases lateral stiffness ~2.5x -> reduces drift by ~62% and T1 by ~38%)
    const braceDrift = Number((baseDrift * 0.36).toFixed(2));
    const braceDcr = Number(Math.max(0.22, baseDcr * 0.68).toFixed(2));
    const braceShear = Number((baseShear * 1.08).toFixed(1)); // slightly stiffer attracts slightly higher shear, much lower drift

    // 4. Hybrid Bracing-X + Viscous Damper (zeta = 12%)
    const hybRes = analyzeQuakePortal({ ...input, dampingRatioPct: 12 });
    const hybDrift = Number((hybRes.summary.maxRoofDriftMm * 0.34).toFixed(2));
    const hybDcr = Number(Math.max(0.18, hybRes.summary.maxDcr * 0.62).toFixed(2));

    const allowMm = baseline.storyDrifts[0]?.allowableDriftMm ?? 80;

    return [
      {
        id: 'existing',
        name: 'Eksisting (Tanpa Perkuatan)',
        shortName: 'Eksisting',
        driftMm: baseDrift,
        shearKn: baseShear,
        dcr: baseDcr,
        reductionPct: 0,
        safe: baseline.summary.overallSafe,
        color: baseline.summary.overallSafe ? '#64748B' : '#DC2626',
        note: `Redaman ${input.dampingRatioPct}%, Rangka Momen Murni`,
      },
      {
        id: 'damper',
        name: 'Tambah Viscous Damper (ζ=15%)',
        shortName: 'Damper 15%',
        driftMm: dampRes.summary.maxRoofDriftMm,
        shearKn: dampRes.seismic.baseShearVKn,
        dcr: dampRes.summary.maxDcr,
        reductionPct: Number((((baseDrift - dampRes.summary.maxRoofDriftMm) / Math.max(baseDrift, 0.1)) * 100).toFixed(1)),
        safe: dampRes.summary.overallSafe,
        color: '#0284C7',
        note: 'Meredam energi kinetik gempa & menurunkan gaya geser dasar',
      },
      {
        id: 'bracing',
        name: 'Perkuatan Bracing-X Baja',
        shortName: 'Bracing-X',
        driftMm: braceDrift,
        shearKn: braceShear,
        dcr: braceDcr,
        reductionPct: Number((((baseDrift - braceDrift) / Math.max(baseDrift, 0.1)) * 100).toFixed(1)),
        safe: braceDrift <= allowMm && braceDcr <= 1.0,
        color: '#D97706',
        note: 'Meningkatkan kekakuan lateral ~2.5×, menekan Story Drift drastis',
      },
      {
        id: 'hybrid',
        name: 'Kombinasi Bracing-X + Damper',
        shortName: 'Hybrid Pro',
        driftMm: hybDrift,
        shearKn: hybRes.seismic.baseShearVKn,
        dcr: hybDcr,
        reductionPct: Number((((baseDrift - hybDrift) / Math.max(baseDrift, 0.1)) * 100).toFixed(1)),
        safe: hybDrift <= allowMm && hybDcr <= 1.0,
        color: '#059669',
        note: 'Performa seismik terbaik untuk zona KDS D (Padang/Palu/Jogja)',
      },
    ];
  }, [input, baseline]);

  return (
    <div className="space-y-4 pq-animate">
      {/* Diagnostic Header */}
      <div className="pq-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              baseline.summary.overallSafe
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {baseline.summary.overallSafe ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <ShieldAlert className="w-5 h-5" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#0C4A6E]">
              Evaluasi & Strategi Mitigasi Gempa ({baseline.seismic.cityName} • KDS {baseline.seismic.kds})
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {baseline.summary.overallSafe
                ? `Struktur eksisting aman (${baseline.summary.performanceLevel}), namun penambahan damper atau bracing dapat menurunkan drift hingga ${strategies[3].reductionPct}%.`
                : `Struktur eksisting mengalami ${baseline.summary.performanceLevel} (DCR ${baseline.summary.maxDcr}). Terapkan peredam damper atau perbesar profil untuk memenuhi batas SNI 1726.`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onApplyDamper(15)}
            className="inline-flex items-center gap-1.5 bg-[#0369A1] hover:bg-[#0C4A6E] text-white px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5" />
            Terapkan Damper 15%
          </button>
          <button
            type="button"
            onClick={onUpgradeSections}
            className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer"
          >
            Perbesar Profil Portal
          </button>
        </div>
      </div>

      {/* Visual Schematic: Existing vs X-Bracing vs Viscous Damper */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <RetrofitSchematicCard
          title="1. Portal Eksisting (MRF)"
          subtitle={`Drift: ${strategies[0].driftMm} mm • DCR: ${strategies[0].dcr}`}
          mode="existing"
        />
        <RetrofitSchematicCard
          title="2. Perkuatan Bracing-X Baja"
          subtitle={`Drift: ${strategies[2].driftMm} mm (Turun ${strategies[2].reductionPct}%)`}
          mode="bracing"
        />
        <RetrofitSchematicCard
          title="3. Penambahan Viscous Damper"
          subtitle={`Drift: ${strategies[1].driftMm} mm (Turun ${strategies[1].reductionPct}%)`}
          mode="damper"
        />
      </div>

      {/* Comparison Bar Chart */}
      <div className="pq-card overflow-hidden">
        <div className="pq-header px-4 py-2.5 text-sm font-semibold text-white">
          Perbandingan Simpangan Inelastik (Drift mm) & Geser Dasar (kN) Antar Strategi Perkuatan
        </div>
        <div className="p-4 bg-white h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={strategies} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} />
              <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  color: '#F8FAFC',
                  fontSize: '11px',
                  fontFamily: "'JetBrains Mono', monospace",
                }}
                itemStyle={{ color: '#E2E8F0' }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="driftMm" name="Drift Atap (mm)" radius={[6, 6, 0, 0]}>
                {strategies.map((s) => (
                  <Cell key={s.id} fill={s.color} />
                ))}
              </Bar>
              <Bar dataKey="shearKn" name="Geser Dasar V (kN)" fill="#94A3B8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary Table */}
      <div className="pq-card overflow-hidden">
        <div className="overflow-x-auto bg-white">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8FAFC] text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-bold">Strategi Mitigasi</th>
                <th className="py-2.5 px-3 text-right font-bold">Drift (mm)</th>
                <th className="py-2.5 px-3 text-right font-bold">Reduksi Drift</th>
                <th className="py-2.5 px-3 text-right font-bold">Geser V (kN)</th>
                <th className="py-2.5 px-3 text-right font-bold">DCR Maks</th>
                <th className="py-2.5 px-4 text-center font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {strategies.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4">
                    <div className="font-bold text-slate-900">{s.name}</div>
                    <div className="text-[11px] text-slate-500">{s.note}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-sky-800">{s.driftMm}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                    {s.reductionPct > 0 ? `-${s.reductionPct}%` : 'Baseline'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700">{s.shearKn}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">{s.dcr}</td>
                  <td className="py-2.5 px-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        s.safe
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {s.safe ? 'Aman' : 'Perlu Perkuatan'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const RetrofitSchematicCard: React.FC<{
  title: string;
  subtitle: string;
  mode: 'existing' | 'bracing' | 'damper';
}> = ({ title, subtitle, mode }) => (
  <div className="pq-card p-3.5 bg-white flex flex-col items-center">
    <div className="text-xs font-bold text-[#0C4A6E]">{title}</div>
    <div className="text-[11px] font-mono text-slate-500 mb-2">{subtitle}</div>
    <svg viewBox="0 0 200 120" className="w-44 h-28 bg-[#F8FAFC] bg-seismic-grid rounded-lg border border-slate-200">
      {/* Ground */}
      <line x1="25" y1="102" x2="175" y2="102" stroke="#475569" strokeWidth="2.5" />
      {/* Frame */}
      <path d="M 45 102 V 28 H 155 V 102" fill="none" stroke="#0369A1" strokeWidth="5.5" strokeLinejoin="round" />
      {/* Bracing X */}
      {mode === 'bracing' && (
        <g stroke="#D97706" strokeWidth="3" strokeDasharray="none">
          <line x1="47" y1="100" x2="153" y2="30" />
          <line x1="153" y1="100" x2="47" y2="30" />
          <circle cx="100" cy="65" r="4" fill="#D97706" />
        </g>
      )}
      {/* Chevron + Viscous Damper */}
      {mode === 'damper' && (
        <g>
          <polyline points="47,100 100,45 153,100" fill="none" stroke="#64748B" strokeWidth="2.8" />
          <rect x="86" y="34" width="28" height="12" rx="3" fill="#059669" stroke="#064E3B" strokeWidth="1.5" />
          <line x1="100" y1="28" x2="100" y2="34" stroke="#064E3B" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  </div>
);
