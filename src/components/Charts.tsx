import React from 'react';

export interface LineChartSeries {
  name: string;
  color: string;
  dashed?: boolean;
  values: (number | null)[];
}

export function MultiSeriesLineChart({
  labels,
  series,
  ariaLabel,
  emptyMessage = 'Complete at least one mock examination to view your progression chart.',
}: {
  labels: string[];
  series: LineChartSeries[];
  ariaLabel: string;
  emptyMessage?: string;
}) {
  if (!labels.length || !series.length) {
    return (
      <div className="h-52 flex items-center justify-center text-sm text-[#64748B] bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
        {emptyMessage}
      </div>
    );
  }

  const width = 420;
  const height = 216;
  const padL = 42;
  const padR = 20;
  const padT = 16;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const getX = (idx: number) =>
    labels.length === 1 ? padL + plotW / 2 : padL + (idx / (labels.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  const buildPath = (vals: (number | null)[]) => {
    const valid: { x: number; y: number }[] = [];
    vals.forEach((v, i) => {
      if (v !== null) valid.push({ x: getX(i), y: getY(v) });
    });
    if (valid.length === 0) return '';
    return valid.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  };

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block" role="img" aria-label={ariaLabel}>
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
              <text x={padL - 6} y={y + 4} textAnchor="end" className="text-[11px] fill-[#64748B] font-mono tabular-nums">
                {tick}%
              </text>
            </g>
          );
        })}

        {series.map((s) => {
          const pathD = buildPath(s.values);
          if (!pathD) return null;
          return (
            <path
              key={s.name}
              d={pathD}
              fill="none"
              stroke={s.color}
              strokeWidth="2.4"
              strokeDasharray={s.dashed ? '5 3' : undefined}
            />
          );
        })}

        {labels.map((label, i) => {
          const x = getX(i);
          const anchor =
            labels.length === 1
              ? 'middle'
              : i === 0
              ? 'start'
              : i === labels.length - 1
              ? 'end'
              : 'middle';
          return (
            <g key={label + i}>
              {series.map((s) => {
                const val = s.values[i];
                if (val === null || val === undefined) return null;
                return (
                  <circle key={s.name} cx={x} cy={getY(val)} r="4" fill={s.color} stroke="#FFFFFF" strokeWidth="1.5">
                    <title>{`${label} — ${s.name}: ${val}%`}</title>
                  </circle>
                );
              })}
              <text x={x} y={height - 10} textAnchor={anchor} className="text-[11px] fill-[#64748B]">
                {label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#64748B]">
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-2">
            <span
              className="w-3.5 h-0.5 inline-block"
              style={{
                backgroundColor: s.dashed ? 'transparent' : s.color,
                borderTop: s.dashed ? `2px dashed ${s.color}` : undefined,
              }}
            />
            {s.name}
          </span>
        ))}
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
