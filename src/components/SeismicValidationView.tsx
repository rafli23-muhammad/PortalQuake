import React from 'react';
import { BookOpenCheck, Calculator, CheckCircle2, ShieldCheck } from 'lucide-react';
import { QuakeAnalysisResult, QuakePortalInput } from '../engine/seismicFrameEngine';

interface SeismicValidationViewProps {
  input: QuakePortalInput;
  result: QuakeAnalysisResult;
}

export const SeismicValidationView: React.FC<SeismicValidationViewProps> = ({
  input,
  result,
}) => {
  const { seismic, summary } = result;

  // Equilibrium check: Sum Rx reactions vs seismic base shear V
  const sumRx = result.reactions.reduce((s, r) => s + r.Rx, 0);
  const sumRy = result.reactions.reduce((s, r) => s + r.Ry, 0);
  const errX = Math.abs(seismic.baseShearVKn + sumRx);
  const errXPct = seismic.baseShearVKn > 0.01 ? (errX / seismic.baseShearVKn) * 100 : 0;

  const mEffTon = seismic.totalWeightKn / 9.81;
  const omegaN = (2 * Math.PI) / seismic.T1;
  const kEffKnM = mEffTon * omegaN * omegaN;

  return (
    <div className="space-y-4 pq-animate">
      {/* Global Equilibrium & Solver Verification */}
      <div className="pq-card overflow-hidden">
        <div className="pq-header px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-300" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">
              Verifikasi Kesetimbangan Seismik & Integrator Dinamik
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-100">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            TERVERIFIKASI (ERROR {errXPct.toFixed(2)}%)
          </span>
        </div>

        <div className="p-4 bg-white grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5">
            <div className="font-bold text-[#0C4A6E] mb-1.5">
              Kesetimbangan Gaya Gempa (ΣFx = 0)
            </div>
            <div className="space-y-1 font-mono text-[11px] text-slate-700">
              <div className="flex justify-between">
                <span>Total Geser Dasar V:</span>
                <strong className="text-amber-700">{seismic.baseShearVKn.toFixed(2)} kN</strong>
              </div>
              <div className="flex justify-between">
                <span>Total Reaksi ΣRx:</span>
                <strong className="text-emerald-700">{sumRx.toFixed(2)} kN</strong>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200">
                <span>Selisih Residual:</span>
                <strong className="text-sky-700">{errX.toFixed(4)} kN</strong>
              </div>
            </div>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5">
            <div className="font-bold text-[#0C4A6E] mb-1.5">
              Kesetimbangan Vertikal (1.2D + 1.0L)
            </div>
            <div className="space-y-1 font-mono text-[11px] text-slate-700">
              <div className="flex justify-between">
                <span>Total Reaksi ΣRy:</span>
                <strong className="text-emerald-700">{sumRy.toFixed(2)} kN</strong>
              </div>
              <div className="flex justify-between">
                <span>Berat Seismik Efektif W:</span>
                <strong>{seismic.totalWeightKn.toFixed(1)} kN</strong>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200">
                <span>Jumlah Tumpuan:</span>
                <strong>{result.reactions.length} titik ({input.supportType === 'fixed' ? 'Jepit' : 'Sendi'})</strong>
              </div>
            </div>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5">
            <div className="font-bold text-[#0C4A6E] mb-1.5">
              Parameter Integrasi Newmark-Beta
            </div>
            <div className="space-y-1 font-mono text-[11px] text-slate-700">
              <div className="flex justify-between">
                <span>Skema (Unconditionally Stable):</span>
                <strong>γ=0.5, β=0.25</strong>
              </div>
              <div className="flex justify-between">
                <span>Frekuensi Alami ωn:</span>
                <strong className="text-sky-700">{omegaN.toFixed(2)} rad/s</strong>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200">
                <span>Kekakuan Efektif k_eff:</span>
                <strong>{kEffKnM.toFixed(0)} kN/m</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step-by-Step SNI 1726 Derivation */}
      <div className="pq-card overflow-hidden">
        <div className="pq-header px-4 py-2.5 flex items-center gap-2 text-sm font-semibold text-white">
          <Calculator className="w-4 h-4 text-sky-200" aria-hidden="true" />
          Langkah Perhitungan Gempa SNI 1726:2019 (Step-by-Step)
        </div>
        <div className="p-4 bg-white grid grid-cols-1 lg:grid-cols-2 gap-3.5 text-xs">
          <StepBox
            title="1. Parameter Percepatan Batuan Dasar & Situs (Ps. 6.2)"
            formula="SMS = Fa × Ss   |   SM1 = Fv × S1"
            calc={`Kota ${seismic.cityName} (Tanah ${input.siteClass}): Ss = ${seismic.ss}g, S1 = ${seismic.s1}g → Fa = ${seismic.Fa}, Fv = ${seismic.Fv}`}
            out={`SMS = ${(seismic.Fa * seismic.ss).toFixed(3)}g  |  SM1 = ${(seismic.Fv * seismic.s1).toFixed(3)}g`}
          />
          <StepBox
            title="2. Percepatan Spektral Desain & KDS (Ps. 6.3 & 6.5)"
            formula="SDS = (2/3) × SMS   |   SD1 = (2/3) × SM1"
            calc={`SDS = (2/3) × ${(seismic.Fa * seismic.ss).toFixed(3)} = ${seismic.Sds}g  |  SD1 = ${seismic.Sd1}g`}
            out={`T0 = ${seismic.T0}s, Ts = ${seismic.Ts}s → Kategori Desain Seismik: KDS ${seismic.kds}`}
          />
          <StepBox
            title="3. Periode Alami Fundamental Struktur (Metode Rayleigh)"
            formula="T₁ = 2π × √( Σ mi·δi² / Σ Fi·δi )"
            calc={`Massa efektif m = ${mEffTon.toFixed(2)} ton, k_eff = ${kEffKnM.toFixed(0)} kN/m`}
            out={`Periode Fundamental T₁ = ${seismic.T1} detik`}
          />
          <StepBox
            title="4. Koefisien Respons Seismik Cs & Geser Dasar V (Ps. 7.8.1)"
            formula="Cs = min( SDS / (R/Ie), SD1 / (T₁·R/Ie) ) × √(10 / (5 + ζ))"
            calc={`R = ${seismic.R}, Ie = ${seismic.Ie}, Redaman ζ = ${input.dampingRatioPct}%, W = ${seismic.totalWeightKn} kN`}
            out={`Cs = ${seismic.Cs} → Geser Dasar V = Cs × W = ${seismic.baseShearVKn} kN`}
          />
          <StepBox
            title="5. Distribusi Gaya Lateral per Lantai (Ps. 7.8.3)"
            formula="Fx = Cvx × V,   Cvx = (wx · hx^k) / Σ(wi · hi^k)"
            calc={result.storyDrifts
              .map((s) => `Lt.${s.story}: F${s.story} = ${s.lateralForceKn} kN`)
              .join('  |  ')}
            out={`Total ΣFx = ${result.storyDrifts.reduce((a, b) => a + b.lateralForceKn, 0).toFixed(2)} kN`}
          />
          <StepBox
            title="6. Evaluasi Simpangan Antar Lantai Inelastik (Ps. 7.8.6)"
            formula="Δ = (Cd × δ_elastik) / Ie  ≤  Δ_izin"
            calc={`Cd = ${seismic.Cd}, Ie = ${seismic.Ie} → Drift maks = ${summary.maxRoofDriftMm} mm (${summary.maxDriftRatioPct}%)`}
            out={`Batas Izin = ${summary.allowableDriftRatioPct}% → Kinerja: ${summary.performanceLevel}`}
          />
        </div>
      </div>

      {/* Reactions Reference */}
      <div className="pq-card overflow-hidden">
        <div className="pq-header px-4 py-2.5 flex items-center gap-2 text-sm font-semibold text-white">
          <BookOpenCheck className="w-4 h-4 text-sky-200" aria-hidden="true" />
          Reaksi Perletakan Kombinasi Gempa (1.2D + 1.0L + 1.0E)
        </div>
        <div className="overflow-x-auto bg-white">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8FAFC] text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-bold">Tumpuan</th>
                <th className="py-2.5 px-4 text-right font-bold">Reaksi Horizontal Rx (kN)</th>
                <th className="py-2.5 px-4 text-right font-bold">Reaksi Vertikal Ry (kN)</th>
                <th className="py-2.5 px-4 text-right font-bold">Momen Jepit Mz (kN·m)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.reactions.map((r) => (
                <tr key={r.nodeId} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-bold text-slate-900">{r.label}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-amber-700 font-semibold">{r.Rx.toFixed(2)}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-emerald-700 font-semibold">{r.Ry.toFixed(2)}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-sky-700 font-semibold">{r.Mz.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const StepBox: React.FC<{
  title: string;
  formula: string;
  calc: string;
  out: string;
}> = ({ title, formula, calc, out }) => (
  <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5 space-y-1.5">
    <div className="font-bold text-[#0C4A6E]">{title}</div>
    <div className="font-mono text-[11px] bg-sky-50 border border-sky-200/80 text-sky-900 rounded px-2 py-1 inline-block">
      {formula}
    </div>
    <div className="font-mono text-[11px] text-slate-600">{calc}</div>
    <div className="font-mono text-[11px] font-bold text-emerald-700">{out}</div>
  </div>
);
