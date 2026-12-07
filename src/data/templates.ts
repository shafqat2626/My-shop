import { Folder, ReminderItem, TableSchema } from '../types/database';

export interface TableTemplate {
  key: NonNullable<TableSchema['templateType']>;
  name: string;
  category: string;
  description: string;
  folderId: string;
  build: () => TableSchema;
}

const uid = (prefix: string) =>
  `${prefix}_${Math.random().toString(36).slice(2, 9)}`;

const todayOffset = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const DEFAULT_FOLDERS: Folder[] = [
  { id: 'fld_ops', name: 'Operations & Stock', color: '#0F766E' },
  { id: 'fld_fin', name: 'Finance & Sales', color: '#2563EB' },
  { id: 'fld_team', name: 'Team & People', color: '#7C3AED' },
  { id: 'fld_personal', name: 'Personal & Tasks', color: '#D97706' },
];

export const TABLE_TEMPLATES: TableTemplate[] = [
  {
    key: 'inventory',
    name: 'Inventory Management',
    category: 'Operations',
    description: 'Track SKUs, stock levels, unit pricing, barcode/QR codes, warehouse GPS, and automated order-size formulas.',
    folderId: 'fld_ops',
    build: () => {
      const now = new Date().toISOString();
      return {
        id: uid('tbl'),
        name: 'Inventory Management',
        folderId: 'fld_ops',
        description: 'Live warehouse SKU catalog with automatic total valuation and order tier formulas.',
        templateType: 'inventory',
        frozenColumns: 1,
        formLayout: 'two-column',
        createdAt: now,
        updatedAt: now,
        isPinned: true,
        columns: [
          { id: 'col_id', name: 'ID', type: 'autoincrement', width: 72 },
          { id: 'col_sku', name: 'Barcode', type: 'barcode', required: true, width: 145 },
          { id: 'col_item', name: 'Item Name', type: 'text', required: true, width: 200 },
          { id: 'col_cat', name: 'Category', type: 'select', options: ['Electronics', 'Furniture', 'Hardware', 'Packaging'], width: 130 },
          { id: 'col_qty', name: 'Qty', type: 'number', required: true, width: 90 },
          { id: 'col_price', name: 'Price', type: 'currency', currencySymbol: '$', required: true, width: 115 },
          { id: 'col_total', name: 'Total Value', type: 'formula', formula: 'ROUND(Qty * Price, 2)', width: 130 },
          { id: 'col_tier', name: 'Order Tier', type: 'formula', formula: 'IF(Qty * Price > 10000, "Large Order", "Small Order")', width: 145 },
          { id: 'col_loc', name: 'Warehouse GPS', type: 'location', width: 170 },
          { id: 'col_restock', name: 'Reorder', type: 'checkbox', width: 90 },
        ],
        records: [
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 1001,
              col_sku: 'SKU-890124-PRO',
              col_item: 'Industrial Barcode Scanner X4',
              col_cat: 'Electronics',
              col_qty: 48,
              col_price: 245,
              col_loc: { lat: 37.7749, lng: -122.4194, label: 'Bay A-12' },
              col_restock: false,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 1002,
              col_sku: 'SKU-440219-ERG',
              col_item: 'Ergonomic Standing Desk Frame',
              col_cat: 'Furniture',
              col_qty: 22,
              col_price: 540,
              col_loc: { lat: 37.7751, lng: -122.418, label: 'Bay C-04' },
              col_restock: false,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 1003,
              col_sku: 'SKU-119830-LBL',
              col_item: 'Thermal Shipping Labels (50-Pack)',
              col_cat: 'Packaging',
              col_qty: 140,
              col_price: 38.5,
              col_loc: { lat: 37.7745, lng: -122.421, label: 'Rack D-08' },
              col_restock: false,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 1004,
              col_sku: 'SKU-772109-MNT',
              col_item: 'Dual Arm Monitor Bracket',
              col_cat: 'Hardware',
              col_qty: 8,
              col_price: 165,
              col_loc: { lat: 37.774, lng: -122.417, label: 'Bay B-02' },
              col_restock: true,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 1005,
              col_sku: 'SKU-993011-UPS',
              col_item: 'Rackmount Backup UPS 1500VA',
              col_cat: 'Electronics',
              col_qty: 19,
              col_price: 680,
              col_loc: { lat: 37.7756, lng: -122.42, label: 'Bay A-03' },
              col_restock: false,
            },
          },
        ],
      };
    },
  },
  {
    key: 'sales',
    name: 'Sales CRM',
    category: 'Finance & Sales',
    description: 'Manage enterprise leads, deal pipelines, weighted revenue forecasts, contact emails/phones, and follow-up dates.',
    folderId: 'fld_fin',
    build: () => {
      const now = new Date().toISOString();
      return {
        id: uid('tbl'),
        name: 'Sales CRM',
        folderId: 'fld_fin',
        description: 'Active B2B deal pipeline with probability-weighted forecast formulas.',
        templateType: 'sales',
        frozenColumns: 1,
        formLayout: 'two-column',
        createdAt: now,
        updatedAt: now,
        isPinned: true,
        columns: [
          { id: 'col_id', name: 'ID', type: 'autoincrement', width: 70 },
          { id: 'col_client', name: 'Client Name', type: 'text', required: true, width: 185 },
          { id: 'col_stage', name: 'Stage', type: 'select', options: ['Discovery', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost'], required: true, width: 135 },
          { id: 'col_deal', name: 'Deal Value', type: 'currency', currencySymbol: '$', required: true, width: 125 },
          { id: 'col_prob', name: 'Probability', type: 'percentage', width: 110 },
          { id: 'col_weighted', name: 'Weighted Revenue', type: 'formula', formula: 'ROUND(Deal_Value * Probability / 100, 2)', width: 155 },
          { id: 'col_email', name: 'Email', type: 'email', width: 190 },
          { id: 'col_phone', name: 'Phone', type: 'phone', width: 145 },
          { id: 'col_followup', name: 'Follow Up', type: 'date', width: 125 },
        ],
        records: [
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 201,
              col_client: 'Northwind Logistics',
              col_stage: 'Closed Won',
              col_deal: 18500,
              col_prob: 100,
              col_email: 'procurement@northwind.io',
              col_phone: '+1 415 555 0142',
              col_followup: todayOffset(5),
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 202,
              col_client: 'Vanguard Retail Group',
              col_stage: 'Negotiation',
              col_deal: 24000,
              col_prob: 75,
              col_email: 'm.chen@vanguardretail.com',
              col_phone: '+1 415 555 0189',
              col_followup: todayOffset(1),
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 203,
              col_client: 'Solstice Health Clinics',
              col_stage: 'Closed Won',
              col_deal: 14200,
              col_prob: 100,
              col_email: 'ops@solsticehealth.org',
              col_phone: '+1 650 555 0114',
              col_followup: todayOffset(10),
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 204,
              col_client: 'Meridian Builders',
              col_stage: 'Proposal',
              col_deal: 9600,
              col_prob: 45,
              col_email: 'ar@meridianbuild.com',
              col_phone: '+1 510 555 0166',
              col_followup: todayOffset(3),
            },
          },
        ],
      };
    },
  },
  {
    key: 'expenses',
    name: 'Expense Tracker',
    category: 'Finance & Sales',
    description: 'Log vendor bills, tax rates, payment methods, receipt attachments, and reimbursable flags.',
    folderId: 'fld_fin',
    build: () => {
      const now = new Date().toISOString();
      return {
        id: uid('tbl'),
        name: 'Expense Tracker',
        folderId: 'fld_fin',
        description: 'Monthly operating expenses with tax calculation formula and approval status.',
        templateType: 'expenses',
        frozenColumns: 1,
        formLayout: 'two-column',
        createdAt: now,
        updatedAt: now,
        columns: [
          { id: 'col_date', name: 'Date', type: 'date', required: true, width: 120 },
          { id: 'col_vendor', name: 'Vendor', type: 'text', required: true, width: 170 },
          { id: 'col_cat', name: 'Category', type: 'select', options: ['Cloud & SaaS', 'Travel', 'Office Supplies', 'Utilities', 'Marketing'], width: 145 },
          { id: 'col_amount', name: 'Amount', type: 'currency', currencySymbol: '$', required: true, width: 115 },
          { id: 'col_tax', name: 'Tax', type: 'percentage', width: 85 },
          { id: 'col_net', name: 'Total With Tax', type: 'formula', formula: 'ROUND(Amount * (1 + Tax / 100), 2)', width: 140 },
          { id: 'col_paid', name: 'Approved', type: 'checkbox', width: 95 },
        ],
        records: [
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_date: todayOffset(-6),
              col_vendor: 'CloudHost Infrastructure',
              col_cat: 'Cloud & SaaS',
              col_amount: 1420,
              col_tax: 8,
              col_paid: true,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_date: todayOffset(-4),
              col_vendor: 'Pacific Freight Carriers',
              col_cat: 'Travel',
              col_amount: 890,
              col_tax: 5,
              col_paid: true,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_date: todayOffset(-2),
              col_vendor: 'Metro Print & Packaging',
              col_cat: 'Marketing',
              col_amount: 640,
              col_tax: 8.5,
              col_paid: false,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_date: todayOffset(-1),
              col_vendor: 'Apex Office Depot',
              col_cat: 'Office Supplies',
              col_amount: 315,
              col_tax: 7,
              col_paid: true,
            },
          },
        ],
      };
    },
  },
  {
    key: 'tasks',
    name: 'Task Manager',
    category: 'Personal & Tasks',
    description: 'Plan sprints and daily operations with priority tags, due-date countdowns, and completion checkboxes.',
    folderId: 'fld_personal',
    build: () => {
      const now = new Date().toISOString();
      return {
        id: uid('tbl'),
        name: 'Task Manager',
        folderId: 'fld_personal',
        description: 'Actionable team tasks with automated days-remaining formula.',
        templateType: 'tasks',
        frozenColumns: 1,
        formLayout: 'single',
        createdAt: now,
        updatedAt: now,
        columns: [
          { id: 'col_id', name: 'ID', type: 'autoincrement', width: 70 },
          { id: 'col_title', name: 'Task Title', type: 'text', required: true, width: 220 },
          { id: 'col_prio', name: 'Priority', type: 'select', options: ['High', 'Medium', 'Low'], width: 110 },
          { id: 'col_status', name: 'Status', type: 'select', options: ['To Do', 'In Progress', 'Review', 'Done'], width: 125 },
          { id: 'col_due', name: 'Due Date', type: 'date', required: true, width: 125 },
          { id: 'col_days', name: 'Days Left', type: 'formula', formula: 'DATEDIFF(Due_Date, TODAY())', width: 105 },
          { id: 'col_tags', name: 'Labels', type: 'multiselect', options: ['Field Ops', 'Finance', 'Audit', 'Client'], width: 170 },
          { id: 'col_done', name: 'Done', type: 'checkbox', width: 80 },
        ],
        records: [
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 1,
              col_title: 'Q4 Warehouse Barcode Audit',
              col_prio: 'High',
              col_status: 'In Progress',
              col_due: todayOffset(2),
              col_tags: ['Field Ops', 'Audit'],
              col_done: false,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 2,
              col_title: 'Finalize Vanguard Contract PDF',
              col_prio: 'High',
              col_status: 'Review',
              col_due: todayOffset(1),
              col_tags: ['Client', 'Finance'],
              col_done: false,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_id: 3,
              col_title: 'Reconcile Cloud Hosting Invoices',
              col_prio: 'Medium',
              col_status: 'Done',
              col_due: todayOffset(-1),
              col_tags: ['Finance'],
              col_done: true,
            },
          },
        ],
      };
    },
  },
  {
    key: 'attendance',
    name: 'Student Attendance',
    category: 'Education & Team',
    description: 'Track daily attendance, roll numbers, guardian phone numbers, scores, and sign-off signatures.',
    folderId: 'fld_team',
    build: () => {
      const now = new Date().toISOString();
      return {
        id: uid('tbl'),
        name: 'Student Attendance',
        folderId: 'fld_team',
        description: 'Daily classroom attendance register with parent contacts and verification signature.',
        templateType: 'attendance',
        frozenColumns: 1,
        formLayout: 'two-column',
        createdAt: now,
        updatedAt: now,
        columns: [
          { id: 'col_roll', name: 'Roll ID', type: 'autoincrement', width: 80 },
          { id: 'col_name', name: 'Student Name', type: 'text', required: true, width: 180 },
          { id: 'col_date', name: 'Session Date', type: 'date', required: true, width: 125 },
          { id: 'col_status', name: 'Status', type: 'select', options: ['Present', 'Absent', 'Late', 'Excused'], required: true, width: 120 },
          { id: 'col_rate', name: 'Term Rate', type: 'percentage', width: 110 },
          { id: 'col_phone', name: 'Guardian Phone', type: 'phone', width: 145 },
          { id: 'col_sig', name: 'Sign Off', type: 'signature', width: 130 },
        ],
        records: [
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_roll: 101,
              col_name: 'Aarav Patel',
              col_date: todayOffset(0),
              col_status: 'Present',
              col_rate: 96,
              col_phone: '+1 415 555 0110',
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_roll: 102,
              col_name: 'Maya Lin',
              col_date: todayOffset(0),
              col_status: 'Present',
              col_rate: 98,
              col_phone: '+1 415 555 0119',
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_roll: 103,
              col_name: 'Lucas Fernandez',
              col_date: todayOffset(0),
              col_status: 'Late',
              col_rate: 89,
              col_phone: '+1 415 555 0125',
            },
          },
        ],
      };
    },
  },
  {
    key: 'employees',
    name: 'Employee Management',
    category: 'Team & People',
    description: 'HR directory with hire dates, tenure formula, salaries, departments, and active status.',
    folderId: 'fld_team',
    build: () => {
      const now = new Date().toISOString();
      return {
        id: uid('tbl'),
        name: 'Employee Management',
        folderId: 'fld_team',
        description: 'Employee roster with automated tenure calculation and compensation tracking.',
        templateType: 'employees',
        frozenColumns: 1,
        formLayout: 'two-column',
        createdAt: now,
        updatedAt: now,
        columns: [
          { id: 'col_emp', name: 'Emp ID', type: 'autoincrement', width: 80 },
          { id: 'col_name', name: 'Full Name', type: 'text', required: true, width: 180 },
          { id: 'col_dept', name: 'Department', type: 'select', options: ['Engineering', 'Operations', 'Sales', 'Finance'], width: 135 },
          { id: 'col_email', name: 'Work Email', type: 'email', width: 190 },
          { id: 'col_hire', name: 'Hire Date', type: 'date', width: 125 },
          { id: 'col_tenure', name: 'Tenure Days', type: 'formula', formula: 'DATEDIFF(TODAY(), Hire_Date)', width: 120 },
          { id: 'col_salary', name: 'Salary', type: 'currency', currencySymbol: '$', width: 120 },
          { id: 'col_active', name: 'Active', type: 'checkbox', width: 85 },
        ],
        records: [
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_emp: 501,
              col_name: 'Elena Rostova',
              col_dept: 'Operations',
              col_email: 'elena@smarttable.app',
              col_hire: '2024-03-15',
              col_salary: 94000,
              col_active: true,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_emp: 502,
              col_name: 'David Okafor',
              col_dept: 'Engineering',
              col_email: 'david@smarttable.app',
              col_hire: '2023-08-01',
              col_salary: 128000,
              col_active: true,
            },
          },
        ],
      };
    },
  },
  {
    key: 'contacts',
    name: 'Contact Manager',
    category: 'Team & People',
    description: 'Store business contacts with phone, email, website URL, tags, and visit GPS coordinates.',
    folderId: 'fld_team',
    build: () => {
      const now = new Date().toISOString();
      return {
        id: uid('tbl'),
        name: 'Contact Manager',
        folderId: 'fld_team',
        description: 'Unified partner and supplier contact book.',
        templateType: 'contacts',
        frozenColumns: 1,
        formLayout: 'two-column',
        createdAt: now,
        updatedAt: now,
        columns: [
          { id: 'col_name', name: 'Full Name', type: 'text', required: true, width: 180 },
          { id: 'col_org', name: 'Organization', type: 'text', width: 165 },
          { id: 'col_phone', name: 'Phone', type: 'phone', width: 145 },
          { id: 'col_email', name: 'Email', type: 'email', width: 190 },
          { id: 'col_web', name: 'Website', type: 'url', width: 185 },
          { id: 'col_tags', name: 'Groups', type: 'multiselect', options: ['Supplier', 'VIP', 'Partner', 'Press'], width: 165 },
          { id: 'col_loc', name: 'Office GPS', type: 'location', width: 165 },
        ],
        records: [
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_name: 'Claire Bennett',
              col_org: 'Cascade Packaging Co.',
              col_phone: '+1 206 555 0177',
              col_email: 'claire@cascadepack.com',
              col_web: 'https://cascadepack.com',
              col_tags: ['Supplier', 'VIP'],
              col_loc: { lat: 47.6062, lng: -122.3321, label: 'Seattle HQ' },
            },
          },
        ],
      };
    },
  },
  {
    key: 'budget',
    name: 'Personal Budget',
    category: 'Personal & Tasks',
    description: 'Compare planned vs actual spending across categories with automatic variance calculation.',
    folderId: 'fld_personal',
    build: () => {
      const now = new Date().toISOString();
      return {
        id: uid('tbl'),
        name: 'Personal Budget',
        folderId: 'fld_personal',
        description: 'Monthly cash-flow planner comparing budgeted targets against actual spend.',
        templateType: 'budget',
        frozenColumns: 1,
        formLayout: 'single',
        createdAt: now,
        updatedAt: now,
        columns: [
          { id: 'col_date', name: 'Date', type: 'date', width: 120 },
          { id: 'col_item', name: 'Line Item', type: 'text', required: true, width: 185 },
          { id: 'col_cat', name: 'Category', type: 'select', options: ['Housing', 'Groceries', 'Transport', 'Savings', 'Utilities'], width: 135 },
          { id: 'col_plan', name: 'Planned', type: 'currency', currencySymbol: '$', width: 115 },
          { id: 'col_actual', name: 'Actual', type: 'currency', currencySymbol: '$', width: 115 },
          { id: 'col_var', name: 'Variance', type: 'formula', formula: 'ROUND(Planned - Actual, 2)', width: 115 },
          { id: 'col_status', name: 'Status', type: 'formula', formula: 'IF(Planned >= Actual, "On Budget", "Over Budget")', width: 135 },
        ],
        records: [
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_date: todayOffset(0),
              col_item: 'Groceries & Produce',
              col_cat: 'Groceries',
              col_plan: 650,
              col_actual: 582,
            },
          },
          {
            id: uid('rec'),
            createdAt: now,
            updatedAt: now,
            cells: {
              col_date: todayOffset(0),
              col_item: 'Transit & Fuel',
              col_cat: 'Transport',
              col_plan: 240,
              col_actual: 265,
            },
          },
        ],
      };
    },
  },
];

export function createInitialSeedTables(): TableSchema[] {
  return [
    TABLE_TEMPLATES[0].build(), // Inventory Management
    TABLE_TEMPLATES[1].build(), // Sales CRM
    TABLE_TEMPLATES[2].build(), // Expense Tracker
    TABLE_TEMPLATES[3].build(), // Task Manager
  ];
}

export function createInitialReminders(tables: TableSchema[]): ReminderItem[] {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
  const inThreeDays = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 16);
  return [
    {
      id: 'rem_1',
      tableId: tables[1]?.id ?? 'tbl_sales',
      title: 'Follow up on Vanguard Retail Group negotiation',
      type: 'record',
      dueAt: tomorrow,
      completed: false,
    },
    {
      id: 'rem_2',
      tableId: tables[2]?.id ?? 'tbl_exp',
      title: 'Approve Metro Print & Packaging invoice payment',
      type: 'payment',
      dueAt: inThreeDays,
      completed: false,
    },
    {
      id: 'rem_3',
      tableId: tables[3]?.id ?? 'tbl_tasks',
      title: 'Complete Q4 Warehouse Barcode Audit',
      type: 'due_date',
      dueAt: inThreeDays,
      completed: false,
    },
  ];
}
