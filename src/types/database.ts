export type ColumnType =
  | 'text'
  | 'number'
  | 'currency'
  | 'percentage'
  | 'date'
  | 'time'
  | 'datetime'
  | 'checkbox'
  | 'select'
  | 'multiselect'
  | 'phone'
  | 'email'
  | 'url'
  | 'image'
  | 'signature'
  | 'autoincrement'
  | 'location'
  | 'barcode'
  | 'formula';

export interface ColumnDefinition {
  id: string;
  name: string;
  type: ColumnType;
  required?: boolean;
  options?: string[];
  formula?: string;
  currencySymbol?: string;
  width?: number;
  defaultValue?: string | number | boolean;
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  category: 'image' | 'pdf' | 'document' | 'audio';
  createdAt: string;
}

export interface LocationValue {
  lat: number;
  lng: number;
  label?: string;
}

export interface TableRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  cells: Record<string, unknown>;
  attachments?: AttachmentItem[];
}

export interface TableSchema {
  id: string;
  name: string;
  folderId: string;
  description: string;
  templateType?: 'inventory' | 'expenses' | 'sales' | 'attendance' | 'employees' | 'contacts' | 'tasks' | 'budget' | 'custom';
  columns: ColumnDefinition[];
  records: TableRecord[];
  frozenColumns: number;
  formLayout: 'single' | 'two-column';
  createdAt: string;
  updatedAt: string;
  isPinned?: boolean;
}

export interface Folder {
  id: string;
  name: string;
  color: string;
}

export interface ReminderItem {
  id: string;
  tableId: string;
  recordId?: string;
  title: string;
  type: 'record' | 'due_date' | 'payment' | 'task';
  dueAt: string;
  completed: boolean;
  notified?: boolean;
}

export interface ActivityItem {
  id: string;
  action: string;
  tableName: string;
  timestamp: string;
  detail: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  photoUrl: string;
  plan: 'free' | 'pro';
  authProvider: 'email' | 'google' | 'guest';
}

export interface CloudSyncState {
  googleDrive: { connected: boolean; lastSync: string | null; account?: string };
  firebase: { connected: boolean; lastSync: string | null; project?: string };
  oneDrive: { connected: boolean; lastSync: string | null; account?: string };
  autoSync: boolean;
}

export type AppView =
  | 'dashboard'
  | 'tables'
  | 'spreadsheet'
  | 'form'
  | 'table_editor'
  | 'reports'
  | 'scanner'
  | 'settings'
  | 'profile';

export const COLUMN_TYPE_META: Record<
  ColumnType,
  { label: string; group: 'Basic' | 'Choices' | 'Media & Smart' | 'Computed'; hint: string }
> = {
  text: { label: 'Text', group: 'Basic', hint: 'Short or long text note' },
  number: { label: 'Number', group: 'Basic', hint: 'Numeric integer or decimal' },
  currency: { label: 'Currency', group: 'Basic', hint: 'Formatted monetary amount' },
  percentage: { label: 'Percentage', group: 'Basic', hint: 'Percent value with % formatting' },
  date: { label: 'Date', group: 'Basic', hint: 'Calendar date (YYYY-MM-DD)' },
  time: { label: 'Time', group: 'Basic', hint: 'Clock time (HH:MM)' },
  datetime: { label: 'Date & Time', group: 'Basic', hint: 'Combined timestamp' },
  checkbox: { label: 'Checkbox', group: 'Choices', hint: 'Boolean true/false toggle' },
  select: { label: 'Dropdown / Single Select', group: 'Choices', hint: 'Pick one predefined option' },
  multiselect: { label: 'Multi Select', group: 'Choices', hint: 'Pick multiple tags' },
  phone: { label: 'Phone', group: 'Basic', hint: 'Dialable telephone number' },
  email: { label: 'Email', group: 'Basic', hint: 'Email address with mailto link' },
  url: { label: 'URL', group: 'Basic', hint: 'Web link with safe open' },
  image: { label: 'Image', group: 'Media & Smart', hint: 'Photo upload & thumbnail' },
  signature: { label: 'Signature', group: 'Media & Smart', hint: 'Draw signature on touch pad' },
  autoincrement: { label: 'Auto Increment ID', group: 'Computed', hint: 'Sequential row identifier' },
  location: { label: 'Location (GPS)', group: 'Media & Smart', hint: 'Latitude & longitude coordinates' },
  barcode: { label: 'Barcode / QR Code', group: 'Media & Smart', hint: 'Scannable SKU & QR generator' },
  formula: { label: 'Formula Field', group: 'Computed', hint: 'Excel-style live calculation' },
};
