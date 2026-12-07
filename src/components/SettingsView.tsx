import React, { useRef, useState } from 'react';
import {
  Bell,
  Cloud,
  Code2,
  Download,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import { CloudSyncState, ReminderItem, TableSchema, UserProfile } from '../types/database';
import { buildAndroidStudioBlueprintFiles } from '../utils/androidProjectExporter';

interface SettingsViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  sync: CloudSyncState;
  onUpdateSync: (sync: CloudSyncState) => void;
  user: UserProfile;
  tables: TableSchema[];
  reminders: ReminderItem[];
  onExportBackup: () => void;
  onRestoreBackup: (jsonText: string) => void;
  onResetDemoData: () => void;
  onAddReminder: (title: string, type: ReminderItem['type'], dueAt: string) => void;
  onToggleReminder: (id: string) => void;
  onOpenUpgrade: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  onToggleTheme,
  sync,
  onUpdateSync,
  user,
  tables,
  reminders,
  onExportBackup,
  onRestoreBackup,
  onResetDemoData,
  onAddReminder,
  onToggleReminder,
  onOpenUpgrade,
}) => {
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [remTitle, setRemTitle] = useState('');
  const [remType, setRemType] = useState<ReminderItem['type']>('task');
  const [remDue, setRemDue] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 16)
  );
  const [notifStatus, setNotifStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [showKotlinPreview, setShowKotlinPreview] = useState(false);

  const totalRecords = tables.reduce((acc, t) => acc + t.records.length, 0);

  const toggleCloudProvider = (key: 'googleDrive' | 'firebase' | 'oneDrive') => {
    if (user.plan === 'free') {
      onOpenUpgrade();
      return;
    }
    const current = sync[key];
    onUpdateSync({
      ...sync,
      [key]: {
        ...current,
        connected: !current.connected,
        lastSync: !current.connected ? new Date().toISOString() : current.lastSync,
      },
    });
  };

  const triggerSyncNow = (key: 'googleDrive' | 'firebase' | 'oneDrive') => {
    onUpdateSync({
      ...sync,
      [key]: {
        ...sync[key],
        lastSync: new Date().toISOString(),
      },
    });
  };

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('unsupported');
      return;
    }
    const res = await Notification.requestPermission();
    setNotifStatus(res);
    if (res === 'granted') {
      new Notification('SmartTable Pro Reminders Active', {
        body: 'You will receive due date, payment, and task alerts.',
      });
    }
  };

  const downloadAndroidBlueprint = () => {
    const files = buildAndroidStudioBlueprintFiles();
    const blob = new Blob([JSON.stringify(files, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SmartTablePro_Android_Kotlin_Blueprint.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const blueprintFiles = buildAndroidStudioBlueprintFiles();

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20 lg:pb-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Settings & Sync
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Appearance, offline storage, cloud backup, reminders, and Android export
        </p>
      </div>

      {/* Appearance */}
      <section className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Appearance Theme
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Material Design 3 Light & Dark Mode
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-2 transition-colors"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-500" />
              Switch to Light Mode
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-slate-700" />
              Switch to Dark Mode
            </>
          )}
        </button>
      </section>

      {/* Cloud Synchronization */}
      <section className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Cloud Synchronization & Backup
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {user.plan === 'free'
                ? 'Pro Plan required for multi-device cloud sync. Local JSON backup is free.'
                : 'Optional multi-device cloud sync connectors'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                onRestoreBackup(text);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={onExportBackup}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={() => restoreInputRef.current?.click()}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {(
            [
              { key: 'googleDrive', name: 'Google Drive Sync', desc: 'Encrypted workbook snapshots in Drive AppData' },
              { key: 'firebase', name: 'Firebase Firestore Sync', desc: 'Real-time multi-device document replication' },
              { key: 'oneDrive', name: 'Microsoft OneDrive Sync', desc: 'Business OneDrive folder backup' },
            ] as const
          ).map((provider) => {
            const state = sync[provider.key];
            return (
              <div
                key={provider.key}
                className="py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <Cloud className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {provider.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {state.connected && state.lastSync
                        ? `Connected · Last synced ${new Date(state.lastSync).toLocaleTimeString()}`
                        : provider.desc}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {state.connected && (
                    <button
                      type="button"
                      onClick={() => triggerSyncNow(provider.key)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Sync Now
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleCloudProvider(provider.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium ${
                      state.connected
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        : 'bg-teal-700 text-white hover:bg-teal-800'
                    }`}
                  >
                    {state.connected ? 'Disconnect' : 'Connect'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Reminders & Notifications */}
      <section className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Reminders & WorkManager Alerts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Schedule record, due date, payment, and task reminders (Browser permission: {notifStatus})
            </p>
          </div>
          <button
            type="button"
            onClick={requestNotifications}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Bell className="w-3.5 h-3.5" />
            Enable Alerts
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!remTitle.trim()) return;
            onAddReminder(remTitle.trim(), remType, remDue);
            setRemTitle('');
          }}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
        >
          <input
            type="text"
            value={remTitle}
            onChange={(e) => setRemTitle(e.target.value)}
            placeholder="Reminder title..."
            className="sm:col-span-5 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <select
            value={remType}
            onChange={(e) => setRemType(e.target.value as ReminderItem['type'])}
            className="sm:col-span-3 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="record">Record Reminder</option>
            <option value="due_date">Due Date Reminder</option>
            <option value="payment">Payment Reminder</option>
            <option value="task">Task Reminder</option>
          </select>
          <input
            type="datetime-local"
            value={remDue}
            onChange={(e) => setRemDue(e.target.value)}
            className="sm:col-span-2 px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
          <button
            type="submit"
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
          >
            Schedule
          </button>
        </form>

        <div className="space-y-2">
          {reminders.map((r) => (
            <label
              key={r.id}
              className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 text-xs cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={r.completed}
                  onChange={() => onToggleReminder(r.id)}
                  className="rounded border-slate-300 text-teal-700"
                />
                <span className={r.completed ? 'line-through text-slate-400' : ''}>
                  {r.title}
                </span>
              </div>
              <span className="font-mono tabular-nums text-slate-400">
                {r.type.replace('_', ' ')} · {r.dueAt.replace('T', ' ')}
              </span>
            </label>
          ))}
        </div>
      </section>

      {/* Offline Storage & Android Studio Blueprint */}
      <section className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Offline Storage & Android Studio Source Export
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              IndexedDB active · {tables.length} tables · {totalRecords.toLocaleString()} records stored locally
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowKotlinPreview((s) => !s)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Code2 className="w-3.5 h-3.5" />
              {showKotlinPreview ? 'Hide Kotlin Code' : 'View Android Kotlin'}
            </button>
            <button
              type="button"
              onClick={downloadAndroidBlueprint}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export Android Blueprint
            </button>
            <button
              type="button"
              onClick={onResetDemoData}
              className="px-3 py-2 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Workspace
            </button>
          </div>
        </div>

        {showKotlinPreview && (
          <div className="space-y-3 pt-2">
            {Object.entries(blueprintFiles).map(([path, content]) => (
              <div
                key={path}
                className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-200">
                  {path}
                </div>
                <pre className="p-3 text-[11px] font-mono overflow-x-auto bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 max-h-56">
                  {content}
                </pre>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
