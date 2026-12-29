import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, MapPin } from 'lucide-react';
import { INDONESIAN_CITIES } from '../data/seismicIndonesia';
import { analyzeQuakePortal, QuakePortalInput } from '../engine/seismicFrameEngine';
import { downloadCsv } from '../utils/csvExport';

interface CityCompareViewProps {
  input: QuakePortalInput;
  onSelectCity: (cityId: string) => void;
}

export const CityCompareView: React.FC<CityCompareViewProps> = ({
  input,
  onSelectCity,
}) => {
  const rows = useMemo(() => {
    return INDONESIAN_CITIES.map((city) => {
      const res = analyzeQuakePortal({ ...input, cityId: city.id });
      return {
        city,
        sds: res.seismic.Sds,
        kds: res.seismic.kds,
        baseShear: res.seismic.baseShearVKn,
        driftMm: res.summary.maxRoofDriftMm,
        driftPct: res.summary.maxDriftRatioPct,
        dcr: res.summary.maxDcr,
        perf: res.summary.performanceLevel,
        safe: res.summary.overallSafe,
        isCurrent: city.id === input.cityId,
      };
    }).sort((a, b) => a.baseShear - b.baseShear);
  }, [input]);

  return (
    <div className="space-y-4 pq-animate">
      <div className="pq-card overflow-hidden">
        <div className="pq-header px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-200" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold text-white">
                Studi Banding Respons Portal di 8 Kota Indonesia (Tanah {input.siteClass})
              </h2>
              <p className="text-[11px] text-sky-100/85">
                Membandingkan Gaya Geser Dasar (V) dan Simpangan Inelastik untuk geometri portal yang sama
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `portalquake-studi-8-kota-tanah-${input.siteClass}.csv`,
                ['Kota', 'Provinsi', 'KDS', 'SDS (g)', 'Geser Dasar V (kN)', 'Drift Atap (mm)', 'Rasio Drift (%)', 'DCR Maks', 'Level Kinerja'],
                rows.map((r) => [
                  r.city.name,
                  r.city.province,
                  r.kds,
                  r.sds.toFixed(3),
                  r.baseShear.toFixed(2),
                  r.driftMm.toFixed(2),
                  r.driftPct.toFixed(3),
                  r.dcr.toFixed(2),
                  r.perf,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export 8 Kota (.csv)
          </button>
        </div>

        <div className="p-4 h-[270px] bg-white">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 10, right: 16, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="city.name" tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} />
              <YAxis tick={{ fontSize: 10, fill: '#475569' }} unit=" kN" />
              <Tooltip
                formatter={(v: number) => [`${v.toFixed(2)} kN`, 'Geser Dasar Gempa (V)']}
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  color: '#F8FAFC',
                  fontSize: '11px',
                  fontFamily: "'JetBrains Mono', monospace",
                }}
              />
              <Bar dataKey="baseShear" radius={[6, 6, 0, 0]}>
                {rows.map((r) => (
                  <Cell
                    key={r.city.id}
                    fill={
                      r.isCurrent
                        ? '#0284C7'
                        : !r.safe
                          ? '#DC2626'
                          : r.dcr > 0.75
                            ? '#D97706'
                            : '#16A34A'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="pq-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8FAFC] text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-bold">Kota & Sumber Gempa</th>
                <th className="py-3 px-3 text-center font-bold">KDS</th>
                <th className="py-3 px-3 text-right font-bold">SDS (g)</th>
                <th className="py-3 px-3 text-right font-bold">Geser Dasar V</th>
                <th className="py-3 px-3 text-right font-bold">Drift Atap</th>
                <th className="py-3 px-3 text-right font-bold">DCR Maks</th>
                <th className="py-3 px-3 font-bold">Level Kinerja</th>
                <th className="py-3 px-4 text-center font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr
                  key={r.city.id}
                  className={r.isCurrent ? 'bg-sky-50/80' : 'hover:bg-slate-50'}
                >
                  <td className="py-2.5 px-4">
                    <div className="font-bold text-slate-900">
                      {r.city.name}, <span className="font-normal text-slate-500">{r.city.province}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">{r.city.faultNote}</div>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="font-mono font-bold px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800">
                      {r.kds}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700">{r.sds.toFixed(2)}g</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-700">
                    {r.baseShear.toFixed(1)} kN
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700 whitespace-nowrap">
                    {r.driftMm.toFixed(1)} mm ({r.driftPct.toFixed(2)}%)
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                    {r.dcr.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-block whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        r.safe
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {r.perf}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => onSelectCity(r.city.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        r.isCurrent
                          ? 'bg-[#0369A1] text-white'
                          : 'bg-sky-50 hover:bg-[#0369A1] text-sky-800 hover:text-white border border-sky-200'
                      }`}
                    >
                      {r.isCurrent ? 'Aktif' : 'Simulasikan'}
                    </button>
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
