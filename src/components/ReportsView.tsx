import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { TableSchema, UserProfile } from '../types/database';
import { evaluateFormula, formatCellDisplay } from '../utils/formulaEngine';
import { exportTableToPDF } from '../utils/importExport';
import { BarChart, PieOrDoughnutChart } from './Charts';

type ReportKind = 'sales' | 'expenses' | 'inventory' | 'attendance';

interface ReportsViewProps {
  tables: TableSchema[];
  user: UserProfile;
  onOpenUpgrade: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  tables,
  user,
  onOpenUpgrade,
}) => {
  const [reportKind, setReportKind] = useState<ReportKind>('sales');

  const selectedTable = useMemo(() => {
    const byType = tables.find((t) => t.templateType === reportKind);
    if (byType) return byType;
    const byName = tables.find((t) =>
      t.name.toLowerCase().includes(reportKind)
    );
    return byName ?? tables[0] ?? null;
  }, [tables, reportKind]);

  const reportData = useMemo(() => {
    if (!selectedTable) return null;

    const categoryCol =
      selectedTable.columns.find((c) => c.type === 'select') ??
      selectedTable.columns.find((c) => c.type === 'text') ??
      selectedTable.columns[0];

    const metricCol =
      selectedTable.columns.find((c) => c.type === 'currency') ??
      selectedTable.columns.find((c) => c.type === 'number' || c.type === 'percentage') ??
      selectedTable.columns.find((c) => c.type === 'formula');

    const grouped = new Map<string, number>();
    let total = 0;

    for (const rec of selectedTable.records) {
      const cat = String(rec.cells[categoryCol?.id] || 'Other');
      let val = 0;
      if (metricCol) {
        if (metricCol.type === 'formula' && metricCol.formula) {
          val =
            Number(
              evaluateFormula(metricCol.formula, {
                columns: selectedTable.columns,
                records: selectedTable.records,
                currentRecord: rec,
              })
            ) || 0;
        } else {
          val = Number(rec.cells[metricCol.id]) || 0;
        }
      } else {
        val = 1;
      }
      total += val;
      grouped.set(cat, (grouped.get(cat) ?? 0) + val);
    }

    const chart = Array.from(grouped.entries()).map(([label, value]) => ({
      label,
      value,
    }));

    const prefix = metricCol?.type === 'currency' ? (metricCol.currencySymbol ?? '$') : '';
    const suffix = metricCol?.type === 'percentage' ? '%' : '';
    const avg =
      selectedTable.records.length > 0 ? total / selectedTable.records.length : 0;

    const kpis = [
      { label: 'Records Included', value: selectedTable.records.length.toLocaleString() },
      {
        label: metricCol ? `Total ${metricCol.name}` : 'Total Count',
        value: `${prefix}${total.toLocaleString(undefined, { maximumFractionDigits: 2 })}${suffix}`,
      },
      {
        label: metricCol ? `Average ${metricCol.name}` : 'Average',
        value: `${prefix}${avg.toLocaleString(undefined, { maximumFractionDigits: 2 })}${suffix}`,
      },
    ];

    return { chart, kpis, prefix };
  }, [selectedTable]);

  const titleMap: Record<ReportKind, string> = {
    sales: 'Sales Performance Report',
    expenses: 'Expense Breakdown Report',
    inventory: 'Inventory Valuation Report',
    attendance: 'Attendance Summary Report',
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Analytics Reports
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generate structured summaries and export formatted PDFs
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!selectedTable || !reportData) return;
            if (user.plan === 'free') {
              onOpenUpgrade();
              return;
            }
            exportTableToPDF(selectedTable, titleMap[reportKind], reportData.kpis);
          }}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Export Report PDF {user.plan === 'free' ? '(Pro)' : ''}
        </button>
      </div>

      {/* Report Selector Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
        {(
          [
            { id: 'sales', label: 'Sales Report' },
            { id: 'expenses', label: 'Expense Report' },
            { id: 'inventory', label: 'Inventory Report' },
            { id: 'attendance', label: 'Attendance Report' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setReportKind(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              reportKind === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!selectedTable || !reportData ? (
        <div className="p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
          Create or import a table to generate reports.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {reportData.kpis.map((k) => (
              <div
                key={k.label}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {k.label}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {k.value}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {titleMap[reportKind]} — Category Comparison
              </h2>
              <BarChart data={reportData.chart} prefix={reportData.prefix} />
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Share Distribution
              </h2>
              <PieOrDoughnutChart
                data={reportData.chart}
                doughnut
                prefix={reportData.prefix}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Source Table: {selectedTable.name}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                {selectedTable.records.length} records
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    {selectedTable.columns.slice(0, 6).map((c) => (
                      <th key={c.id} className="px-4 py-2.5 font-semibold text-slate-700 dark:text-slate-200">
                        {c.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedTable.records.slice(0, 15).map((rec) => (
                    <tr key={rec.id}>
                      {selectedTable.columns.slice(0, 6).map((c) => {
                        const raw =
                          c.type === 'formula' && c.formula
                            ? evaluateFormula(c.formula, {
                                columns: selectedTable.columns,
                                records: selectedTable.records,
                                currentRecord: rec,
                              })
                            : rec.cells[c.id];
                        return (
                          <td
                            key={c.id}
                            className="px-4 py-2.5 text-slate-700 dark:text-slate-300 font-mono tabular-nums"
                          >
                            {formatCellDisplay(raw, c) || '-'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
