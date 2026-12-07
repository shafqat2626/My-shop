import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Save,
  Trash2,
  Calculator,
  ArrowLeft,
} from 'lucide-react';
import {
  COLUMN_TYPE_META,
  ColumnDefinition,
  ColumnType,
  Folder,
  TableSchema,
} from '../types/database';
import {
  evaluateFormula,
  SUPPORTED_FORMULA_FUNCTIONS,
} from '../utils/formulaEngine';

interface TableEditorViewProps {
  table: TableSchema;
  folders: Folder[];
  onSave: (updated: TableSchema) => void;
  onBack: () => void;
}

export const TableEditorView: React.FC<TableEditorViewProps> = ({
  table,
  folders,
  onSave,
  onBack,
}) => {
  const [name, setName] = useState(table.name);
  const [description, setDescription] = useState(table.description);
  const [folderId, setFolderId] = useState(table.folderId);
  const [frozenColumns, setFrozenColumns] = useState(table.frozenColumns);
  const [formLayout, setFormLayout] = useState<'single' | 'two-column'>(table.formLayout);
  const [columns, setColumns] = useState<ColumnDefinition[]>(table.columns);
  const [activeFormulaColId, setActiveFormulaColId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const addColumn = () => {
    const newCol: ColumnDefinition = {
      id: `col_${Math.random().toString(36).slice(2, 8)}`,
      name: `Column ${columns.length + 1}`,
      type: 'text',
      required: false,
      width: 150,
    };
    setColumns([...columns, newCol]);
  };

  const updateCol = (id: string, patch: Partial<ColumnDefinition>) => {
    setColumns((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const next = { ...c, ...patch };
        if (
          (next.type === 'select' || next.type === 'multiselect') &&
          (!next.options || next.options.length === 0)
        ) {
          next.options = ['Option A', 'Option B', 'Option C'];
        }
        if (next.type === 'currency' && !next.currencySymbol) {
          next.currencySymbol = '$';
        }
        if (next.type === 'formula' && next.formula === undefined) {
          next.formula = '';
        }
        return next;
      })
    );
  };

  const moveCol = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= columns.length) return;
    const copy = [...columns];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setColumns(copy);
  };

  const removeCol = (id: string) => {
    if (columns.length <= 1) {
      setErrorMsg('A table must have at least one column.');
      return;
    }
    setColumns(columns.filter((c) => c.id !== id));
  };

  const handleSave = () => {
    if (!name.trim()) {
      setErrorMsg('Table name is required.');
      return;
    }
    if (columns.some((c) => !c.name.trim())) {
      setErrorMsg('All columns must have a name.');
      return;
    }
    setErrorMsg(null);
    onSave({
      ...table,
      name: name.trim(),
      description: description.trim(),
      folderId,
      frozenColumns: Math.min(frozenColumns, Math.max(0, columns.length - 1)),
      formLayout,
      columns,
      updatedAt: new Date().toISOString(),
    });
  };

  const previewSampleRecord = table.records[0] ?? {
    id: 'sample',
    createdAt: '',
    updatedAt: '',
    cells: {},
  };

  const groupedTypes = (Object.keys(COLUMN_TYPE_META) as ColumnType[]).reduce<
    Record<string, ColumnType[]>
  >((acc, t) => {
    const g = COLUMN_TYPE_META[t].group;
    acc[g] = acc[g] || [];
    acc[g].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Table Schema Editor
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure fields, 19 column types, formulas, and form layout
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          Save Schema
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Table Metadata Settings */}
      <section className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          General Configuration
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Table Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Folder Category
            </label>
            <select
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
            >
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Frozen Columns
            </label>
            <select
              value={frozenColumns}
              onChange={(e) => setFrozenColumns(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
            >
              <option value={0}>None (0 columns)</option>
              <option value={1}>First 1 column</option>
              <option value={2}>First 2 columns</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Auto-Form Layout
            </label>
            <select
              value={formLayout}
              onChange={(e) => setFormLayout(e.target.value as 'single' | 'two-column')}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
            >
              <option value="single">Single Column</option>
              <option value="two-column">Two Columns (Grid)</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of what this table stores"
            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
          />
        </div>
      </section>

      {/* Columns Builder */}
      <section className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Columns ({columns.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reorder fields, assign validation, or attach live Excel formulas
            </p>
          </div>
          <button
            type="button"
            onClick={addColumn}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-teal-700/30 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Column
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {columns.map((col, idx) => (
            <div key={col.id} className="py-4 first:pt-1 last:pb-1 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-4">
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Field Name
                  </label>
                  <input
                    type="text"
                    value={col.name}
                    onChange={(e) => updateCol(col.id, { name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Column Type (19 types)
                  </label>
                  <select
                    value={col.type}
                    onChange={(e) =>
                      updateCol(col.id, { type: e.target.value as ColumnType })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
                  >
                    {Object.entries(groupedTypes).map(([group, types]) => (
                      <optgroup key={group} label={group}>
                        {types.map((t) => (
                          <option key={t} value={t}>
                            {COLUMN_TYPE_META[t].label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2 flex items-center gap-2 pt-4">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(col.required)}
                      onChange={(e) => updateCol(col.id, { required: e.target.checked })}
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    Required
                  </label>
                </div>

                <div className="md:col-span-2 flex items-center justify-end gap-1 pt-4">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveCol(idx, -1)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === columns.length - 1}
                    onClick={() => moveCol(idx, 1)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCol(col.id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                    title="Delete column"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Extra type-specific configuration */}
              {(col.type === 'select' || col.type === 'multiselect') && (
                <div className="pl-0 md:pl-2">
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Options (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={(col.options ?? []).join(', ')}
                    onChange={(e) =>
                      updateCol(col.id, {
                        options: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Option 1, Option 2, Option 3"
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              )}

              {col.type === 'currency' && (
                <div className="flex items-center gap-3 pl-0 md:pl-2">
                  <label className="text-[11px] text-slate-500 dark:text-slate-400">
                    Currency Symbol
                  </label>
                  <select
                    value={col.currencySymbol ?? '$'}
                    onChange={(e) =>
                      updateCol(col.id, { currencySymbol: e.target.value })
                    }
                    className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="$">$ (USD)</option>
                    <option value="€">€ (EUR)</option>
                    <option value="£">£ (GBP)</option>
                    <option value="₹">₹ (INR)</option>
                    <option value="¥">¥ (JPY)</option>
                  </select>
                </div>
              )}

              {col.type === 'formula' && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400">
                      <Calculator className="w-3.5 h-3.5" />
                      Formula Expression
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      Preview (Row 1):{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {String(
                          evaluateFormula(col.formula ?? '', {
                            columns,
                            records: table.records,
                            currentRecord: previewSampleRecord,
                          })
                        )}
                      </strong>
                    </span>
                  </div>
                  <input
                    type="text"
                    value={col.formula ?? ''}
                    onFocus={() => setActiveFormulaColId(col.id)}
                    onChange={(e) => updateCol(col.id, { formula: e.target.value })}
                    placeholder='e.g. IF(Qty * Price > 10000, "Large Order", "Small Order")'
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
                  />
                  {activeFormulaColId === col.id && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {SUPPORTED_FORMULA_FUNCTIONS.map((fn) => (
                        <button
                          key={fn.name}
                          type="button"
                          onClick={() =>
                            updateCol(col.id, {
                              formula: `${col.formula ?? ''}${fn.name}`,
                            })
                          }
                          title={fn.desc}
                          className="px-2 py-1 text-[11px] font-mono rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-teal-600 text-slate-700 dark:text-slate-300"
                        >
                          {fn.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
