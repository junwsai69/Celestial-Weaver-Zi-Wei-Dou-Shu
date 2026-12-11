import { ChartData, Palace, Scope, SiHuaType } from '../types';
import { decadeSiHuaFor, yearSiHuaFor } from './chartLayers';
import { getSiHua } from './ziweiEngine';

export type FlightSource = 'natal' | 'decade' | 'year' | 'palace' | 'sitting';

export interface FlightChip {
  id: string;
  text: string;
  selfTransform: boolean;
  missingStar: boolean;
}

export type FlightCell =
  | { kind: 'empty' }
  | { kind: 'pending' }
  | { kind: 'items'; items: FlightChip[] };

export interface FlightRow {
  source: FlightSource;
  label: string;
  outbound: FlightCell;
  inbound: FlightCell;
}

export interface PalaceFlightSelection {
  showNatal: boolean;
  showDecade: boolean;
  showYear: boolean;
  decadeIndex: number | null;
  year: number;
}

export const FLIGHT_EMPTY_LABEL = '—';
export const FLIGHT_PENDING_LABEL = '待定義';
export const FLIGHT_MISSING_STAR_LABEL = '未見';

const TYPE_ORDER: SiHuaType[] = [SiHuaType.LU, SiHuaType.QUAN, SiHuaType.KE, SiHuaType.JI];

const SOURCE_PREFIX: Record<Exclude<FlightSource, 'sitting'>, string> = {
  natal: '生',
  decade: '大',
  year: '流',
  palace: '宮',
};

const starPalaceMap = (chart: ChartData): Map<string, Palace> => {
  const located = new Map<string, Palace>();
  for (const palace of chart.palaces) {
    for (const star of palace.stars) {
      if (!located.has(star.name)) located.set(star.name, palace);
    }
  }
  return located;
};

const orderedTransformations = (map: Record<string, SiHuaType>): { starName: string; type: SiHuaType }[] => {
  const rows: { starName: string; type: SiHuaType }[] = [];
  for (const type of TYPE_ORDER) {
    const starName = Object.keys(map).find((name) => map[name] === type);
    if (starName) rows.push({ starName, type });
  }
  return rows;
};

const asCell = (items: FlightChip[]): FlightCell => (
  items.length === 0 ? { kind: 'empty' } : { kind: 'items', items }
);

const inboundPalaceName = (palace: Palace): string => (
  palace.name.endsWith('宮') ? palace.name : `${palace.name}宮`
);

const outboundChips = (
  map: Record<string, SiHuaType>,
  emitter: Palace,
  prefix: string,
  idPrefix: string,
  located: Map<string, Palace>,
): FlightChip[] => orderedTransformations(map).map(({ starName, type }) => {
  const destination = located.get(starName);
  if (!destination) {
    return {
      id: `${idPrefix}-missing-${type}`,
      text: `${prefix}${type} ${starName} → ${FLIGHT_MISSING_STAR_LABEL}`,
      selfTransform: false,
      missingStar: true,
    };
  }
  if (destination.index === emitter.index) {
    return {
      id: `${idPrefix}-self-${type}`,
      text: `${prefix}${type} ${starName} ⟲ 自化`,
      selfTransform: true,
      missingStar: false,
    };
  }
  return {
    id: `${idPrefix}-${type}-${destination.index}`,
    text: `${prefix}${type} ${starName} → ${destination.name}`,
    selfTransform: false,
    missingStar: false,
  };
});

const inboundLayerChips = (
  palace: Palace,
  map: Record<string, SiHuaType>,
  prefix: string,
  idPrefix: string,
): FlightChip[] => {
  const hits: { starName: string; type: SiHuaType }[] = [];
  for (const star of palace.stars) {
    const type = map[star.name];
    if (type && type !== SiHuaType.NONE) hits.push({ starName: star.name, type });
  }
  hits.sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type));
  return hits.map(({ starName, type }) => ({
    id: `${idPrefix}-${type}-${starName}`,
    text: `${prefix}${type} ${starName}`,
    selfTransform: false,
    missingStar: false,
  }));
};

const natalMapFor = (palace: Palace): Record<string, SiHuaType> => {
  const map: Record<string, SiHuaType> = {};
  for (const star of palace.stars) {
    const type = star.scopeSiHua?.[Scope.NATAL];
    if (type && type !== SiHuaType.NONE) map[star.name] = type;
  }
  return map;
};

/**
 * 坐干四化 is not defined yet: how it differs from 宮干, and how 坐干 自化 is
 * chosen, are both still open. Replace this when the rule exists.
 */
export const sittingStemFlights = (): { outbound: FlightCell; inbound: FlightCell } => ({
  outbound: { kind: 'pending' },
  inbound: { kind: 'pending' },
});

const palaceInbound = (
  chart: ChartData,
  selected: Palace,
  located: Map<string, Palace>,
): FlightChip[] => {
  const chips: FlightChip[] = [];
  const sources = [...chart.palaces].sort((a, b) => a.index - b.index);
  for (const source of sources) {
    if (source.index === selected.index) continue;
    for (const { starName, type } of orderedTransformations(getSiHua(source.heavenlyStem))) {
      const destination = located.get(starName);
      if (!destination || destination.index !== selected.index) continue;
      chips.push({
        id: `palace-in-${source.index}-${type}-${starName}`,
        text: `${inboundPalaceName(source)} ${type} → ${starName}`,
        selfTransform: false,
        missingStar: false,
      });
    }
  }
  return chips;
};

const emptyPair = (): { outbound: FlightCell; inbound: FlightCell } => ({
  outbound: { kind: 'empty' },
  inbound: { kind: 'empty' },
});

/**
 * 飛入 / 飛出 for one selected palace.
 *
 * 生年、大限、流年 follow the chart layers: a hidden layer is an empty row.
 * 生年 and 流年 are not emitted by a palace, so 飛出 stays empty.
 * 大限 飛出 is listed only when this palace is the selected decade palace.
 * A 大限 transformation that also sits in this palace is still listed on 飛入,
 * and on 飛出 it is marked 自化 when this palace emitted it.
 * 宮干 is always computed from palace stems, including when the chart's
 * 宮干四化 badges are hidden. 宮干 飛入 skips this palace, so 自化 is only on 飛出.
 * A transformed star that is not on the chart is 未見 on 飛出 and omitted from 飛入.
 */
export const palaceFlightRows = (
  chart: ChartData,
  selectedPalaceIndex: number,
  selection: PalaceFlightSelection,
): FlightRow[] => {
  const selected = chart.palaces[selectedPalaceIndex];
  const sitting = sittingStemFlights();
  if (!selected) {
    return [
      { source: 'natal', label: '生年', ...emptyPair() },
      { source: 'decade', label: '大限', ...emptyPair() },
      { source: 'year', label: '流年', ...emptyPair() },
      { source: 'palace', label: '宮干', ...emptyPair() },
      { source: 'sitting', label: '坐干', ...sitting },
    ];
  }

  const located = starPalaceMap(chart);
  const decadeMap = selection.showDecade ? decadeSiHuaFor(chart, selection.decadeIndex) : null;
  const yearMap = selection.showYear ? yearSiHuaFor(selection.year) : null;
  const decadePalace = selection.decadeIndex === null ? undefined : chart.palaces[selection.decadeIndex];
  const decadeEmits = Boolean(
    decadeMap && decadePalace && decadePalace.index === selected.index,
  );

  const natal = selection.showNatal
    ? {
      outbound: { kind: 'empty' as const },
      inbound: asCell(inboundLayerChips(selected, natalMapFor(selected), SOURCE_PREFIX.natal, 'natal-in')),
    }
    : emptyPair();

  const decade = decadeMap
    ? {
      outbound: decadeEmits && decadePalace
        ? asCell(outboundChips(decadeMap, decadePalace, SOURCE_PREFIX.decade, 'decade-out', located))
        : { kind: 'empty' as const },
      inbound: asCell(inboundLayerChips(selected, decadeMap, SOURCE_PREFIX.decade, 'decade-in')),
    }
    : emptyPair();

  const year = yearMap
    ? {
      outbound: { kind: 'empty' as const },
      inbound: asCell(inboundLayerChips(selected, yearMap, SOURCE_PREFIX.year, 'year-in')),
    }
    : emptyPair();

  const palaceMap = getSiHua(selected.heavenlyStem);
  const palace = {
    outbound: asCell(outboundChips(palaceMap, selected, SOURCE_PREFIX.palace, 'palace-out', located)),
    inbound: asCell(palaceInbound(chart, selected, located)),
  };

  return [
    { source: 'natal', label: '生年', ...natal },
    { source: 'decade', label: '大限', ...decade },
    { source: 'year', label: '流年', ...year },
    { source: 'palace', label: '宮干', ...palace },
    { source: 'sitting', label: '坐干', ...sitting },
  ];
};
