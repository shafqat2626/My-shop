import React, { useState } from 'react';

export interface ChartDatum {
  label: string;
  value: number;
  color?: string;
}

const PALETTE = ['#0F766E', '#2563EB', '#D97706', '#7C3AED', '#DC2626', '#059669'];

export const BarChart: React.FC<{ data: ChartDatum[]; prefix?: string }> = ({
  data,
  prefix = '$',
}) => {
  const [hovered, setHovered] = useState<number | null>(null);
  if (data.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-xs text-slate-400">
        No chart data available
      </div>
    );
  }
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="w-full">
      <div className="h-52 flex items-end gap-3 pt-6 pb-2 px-1">
        {data.map((d, idx) => {
          const pct = Math.max(4, Math.round((d.value / maxVal) * 100));
          const isHover = hovered === idx;
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="flex-1 flex flex-col items-center justify-end h-full min-w-0 relative group"
            >
              {isHover && (
                <div className="absolute -top-2 px-2 py-0.5 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-mono tabular-nums whitespace-nowrap z-10 shadow">
                  {prefix}
                  {d.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
              )}
              <div className="w-full max-w-[44px] flex-1 flex items-end">
                <div
                  style={{
                    height: `${pct}%`,
                    backgroundColor: d.color || PALETTE[idx % PALETTE.length],
                  }}
                  className="w-full rounded-t-lg transition-opacity duration-150 opacity-90 group-hover:opacity-100"
                />
              </div>
              <span className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 truncate w-full text-center">
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const LineChart: React.FC<{ data: ChartDatum[]; prefix?: string }> = ({
  data,
  prefix = '$',
}) => {
  const [hovered, setHovered] = useState<number | null>(null);
  if (data.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-xs text-slate-400">
        No chart data available
      </div>
    );
  }
  const w = 480;
  const h = 180;
  const padX = 28;
  const padY = 20;
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const minVal = Math.min(0, ...data.map((d) => d.value));
  const span = Math.max(1, maxVal - minVal);

  const points = data.map((d, i) => {
    const x =
      data.length === 1
        ? w / 2
        : padX + (i / (data.length - 1)) * (w - padX * 2);
    const y = h - padY - ((d.value - minVal) / span) * (h - padY * 2);
    return { x, y, ...d };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${points[0].x},${h - padY} ${polyline} ${points[points.length - 1].x},${h - padY}`;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48 overflow-visible">
        <defs>
          <linearGradient id="stLineArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0F766E" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#0F766E" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1={padX}
            x2={w - padX}
            y1={padY + ratio * (h - padY * 2)}
            y2={padY + ratio * (h - padY * 2)}
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeDasharray="3 3"
          />
        ))}
        <polygon points={area} fill="url(#stLineArea)" />
        <polyline
          fill="none"
          stroke="#0F766E"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
        {points.map((p, idx) => (
          <g
            key={p.label}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={hovered === idx ? 6 : 4}
              fill="#0F766E"
              stroke="#ffffff"
              strokeWidth="2"
            />
            {hovered === idx && (
              <text
                x={p.x}
                y={p.y - 11}
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 text-[11px] font-mono font-semibold"
              >
                {prefix}
                {p.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="flex justify-between px-4 text-[11px] text-slate-500 dark:text-slate-400">
        {data.map((d) => (
          <span key={d.label} className="truncate max-w-[70px]">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
};

export const PieOrDoughnutChart: React.FC<{
  data: ChartDatum[];
  doughnut?: boolean;
  prefix?: string;
}> = ({ data, doughnut = false, prefix = '$' }) => {
  const total = data.reduce((acc, d) => acc + Math.max(0, d.value), 0);
  if (data.length === 0 || total === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-xs text-slate-400">
        No distribution data
      </div>
    );
  }

  let cumulative = 0;
  const segments = data.map((d, idx) => {
    const frac = Math.max(0, d.value) / total;
    const startAngle = cumulative * Math.PI * 2 - Math.PI / 2;
    cumulative += frac;
    const endAngle = cumulative * Math.PI * 2 - Math.PI / 2;
    const largeArc = frac > 0.5 ? 1 : 0;
    const r = 64;
    const cx = 80;
    const cy = 80;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const path =
      frac >= 0.9999
        ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
        : `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    return {
      ...d,
      color: d.color || PALETTE[idx % PALETTE.length],
      path,
      pct: Math.round(frac * 100),
    };
  });

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <svg viewBox="0 0 160 160" className="w-40 h-40 shrink-0">
        {segments.map((s) => (
          <path key={s.label} d={s.path} fill={s.color} stroke="#ffffff" strokeWidth="1.5" />
        ))}
        {doughnut && (
          <circle
            cx="80"
            cy="80"
            r="36"
            className="fill-white dark:fill-slate-900"
          />
        )}
        {doughnut && (
          <text
            x="80"
            y="84"
            textAnchor="middle"
            className="fill-slate-800 dark:fill-slate-100 text-[12px] font-mono font-bold"
          >
            {prefix}
            {total >= 1000 ? `${(total / 1000).toFixed(1)}k` : total.toFixed(0)}
          </text>
        )}
      </svg>

      <div className="flex-1 w-full space-y-2">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="truncate text-slate-700 dark:text-slate-300">
                {s.label}
              </span>
            </div>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
              {prefix}
              {s.value.toLocaleString(undefined, { maximumFractionDigits: 0 })} · {s.pct}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
