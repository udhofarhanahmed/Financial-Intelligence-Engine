// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MetricsExplorerTab } from '../MetricsExplorerTab';
import { PeerComparisonTab } from '../PeerComparisonTab';
import { ReportsExportTab } from '../ReportsExportTab';
import { ScenarioSandboxTab } from '../ScenarioSandboxTab';
import { DEMO_DATA } from '../../../constants/demoData';
import { calculateMetrics } from '../../../utils/financial';
import { applyMapping } from '../../../utils/mapping';
import type { ColumnMapping, FinancialMetrics } from '../../../types';

vi.mock('recharts', () => {
  const ChartContainer = ({ children }: { children?: ReactNode }) => children ?? null;
  const ChartLeaf = () => null;

  return {
    ResponsiveContainer: ChartContainer,
    RadarChart: ChartContainer,
    Radar: ChartLeaf,
    PolarGrid: ChartLeaf,
    PolarAngleAxis: ChartLeaf,
    PolarRadiusAxis: ChartLeaf,
    BarChart: ChartContainer,
    Bar: ChartLeaf,
    XAxis: ChartLeaf,
    YAxis: ChartLeaf,
    CartesianGrid: ChartLeaf,
    LineChart: ChartContainer,
    Line: ChartLeaf,
    Legend: ChartLeaf,
    Cell: ChartLeaf,
  };
});

afterEach(cleanup);

const mapping: ColumnMapping = {
  company: 'company',
  period: 'period',
  revenue: 'revenue',
  cogs: 'cogs',
  grossProfit: 'grossProfit',
  operatingIncome: 'operatingIncome',
  netIncome: 'netIncome',
  totalAssets: 'totalAssets',
  currentAssets: 'currentAssets',
  inventory: 'inventory',
  cash: 'cash',
  accountsReceivable: 'accountsReceivable',
  totalLiabilities: 'totalLiabilities',
  currentLiabilities: 'currentLiabilities',
  totalDebt: 'totalDebt',
  shareholdersEquity: 'shareholdersEquity',
  interestExpense: 'interestExpense',
  operatingCashFlow: 'operatingCashFlow',
  capex: 'capex',
};

const demoRows = DEMO_DATA.slice(0, 6);
const mappedRows = applyMapping(demoRows, mapping);
const demoMetrics = mappedRows.map((row, index) =>
  calculateMetrics(row, index > 0 ? mappedRows[index - 1] : null)
);

function expectTransition(initial: ReactNode, loaded: ReactNode, loadedContent: string) {
  const view = render(initial);
  expect(() => view.rerender(loaded)).not.toThrow();
  expect(screen.getByText(loadedContent)).toBeTruthy();
}

describe('tab empty-to-data transitions', () => {
  it('keeps Metrics Explorer hook order stable', () => {
    expectTransition(
      <MetricsExplorerTab metrics={[]} />,
      <MetricsExplorerTab metrics={demoMetrics as FinancialMetrics[]} />,
      'Metric (Click cell for provenance)'
    );
  });

  it('keeps Peer Comparison hook order and selects companies after data loads', () => {
    expectTransition(
      <PeerComparisonTab metrics={[]} />,
      <PeerComparisonTab metrics={demoMetrics as FinancialMetrics[]} />,
      'Select Companies (up to 5):'
    );
    expect(screen.getByRole('button', { name: 'TechCorp' }).className).toContain('bg-indigo-600');
  });

  it('keeps Scenario Sandbox hook order and selects a company after data loads', () => {
    expectTransition(
      <ScenarioSandboxTab rawData={[]} mapping={mapping} industry="default" />,
      <ScenarioSandboxTab rawData={demoRows} mapping={mapping} industry="default" />,
      'Scenario Sandbox'
    );
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('TechCorp');
  });

  it('keeps Reports Export hook order stable', () => {
    expectTransition(
      <ReportsExportTab metrics={[]} industry="default" />,
      <ReportsExportTab metrics={demoMetrics as FinancialMetrics[]} industry="default" />,
      'Professional Financial Exports'
    );
  });
});
