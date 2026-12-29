import React, { useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookmarkPlus,
  Download,
  FolderOpen,
  GitCompare,
  Trash2,
  Upload,
} from 'lucide-react';
import { QuakeAnalysisResult, QuakePortalInput } from '../engine/seismicFrameEngine';

export interface SavedQuakeScenario {
  id: string;
  name: string;
  savedAt: string;
  input: QuakePortalInput;
  summary: {
    cityLabel: string;
    geometryLabel: string;
    kds: string;
    baseShearKn: number;
    driftMm: number;
    dcr: number;
    perf: string;
    safe: boolean;
  };
}

interface QuakeScenarioViewProps {
  currentInput: QuakePortalInput;
  result: QuakeAnalysisResult;
  scenarios: SavedQuakeScenario[];
  onSave: (name: string) => void;
  onLoad: (sc: SavedQuakeScenario) => void;
  onDelete: (id: string) => void;
  onImport: (items: SavedQuakeScenario[]) => void;
}

export const QuakeScenarioView: React.FC<QuakeScenarioViewProps> = ({
  currentInput,
  result,
  scenarios,
  onSave,
  onLoad,
  onDelete,
  onImport,
}) => {
  const [nameInput, setNameInput] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      nameInput.trim() ||
      `${result.seismic.cityName} ${currentInput.siteClass} (${currentInput.numBays}B×${currentInput.numStories}Lt)`;
    onSave(label);
    setNameInput('');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(scenarios, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portalquake-skenario.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) onImport(parsed);
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const chartData = scenarios.map((sc) => ({
    name: sc.name.length > 18 ? `${sc.name.slice(0, 18)}…` : sc.name,
    'Drift Atap (mm)': sc.summary.driftMm,
    'Geser Dasar V (kN)': sc.summary.baseShearKn,
  }));

  return (
    <div className="space-y-4 pq-animate">
      <div className="pq-card overflow-hidden">
        <div className="pq-header px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-sky-200" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">
              Simpan & Bandingkan Skenario Gempa (Project Manager)
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleExport}
              disabled={scenarios.length === 0}
              className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 disabled:opacity-40 text-white px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>

        <form onSubmit={handleSave} className="p-4 bg-white flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Nama skenario (cth: Padang Tanah SE + Damper 15%)..."
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            className="flex-1 min-w-[240px] rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-[#0369A1] hover:bg-[#0C4A6E] text-white px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4" />
            Simpan Skenario Aktif (Drift {result.summary.maxRoofDriftMm}mm • V={result.seismic.baseShearVKn}kN)
          </button>
        </form>
      </div>

      {scenarios.length > 0 && (
        <div className="pq-card overflow-hidden">
          <div className="pq-header px-4 py-2.5 text-sm font-semibold text-white">
            Grafik Perbandingan Drift Atap (mm) vs Geser Dasar Gempa (kN)
          </div>
          <div className="p-4 bg-white h-[245px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} />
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
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Drift Atap (mm)" fill="#0284C7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Geser Dasar V (kN)" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="pq-card overflow-hidden">
        <div className="overflow-x-auto bg-white">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8FAFC] text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-bold">Nama Skenario</th>
                <th className="py-2.5 px-3 font-bold">Zona & Geometri</th>
                <th className="py-2.5 px-3 text-right font-bold">Geser V</th>
                <th className="py-2.5 px-3 text-right font-bold">Drift Atap</th>
                <th className="py-2.5 px-3 text-right font-bold">DCR</th>
                <th className="py-2.5 px-3 font-bold">Kinerja</th>
                <th className="py-2.5 px-4 text-center font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scenarios.map((sc) => (
                <tr key={sc.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4">
                    <div className="font-bold text-slate-900">{sc.name}</div>
                    <div className="text-[10px] text-slate-500">{sc.savedAt}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">
                    <div>{sc.summary.cityLabel} (KDS {sc.summary.kds})</div>
                    <div className="text-[11px] font-mono text-slate-500">{sc.summary.geometryLabel}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-700">
                    {sc.summary.baseShearKn} kN
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-sky-700">
                    {sc.summary.driftMm} mm
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                    {sc.summary.dcr.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-block whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        sc.summary.safe
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {sc.summary.perf}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLoad(sc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-50 hover:bg-[#0369A1] text-sky-800 hover:text-white border border-sky-200 font-semibold transition-colors cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Muat
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(sc.id)}
                        aria-label={`Hapus ${sc.name}`}
                        className="p-1.5 rounded-md bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
