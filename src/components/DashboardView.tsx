import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  FileSpreadsheet,
  Plus,
  QrCode,
  Upload,
} from 'lucide-react';
import {
  ActivityItem,
  ReminderItem,
  TableSchema,
} from '../types/database';
import { evaluateFormula } from '../utils/formulaEngine';
import { BarChart, ChartDatum, LineChart, PieOrDoughnutChart } from './Charts';

interface DashboardViewProps {
  tables: TableSchema[];
  reminders: ReminderItem[];
  activities: ActivityItem[];
  onOpenTable: (tableId: string) => void;
  onCreateFromTemplates: () => void;
  onImportClick: () => void;
  onOpenScanner: () => void;
  onToggleReminder: (id: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  tables,
  reminders,
  activities,
  onOpenTable,
  onCreateFromTemplates,
  onImportClick,
  onOpenScanner,
  onToggleReminder,
}) => {
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie' | 'doughnut'>('bar');

  const metrics = useMemo(() => {
    let totalRecords = 0;
    let totalRevenue = 0;
    let totalExpenses = 0;
    let inventoryValue = 0;
    let inventoryUnits = 0;

    for (const tbl of tables) {
      totalRecords += tbl.records.length;

      if (tbl.templateType === 'sales' || /sales|crm|revenue/i.test(tbl.name)) {
        const dealCol = tbl.columns.find((c) => /deal|revenue|amount|value/i.test(c.name) && c.type !== 'formula');
        if (dealCol) {
          for (const rec of tbl.records) {
            totalRevenue += Number(rec.cells[dealCol.id]) || 0;
          }
        }
      }

      if (tbl.templateType === 'expenses' || /expense|spend|cost/i.test(tbl.name)) {
        const amtCol = tbl.columns.find((c) => /amount|total|cost/i.test(c.name) && c.type !== 'formula');
        if (amtCol) {
          for (const rec of tbl.records) {
            totalExpenses += Number(rec.cells[amtCol.id]) || 0;
          }
        }
      }

      if (tbl.templateType === 'inventory' || /inventory|stock/i.test(tbl.name)) {
        const qtyCol = tbl.columns.find((c) => /qty|quantity|stock/i.test(c.name));
        const totalCol = tbl.columns.find((c) => c.type === 'formula' && /total|value/i.test(c.name));
        const priceCol = tbl.columns.find((c) => c.type === 'currency');
        for (const rec of tbl.records) {
          const q = qtyCol ? Number(rec.cells[qtyCol.id]) || 0 : 0;
          inventoryUnits += q;
          if (totalCol && totalCol.formula) {
            inventoryValue +=
              Number(
                evaluateFormula(totalCol.formula, {
                  columns: tbl.columns,
                  records: tbl.records,
                  currentRecord: rec,
                })
              ) || 0;
          } else if (priceCol) {
            inventoryValue += q * (Number(rec.cells[priceCol.id]) || 0);
          }
        }
      }
    }

    return {
      totalRecords,
      totalRevenue,
      totalExpenses,
      inventoryValue,
      inventoryUnits,
    };
  }, [tables]);

  const chartData: ChartDatum[] = useMemo(() => {
    const salesTable = tables.find((t) => t.templateType === 'sales') ?? tables[0];
    if (!salesTable) return [];
    const labelCol =
      salesTable.columns.find((c) => c.type === 'select' || c.type === 'text') ??
      salesTable.columns[0];
    const valueCol =
      salesTable.columns.find((c) => c.type === 'currency' || c.type === 'number') ??
      salesTable.columns.find((c) => c.type === 'formula');

    if (!labelCol || !valueCol) {
      return tables.map((t) => ({ label: t.name, value: t.records.length }));
    }

    const grouped = new Map<string, number>();
    for (const rec of salesTable.records) {
      const key = String(rec.cells[labelCol.id] || 'Other');
      const val =
        valueCol.type === 'formula' && valueCol.formula
          ? Number(
              evaluateFormula(valueCol.formula, {
                columns: salesTable.columns,
                records: salesTable.records,
                currentRecord: rec,
              })
            ) || 0
          : Number(rec.cells[valueCol.id]) || 0;
      grouped.set(key, (grouped.get(key) ?? 0) + val);
    }
    return Array.from(grouped.entries()).map(([label, value]) => ({ label, value }));
  }, [tables]);

  const inventoryBreakdown: ChartDatum[] = useMemo(() => {
    const inv = tables.find((t) => t.templateType === 'inventory');
    if (!inv) return tables.map((t) => ({ label: t.name, value: t.records.length }));
    const catCol = inv.columns.find((c) => c.type === 'select');
    const qtyCol = inv.columns.find((c) => /qty|quantity/i.test(c.name));
    if (!catCol || !qtyCol) return [];
    const map = new Map<string, number>();
    for (const r of inv.records) {
      const k = String(r.cells[catCol.id] || 'Uncategorized');
      map.set(k, (map.get(k) ?? 0) + (Number(r.cells[qtyCol.id]) || 0));
    }
    return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
  }, [tables]);

  const openReminders = reminders.filter((r) => !r.completed);

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      {/* Header + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Workspace Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Live database metrics across {tables.length} active tables
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenScanner}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            Scan Barcode
          </button>
          <button
            type="button"
            onClick={onImportClick}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Import Excel / CSV
          </button>
          <button
            type="button"
            onClick={onCreateFromTemplates}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Table
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Records</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.totalRecords.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {tables.length} tables · Offline IndexedDB
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Pipeline Revenue</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-teal-700 dark:text-teal-400">
            ${metrics.totalRevenue.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Active Sales CRM deals
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Logged Expenses</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            ${metrics.totalExpenses.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Operating spend before tax
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Inventory Valuation</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            ${metrics.inventoryValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {metrics.inventoryUnits.toLocaleString()} units in stock
          </div>
        </div>
      </div>

      {/* Interactive Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Revenue & Pipeline Analytics
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch visualization between Bar, Line, Pie, and Doughnut charts
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(['bar', 'line', 'pie', 'doughnut'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setChartType(t)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg capitalize transition-colors ${
                    chartType === t
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {chartType === 'bar' && <BarChart data={chartData} />}
          {chartType === 'line' && <LineChart data={chartData} />}
          {chartType === 'pie' && <PieOrDoughnutChart data={chartData} />}
          {chartType === 'doughnut' && <PieOrDoughnutChart data={chartData} doughnut />}
        </section>

        <section className="lg:col-span-5 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Inventory Stock Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Units grouped by category
            </p>
          </div>
          <PieOrDoughnutChart data={inventoryBreakdown} doughnut prefix="" />
        </section>
      </div>

      {/* Tables Quick Access + Reminders + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Tables
            </h2>
            <button
              type="button"
              onClick={onCreateFromTemplates}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
            >
              Browse all templates
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {tables.slice(0, 5).map((tbl) => (
              <button
                key={tbl.id}
                type="button"
                onClick={() => onOpenTable(tbl.id)}
                className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 -mx-2 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {tbl.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {tbl.records.length} records · {tbl.columns.length} fields
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Upcoming Reminders ({openReminders.length})
            </h2>
            <Bell className="w-4 h-4 text-slate-400" />
          </div>

          {openReminders.length === 0 ? (
            <p className="text-xs text-slate-400">
              All reminders completed. Set reminders directly from any record form.
            </p>
          ) : (
            <div className="space-y-2.5">
              {openReminders.slice(0, 4).map((rem) => (
                <label
                  key={rem.id}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={rem.completed}
                    onChange={() => onToggleReminder(rem.id)}
                    className="mt-0.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {rem.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                      {rem.type.replace('_', ' ')} · Due {rem.dueAt.replace('T', ' ')}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}

          {activities.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Recent Activity
              </h3>
              <div className="space-y-1.5">
                {activities.slice(0, 3).map((act) => (
                  <div key={act.id} className="text-xs text-slate-600 dark:text-slate-300 flex justify-between gap-2">
                    <span className="truncate">
                      <strong className="font-medium">{act.action}</strong> in {act.tableName}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono tabular-nums shrink-0">
                      {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
