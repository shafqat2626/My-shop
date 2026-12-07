import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  ClipboardPaste,
  Columns,
  Download,
  FileText,
  Filter,
  Plus,
  Search,
  Settings2,
  Trash2,
  Zap,
  X,
} from 'lucide-react';
import { ColumnDefinition, TableRecord, TableSchema } from '../types/database';
import { evaluateFormula, formatCellDisplay } from '../utils/formulaEngine';
import {
  exportTableToCSV,
  exportTableToExcel,
  exportTableToJSON,
  exportTableToPDF,
} from '../utils/importExport';
import { SignatureField } from './fields/SignatureField';
import { LocationField } from './fields/LocationField';
import { BarcodeQrField } from './fields/BarcodeQrField';

interface SpreadsheetViewProps {
  table: TableSchema;
  onUpdateTable: (updated: TableSchema) => void;
  onOpenForm: (recordId?: string) => void;
  onOpenEditor: () => void;
  onOpenScanner: () => void;
}

export const SpreadsheetView: React.FC<SpreadsheetViewProps> = ({
  table,
  onUpdateTable,
  onOpenForm,
  onOpenEditor,
  onOpenScanner,
}) => {
  const [search, setSearch] = useState('');
  const [filterColId, setFilterColId] = useState<string>('');
  const [filterQuery, setFilterQuery] = useState<string>('');
  const [sortColId, setSortColId] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingCell, setEditingCell] = useState<{ rowId: string; colId: string } | null>(null);
  const [modalCell, setModalCell] = useState<{ rowId: string; col: ColumnDefinition } | null>(null);
  const [bulkColId, setBulkColId] = useState<string>(table.columns[0]?.id ?? '');
  const [bulkValue, setBulkValue] = useState<string>('');
  const [clipboardRow, setClipboardRow] = useState<Record<string, unknown> | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const resizingRef = useRef<{ colId: string; startX: number; startWidth: number } | null>(null);

  const resolvedMap = useMemo(() => {
    const map = new Map<string, Record<string, unknown>>();
    for (const rec of table.records) {
      const rowVals: Record<string, unknown> = {};
      for (const col of table.columns) {
        if (col.type === 'formula' && col.formula) {
          rowVals[col.id] = evaluateFormula(col.formula, {
            columns: table.columns,
            records: table.records,
            currentRecord: rec,
          });
        } else {
          rowVals[col.id] = rec.cells[col.id];
        }
      }
      map.set(rec.id, rowVals);
    }
    return map;
  }, [table]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fq = filterQuery.trim().toLowerCase();

    const list = table.records.filter((rec) => {
      const vals = resolvedMap.get(rec.id) ?? rec.cells;
      if (q) {
        const matchAny = table.columns.some((c) =>
          formatCellDisplay(vals[c.id], c).toLowerCase().includes(q)
        );
        if (!matchAny) return false;
      }
      if (filterColId && fq) {
        const col = table.columns.find((c) => c.id === filterColId);
        if (col) {
          const disp = formatCellDisplay(vals[col.id], col).toLowerCase();
          if (!disp.includes(fq)) return false;
        }
      }
      return true;
    });

    if (sortColId) {
      const col = table.columns.find((c) => c.id === sortColId);
      list.sort((a, b) => {
        const va = (resolvedMap.get(a.id) ?? a.cells)[sortColId];
        const vb = (resolvedMap.get(b.id) ?? b.cells)[sortColId];
        const isNum =
          col &&
          ['number', 'currency', 'percentage', 'autoincrement'].includes(col.type);
        let cmp = 0;
        if (isNum || (typeof va === 'number' && typeof vb === 'number')) {
          cmp = (Number(va) || 0) - (Number(vb) || 0);
        } else {
          cmp = String(va ?? '').localeCompare(String(vb ?? ''));
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }

    return list;
  }, [table.records, table.columns, resolvedMap, search, filterColId, filterQuery, sortColId, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, safePage, pageSize]);

  const toggleSort = (colId: string) => {
    if (sortColId === colId) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColId(colId);
      setSortDir('asc');
    }
  };

  const updateCell = (rowId: string, colId: string, value: unknown) => {
    const now = new Date().toISOString();
    onUpdateTable({
      ...table,
      updatedAt: now,
      records: table.records.map((r) =>
        r.id === rowId
          ? { ...r, updatedAt: now, cells: { ...r.cells, [colId]: value } }
          : r
      ),
    });
  };

  const addQuickRow = () => {
    const now = new Date().toISOString();
    const cells: Record<string, unknown> = {};
    for (const col of table.columns) {
      if (col.type === 'autoincrement') {
        const maxVal = table.records.reduce(
          (max, r) => Math.max(max, Number(r.cells[col.id]) || 0),
          0
        );
        cells[col.id] = maxVal + 1;
      } else if (col.type === 'date') {
        cells[col.id] = now.slice(0, 10);
      } else if (col.type === 'checkbox') {
        cells[col.id] = false;
      } else if (col.type === 'select' && col.options?.length) {
        cells[col.id] = col.options[0];
      } else {
        cells[col.id] = '';
      }
    }
    const newRec: TableRecord = {
      id: `rec_${Math.random().toString(36).slice(2, 9)}`,
      createdAt: now,
      updatedAt: now,
      cells,
    };
    onUpdateTable({
      ...table,
      updatedAt: now,
      records: [newRec, ...table.records],
    });
    setPage(1);
  };

  const generateBenchmarkRows = (count: number) => {
    const now = new Date().toISOString();
    const baseMax = table.records.reduce((m, r) => {
      const autoCol = table.columns.find((c) => c.type === 'autoincrement');
      return autoCol ? Math.max(m, Number(r.cells[autoCol.id]) || 0) : m;
    }, 1000);

    const newRows: TableRecord[] = Array.from({ length: count }, (_, idx) => {
      const cells: Record<string, unknown> = {};
      for (const col of table.columns) {
        if (col.type === 'autoincrement') cells[col.id] = baseMax + idx + 1;
        else if (col.type === 'number') cells[col.id] = Math.floor(1 + Math.random() * 120);
        else if (col.type === 'currency') cells[col.id] = Math.floor(25 + Math.random() * 850);
        else if (col.type === 'percentage') cells[col.id] = Math.floor(10 + Math.random() * 90);
        else if (col.type === 'checkbox') cells[col.id] = idx % 3 === 0;
        else if (col.type === 'select' && col.options?.length) {
          cells[col.id] = col.options[idx % col.options.length];
        } else if (col.type === 'date') {
          cells[col.id] = now.slice(0, 10);
        } else if (col.type === 'barcode') {
          cells[col.id] = `SKU-${100000 + idx}`;
        } else if (col.type === 'text') {
          cells[col.id] = `Record #${idx + 1}`;
        }
      }
      return {
        id: `rec_b_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: now,
        updatedAt: now,
        cells,
      };
    });

    onUpdateTable({
      ...table,
      updatedAt: now,
      records: [...table.records, ...newRows],
    });
  };

  const applyBulkEdit = () => {
    if (selectedIds.size === 0 || !bulkColId) return;
    const col = table.columns.find((c) => c.id === bulkColId);
    if (!col || col.type === 'formula' || col.type === 'autoincrement') return;

    let parsedVal: unknown = bulkValue;
    if (col.type === 'number' || col.type === 'currency' || col.type === 'percentage') {
      parsedVal = Number(bulkValue) || 0;
    } else if (col.type === 'checkbox') {
      parsedVal = bulkValue.toLowerCase() === 'true' || bulkValue === '1' || bulkValue.toLowerCase() === 'yes';
    }

    const now = new Date().toISOString();
    onUpdateTable({
      ...table,
      updatedAt: now,
      records: table.records.map((r) =>
        selectedIds.has(r.id)
          ? { ...r, updatedAt: now, cells: { ...r.cells, [bulkColId]: parsedVal } }
          : r
      ),
    });
    setBulkValue('');
  };

  const deleteSelected = () => {
    if (selectedIds.size === 0) return;
    onUpdateTable({
      ...table,
      updatedAt: new Date().toISOString(),
      records: table.records.filter((r) => !selectedIds.has(r.id)),
    });
    setSelectedIds(new Set());
  };

  const copySelectedRow = () => {
    const firstId = Array.from(selectedIds)[0];
    const rec = table.records.find((r) => r.id === firstId);
    if (!rec) return;
    setClipboardRow({ ...rec.cells });
    try {
      navigator.clipboard?.writeText(JSON.stringify(rec.cells));
    } catch {
      // Clipboard optional
    }
  };

  const pasteCopiedRow = () => {
    if (!clipboardRow) return;
    const now = new Date().toISOString();
    const cells = { ...clipboardRow };
    const autoCol = table.columns.find((c) => c.type === 'autoincrement');
    if (autoCol) {
      const maxVal = table.records.reduce(
        (m, r) => Math.max(m, Number(r.cells[autoCol.id]) || 0),
        0
      );
      cells[autoCol.id] = maxVal + 1;
    }
    onUpdateTable({
      ...table,
      updatedAt: now,
      records: [
        {
          id: `rec_${Math.random().toString(36).slice(2, 9)}`,
          createdAt: now,
          updatedAt: now,
          cells,
        },
        ...table.records,
      ],
    });
  };

  const startResize = (e: React.PointerEvent, col: ColumnDefinition) => {
    e.stopPropagation();
    const startW = col.width ?? 140;
    resizingRef.current = { colId: col.id, startX: e.clientX, startWidth: startW };

    const onMove = (ev: PointerEvent) => {
      if (!resizingRef.current) return;
      const delta = ev.clientX - resizingRef.current.startX;
      const nextWidth = Math.max(70, Math.min(460, resizingRef.current.startWidth + delta));
      onUpdateTable({
        ...table,
        columns: table.columns.map((c) =>
          c.id === resizingRef.current?.colId ? { ...c, width: nextWidth } : c
        ),
      });
    };

    const onUp = () => {
      resizingRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Compute sticky left offsets for frozen columns
  const stickyLeftOffsets = useMemo(() => {
    const offsets: number[] = [];
    let currentLeft = 44; // checkbox column width
    table.columns.forEach((col, i) => {
      offsets[i] = currentLeft;
      currentLeft += col.width ?? 140;
    });
    return offsets;
  }, [table.columns]);

  const allOnPageSelected =
    paginatedRows.length > 0 && paginatedRows.every((r) => selectedIds.has(r.id));

  const toggleAllOnPage = () => {
    const next = new Set(selectedIds);
    if (allOnPageSelected) {
      paginatedRows.forEach((r) => next.delete(r.id));
    } else {
      paginatedRows.forEach((r) => next.add(r.id));
    }
    setSelectedIds(next);
  };

  return (
    <div className="space-y-4 pb-20 lg:pb-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {table.name}
          </h1>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{filteredAndSorted.length.toLocaleString()} records</span>
            <span aria-hidden="true">·</span>
            <span>{table.columns.length} columns</span>
            {table.frozenColumns > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{table.frozenColumns} frozen</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenEditor}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Settings2 className="w-4 h-4" />
            Columns
          </button>
          <button
            type="button"
            onClick={() => onOpenForm()}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <FileText className="w-4 h-4" />
            Form View
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu((s) => !s)}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            {showExportMenu && (
              <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg z-30 py-1">
                <button
                  type="button"
                  onClick={() => {
                    exportTableToExcel(table);
                    setShowExportMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Excel (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportTableToCSV(table);
                    setShowExportMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  CSV (.csv)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportTableToPDF(table);
                    setShowExportMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  PDF Document (.pdf)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportTableToJSON(table);
                    setShowExportMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  JSON (.json)
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={addQuickRow}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4" />
            Quick Row
          </button>
        </div>
      </div>

      {/* Search, Filter & Performance Controls */}
      <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search all columns..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={filterColId}
            onChange={(e) => {
              setFilterColId(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="">Filter column...</option>
            {table.columns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {filterColId && (
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => {
                setFilterQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Contains..."
              className="w-28 px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Columns className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={table.frozenColumns}
            onChange={(e) =>
              onUpdateTable({ ...table, frozenColumns: Number(e.target.value) })
            }
            className="px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            title="Freeze columns"
          >
            <option value={0}>Freeze: 0</option>
            <option value={1}>Freeze: 1</option>
            <option value={2}>Freeze: 2</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => generateBenchmarkRows(2500)}
          className="px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 whitespace-nowrap"
          title="Append 2,500 sample rows to verify 60 FPS pagination"
        >
          <Zap className="w-3.5 h-3.5 text-amber-600" />
          +2.5k Test Rows
        </button>

        {clipboardRow && (
          <button
            type="button"
            onClick={pasteCopiedRow}
            className="px-2.5 py-2 text-xs rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Paste Row
          </button>
        )}
      </div>

      {/* Multi-select Bulk Edit Action Bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl border border-teal-600/30 bg-teal-50/70 dark:bg-teal-950/40">
          <div className="flex items-center gap-2 text-xs font-medium text-teal-900 dark:text-teal-100 tabular-nums">
            <span>{selectedIds.size} selected</span>
            <button
              type="button"
              onClick={copySelectedRow}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1"
            >
              <ClipboardCopy className="w-3.5 h-3.5" />
              Copy
            </button>
            <button
              type="button"
              onClick={deleteSelected}
              className="px-2.5 py-1 rounded-lg bg-red-600 text-white inline-flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkColId}
              onChange={(e) => setBulkColId(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {table.columns
                .filter((c) => c.type !== 'formula' && c.type !== 'autoincrement')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    Set {c.name}
                  </option>
                ))}
            </select>
            <input
              type="text"
              value={bulkValue}
              onChange={(e) => setBulkValue(e.target.value)}
              placeholder="New value..."
              className="w-32 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={applyBulkEdit}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800"
            >
              Apply to {selectedIds.size}
            </button>
          </div>
        </div>
      )}

      {/* Spreadsheet Grid */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto grid-scroll max-h-[62vh]">
          <table className="w-max min-w-full border-collapse text-left">
            <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="sticky left-0 z-30 w-[44px] min-w-[44px] bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleAllOnPage}
                    className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    aria-label="Select all rows on page"
                  />
                </th>
                {table.columns.map((col, idx) => {
                  const isFrozen = idx < table.frozenColumns;
                  const width = col.width ?? 140;
                  const isNumeric = ['number', 'currency', 'percentage', 'autoincrement'].includes(col.type);
                  return (
                    <th
                      key={col.id}
                      style={{
                        width,
                        minWidth: width,
                        maxWidth: width,
                        left: isFrozen ? stickyLeftOffsets[idx] : undefined,
                      }}
                      className={`relative select-none border-r border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 ${
                        isFrozen
                          ? 'sticky z-20 bg-slate-100 dark:bg-slate-800 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(col.id)}
                        className={`w-full flex items-center gap-1.5 hover:text-teal-700 dark:hover:text-teal-400 ${
                          isNumeric ? 'justify-end' : 'justify-between'
                        }`}
                      >
                        <span className="truncate">{col.name}</span>
                        <ArrowDownUp
                          className={`w-3 h-3 shrink-0 ${
                            sortColId === col.id ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400'
                          }`}
                        />
                      </button>
                      {/* Resize Handle */}
                      <div
                        onPointerDown={(e) => startResize(e, col)}
                        className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-teal-600/40"
                        title="Drag to resize column"
                      />
                    </th>
                  );
                })}
                <th className="w-[78px] min-w-[78px] px-3 py-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px]">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={table.columns.length + 2}
                    className="py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No matching records found. Try clearing filters or add a new row.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((rec) => {
                  const vals = resolvedMap.get(rec.id) ?? rec.cells;
                  const isSelected = selectedIds.has(rec.id);
                  return (
                    <tr
                      key={rec.id}
                      className={`h-[40px] transition-colors ${
                        isSelected
                          ? 'bg-teal-50/70 dark:bg-teal-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="sticky left-0 z-10 w-[44px] bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 px-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {
                            const next = new Set(selectedIds);
                            if (next.has(rec.id)) next.delete(rec.id);
                            else next.add(rec.id);
                            setSelectedIds(next);
                          }}
                          className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                          aria-label="Select row"
                        />
                      </td>

                      {table.columns.map((col, idx) => {
                        const isFrozen = idx < table.frozenColumns;
                        const width = col.width ?? 140;
                        const rawVal = vals[col.id];
                        const isEditing =
                          editingCell?.rowId === rec.id && editingCell?.colId === col.id;
                        const isNumeric = [
                          'number',
                          'currency',
                          'percentage',
                          'autoincrement',
                        ].includes(col.type);

                        return (
                          <td
                            key={col.id}
                            style={{
                              width,
                              minWidth: width,
                              maxWidth: width,
                              left: isFrozen ? stickyLeftOffsets[idx] : undefined,
                            }}
                            onClick={() => {
                              if (col.type === 'formula' || col.type === 'autoincrement') return;
                              if (
                                ['signature', 'location', 'barcode', 'multiselect', 'image'].includes(
                                  col.type
                                )
                              ) {
                                setModalCell({ rowId: rec.id, col });
                              } else if (col.type === 'checkbox') {
                                updateCell(rec.id, col.id, !Boolean(rawVal));
                              } else {
                                setEditingCell({ rowId: rec.id, colId: col.id });
                              }
                            }}
                            className={`border-r border-slate-100 dark:border-slate-800 px-3 py-1.5 truncate cursor-pointer ${
                              isNumeric ? 'text-right font-mono tabular-nums' : 'text-left'
                            } ${
                              col.type === 'formula'
                                ? 'bg-slate-50/60 dark:bg-slate-950/40 font-mono tabular-nums text-teal-800 dark:text-teal-300'
                                : ''
                            } ${
                              isFrozen
                                ? 'sticky z-10 bg-white dark:bg-slate-900 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)]'
                                : ''
                            }`}
                          >
                            {isEditing ? (
                              col.type === 'select' ? (
                                <select
                                  autoFocus
                                  value={String(rawVal ?? '')}
                                  onBlur={() => setEditingCell(null)}
                                  onChange={(e) => {
                                    updateCell(rec.id, col.id, e.target.value);
                                    setEditingCell(null);
                                  }}
                                  className="w-full px-1.5 py-1 text-xs rounded border border-teal-600 bg-white dark:bg-slate-950 focus:outline-none"
                                >
                                  {(col.options ?? []).map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  autoFocus
                                  type={
                                    col.type === 'number' ||
                                    col.type === 'currency' ||
                                    col.type === 'percentage'
                                      ? 'number'
                                      : col.type === 'date'
                                      ? 'date'
                                      : col.type === 'time'
                                      ? 'time'
                                      : 'text'
                                  }
                                  defaultValue={String(rawVal ?? '')}
                                  onBlur={(e) => {
                                    const val =
                                      col.type === 'number' ||
                                      col.type === 'currency' ||
                                      col.type === 'percentage'
                                        ? e.target.value === ''
                                          ? ''
                                          : Number(e.target.value)
                                        : e.target.value;
                                    updateCell(rec.id, col.id, val);
                                    setEditingCell(null);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      (e.target as HTMLInputElement).blur();
                                    } else if (e.key === 'Escape') {
                                      setEditingCell(null);
                                    }
                                  }}
                                  className="w-full px-1.5 py-0.5 text-xs rounded border border-teal-600 bg-white dark:bg-slate-950 focus:outline-none"
                                />
                              )
                            ) : col.type === 'checkbox' ? (
                              <input
                                type="checkbox"
                                checked={Boolean(rawVal)}
                                onChange={() => {}}
                                className="rounded border-slate-300 text-teal-700 pointer-events-none"
                              />
                            ) : col.type === 'signature' || col.type === 'image' ? (
                              rawVal ? (
                                <img
                                  src={String(rawVal)}
                                  alt={col.name}
                                  className="h-6 w-auto rounded object-contain inline-block"
                                />
                              ) : (
                                <span className="text-slate-400 text-xs">Tap to add</span>
                              )
                            ) : (
                              <span>{formatCellDisplay(rawVal, col) || ''}</span>
                            )}
                          </td>
                        );
                      })}

                      <td className="px-3 py-1.5 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenForm(rec.id)}
                          className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Aggregate Summary Footer */}
            {filteredAndSorted.length > 0 && (
              <tfoot className="bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums">
                <tr>
                  <td className="sticky left-0 bg-slate-50 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 px-3 py-2 text-[11px] text-slate-500">
                    Σ
                  </td>
                  {table.columns.map((col) => {
                    const isNum = ['number', 'currency', 'percentage'].includes(col.type) ||
                      (col.type === 'formula' &&
                        typeof (resolvedMap.get(filteredAndSorted[0]?.id)?.[col.id]) === 'number');
                    if (!isNum) {
                      return (
                        <td
                          key={col.id}
                          className="border-r border-slate-200 dark:border-slate-700 px-3 py-2 text-slate-400"
                        />
                      );
                    }
                    const sum = filteredAndSorted.reduce((acc, r) => {
                      const v = (resolvedMap.get(r.id) ?? r.cells)[col.id];
                      return acc + (Number(v) || 0);
                    }, 0);
                    const prefix = col.type === 'currency' ? (col.currencySymbol ?? '$') : '';
                    return (
                      <td
                        key={col.id}
                        className="border-r border-slate-200 dark:border-slate-700 px-3 py-2 text-right font-semibold text-slate-800 dark:text-slate-200"
                      >
                        {col.type === 'percentage'
                          ? `Avg ${(sum / filteredAndSorted.length).toFixed(1)}%`
                          : `${prefix}${sum.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 tabular-nums">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={250}>250</option>
            </select>
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            <span>
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Specialized Rich Cell Editor Modal */}
      {modalCell && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Edit {modalCell.col.name}
              </h3>
              <button
                type="button"
                onClick={() => setModalCell(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const rec = table.records.find((r) => r.id === modalCell.rowId);
              const val = rec?.cells[modalCell.col.id];

              if (modalCell.col.type === 'signature') {
                return (
                  <SignatureField
                    value={String(val ?? '')}
                    onChange={(v) => updateCell(modalCell.rowId, modalCell.col.id, v)}
                  />
                );
              }
              if (modalCell.col.type === 'location') {
                return (
                  <LocationField
                    value={val as any}
                    onChange={(v) => updateCell(modalCell.rowId, modalCell.col.id, v)}
                  />
                );
              }
              if (modalCell.col.type === 'barcode') {
                return (
                  <BarcodeQrField
                    value={String(val ?? '')}
                    onChange={(v) => updateCell(modalCell.rowId, modalCell.col.id, v)}
                    onOpenScanner={() => {
                      setModalCell(null);
                      onOpenScanner();
                    }}
                  />
                );
              }
              if (modalCell.col.type === 'multiselect') {
                const selected: string[] = Array.isArray(val) ? val : [];
                return (
                  <div className="flex flex-wrap gap-2">
                    {(modalCell.col.options ?? []).map((opt) => {
                      const active = selected.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? selected.filter((s) => s !== opt)
                              : [...selected, opt];
                            updateCell(modalCell.rowId, modalCell.col.id, next);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                );
              }
              if (modalCell.col.type === 'image') {
                return (
                  <div className="space-y-3">
                    {Boolean(val) && (
                      <img
                        src={String(val)}
                        alt="Cell upload"
                        className="max-h-48 rounded-xl object-contain border border-slate-200 dark:border-slate-700"
                      />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () =>
                          updateCell(modalCell.rowId, modalCell.col.id, String(reader.result ?? ''));
                        reader.readAsDataURL(file);
                      }}
                      className="text-xs"
                    />
                  </div>
                );
              }
              return null;
            })()}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setModalCell(null)}
                className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
