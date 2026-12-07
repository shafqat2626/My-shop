import {
  ActivityItem,
  CloudSyncState,
  Folder,
  ReminderItem,
  TableSchema,
  UserProfile,
} from '../types/database';

export interface PersistedAppState {
  tables: TableSchema[];
  folders: Folder[];
  reminders: ReminderItem[];
  activities: ActivityItem[];
  user: UserProfile;
  sync: CloudSyncState;
  theme: 'light' | 'dark';
  version: number;
}

const DB_NAME = 'SmartTableProDB';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const STATE_KEY = 'app_state_v1';
const LOCAL_BACKUP_KEY = 'smarttable_pro_backup_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadWorkspaceState(): Promise<PersistedAppState | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve((req.result as PersistedAppState) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(LOCAL_BACKUP_KEY);
      return raw ? (JSON.parse(raw) as PersistedAppState) : null;
    } catch {
      return null;
    }
  }
}

export async function saveWorkspaceState(state: PersistedAppState): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota overflow in restricted environments
    }
  }
}

export async function clearWorkspaceState(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(LOCAL_BACKUP_KEY);
  } catch {
    // Ignore
  }
}
