import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ColumnDefinition, ColumnType, TableRecord, TableSchema } from '../types/database';
import { evaluateFormula, formatCellDisplay } from './formulaEngine';

function getResolvedRows(table: TableSchema): Record<string, unknown>[] {
  return table.records.map((rec) => {
    const row: Record<string, unknown> = {};
    for (const col of table.columns) {
      if (col.type === 'formula' && col.formula) {
        row[col.name] = evaluateFormula(col.formula, {
          columns: table.columns,
          records: table.records,
          currentRecord: rec,
        });
      } else {
        const val = rec.cells[col.id];
        if (col.type === 'location' && val && typeof val === 'object' && 'lat' in val && 'lng' in val) {
          const loc = val as { lat: number; lng: number; label?: string };
          row[col.name] = `${loc.lat}, ${loc.lng}${loc.label ? ` (${loc.label})` : ''}`;
        } else if (Array.isArray(val)) {
          row[col.name] = val.join(', ');
        } else if (col.type === 'signature' || col.type === 'image') {
          row[col.name] = val ? '[Media Attached]' : '';
        } else {
          row[col.name] = val ?? '';
        }
      }
    }
    return row;
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTableToExcel(table: TableSchema) {
  const rows = getResolvedRows(table);
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, table.name.slice(0, 31) || 'Sheet1');
  XLSX.writeFile(wb, `${table.name.replace(/[^a-z0-9]/gi, '_')}.xlsx`);
}

export function exportTableToCSV(table: TableSchema) {
  const headers = table.columns.map((c) => c.name);
  const rows = getResolvedRows(table);
  const escape = (v: unknown) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    headers.map(escape).join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, `${table.name.replace(/[^a-z0-9]/gi, '_')}.csv`);
}

export function exportTableToJSON(table: TableSchema) {
  const rows = getResolvedRows(table);
  const payload = {
    tableName: table.name,
    description: table.description,
    exportedAt: new Date().toISOString(),
    columns: table.columns,
    records: rows,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `${table.name.replace(/[^a-z0-9]/gi, '_')}.json`);
}

export function exportTableToPDF(
  table: TableSchema,
  reportTitle?: string,
  kpis?: { label: string; value: string }[]
) {
  const doc = new jsPDF({ orientation: table.columns.length > 5 ? 'landscape' : 'portrait' });
  const title = reportTitle || table.name;

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, 18);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `SmartTable Pro Report · ${table.records.length} records · Generated ${new Date().toLocaleDateString()}`,
    14,
    25
  );

  let startY = 32;
  if (kpis && kpis.length > 0) {
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    const kpiLine = kpis.map((k) => `${k.label}: ${k.value}`).join('   |   ');
    doc.text(kpiLine, 14, 33);
    startY = 40;
  }

  const head = [table.columns.map((c) => c.name)];
  const body = table.records.map((rec) =>
    table.columns.map((col) => {
      if (col.type === 'formula' && col.formula) {
        const res = evaluateFormula(col.formula, {
          columns: table.columns,
          records: table.records,
          currentRecord: rec,
        });
        return formatCellDisplay(res, col);
      }
      if (col.type === 'signature' || col.type === 'image') {
        return rec.cells[col.id] ? 'Attached' : '-';
      }
      return formatCellDisplay(rec.cells[col.id], col) || '-';
    })
  );

  autoTable(doc, {
    head,
    body,
    startY,
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 118, 110], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save(`${title.replace(/[^a-z0-9]/gi, '_')}.pdf`);
}

function inferColumnType(values: unknown[]): ColumnType {
  const nonEmpty = values.filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
  if (nonEmpty.length === 0) return 'text';
  if (nonEmpty.every((v) => typeof v === 'boolean' || /^(true|false|yes|no)$/i.test(String(v)))) {
    return 'checkbox';
  }
  if (nonEmpty.every((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v)))) {
    return 'email';
  }
  if (nonEmpty.every((v) => /^https?:\/\//i.test(String(v)))) {
    return 'url';
  }
  if (nonEmpty.every((v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v)))) {
    return 'date';
  }
  if (nonEmpty.every((v) => /^\$[\d,.]+$/.test(String(v).trim()))) {
    return 'currency';
  }
  if (nonEmpty.every((v) => !Number.isNaN(Number(String(v).replace(/,/g, ''))))) {
    return 'number';
  }
  return 'text';
}

export async function importFileToTable(
  file: File,
  folderId: string
): Promise<TableSchema> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  let rawRows: Record<string, unknown>[] = [];

  if (ext === 'json') {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      rawRows = parsed;
    } else if (parsed && Array.isArray(parsed.records)) {
      rawRows = parsed.records;
    }
  } else {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const firstSheet = wb.SheetNames[0];
    if (firstSheet) {
      rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], {
        defval: '',
      });
    }
  }

  const keys = Array.from(
    rawRows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set<string>())
  );

  const columns: ColumnDefinition[] = keys.map((key, idx) => {
    const colType = inferColumnType(rawRows.map((r) => r[key]));
    return {
      id: `col_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name: key,
      type: colType,
      currencySymbol: colType === 'currency' ? '$' : undefined,
      width: 150,
    };
  });

  const now = new Date().toISOString();
  const records: TableRecord[] = rawRows.map((row) => {
    const cells: Record<string, unknown> = {};
    columns.forEach((col) => {
      let val = row[col.name];
      if (col.type === 'number' || col.type === 'currency') {
        const cleaned = String(val ?? '').replace(/[$,\s]/g, '');
        val = cleaned === '' ? '' : Number(cleaned);
      } else if (col.type === 'checkbox') {
        val = /^(true|yes|1)$/i.test(String(val));
      }
      cells[col.id] = val ?? '';
    });
    return {
      id: `rec_${Math.random().toString(36).slice(2, 9)}`,
      createdAt: now,
      updatedAt: now,
      cells,
    };
  });

  return {
    id: `tbl_${Math.random().toString(36).slice(2, 9)}`,
    name: file.name.replace(/\.(xlsx|xls|csv|json)$/i, ''),
    folderId,
    description: `Imported from ${file.name} (${records.length} rows)`,
    templateType: 'custom',
    columns,
    records,
    frozenColumns: columns.length > 0 ? 1 : 0,
    formLayout: 'two-column',
    createdAt: now,
    updatedAt: now,
  };
}
