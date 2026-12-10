import React, { useState } from 'react';
import { formatRupiah } from '../utils/formatters';

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
  subtitle?: string;
}

interface PastelDonutChartProps {
  slices: DonutSlice[];
  centerLabel: string;
  centerValue: string;
  emptyMessage?: string;
}

export const PastelDonutChart: React.FC<PastelDonutChartProps> = ({
  slices,
  centerLabel,
  centerValue,
  emptyMessage = 'Belum ada nominal dialokasikan.',
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const nonZero = slices.filter((s) => s.value > 0);
  const total = nonZero.reduce((sum, s) => sum + s.value, 0);

  if (total <= 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <div className="w-36 h-36 rounded-full border-[14px] border-[#EDE8F5] flex flex-col items-center justify-center p-3">
          <span className="text-[11px] font-bold text-[#777384]">{centerLabel}</span>
          <span className="text-sm font-extrabold text-[#302B3A] tabular-nums mt-0.5">Rp0</span>
        </div>
        <p className="mt-3 text-xs font-bold text-[#777384] max-w-xs">{emptyMessage}</p>
      </div>
    );
  }

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  const activeSlice = nonZero.find((s) => s.id === hoveredId) ?? null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-44 h-44 shrink-0">
        <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
          {nonZero.map((slice) => {
            const fraction = slice.value / total;
            const dashLength = fraction * circumference;
            const offset = -cumulative * circumference;
            cumulative += fraction;
            const isHovered = hoveredId === slice.id;

            return (
              <circle
                key={slice.id}
                cx="80"
                cy="80"
                r={radius}
                fill="transparent"
                stroke={slice.color}
                strokeWidth={isHovered ? 24 : 20}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredId(slice.id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
          <span className="text-[11px] font-bold text-[#777384] truncate max-w-full">
            {activeSlice ? activeSlice.label : centerLabel}
          </span>
          <span className="text-sm font-extrabold text-[#302B3A] tabular-nums mt-0.5">
            {activeSlice ? formatRupiah(activeSlice.value) : centerValue}
          </span>
          {activeSlice && (
            <span className="text-[10px] font-bold text-[#5C4591] tabular-nums">
              {Math.round((activeSlice.value / total) * 100)}%
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {slices.map((slice) => {
          const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
          return (
            <div
              key={slice.id}
              onMouseEnter={() => setHoveredId(slice.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl transition-colors ${
                hoveredId === slice.id ? 'bg-[#FAF9F6]' : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0 border border-[#302B3A]/15"
                  style={{ backgroundColor: slice.color }}
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#302B3A] truncate">{slice.label}</p>
                  {slice.subtitle && (
                    <p className="text-[10px] text-[#777384] truncate">{slice.subtitle}</p>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <span className="text-xs font-extrabold text-[#302B3A]">
                  {formatRupiah(slice.value)}
                </span>
                <span className="text-[11px] font-bold text-[#777384] ml-1.5">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
