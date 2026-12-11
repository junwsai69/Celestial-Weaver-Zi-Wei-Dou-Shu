import { describe, expect, it } from 'vitest';
import { CalendarType, Gender, Scope, SiHuaType } from '../types';
import { calculateChart, getSiHua } from './ziweiEngine';
import {
  FLIGHT_MISSING_STAR_LABEL,
  FlightCell,
  FlightRow,
  palaceFlightRows,
  PalaceFlightSelection,
  sittingStemFlights,
} from './siHuaFlights';

const CHEN = {
  year: 1990,
  month: 1,
  day: 1,
  hour: 0,
  gender: Gender.MALE,
  calendar: CalendarType.SOLAR,
  now: new Date(2026, 10, 21),
};

const chart = calculateChart(
  CHEN.year,
  CHEN.month,
  CHEN.day,
  CHEN.hour,
  CHEN.gender,
  CHEN.calendar,
  CHEN.now,
);

const indexOf = (name: string): number => {
  const palace = chart.palaces.find((item) => item.name === name);
  if (!palace) throw new Error(`missing palace ${name}`);
  return palace.index;
};

const ALL_ON: PalaceFlightSelection = {
  showNatal: true,
  showDecade: true,
  showYear: true,
  decadeIndex: chart.currentDecadeIndex ?? null,
  year: 2026,
};

const chipTexts = (cell: FlightCell): string[] | FlightCell['kind'] => (
  cell.kind === 'items' ? cell.items.map((item) => item.text) : cell.kind
);

const rowOf = (rows: FlightRow[], label: string): FlightRow => {
  const row = rows.find((item) => item.label === label);
  if (!row) throw new Error(`missing row ${label}`);
  return row;
};

const flights = (palaceName: string, selection: PalaceFlightSelection = ALL_ON) => (
  palaceFlightRows(chart, indexOf(palaceName), selection)
);

describe('palace 四化 flights for 陳大文', () => {
  it('uses the chart already fixed by the engine: 己巳, decade 子女甲, year 丙', () => {
    expect(chart.birthYearStem + chart.birthYearBranch).toBe('己巳');
    expect(chart.palaces[indexOf('子女')].heavenlyStem + chart.palaces[indexOf('子女')].earthlyBranch).toBe('甲戌');
    expect(chart.currentDecadeIndex).toBe(indexOf('子女'));
    expect(getSiHua('己')).toMatchObject({
      武曲: SiHuaType.LU,
      貪狼: SiHuaType.QUAN,
      天梁: SiHuaType.KE,
      文曲: SiHuaType.JI,
    });
    expect(getSiHua('庚')['天相']).toBe(SiHuaType.JI);
    expect(getSiHua('庚')['太陰']).toBe(SiHuaType.KE);
  });

  it('lists 兄弟 甲 with 宮忌 太陽 自化, and decade 飛入 only', () => {
    const rows = flights('兄弟');
    expect(chipTexts(rowOf(rows, '生年').outbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '生年').inbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '大限').outbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '大限').inbound)).toEqual(['大忌 太陽']);
    expect(chipTexts(rowOf(rows, '流年').outbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '流年').inbound)).toBe('empty');

    const palaceOut = rowOf(rows, '宮干').outbound;
    expect(palaceOut.kind).toBe('items');
    if (palaceOut.kind === 'items') {
      expect(palaceOut.items.map((item) => ({ text: item.text, self: item.selfTransform, missing: item.missingStar }))).toEqual([
        { text: '宮祿 廉貞 → 遷移', self: false, missing: false },
        { text: '宮權 破軍 → 夫妻', self: false, missing: false },
        { text: '宮科 武曲 → 夫妻', self: false, missing: false },
        { text: '宮忌 太陽 ⟲ 自化', self: true, missing: false },
      ]);
    }
    expect(chipTexts(rowOf(rows, '宮干').inbound)).toEqual([
      '交友宮 祿 → 太陽',
      '遷移宮 權 → 太陽',
      '子女宮 忌 → 太陽',
    ]);
    expect(rowOf(rows, '坐干').outbound.kind).toBe('pending');
    expect(rowOf(rows, '坐干').inbound.kind).toBe('pending');
  });

  it('lists 夫妻 乙 natal 祿 and decade 權科 on the stars sitting there', () => {
    const rows = flights('夫妻');
    expect(chipTexts(rowOf(rows, '生年').inbound)).toEqual(['生祿 武曲']);
    expect(chipTexts(rowOf(rows, '生年').outbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '大限').outbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '大限').inbound)).toEqual(['大權 破軍', '大科 武曲']);
    expect(chipTexts(rowOf(rows, '流年').inbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '宮干').outbound)).toEqual([
      '宮祿 天機 → 父母',
      '宮權 天梁 → 交友',
      '宮科 紫微 → 福德',
      '宮忌 太陰 → 父母',
    ]);
    expect(chipTexts(rowOf(rows, '宮干').inbound)).toEqual([
      '兄弟宮 權 → 破軍',
      '兄弟宮 科 → 武曲',
      '田宅宮 科 → 右弼',
      '官祿宮 祿 → 武曲',
      '交友宮 權 → 武曲',
      '疾厄宮 忌 → 武曲',
      '財帛宮 祿 → 破軍',
      '子女宮 權 → 破軍',
      '子女宮 科 → 武曲',
    ]);
  });

  it('lists 子女 甲 decade 飛出 and 2026 丙 流年 飛入 when that palace is the decade', () => {
    const rows = flights('子女');
    expect(chipTexts(rowOf(rows, '生年').inbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '大限').inbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '大限').outbound)).toEqual([
      '大祿 廉貞 → 遷移',
      '大權 破軍 → 夫妻',
      '大科 武曲 → 夫妻',
      '大忌 太陽 → 兄弟',
    ]);
    expect(chipTexts(rowOf(rows, '流年').outbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '流年').inbound)).toEqual(['流祿 天同', '流科 文昌']);
    expect(chipTexts(rowOf(rows, '宮干').outbound)).toEqual([
      '宮祿 廉貞 → 遷移',
      '宮權 破軍 → 夫妻',
      '宮科 武曲 → 夫妻',
      '宮忌 太陽 → 兄弟',
    ]);
    expect(chipTexts(rowOf(rows, '宮干').inbound)).toEqual([
      '父母宮 祿 → 天同',
      '父母宮 科 → 文昌',
      '福德宮 權 → 天同',
      '遷移宮 忌 → 文昌',
    ]);
  });

  it('marks 父母 丙 宮權 天機 as 自化 and keeps 流年 天機權 as 飛入', () => {
    const rows = flights('父母');
    const outbound = rowOf(rows, '宮干').outbound;
    expect(outbound.kind).toBe('items');
    if (outbound.kind === 'items') {
      const self = outbound.items.find((item) => item.selfTransform);
      expect(self?.text).toBe('宮權 天機 ⟲ 自化');
      expect(outbound.items.map((item) => item.text)).toEqual([
        '宮祿 天同 → 子女',
        '宮權 天機 ⟲ 自化',
        '宮科 文昌 → 子女',
        '宮忌 廉貞 → 遷移',
      ]);
    }
    expect(chipTexts(rowOf(rows, '流年').inbound)).toEqual(['流權 天機']);
    expect(chipTexts(rowOf(rows, '大限').inbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '宮干').inbound)).toEqual([
      '命宮 祿 → 天機',
      '命宮 忌 → 太陰',
      '福德宮 祿 → 太陰',
      '福德宮 科 → 天機',
      '田宅宮 權 → 太陰',
      '田宅宮 忌 → 天機',
      '交友宮 科 → 太陰',
      '財帛宮 科 → 太陰',
      '夫妻宮 祿 → 天機',
      '夫妻宮 忌 → 太陰',
    ]);
  });

  it('keeps 交友 庚 on the current table, with 天相 as 忌', () => {
    const rows = flights('交友');
    expect(chipTexts(rowOf(rows, '生年').inbound)).toEqual(['生科 天梁']);
    expect(chipTexts(rowOf(rows, '宮干').outbound)).toEqual([
      '宮祿 太陽 → 兄弟',
      '宮權 武曲 → 夫妻',
      '宮科 太陰 → 父母',
      '宮忌 天相 → 官祿',
    ]);
    expect(chipTexts(rowOf(rows, '宮干').inbound)).toEqual([
      '命宮 權 → 天梁',
      '官祿宮 科 → 天梁',
      '疾厄宮 祿 → 天梁',
      '夫妻宮 權 → 天梁',
    ]);
  });

  it('blanks 生年, 大限, and 流年 when those layers are off, and still lists 宮干', () => {
    const rows = flights('兄弟', {
      showNatal: false,
      showDecade: false,
      showYear: false,
      decadeIndex: indexOf('子女'),
      year: 2026,
    });
    expect(chipTexts(rowOf(rows, '生年').inbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '大限').inbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '大限').outbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '流年').inbound)).toBe('empty');
    expect(chipTexts(rowOf(rows, '宮干').outbound)).toEqual([
      '宮祿 廉貞 → 遷移',
      '宮權 破軍 → 夫妻',
      '宮科 武曲 → 夫妻',
      '宮忌 太陽 ⟲ 自化',
    ]);
    expect(rows.map((row) => row.label)).toEqual(['生年', '大限', '流年', '宮干', '坐干']);
  });

  it('follows the chosen 流年 and marks 大限 自化 when the decade palace is this palace', () => {
    const yearRows = flights('兄弟', { ...ALL_ON, year: 2024 });
    expect(chipTexts(rowOf(yearRows, '流年').inbound)).toEqual(['流忌 太陽']);

    const decadeRows = flights('兄弟', { ...ALL_ON, decadeIndex: indexOf('兄弟') });
    const outbound = rowOf(decadeRows, '大限').outbound;
    expect(outbound.kind).toBe('items');
    if (outbound.kind === 'items') {
      expect(outbound.items.map((item) => ({ text: item.text, self: item.selfTransform }))).toEqual([
        { text: '大祿 廉貞 → 遷移', self: false },
        { text: '大權 破軍 → 夫妻', self: false },
        { text: '大科 武曲 → 夫妻', self: false },
        { text: '大忌 太陽 ⟲ 自化', self: true },
      ]);
    }
    expect(chipTexts(rowOf(decadeRows, '大限').inbound)).toEqual(['大忌 太陽']);
  });

  it('shows a missing transformed star as 未見 and does not invent a landing palace', () => {
    const stripped = {
      ...chart,
      palaces: chart.palaces.map((palace) => ({
        ...palace,
        stars: palace.stars.filter((star) => star.name !== '廉貞'),
      })),
    };
    const before = JSON.stringify(chart.palaces);
    const rows = palaceFlightRows(stripped, indexOf('兄弟'), ALL_ON);
    expect(chipTexts(rowOf(rows, '宮干').outbound)[0]).toBe(`宮祿 廉貞 → ${FLIGHT_MISSING_STAR_LABEL}`);
    const outbound = rowOf(rows, '宮干').outbound;
    if (outbound.kind === 'items') {
      expect(outbound.items[0].missingStar).toBe(true);
      expect(outbound.items[0].text).not.toContain('遷移');
    }

    const landing = palaceFlightRows(stripped, indexOf('遷移'), ALL_ON);
    const inbound = rowOf(landing, '宮干').inbound;
    const inboundTexts = inbound.kind === 'items' ? inbound.items.map((item) => item.text) : [];
    expect(inboundTexts.some((text) => text.includes('廉貞'))).toBe(false);
    expect(JSON.stringify(chart.palaces)).toBe(before);
  });

  it('leaves 坐干 pending for every palace', () => {
    expect(sittingStemFlights()).toEqual({
      outbound: { kind: 'pending' },
      inbound: { kind: 'pending' },
    });
    for (const palace of chart.palaces) {
      const sitting = rowOf(palaceFlightRows(chart, palace.index, ALL_ON), '坐干');
      expect(sitting.outbound).toEqual({ kind: 'pending' });
      expect(sitting.inbound).toEqual({ kind: 'pending' });
    }
  });

  it('does not read or write decade and year scope stored on the stars', () => {
    const spouse = chart.palaces[indexOf('夫妻')];
    const wuQu = spouse.stars.find((star) => star.name === '武曲');
    expect(wuQu?.scopeSiHua?.[Scope.DECADE]).toBe(SiHuaType.KE);
    expect(wuQu?.scopeSiHua?.[Scope.NATAL]).toBe(SiHuaType.LU);

    const moved = flights('夫妻', { ...ALL_ON, decadeIndex: indexOf('父母'), year: 2025 });
    expect(chipTexts(rowOf(moved, '大限').inbound)).toBe('empty');
    expect(chipTexts(rowOf(moved, '流年').inbound)).toBe('empty');
    expect(wuQu?.scopeSiHua?.[Scope.DECADE]).toBe(SiHuaType.KE);
    expect(wuQu?.scopeSiHua?.[Scope.YEAR]).toBeUndefined();
  });
});
