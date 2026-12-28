import React, { useState } from 'react';
import {
  Activity,
  Pause,
  Play,
  RotateCcw,
  Waves,
} from 'lucide-react';
import {
  QuakeAnalysisResult,
  QuakePortalInput,
} from '../engine/seismicFrameEngine';

interface QuakePortalCanvasProps {
  input: QuakePortalInput;
  result: QuakeAnalysisResult;
  frameIdx: number;
  isPlaying: boolean;
  speed: number;
  onTogglePlay: () => void;
  onReset: () => void;
  onChangeFrame: (idx: number) => void;
  onChangeSpeed: (s: number) => void;
  selectedElementId: number;
  onSelectElement: (id: number) => void;
}

type ViewOverlay = 'sway' | 'moment' | 'shear';

function getStressColor(ratio: number): string {
  if (ratio >= 1.0) return '#DC2626'; // Crimson
  if (ratio >= 0.72) return '#D97706'; // Amber
  if (ratio >= 0.45) return '#0284C7'; // Sky Blue
  return '#16A34A'; // Emerald
}

export const QuakePortalCanvas: React.FC<QuakePortalCanvasProps> = ({
  input,
  result,
  frameIdx,
  isPlaying,
  speed,
  onTogglePlay,
  onReset,
  onChangeFrame,
  onChangeSpeed,
  selectedElementId,
  onSelectElement,
}) => {
  const [overlay, setOverlay] = useState<ViewOverlay>('sway');

  const W = 580;
  const H = 305;
  const padX = 92;
  const padTop = 50;
  const padBot = 58;

  const totalW = Math.max(input.numBays * input.spanL, 1);
  const totalH = Math.max(input.numStories * input.heightH, 1);

  const availW = W - padX * 2;
  const availH = H - padTop - padBot;
  const scale = Math.min(availW / totalW, availH / totalH);

  const drawW = totalW * scale;
  const drawH = totalH * scale;
  const ox = padX + (availW - drawW) / 2;
  const oy = padTop + (availH - drawH) / 2;

  const baseX = (x: number) => ox + x * scale;
  const baseY = (y: number) => oy + (totalH - y) * scale;

  const currentFrame = result.timeHistory[frameIdx] ?? result.timeHistory[0];
  const peakDisp = Math.max(result.summary.peakDynamicDispMm, 5);
  const swayPxScale = Math.min(38 / peakDisp, 2.2);
  const groundShiftPx = Math.max(-14, Math.min(14, currentFrame.accelG * 22));

  const getStoryShiftPx = (story: number) => {
    if (overlay !== 'sway') return 0;
    if (story === 0) return groundShiftPx;
    const dispMm = currentFrame.storyDispMm[story - 1] ?? 0;
    return groundShiftPx + dispMm * swayPxScale;
  };

  const maxM = Math.max(...result.members.map((m) => m.maxAbsM), 1);
  const maxV = Math.max(...result.members.map((m) => m.maxAbsV), 1);
  const diagAmp = Math.min(28, drawH * 0.24, drawW * 0.16);

  const instStressMult =
    overlay === 'sway' ? Math.max(0.25, currentFrame.stressFactor) : 1.0;

  return (
    <div className="pq-card overflow-hidden flex flex-col">
      {/* Header */}
      <div className="pq-header px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Waves className="w-4 h-4 text-sky-200 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-sm text-white truncate">
            Meja Getar Virtual (Shake Table 2D)
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-sky-100 whitespace-nowrap">
            {input.numBays === 1 && input.numStories === 1
              ? '2 Kolom – 1 Balok'
              : `${input.numBays}B × ${input.numStories}Lt`}
          </span>
        </div>

        <div className="flex items-center gap-0.5 bg-slate-950/25 p-0.5 rounded-lg border border-white/15 text-[11px]">
          {(
            [
              ['sway', 'Simulasi Goyangan'],
              ['moment', 'BMD Gempa'],
              ['shear', 'SFD Gempa'],
            ] as [ViewOverlay, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setOverlay(mode)}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                overlay === mode
                  ? 'bg-white text-[#0C4A6E] shadow-xs'
                  : 'text-sky-100 hover:text-white hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Light Crisp Shake-Table Viewport */}
      <div className="relative bg-[#F8FAFC] bg-seismic-grid p-3">
        {/* Live Telemetry HUD */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-[11px] font-mono">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-sky-800 shadow-2xs font-semibold">
              <span
                className={`w-2 h-2 rounded-full ${
                  isPlaying ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              t = {currentFrame.t.toFixed(2)}s
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
              a_g = {currentFrame.accelG >= 0 ? '+' : ''}
              {currentFrame.accelG.toFixed(3)} g
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
              Δ_atap = {currentFrame.roofDispMm >= 0 ? '+' : ''}
              {currentFrame.roofDispMm.toFixed(1)} mm
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold">
            V_din = {Math.abs(currentFrame.baseShearKn).toFixed(1)} kN
          </span>
        </div>

        <div className="bg-white/85 rounded-xl border border-slate-200/90 p-1">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Animasi meja getar struktur portal 2D akibat gempa"
            className="w-full h-auto max-h-[290px] select-none"
          >
            <defs>
              <marker
                id="eqForceArrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 1 1 L 9 5 L 1 9 z" fill="#D97706" />
              </marker>
            </defs>

            {/* Ghost undeformed reference silhouette */}
            {overlay === 'sway' &&
              result.elements.map((el) => {
                const n1 = result.nodes[el.startNode];
                const n2 = result.nodes[el.endNode];
                return (
                  <line
                    key={`ghost-${el.id}`}
                    x1={baseX(n1.x)}
                    y1={baseY(n1.y)}
                    x2={baseX(n2.x)}
                    y2={baseY(n2.y)}
                    stroke="#CBD5E1"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                  />
                );
              })}

            {/* Lateral Seismic Force Arrows (F_x per story) */}
            {result.storyDrifts.map((sd) => {
              const sy = baseY(sd.story * input.heightH);
              const sx = baseX(0) + getStoryShiftPx(sd.story);
              return (
                <g key={`fx-${sd.story}`}>
                  <line
                    x1={sx - 56}
                    y1={sy}
                    x2={sx - 10}
                    y2={sy}
                    stroke="#D97706"
                    strokeWidth={2.2}
                    markerEnd="url(#eqForceArrow)"
                  />
                  <text
                    x={sx - 60}
                    y={sy + 4}
                    textAnchor="end"
                    className="fill-amber-700 text-[10px] font-bold font-mono"
                  >
                    F{sd.story}={sd.lateralForceKn}kN
                  </text>
                </g>
              );
            })}

            {/* BMD / SFD Overlays */}
            {overlay !== 'sway' &&
              result.elements.map((el) => {
                const m = result.members.find((x) => x.elementId === el.id);
                if (!m) return null;
                const n1 = result.nodes[el.startNode];
                const n2 = result.nodes[el.endNode];
                const x1 = baseX(n1.x), y1 = baseY(n1.y);
                const x2 = baseX(n2.x), y2 = baseY(n2.y);
                const dx = x2 - x1, dy = y2 - y1;
                const len = Math.hypot(dx, dy) || 1;
                const nx = -dy / len, ny = dx / len;
                const isM = overlay === 'moment';
                const maxVal = isM ? maxM : maxV;

                const pts = [`${x1},${y1}`];
                m.points.forEach((pt) => {
                  const t = pt.x / el.L;
                  const val = isM ? pt.M : pt.V;
                  const off = (val / maxVal) * diagAmp * (isM ? 1 : -1);
                  pts.push(
                    `${(x1 + dx * t + nx * off).toFixed(1)},${(y1 + dy * t + ny * off).toFixed(1)}`
                  );
                });
                pts.push(`${x2},${y2}`);

                return (
                  <polygon
                    key={`ov-${el.id}`}
                    points={pts.join(' ')}
                    fill={isM ? 'rgba(2, 132, 199, 0.2)' : 'rgba(217, 119, 6, 0.2)'}
                    stroke={isM ? '#0284C7' : '#D97706'}
                    strokeWidth={1.6}
                  />
                );
              })}

            {/* Animated Shake Table Ground Platform */}
            {(() => {
              const gy = baseY(0) + 6;
              const leftX = baseX(0) - 36 + (overlay === 'sway' ? groundShiftPx : 0);
              const rightX = baseX(totalW) + 36 + (overlay === 'sway' ? groundShiftPx : 0);
              return (
                <g>
                  <rect
                    x={leftX}
                    y={gy}
                    width={rightX - leftX}
                    height={14}
                    rx={4}
                    fill="#E2E8F0"
                    stroke="#64748B"
                    strokeWidth={1.5}
                  />
                  <line
                    x1={leftX + 10}
                    y1={gy + 7}
                    x2={rightX - 10}
                    y2={gy + 7}
                    stroke="#0284C7"
                    strokeWidth={1.4}
                    strokeDasharray="6 4"
                  />
                  <text
                    x={(leftX + rightX) / 2}
                    y={gy + 29}
                    textAnchor="middle"
                    className="fill-slate-600 text-[10px] font-mono font-bold"
                  >
                    L = {totalW.toFixed(1)} m • H = {totalH.toFixed(1)} m • Tanah {input.siteClass} ({result.seismic.cityName})
                  </text>
                </g>
              );
            })()}

            {/* Animated Structural Elements with Real-Time Stress Heatmap */}
            {result.elements.map((el) => {
              const m = result.members.find((x) => x.elementId === el.id);
              const n1 = result.nodes[el.startNode];
              const n2 = result.nodes[el.endNode];

              const x1 = baseX(n1.x) + getStoryShiftPx(n1.story);
              const y1 = baseY(n1.y);
              const x2 = baseX(n2.x) + getStoryShiftPx(n2.story);
              const y2 = baseY(n2.y);

              const liveDcr = (m?.dcr ?? 0.3) * instStressMult;
              const strokeColor = getStressColor(liveDcr);
              const isSelected = el.id === selectedElementId;

              if (el.type === 'column') {
                const cy1 = y1 - (y1 - y2) * 0.36;
                const cy2 = y2 + (y1 - y2) * 0.36;
                const c1x = input.supportType === 'fixed' ? x1 : (x1 + x2) / 2;
                const c2x = x2;
                const dPath = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${c1x.toFixed(1)} ${cy1.toFixed(1)}, ${c2x.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
                return (
                  <g
                    key={el.id}
                    onClick={() => onSelectElement(el.id)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <path
                        d={dPath}
                        fill="none"
                        stroke="#0284C7"
                        strokeWidth={13}
                        strokeOpacity={0.2}
                        strokeLinecap="round"
                      />
                    )}
                    <path
                      d={dPath}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={8}
                      strokeLinecap="round"
                    />
                    {m?.hingeStart && liveDcr >= 0.8 && (
                      <circle cx={x1} cy={y1 - 8} r={6} fill="#DC2626" stroke="#FFFFFF" strokeWidth={1.5} />
                    )}
                    {m?.hingeEnd && liveDcr >= 0.8 && (
                      <circle cx={x2} cy={y2 + 8} r={6} fill="#DC2626" stroke="#FFFFFF" strokeWidth={1.5} />
                    )}
                  </g>
                );
              } else {
                const mx = (x1 + x2) / 2;
                const my = y1 + 4;
                const dPath = `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
                return (
                  <g
                    key={el.id}
                    onClick={() => onSelectElement(el.id)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <path
                        d={dPath}
                        fill="none"
                        stroke="#0284C7"
                        strokeWidth={13.5}
                        strokeOpacity={0.2}
                        strokeLinecap="round"
                      />
                    )}
                    <path
                      d={dPath}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={8.5}
                      strokeLinecap="round"
                    />
                    {m?.hingeStart && liveDcr >= 0.8 && (
                      <circle cx={x1 + 10} cy={y1} r={5.5} fill="#D97706" stroke="#FFFFFF" strokeWidth={1.5} />
                    )}
                    {m?.hingeEnd && liveDcr >= 0.8 && (
                      <circle cx={x2 - 10} cy={y2} r={5.5} fill="#D97706" stroke="#FFFFFF" strokeWidth={1.5} />
                    )}
                  </g>
                );
              }
            })}

            {/* Joints */}
            {result.nodes.map((n) => {
              const nx = baseX(n.x) + getStoryShiftPx(n.story);
              const ny = baseY(n.y);
              if (n.isSupport) {
                return (
                  <rect
                    key={`sup-${n.id}`}
                    x={nx - 9}
                    y={ny - 2}
                    width={18}
                    height={8}
                    rx={2}
                    fill="#334155"
                  />
                );
              }
              return (
                <circle
                  key={`nd-${n.id}`}
                  cx={nx}
                  cy={ny}
                  r={4.2}
                  fill="#FFFFFF"
                  stroke="#0C4A6E"
                  strokeWidth={2}
                />
              );
            })}
          </svg>
        </div>

        {/* Legend Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-slate-600">
          <div className="flex flex-wrap items-center gap-3 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" /> Aman (&lt;45%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7]" /> Elastik (45–72%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" /> Waspada (72–100%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> Leleh / Sendi Plastis
            </span>
          </div>
          <span className="text-slate-500">Klik batang untuk pilih grafik M & V</span>
        </div>
      </div>

      {/* Light Playback Controls Bar */}
      <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlay}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-2xs transition-colors cursor-pointer ${
            isPlaying
              ? 'bg-amber-500 hover:bg-amber-600 text-white'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
          }`}
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              Jeda Gempa
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              Simulasi Gempa
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onReset}
          aria-label="Ulangi simulasi dari detik 0"
          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <div className="flex-1 min-w-[140px] flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-hidden="true" />
          <input
            type="range"
            aria-label="Timeline simulasi gempa"
            min={0}
            max={result.timeHistory.length - 1}
            value={frameIdx}
            onChange={(e) => onChangeFrame(Number(e.target.value))}
            className="w-full h-1.5 accent-[#0284C7] cursor-pointer"
          />
          <span className="text-[11px] font-mono text-slate-600 font-semibold w-12 text-right">
            {currentFrame.t.toFixed(1)}s
          </span>
        </div>

        <div className="flex items-center gap-1 text-[11px] font-mono">
          {[0.5, 1, 1.5].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => onChangeSpeed(sp)}
              className={`px-2 py-1 rounded-md border transition-colors cursor-pointer ${
                speed === sp
                  ? 'bg-sky-50 border-sky-500 text-sky-800 font-bold'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {sp}×
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
