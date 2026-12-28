import React from 'react';
import { Printer } from 'lucide-react';
import { QuakeAnalysisResult, QuakePortalInput } from '../engine/seismicFrameEngine';

interface QuakeReportViewProps {
  input: QuakePortalInput;
  result: QuakeAnalysisResult;
}

export const QuakeReportView: React.FC<QuakeReportViewProps> = ({ input, result }) => {
  const { seismic, summary } = result;
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-4 pq-animate">
      <div className="no-print pq-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#0C4A6E]">
            Laporan Evaluasi Kinerja Seismik Portal 2D (SNI 1726:2019)
          </h2>
          <p className="text-xs text-slate-600">
            Format dokumen rapi siap cetak atau simpan ke PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 bg-[#0369A1] hover:bg-[#0C4A6E] text-white px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          Cetak / Simpan PDF
        </button>
      </div>

      {/* White Paper Print Layout */}
      <div className="bg-white text-slate-900 rounded-xl p-6 md:p-8 max-w-4xl mx-auto shadow-lg space-y-5">
        <div className="border-b-2 border-slate-900 pb-4 flex flex-wrap justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono font-bold text-cyan-700 tracking-widest">
              PORTALQUAKE SEISMIC LAB
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 mt-0.5">
              LAPORAN ANALISIS GEMPA & DINAMIKA PORTAL 2D
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Portal {input.numBays} Bentang × {input.numStories} Lantai (L={input.spanL}m, H={input.heightH}m) • Lokasi: {seismic.cityName} (Tanah {input.siteClass})
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <div>Tanggal: <strong>{dateStr}</strong></div>
            <div>Kategori Desain Seismik: <strong className="font-mono">KDS {seismic.kds}</strong></div>
            <div>
              Kinerja:{' '}
              <strong className={summary.overallSafe ? 'text-emerald-700' : 'text-red-600'}>
                {summary.performanceLevel}
              </strong>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-slate-500">Periode Alami (T₁)</div>
            <div className="font-mono font-bold text-base">{seismic.T1} s</div>
          </div>
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-slate-500">Geser Dasar (V)</div>
            <div className="font-mono font-bold text-base">{seismic.baseShearVKn} kN</div>
          </div>
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-slate-500">Drift Inelastik Maks</div>
            <div className="font-mono font-bold text-base">
              {summary.maxRoofDriftMm} mm ({summary.maxDriftRatioPct}%)
            </div>
          </div>
          <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
            <div className="text-slate-500">DCR Elemen Maks</div>
            <div className="font-mono font-bold text-base">{summary.maxDcr.toFixed(2)}</div>
          </div>
        </div>

        <div>
          <h2 className="font-bold text-sm border-b border-slate-200 pb-1 mb-2">
            1. Parameter Gempa SNI 1726:2019
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-1.5 text-xs font-mono">
            <span>Ss = {seismic.ss}g</span>
            <span>S1 = {seismic.s1}g</span>
            <span>Fa = {seismic.Fa}</span>
            <span>Fv = {seismic.Fv}</span>
            <span>SDS = {seismic.Sds}g</span>
            <span>SD1 = {seismic.Sd1}g</span>
            <span>Cs = {seismic.Cs}</span>
            <span>R={seismic.R}, Cd={seismic.Cd}, Ie={seismic.Ie}</span>
          </div>
        </div>

        <div>
          <h2 className="font-bold text-sm border-b border-slate-200 pb-1 mb-2">
            2. Evaluasi Simpangan Antar Lantai (Story Drift)
          </h2>
          <table className="w-full text-xs text-left border border-slate-200">
            <thead className="bg-slate-100 border-b border-slate-200">
              <tr>
                <th className="py-2 px-3">Lantai</th>
                <th className="py-2 px-3 text-right">Gaya Fx (kN)</th>
                <th className="py-2 px-3 text-right">Drift Inelastik (mm)</th>
                <th className="py-2 px-3 text-right">Rasio (%)</th>
                <th className="py-2 px-3 text-right">Izin (%)</th>
                <th className="py-2 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {result.storyDrifts.map((s) => (
                <tr key={s.story}>
                  <td className="py-2 px-3 font-semibold">Lantai {s.story}</td>
                  <td className="py-2 px-3 text-right font-mono">{s.lateralForceKn}</td>
                  <td className="py-2 px-3 text-right font-mono">{s.inelasticDriftMm}</td>
                  <td className="py-2 px-3 text-right font-mono">{s.driftRatioPct}%</td>
                  <td className="py-2 px-3 text-right font-mono">{s.allowableRatioPct}%</td>
                  <td className={`py-2 px-3 text-center font-bold ${s.safe ? 'text-emerald-700' : 'text-red-600'}`}>
                    {s.safe ? 'Aman' : 'Melebihi Izin'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h2 className="font-bold text-sm border-b border-slate-200 pb-1 mb-2">
            3. Gaya Dalam & Rasio Kapasitas Elemen (1.2D + 1.0L + 1.0E)
          </h2>
          <table className="w-full text-xs text-left border border-slate-200">
            <thead className="bg-slate-100 border-b border-slate-200">
              <tr>
                <th className="py-2 px-3">Elemen</th>
                <th className="py-2 px-3 text-right">M_maks (kN·m)</th>
                <th className="py-2 px-3 text-right">V_maks (kN)</th>
                <th className="py-2 px-3 text-right">N_tekan (kN)</th>
                <th className="py-2 px-3 text-right">DCR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {result.members.map((m) => (
                <tr key={m.elementId}>
                  <td className="py-1.5 px-3 font-semibold">{m.label}</td>
                  <td className="py-1.5 px-3 text-right font-mono">{m.maxAbsM.toFixed(2)}</td>
                  <td className="py-1.5 px-3 text-right font-mono">{m.maxAbsV.toFixed(2)}</td>
                  <td className="py-1.5 px-3 text-right font-mono">{m.maxCompN.toFixed(2)}</td>
                  <td className={`py-1.5 px-3 text-right font-mono font-bold ${m.dcr <= 1 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {m.dcr.toFixed(2)}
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
