import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  FileSpreadsheet,
  Home,
  Moon,
  Plus,
  QrCode,
  Settings,
  Sun,
  Table2,
  User,
} from 'lucide-react';
import {
  ActivityItem,
  AppView,
  CloudSyncState,
  Folder,
  ReminderItem,
  TableRecord,
  TableSchema,
  UserProfile,
} from './types/database';
import {
  createInitialReminders,
  createInitialSeedTables,
  DEFAULT_FOLDERS,
} from './data/templates';
import {
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
} from './utils/storage';
import { DashboardView } from './components/DashboardView';
import { TableListView } from './components/TableListView';
import { SpreadsheetView } from './components/SpreadsheetView';
import { FormView } from './components/FormView';
import { TableEditorView } from './components/TableEditorView';
import { ReportsView } from './components/ReportsView';
import { ScannerView } from './components/ScannerView';
import { SettingsView } from './components/SettingsView';
import { ProfileView } from './components/ProfileView';

const DEFAULT_USER: UserProfile = {
  id: 'usr_1',
  name: 'Elena Rostova',
  email: 'elena@smarttable.app',
  photoUrl: '/src/assets/images/avatar_smarttable_user_1796660818041.jpg',
  plan: 'pro',
  authProvider: 'email',
};

const DEFAULT_SYNC: CloudSyncState = {
  googleDrive: { connected: false, lastSync: null },
  firebase: { connected: false, lastSync: null },
  oneDrive: { connected: false, lastSync: null },
  autoSync: true,
};

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [view, setView] = useState<AppView>('dashboard');
  const [tables, setTables] = useState<TableSchema[]>(() => createInitialSeedTables());
  const [folders, setFolders] = useState<Folder[]>(DEFAULT_FOLDERS);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [sync, setSync] = useState<CloudSyncState>(DEFAULT_SYNC);

  const [activeTableId, setActiveTableId] = useState<string>('');
  const [editingRecordId, setEditingRecordId] = useState<string | undefined>(undefined);

  // Hydrate offline-first state from IndexedDB
  useEffect(() => {
    let active = true;
    loadWorkspaceState().then((saved) => {
      if (!active) return;
      if (saved && Array.isArray(saved.tables) && saved.tables.length > 0) {
        setTables(saved.tables);
        setFolders(saved.folders?.length ? saved.folders : DEFAULT_FOLDERS);
        setReminders(saved.reminders ?? []);
        setActivities(saved.activities ?? []);
        setUser(saved.user ?? DEFAULT_USER);
        setSync(saved.sync ?? DEFAULT_SYNC);
        setTheme(saved.theme ?? 'light');
        setActiveTableId(saved.tables[0].id);
      } else {
        const seeded = createInitialSeedTables();
        setTables(seeded);
        setReminders(createInitialReminders(seeded));
        setActiveTableId(seeded[0].id);
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  // Automatic offline local saving to IndexedDB
  useEffect(() => {
    if (!hydrated) return;
    saveWorkspaceState({
      tables,
      folders,
      reminders,
      activities,
      user,
      sync,
      theme,
      version: 1,
    });
  }, [hydrated, tables, folders, reminders, activities, user, sync, theme]);

  const activeTable = useMemo(
    () => tables.find((t) => t.id === activeTableId) ?? tables[0] ?? null,
    [tables, activeTableId]
  );

  const logActivity = (action: string, tableName: string, detail: string) => {
    setActivities((prev) => [
      {
        id: `act_${Math.random().toString(36).slice(2, 8)}`,
        action,
        tableName,
        timestamp: new Date().toISOString(),
        detail,
      },
      ...prev.slice(0, 19),
    ]);
  };

  const handleOpenTable = (id: string) => {
    setActiveTableId(id);
    setView('spreadsheet');
  };

  const handleUpdateTable = (updated: TableSchema) => {
    setTables((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const handleSaveRecord = (record: TableRecord, isNew: boolean) => {
    if (!activeTable) return;
    const now = new Date().toISOString();
    const updated: TableSchema = {
      ...activeTable,
      updatedAt: now,
      records: isNew
        ? [record, ...activeTable.records]
        : activeTable.records.map((r) => (r.id === record.id ? record : r)),
    };
    handleUpdateTable(updated);
    logActivity(
      isNew ? 'Added record' : 'Updated record',
      activeTable.name,
      `Record ${record.id}`
    );
  };

  const handleDeleteRecord = (recordId: string) => {
    if (!activeTable) return;
    handleUpdateTable({
      ...activeTable,
      updatedAt: new Date().toISOString(),
      records: activeTable.records.filter((r) => r.id !== recordId),
    });
    logActivity('Deleted record', activeTable.name, recordId);
  };

  const handleCreateTable = (newTable: TableSchema) => {
    setTables((prev) => [newTable, ...prev]);
    setActiveTableId(newTable.id);
    setView('spreadsheet');
    logActivity('Created table', newTable.name, `${newTable.columns.length} columns`);
  };

  const handleDuplicateTable = (id: string) => {
    const src = tables.find((t) => t.id === id);
    if (!src) return;
    const now = new Date().toISOString();
    const copy: TableSchema = {
      ...src,
      id: `tbl_${Math.random().toString(36).slice(2, 9)}`,
      name: `${src.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
      records: src.records.map((r) => ({
        ...r,
        id: `rec_${Math.random().toString(36).slice(2, 9)}`,
      })),
    };
    setTables((prev) => [copy, ...prev]);
    logActivity('Duplicated table', copy.name, 'Full copy');
  };

  const handleDeleteTable = (id: string) => {
    const target = tables.find((t) => t.id === id);
    setTables((prev) => prev.filter((t) => t.id !== id));
    if (activeTableId === id) {
      const remaining = tables.filter((t) => t.id !== id);
      setActiveTableId(remaining[0]?.id ?? '');
    }
    if (target) logActivity('Deleted table', target.name, 'Removed');
  };

  const handleRenameTable = (id: string, name: string) => {
    setTables((prev) =>
      prev.map((t) => (t.id === id ? { ...t, name, updatedAt: new Date().toISOString() } : t))
    );
  };

  const handleAddReminder = (
    title: string,
    type: ReminderItem['type'] = 'record',
    dueAt: string = new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    recordId?: string
  ) => {
    setReminders((prev) => [
      {
        id: `rem_${Math.random().toString(36).slice(2, 8)}`,
        tableId: activeTable?.id ?? '',
        recordId,
        title,
        type,
        dueAt,
        completed: false,
      },
      ...prev,
    ]);
  };

  const handleToggleReminder = (id: string) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
    );
  };

  const handleExportBackup = () => {
    const payload = {
      app: 'SmartTable Pro',
      exportedAt: new Date().toISOString(),
      tables,
      folders,
      reminders,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smarttable_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleRestoreBackup = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText);
      if (Array.isArray(parsed.tables)) {
        setTables(parsed.tables);
        if (parsed.tables[0]) setActiveTableId(parsed.tables[0].id);
      }
      if (Array.isArray(parsed.folders)) setFolders(parsed.folders);
      if (Array.isArray(parsed.reminders)) setReminders(parsed.reminders);
      setView('tables');
    } catch {
      // Invalid JSON ignored
    }
  };

  const handleResetDemo = async () => {
    await clearWorkspaceState();
    const seeded = createInitialSeedTables();
    setTables(seeded);
    setFolders(DEFAULT_FOLDERS);
    setReminders(createInitialReminders(seeded));
    setActivities([]);
    setActiveTableId(seeded[0].id);
    setView('dashboard');
  };

  const openFabAddRecord = () => {
    if (!activeTable && tables[0]) {
      setActiveTableId(tables[0].id);
    }
    setEditingRecordId(undefined);
    setView('form');
  };

  const navItems: { id: AppView; label: string; icon: typeof Home }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'tables', label: 'Tables', icon: Table2 },
    { id: 'spreadsheet', label: 'Spreadsheet', icon: FileSpreadsheet },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'scanner', label: 'QR Scanner', icon: QrCode },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const viewTitleMap: Record<AppView, string> = {
    dashboard: 'Home Dashboard',
    tables: 'All Tables',
    spreadsheet: activeTable ? activeTable.name : 'Spreadsheet',
    form: activeTable ? `${activeTable.name} Form` : 'Record Form',
    table_editor: activeTable ? `${activeTable.name} Schema` : 'Table Editor',
    reports: 'Analytics Reports',
    scanner: 'Barcode & QR Studio',
    settings: 'Settings & Sync',
    profile: 'Account & Plan',
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap"
          >
            SmartTable Pro
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              view === item.id ||
              (item.id === 'spreadsheet' &&
                (view === 'form' || view === 'table_editor'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium md3-transition ${
                  active
                    ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-200'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          {/* Quick Table Switcher in Sidebar */}
          <div className="pt-5 px-2">
            <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 px-1.5 mb-2">
              Pinned Tables
            </div>
            <div className="space-y-1">
              {tables.slice(0, 6).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleOpenTable(t.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                    activeTable?.id === t.id &&
                    (view === 'spreadsheet' || view === 'form' || view === 'table_editor')
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-medium'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <span className="truncate">{t.name}</span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400">
                    {t.records.length}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setView('profile')}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <img
              src={user.photoUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover shrink-0 bg-slate-200"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {user.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {user.plan === 'pro' ? 'Pro Plan' : 'Free Plan'}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, concise single-line action on right */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="lg:hidden font-bold text-sm text-teal-700 dark:text-teal-400 whitespace-nowrap">
              SmartTable
            </span>
            <span className="lg:hidden text-slate-300 dark:text-slate-700">/</span>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {viewTitleMap[view]}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Toggle Light / Dark mode"
              aria-label="Toggle Light / Dark mode"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={openFabAddRecord}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Record
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {view === 'dashboard' && (
            <DashboardView
              tables={tables}
              reminders={reminders}
              activities={activities}
              onOpenTable={handleOpenTable}
              onCreateFromTemplates={() => setView('tables')}
              onImportClick={() => setView('tables')}
              onOpenScanner={() => setView('scanner')}
              onToggleReminder={handleToggleReminder}
            />
          )}

          {view === 'tables' && (
            <TableListView
              tables={tables}
              folders={folders}
              user={user}
              onOpenTable={handleOpenTable}
              onEditSchema={(id) => {
                setActiveTableId(id);
                setView('table_editor');
              }}
              onDuplicateTable={handleDuplicateTable}
              onDeleteTable={handleDeleteTable}
              onRenameTable={handleRenameTable}
              onCreateTable={handleCreateTable}
              onCreateFolder={(name) =>
                setFolders((prev) => [
                  ...prev,
                  {
                    id: `fld_${Math.random().toString(36).slice(2, 7)}`,
                    name,
                    color: '#0F766E',
                  },
                ])
              }
              onOpenUpgrade={() => setView('profile')}
            />
          )}

          {view === 'spreadsheet' && activeTable && (
            <SpreadsheetView
              table={activeTable}
              onUpdateTable={handleUpdateTable}
              onOpenForm={(recId) => {
                setEditingRecordId(recId);
                setView('form');
              }}
              onOpenEditor={() => setView('table_editor')}
              onOpenScanner={() => setView('scanner')}
            />
          )}

          {view === 'form' && activeTable && (
            <FormView
              table={activeTable}
              initialRecordId={editingRecordId}
              onSaveRecord={handleSaveRecord}
              onDeleteRecord={handleDeleteRecord}
              onBackToSheet={() => setView('spreadsheet')}
              onCreateReminder={(title, recId) =>
                handleAddReminder(
                  title,
                  'record',
                  new Date(Date.now() + 86400000).toISOString().slice(0, 16),
                  recId
                )
              }
              onOpenScanner={() => setView('scanner')}
            />
          )}

          {view === 'table_editor' && activeTable && (
            <TableEditorView
              table={activeTable}
              folders={folders}
              onSave={(updated) => {
                handleUpdateTable(updated);
                setView('spreadsheet');
              }}
              onBack={() => setView('spreadsheet')}
            />
          )}

          {view === 'reports' && (
            <ReportsView
              tables={tables}
              user={user}
              onOpenUpgrade={() => setView('profile')}
            />
          )}

          {view === 'scanner' && (
            <ScannerView
              tables={tables}
              onOpenRecord={(tblId, recId) => {
                setActiveTableId(tblId);
                setEditingRecordId(recId);
                setView('form');
              }}
            />
          )}

          {view === 'settings' && (
            <SettingsView
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              sync={sync}
              onUpdateSync={setSync}
              user={user}
              tables={tables}
              reminders={reminders}
              onExportBackup={handleExportBackup}
              onRestoreBackup={handleRestoreBackup}
              onResetDemoData={handleResetDemo}
              onAddReminder={(title, type, dueAt) =>
                handleAddReminder(title, type, dueAt)
              }
              onToggleReminder={handleToggleReminder}
              onOpenUpgrade={() => setView('profile')}
            />
          )}

          {view === 'profile' && (
            <ProfileView
              user={user}
              tableCount={tables.length}
              onUpdateUser={setUser}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Action Button (Add Record) */}
      <button
        type="button"
        onClick={openFabAddRecord}
        aria-label="Add record"
        className="lg:hidden fixed right-4 bottom-20 z-40 w-12 h-12 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white shadow-lg flex items-center justify-center active:scale-95 transition-transform"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center">
        {(
          [
            { id: 'dashboard', label: 'Home', icon: Home },
            { id: 'tables', label: 'Tables', icon: Table2 },
            { id: 'spreadsheet', label: 'Sheet', icon: FileSpreadsheet },
            { id: 'reports', label: 'Reports', icon: BarChart3 },
            { id: 'settings', label: 'More', icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active =
            view === tab.id ||
            (tab.id === 'spreadsheet' && (view === 'form' || view === 'table_editor'));
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
