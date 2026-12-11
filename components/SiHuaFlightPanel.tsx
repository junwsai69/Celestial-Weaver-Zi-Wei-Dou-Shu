import React, { useMemo } from 'react';
import { ChartData } from '../types';
import {
  FLIGHT_EMPTY_LABEL,
  FLIGHT_PENDING_LABEL,
  FlightCell,
  FlightRow,
  FlightSource,
  palaceFlightRows,
} from '../services/siHuaFlights';

interface Props {
  chart: ChartData;
  selectedPalaceIndex: number | null;
  showNatal: boolean;
  showDecade: boolean;
  showYear: boolean;
  decadeIndex: number | null;
  year: number;
}

const CHIP_CLASS: Record<FlightSource, string> = {
  natal: 'border-amber-300 bg-amber-100 text-amber-800',
  decade: 'border-cyan-300 bg-cyan-100 text-cyan-800',
  year: 'border-purple-300 bg-purple-100 text-purple-800',
  palace: 'border-emerald-300 bg-emerald-100 text-emerald-800',
  sitting: 'border-slate-200 bg-slate-50 text-slate-400',
};

const SELF_CLASS: Record<FlightSource, string> = {
  natal: 'border-2 border-amber-600 bg-amber-50 text-amber-900',
  decade: 'border-2 border-cyan-600 bg-cyan-50 text-cyan-900',
  year: 'border-2 border-purple-600 bg-purple-50 text-purple-900',
  palace: 'border-2 border-emerald-700 bg-emerald-50 text-emerald-900',
  sitting: 'border-2 border-slate-300 bg-slate-50 text-slate-400',
};

const chipClass = (source: FlightSource, selfTransform: boolean, missingStar: boolean): string => {
  if (missingStar) return 'border-dashed border-slate-300 bg-slate-50 text-slate-400';
  return selfTransform ? SELF_CLASS[source] : CHIP_CLASS[source];
};

const FlightChips: React.FC<{ cell: FlightCell; source: FlightSource }> = ({ cell, source }) => {
  if (cell.kind === 'empty') {
    return <span className="text-slate-400">{FLIGHT_EMPTY_LABEL}</span>;
  }
  if (cell.kind === 'pending') {
    return (
      <span className="inline-flex items-center rounded-full border border-dashed border-slate-300 bg-slate-50 px-2 py-0.5 text-xs text-slate-400">
        {FLIGHT_PENDING_LABEL}
      </span>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {cell.items.map((item) => (
        <span
          key={item.id}
          title={item.selfTransform ? '自化，飛返本宮' : undefined}
          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium leading-5 ${chipClass(source, item.selfTransform, item.missingStar)}`}
        >
          {item.text}
        </span>
      ))}
    </div>
  );
};

const FlightSide: React.FC<{
  row: FlightRow;
  side: 'outbound' | 'inbound';
  heading: string;
}> = ({ row, side, heading }) => (
  <div role="cell" data-flight-side={side} className="min-w-0">
    <div className="mb-1 text-[11px] font-medium text-slate-400 md:hidden">{heading}</div>
    <FlightChips cell={row[side]} source={row.source} />
  </div>
);

const SiHuaFlightPanel: React.FC<Props> = ({
  chart,
  selectedPalaceIndex,
  showNatal,
  showDecade,
  showYear,
  decadeIndex,
  year,
}) => {
  const palace = selectedPalaceIndex === null ? undefined : chart.palaces[selectedPalaceIndex];
  const rows = useMemo(
    () => (selectedPalaceIndex === null
      ? []
      : palaceFlightRows(chart, selectedPalaceIndex, { showNatal, showDecade, showYear, decadeIndex, year })),
    [chart, selectedPalaceIndex, showNatal, showDecade, showYear, decadeIndex, year],
  );

  if (!palace) {
    return (
      <section
        aria-label="宮位四化"
        className="rounded-2xl border border-slate-200 bg-white px-4 py-5 text-center text-sm text-slate-500 shadow-sm"
      >
        點選宮位，睇呢宮四化飛入／飛出
      </section>
    );
  }

  return (
    <section aria-labelledby="sihua-flight-heading" className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-slate-100 px-4 py-3">
        <h3 id="sihua-flight-heading" className="font-serif text-lg font-bold tracking-wide text-slate-800">
          {palace.name} · {palace.heavenlyStem}{palace.earthlyBranch}
        </h3>
        <span className="text-xs text-slate-400">點選嘅宮</span>
      </header>

      <div className="px-4 py-2">
        <div
          role="table"
          aria-label="四化飛入飛出"
          className="w-full"
        >
          <div role="row" className="hidden border-b border-slate-100 py-2 text-xs font-medium text-slate-400 md:grid md:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)] md:gap-3">
            <div role="columnheader">來源</div>
            <div role="columnheader">飛出（由呢宮飛去邊）</div>
            <div role="columnheader">飛入（邊度飛入呢宮）</div>
          </div>

          {rows.map((row) => (
            <div
              role="row"
              key={row.source}
              data-flight-source={row.source}
              className="grid grid-cols-1 gap-2 border-b border-slate-100 py-3 last:border-b-0 md:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)] md:items-start md:gap-3"
            >
              <div role="rowheader" className="text-sm font-bold text-slate-800">{row.label}</div>
              <FlightSide row={row} side="outbound" heading="飛出（由呢宮飛去邊）" />
              <FlightSide row={row} side="inbound" heading="飛入（邊度飛入呢宮）" />
            </div>
          ))}
        </div>

        <p className="pb-2 pt-1 text-[11px] leading-relaxed text-slate-400">
          <span className="mr-1 inline-flex items-center rounded-full border-2 border-emerald-700 bg-emerald-50 px-1.5 py-px text-[10px] font-medium text-emerald-900">
            ⟲ 自化
          </span>
          飛返落本宮。坐干四化尚未定義。
        </p>
      </div>
    </section>
  );
};

export default SiHuaFlightPanel;
