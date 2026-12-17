import React from 'react';

export interface ProgressPoint {
  label: string;
  corePercent: number;
  readingPercent: number;
  writingPercent: number | null;
}

export function ProgressLineChart({ points }: { points: ProgressPoint[] }) {
  if (!points.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-[#64748B] bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
        Complete at least one mock examination to view your progression chart.
      </div>
    );
  }

  const width = 680;
  const height = 240;
  const padL = 44;
  const padR = 24;
  const padT = 20;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const getX = (idx: number) =>
    points.length === 1 ? padL + plotW / 2 : padL + (idx / (points.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  const buildPath = (vals: (number | null)[]) => {
    const valid: { x: number; y: number }[] = [];
    vals.forEach((v, i) => {
      if (v !== null) valid.push({ x: getX(i), y: getY(v) });
    });
    if (valid.length === 0) return '';
    return valid.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  };

  const corePath = buildPath(points.map((p) => p.corePercent));
  const readingPath = buildPath(points.map((p) => p.readingPercent));
  const writingPath = buildPath(points.map((p) => p.writingPercent));

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[480px] h-60" role="img" aria-label="Mock examination progression chart">
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="text-[11px] fill-[#64748B] font-mono tabular-nums">
                {tick}%
              </text>
            </g>
          );
        })}

        {corePath && <path d={corePath} fill="none" stroke="#2563EB" strokeWidth="2.5" />}
        {readingPath && <path d={readingPath} fill="none" stroke="#15803D" strokeWidth="2.5" />}
        {writingPath && <path d={writingPath} fill="none" stroke="#B45309" strokeWidth="2.5" strokeDasharray="5 3" />}

        {points.map((p, i) => {
          const x = getX(i);
          return (
            <g key={p.label + i}>
              <circle cx={x} cy={getY(p.corePercent)} r="4.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5">
                <title>{`${p.label} — Core: ${p.corePercent}%`}</title>
              </circle>
              <circle cx={x} cy={getY(p.readingPercent)} r="4.5" fill="#15803D" stroke="#FFFFFF" strokeWidth="1.5">
                <title>{`${p.label} — Reading: ${p.readingPercent}%`}</title>
              </circle>
              {p.writingPercent !== null && (
                <circle cx={x} cy={getY(p.writingPercent)} r="4.5" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.5">
                  <title>{`${p.label} — Writing Estimate: ${p.writingPercent}%`}</title>
                </circle>
              )}
              <text x={x} y={height - 10} textAnchor="middle" className="text-[11px] fill-[#64748B]">
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-3 flex flex-wrap items-center gap-6 text-xs text-[#64748B]">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-0.5 bg-[#2563EB] inline-block" /> Core (Grammar & Vocabulary)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-0.5 bg-[#15803D] inline-block" /> Reading Comprehension
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-0.5 bg-[#B45309] inline-block" /> Writing AI Practice Estimate
        </span>
      </div>
    </div>
  );
}

export function TopicAccuracyBars({
  items,
}: {
  items: { label: string; accuracyPercent: number; detail?: string }[];
}) {
  if (!items.length) {
    return <p className="text-sm text-[#64748B]">No topic performance records yet.</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const barColor =
          item.accuracyPercent >= 75
            ? 'bg-[#15803D]'
            : item.accuracyPercent >= 50
            ? 'bg-[#2563EB]'
            : 'bg-[#B45309]';
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#172033] truncate pr-3">{item.label}</span>
              <span className="font-mono tabular-nums text-[#64748B] shrink-0">
                {item.detail ? `${item.detail} · ` : ''}
                {item.accuracyPercent}%
              </span>
            </div>
            <div className="w-full h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                style={{ width: `${Math.max(2, Math.min(100, item.accuracyPercent))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
