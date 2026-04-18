import { Invoice, BrandingConfig, UserProfile, PayrollRecord, InventoryItem, ReturnRecord } from '@/src/types';

const INVOICES_KEY = 'grashy_pro_invoices';
const BRANDING_KEY = 'grashy_pro_branding';

const USERS_KEY = 'grashy_pro_users';
const CURRENT_USER_KEY = 'grashy_pro_current_user';
const PAYROLL_KEY = 'grashy_pro_payroll';
const INVENTORY_KEY = 'grashy_pro_inventory';
const RETURNS_KEY = 'grashy_pro_returns';

export const storage = {
  // Auth
  getUsers: (): UserProfile[] => {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
  },
  saveUser: (user: UserProfile) => {
    const users = storage.getUsers();
    const index = users.findIndex(u => u.uid === user.uid);
    if (index >= 0) users[index] = user;
    else users.push(user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },
  getCurrentUser: (): UserProfile | null => {
    const data = localStorage.getItem(CURRENT_USER_KEY);
    return data ? JSON.parse(data) : null;
  },
  setCurrentUser: (user: UserProfile | null) => {
    if (user) localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(CURRENT_USER_KEY);
  },

  // Payroll
  getPayroll: (): PayrollRecord[] => {
    const data = localStorage.getItem(PAYROLL_KEY);
    return data ? JSON.parse(data) : [];
  },
  savePayroll: (record: PayrollRecord) => {
    const records = storage.getPayroll();
    const index = records.findIndex(r => r.id === record.id);
    if (index >= 0) records[index] = record;
    else records.push(record);
    localStorage.setItem(PAYROLL_KEY, JSON.stringify(records));
  },
  deletePayroll: (id: string) => {
    const records = storage.getPayroll();
    const filtered = records.filter(r => r.id !== id);
    localStorage.setItem(PAYROLL_KEY, JSON.stringify(filtered));
  },

  // Inventory
  getInventory: (): InventoryItem[] => {
    const data = localStorage.getItem(INVENTORY_KEY);
    return data ? JSON.parse(data) : [];
  },
  saveInventoryItem: (item: InventoryItem) => {
    const items = storage.getInventory();
    const index = items.findIndex(i => i.id === item.id);
    if (index >= 0) items[index] = item;
    else items.push(item);
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(items));
  },
  deleteInventoryItem: (id: string) => {
    const items = storage.getInventory();
    const filtered = items.filter(i => i.id !== id);
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(filtered));
  },

  // Returns
  getReturns: (): ReturnRecord[] => {
    const data = localStorage.getItem(RETURNS_KEY);
    return data ? JSON.parse(data) : [];
  },
  saveReturn: (record: ReturnRecord) => {
    const records = storage.getReturns();
    records.push(record);
    localStorage.setItem(RETURNS_KEY, JSON.stringify(records));
  },

  // Invoices
  getInvoices: (): Invoice[] => {
    const data = localStorage.getItem(INVOICES_KEY);
    return data ? JSON.parse(data) : [];
  },
  
  saveInvoice: (invoice: Invoice) => {
    const invoices = storage.getInvoices();
    const index = invoices.findIndex(i => i.id === invoice.id);
    if (index >= 0) {
      invoices[index] = invoice;
    } else {
      invoices.push(invoice);
    }
    localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
  },
  
  deleteInvoice: (id: string) => {
    const invoices = storage.getInvoices();
    const filtered = invoices.filter(i => i.id !== id);
    localStorage.setItem(INVOICES_KEY, JSON.stringify(filtered));
  },
  
  getBranding: (userId: string): BrandingConfig | null => {
    const data = localStorage.getItem(`${BRANDING_KEY}_${userId}`);
    return data ? JSON.parse(data) : null;
  },
  
  saveBranding: (config: BrandingConfig) => {
    localStorage.setItem(`${BRANDING_KEY}_${config.userId}`, JSON.stringify(config));
  }
};
