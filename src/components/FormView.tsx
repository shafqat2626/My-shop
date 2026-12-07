import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BellPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Rows3,
  Save,
  Trash2,
} from 'lucide-react';
import {
  AttachmentItem,
  ColumnDefinition,
  TableRecord,
  TableSchema,
} from '../types/database';
import { evaluateFormula, formatCellDisplay } from '../utils/formulaEngine';
import { SignatureField } from './fields/SignatureField';
import { LocationField } from './fields/LocationField';
import { BarcodeQrField } from './fields/BarcodeQrField';
import { AttachmentsPanel } from './fields/AttachmentsPanel';

interface FormViewProps {
  table: TableSchema;
  initialRecordId?: string;
  onSaveRecord: (record: TableRecord, isNew: boolean) => void;
  onDeleteRecord: (recordId: string) => void;
  onBackToSheet: () => void;
  onCreateReminder: (title: string, recordId?: string) => void;
  onOpenScanner: () => void;
}

export const FormView: React.FC<FormViewProps> = ({
  table,
  initialRecordId,
  onSaveRecord,
  onDeleteRecord,
  onBackToSheet,
  onCreateReminder,
  onOpenScanner,
}) => {
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(
    initialRecordId ?? null
  );
  const [layout, setLayout] = useState<'single' | 'two-column'>(table.formLayout);
  const [cells, setCells] = useState<Record<string, unknown>>({});
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedToast, setSavedToast] = useState(false);

  const currentIndex = table.records.findIndex((r) => r.id === selectedRecordId);
  const isNew = currentIndex === -1;

  useEffect(() => {
    if (initialRecordId) {
      setSelectedRecordId(initialRecordId);
    }
  }, [initialRecordId]);

  useEffect(() => {
    if (selectedRecordId) {
      const rec = table.records.find((r) => r.id === selectedRecordId);
      if (rec) {
        setCells({ ...rec.cells });
        setAttachments(rec.attachments ?? []);
        setErrors({});
        return;
      }
    }
    // New record defaults
    const defaults: Record<string, unknown> = {};
    const now = new Date();
    for (const col of table.columns) {
      if (col.type === 'autoincrement') {
        const maxId = table.records.reduce(
          (m, r) => Math.max(m, Number(r.cells[col.id]) || 0),
          0
        );
        defaults[col.id] = maxId + 1;
      } else if (col.type === 'date') {
        defaults[col.id] = now.toISOString().slice(0, 10);
      } else if (col.type === 'time') {
        defaults[col.id] = now.toTimeString().slice(0, 5);
      } else if (col.type === 'datetime') {
        defaults[col.id] = now.toISOString().slice(0, 16);
      } else if (col.type === 'checkbox') {
        defaults[col.id] = false;
      } else if (col.type === 'select' && col.options?.length) {
        defaults[col.id] = col.options[0];
      } else if (col.type === 'multiselect') {
        defaults[col.id] = [];
      } else {
        defaults[col.id] = '';
      }
    }
    setCells(defaults);
    setAttachments([]);
    setErrors({});
  }, [selectedRecordId, table]);

  const draftRecord: TableRecord = useMemo(
    () => ({
      id: selectedRecordId ?? 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      cells,
      attachments,
    }),
    [selectedRecordId, cells, attachments]
  );

  const handleFieldChange = (colId: string, val: unknown) => {
    setCells((prev) => ({ ...prev, [colId]: val }));
    if (errors[colId]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[colId];
        return next;
      });
    }
  };

  const validateAndSave = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    for (const col of table.columns) {
      if (!col.required || col.type === 'formula' || col.type === 'autoincrement') continue;
      const val = cells[col.id];
      const empty =
        val === undefined ||
        val === null ||
        val === '' ||
        (Array.isArray(val) && val.length === 0);
      if (empty) {
        newErrors[col.id] = `${col.name} is required`;
      } else if (
        col.type === 'email' &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val))
      ) {
        newErrors[col.id] = 'Enter a valid email address';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const now = new Date().toISOString();
    const existing = table.records.find((r) => r.id === selectedRecordId);
    const saved: TableRecord = {
      id: existing ? existing.id : `rec_${Math.random().toString(36).slice(2, 9)}`,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      cells,
      attachments,
    };

    onSaveRecord(saved, !existing);
    setSelectedRecordId(saved.id);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  const renderInput = (col: ColumnDefinition) => {
    const val = cells[col.id];

    if (col.type === 'formula') {
      const computed = evaluateFormula(col.formula ?? '', {
        columns: table.columns,
        records: table.records,
        currentRecord: draftRecord,
      });
      return (
        <div className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 text-sm font-mono tabular-nums text-teal-800 dark:text-teal-300">
          {formatCellDisplay(computed, col) || '-'}
        </div>
      );
    }

    if (col.type === 'autoincrement') {
      return (
        <input
          type="text"
          readOnly
          value={String(val ?? '')}
          className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 text-slate-500"
        />
      );
    }

    if (col.type === 'checkbox') {
      return (
        <label className="inline-flex items-center gap-2.5 min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(val)}
            onChange={(e) => handleFieldChange(col.id, e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
          />
          <span className="text-sm text-slate-700 dark:text-slate-200">
            {Boolean(val) ? 'Enabled / Yes' : 'Disabled / No'}
          </span>
        </label>
      );
    }

    if (col.type === 'select') {
      return (
        <select
          value={String(val ?? '')}
          onChange={(e) => handleFieldChange(col.id, e.target.value)}
          className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
        >
          <option value="">Select...</option>
          {(col.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    }

    if (col.type === 'multiselect') {
      const selected: string[] = Array.isArray(val) ? val : [];
      return (
        <div className="flex flex-wrap gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          {(col.options ?? []).map((opt) => {
            const active = selected.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() =>
                  handleFieldChange(
                    col.id,
                    active ? selected.filter((s) => s !== opt) : [...selected, opt]
                  )
                }
                className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      );
    }

    if (col.type === 'signature') {
      return (
        <SignatureField
          value={String(val ?? '')}
          onChange={(v) => handleFieldChange(col.id, v)}
        />
      );
    }

    if (col.type === 'location') {
      return (
        <LocationField
          value={val as any}
          onChange={(v) => handleFieldChange(col.id, v)}
        />
      );
    }

    if (col.type === 'barcode') {
      return (
        <BarcodeQrField
          value={String(val ?? '')}
          onChange={(v) => handleFieldChange(col.id, v)}
          onOpenScanner={onOpenScanner}
        />
      );
    }

    if (col.type === 'image') {
      return (
        <div className="space-y-2">
          {Boolean(val) && (
            <img
              src={String(val)}
              alt={col.name}
              className="max-h-40 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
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
                handleFieldChange(col.id, String(reader.result ?? ''));
              reader.readAsDataURL(file);
            }}
            className="text-xs text-slate-600 dark:text-slate-300"
          />
        </div>
      );
    }

    const inputType =
      col.type === 'number' || col.type === 'currency' || col.type === 'percentage'
        ? 'number'
        : col.type === 'date'
        ? 'date'
        : col.type === 'time'
        ? 'time'
        : col.type === 'datetime'
        ? 'datetime-local'
        : col.type === 'email'
        ? 'email'
        : col.type === 'phone'
        ? 'tel'
        : col.type === 'url'
        ? 'url'
        : 'text';

    return (
      <input
        type={inputType}
        step="any"
        value={String(val ?? '')}
        onChange={(e) => {
          const raw = e.target.value;
          const next =
            inputType === 'number' ? (raw === '' ? '' : Number(raw)) : raw;
          handleFieldChange(col.id, next);
        }}
        placeholder={`Enter ${col.name.toLowerCase()}...`}
        className={`w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 ${
          inputType === 'number' ? 'font-mono tabular-nums' : ''
        }`}
      />
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-24 lg:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToSheet}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 text-xs font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Spreadsheet
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {table.name} — {isNew ? 'New Record' : `Record ${currentIndex + 1} of ${table.records.length}`}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Auto-generated form with live validation & attachments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Layout switcher */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setLayout('single')}
              className={`p-1.5 rounded-lg text-xs ${
                layout === 'single'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
              title="Single column layout"
            >
              <Rows3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('two-column')}
              className={`p-1.5 rounded-lg text-xs ${
                layout === 'two-column'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
              title="Two column layout"
            >
              <Columns2 className="w-4 h-4" />
            </button>
          </div>

          {table.records.length > 0 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isNew ? false : currentIndex <= 0}
                onClick={() => {
                  if (isNew) setSelectedRecordId(table.records[0].id);
                  else if (currentIndex > 0)
                    setSelectedRecordId(table.records[currentIndex - 1].id);
                }}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Previous record"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!isNew && currentIndex >= table.records.length - 1}
                onClick={() => {
                  if (isNew) setSelectedRecordId(table.records[0].id);
                  else if (currentIndex < table.records.length - 1)
                    setSelectedRecordId(table.records[currentIndex + 1].id);
                }}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Next record"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {!isNew && (
            <button
              type="button"
              onClick={() => setSelectedRecordId(null)}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              + New
            </button>
          )}
        </div>
      </div>

      <form
        onSubmit={validateAndSave}
        className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6"
      >
        <div
          className={`grid gap-4 ${
            layout === 'two-column' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {table.columns.map((col) => {
            const fullSpan =
              col.type === 'signature' ||
              col.type === 'location' ||
              col.type === 'multiselect';
            return (
              <div
                key={col.id}
                className={fullSpan && layout === 'two-column' ? 'md:col-span-2' : ''}
              >
                <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>
                    {col.name}
                    {col.required && (
                      <span className="text-red-600 ml-1" aria-label="required">
                        *
                      </span>
                    )}
                  </span>
                  {col.type === 'formula' && (
                    <span className="text-[11px] font-mono text-slate-400">
                      Auto-calculated
                    </span>
                  )}
                </label>
                {renderInput(col)}
                {errors[col.id] && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors[col.id]}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <AttachmentsPanel attachments={attachments} onChange={setAttachments} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            {!isNew && selectedRecordId && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteRecord(selectedRecordId);
                    setSelectedRecordId(null);
                  }}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Record
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onCreateReminder(
                      `Follow up: ${table.name} (${String(
                        Object.values(cells).find((v) => typeof v === 'string' && v.trim()) ??
                          'Record'
                      )})`,
                      selectedRecordId
                    )
                  }
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <BellPlus className="w-4 h-4" />
                  Set Reminder
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            {savedToast && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400">
                <Check className="w-4 h-4" />
                Saved locally
              </span>
            )}
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              {isNew ? 'Add Record' : 'Update Record'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
