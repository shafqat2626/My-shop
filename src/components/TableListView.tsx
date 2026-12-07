import React, { useRef, useState } from 'react';
import {
  Copy,
  Edit3,
  FileSpreadsheet,
  FolderPlus,
  LayoutGrid,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { TABLE_TEMPLATES, TableTemplate } from '../data/templates';
import { Folder, TableSchema, UserProfile } from '../types/database';
import { importFileToTable } from '../utils/importExport';

interface TableListViewProps {
  tables: TableSchema[];
  folders: Folder[];
  user: UserProfile;
  onOpenTable: (id: string) => void;
  onEditSchema: (id: string) => void;
  onDuplicateTable: (id: string) => void;
  onDeleteTable: (id: string) => void;
  onRenameTable: (id: string, name: string) => void;
  onCreateTable: (table: TableSchema) => void;
  onCreateFolder: (name: string) => void;
  onOpenUpgrade: () => void;
}

export const TableListView: React.FC<TableListViewProps> = ({
  tables,
  folders,
  user,
  onOpenTable,
  onEditSchema,
  onDuplicateTable,
  onDeleteTable,
  onRenameTable,
  onCreateTable,
  onCreateFolder,
  onOpenUpgrade,
}) => {
  const [search, setSearch] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isFreeAtLimit = user.plan === 'free' && tables.length >= 5;

  const filteredTables = tables.filter((t) => {
    const matchFolder = selectedFolder === 'all' || t.folderId === selectedFolder;
    const matchSearch =
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    return matchFolder && matchSearch;
  });

  const handleCreateBlank = () => {
    if (isFreeAtLimit) {
      onOpenUpgrade();
      return;
    }
    const now = new Date().toISOString();
    const blank: TableSchema = {
      id: `tbl_${Math.random().toString(36).slice(2, 9)}`,
      name: `Custom Table ${tables.length + 1}`,
      folderId: selectedFolder === 'all' ? folders[0]?.id ?? 'fld_ops' : selectedFolder,
      description: 'Custom database table',
      templateType: 'custom',
      frozenColumns: 1,
      formLayout: 'two-column',
      createdAt: now,
      updatedAt: now,
      columns: [
        { id: 'col_id', name: 'ID', type: 'autoincrement', width: 72 },
        { id: 'col_title', name: 'Title', type: 'text', required: true, width: 200 },
        { id: 'col_amount', name: 'Amount', type: 'currency', currencySymbol: '$', width: 120 },
        { id: 'col_date', name: 'Date', type: 'date', width: 130 },
        { id: 'col_done', name: 'Done', type: 'checkbox', width: 90 },
      ],
      records: [],
    };
    onCreateTable(blank);
  };

  const handleUseTemplate = (tpl: TableTemplate) => {
    if (isFreeAtLimit) {
      onOpenUpgrade();
      return;
    }
    const built = tpl.build();
    if (selectedFolder !== 'all') built.folderId = selectedFolder;
    onCreateTable(built);
    setShowTemplates(false);
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isFreeAtLimit) {
      onOpenUpgrade();
      return;
    }
    try {
      setImportError(null);
      const tbl = await importFileToTable(
        file,
        selectedFolder === 'all' ? folders[0]?.id ?? 'fld_ops' : selectedFolder
      );
      onCreateTable(tbl);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse file');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Database Tables
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {tables.length} tables · {user.plan === 'free' ? 'Free Plan (max 5 tables)' : 'Pro Plan (unlimited tables)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv,.json"
            className="hidden"
            onChange={handleFileImport}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Import (.xlsx / .csv / .json)
          </button>
          <button
            type="button"
            onClick={() => setShowTemplates((s) => !s)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <LayoutGrid className="w-4 h-4" />
            Templates (8)
          </button>
          <button
            type="button"
            onClick={handleCreateBlank}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Blank Table
          </button>
        </div>
      </div>

      {isFreeAtLimit && (
        <div className="p-3.5 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-amber-900 dark:text-amber-200">
            Free Plan limit reached (5/5 tables). Upgrade to SmartTable Pro for unlimited tables, cloud sync, and PDF reports.
          </span>
          <button
            type="button"
            onClick={onOpenUpgrade}
            className="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-medium hover:bg-amber-800"
          >
            Upgrade to Pro
          </button>
        </div>
      )}

      {importError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
          {importError}
        </div>
      )}

      {/* Template Gallery */}
      {showTemplates && (
        <section className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Pre-Built Templates
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Instant schemas with formulas, validations, and starter data
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTemplates(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {TABLE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.key}
                type="button"
                onClick={() => handleUseTemplate(tpl)}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-600 text-left transition-colors bg-slate-50/50 dark:bg-slate-950/50 space-y-1.5"
              >
                <div className="text-[11px] text-teal-700 dark:text-teal-400 font-medium">
                  {tpl.category}
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {tpl.name}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {tpl.description}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Folder Tabs & Instant Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedFolder('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedFolder === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            All Folders
          </button>
          {folders.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedFolder(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                selectedFolder === f.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {f.name}
            </button>
          ))}

          {showFolderInput ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name"
                className="w-28 px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => {
                  if (newFolderName.trim()) {
                    onCreateFolder(newFolderName.trim());
                    setNewFolderName('');
                  }
                  setShowFolderInput(false);
                }}
                className="px-2.5 py-1 text-xs rounded-lg bg-teal-700 text-white"
              >
                Add
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowFolderInput(true)}
              className="p-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              title="New folder"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tables..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
          />
        </div>
      </div>

      {/* Table Cards */}
      {filteredTables.length === 0 ? (
        <div className="p-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No tables match your search or folder filter.
          </p>
          <button
            type="button"
            onClick={() => setShowTemplates(true)}
            className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-medium"
          >
            Create from Template
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTables.map((tbl) => {
            const folder = folders.find((f) => f.id === tbl.folderId);
            return (
              <div
                key={tbl.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                        <FileSpreadsheet className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        {renamingId === tbl.id ? (
                          <input
                            autoFocus
                            value={renameText}
                            onChange={(e) => setRenameText(e.target.value)}
                            onBlur={() => {
                              if (renameText.trim()) onRenameTable(tbl.id, renameText.trim());
                              setRenamingId(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                            }}
                            className="px-2 py-0.5 text-sm font-semibold rounded border border-teal-600 bg-white dark:bg-slate-950 w-full"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenTable(tbl.id)}
                            className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-400 truncate block text-left"
                          >
                            {tbl.name}
                          </button>
                        )}
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <span>{folder?.name ?? 'General'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{tbl.records.length} rows</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {tbl.description || `${tbl.columns.length} custom columns`}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenTable(tbl.id)}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium"
                  >
                    Open Sheet
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditSchema(tbl.id)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs"
                      title="Edit columns"
                    >
                      Schema
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingId(tbl.id);
                        setRenameText(tbl.name);
                      }}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Rename table"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isFreeAtLimit) onOpenUpgrade();
                        else onDuplicateTable(tbl.id);
                      }}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Duplicate table"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTable(tbl.id)}
                      className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                      title="Delete table"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
