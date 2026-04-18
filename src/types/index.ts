export type UserRole = 'admin' | 'user';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoURL?: string;
  createdAt: string;
  password?: string; // For local auth
}

export interface ClientDetails {
  name: string;
  email: string;
  phone?: string;
  address?: string;
}

export interface InvoiceItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export type InvoiceStatus = 'paid' | 'unpaid' | 'overdue' | 'draft' | 'returned' | 'partially_returned';

export interface Invoice {
  id: string;
  userId: string;
  type: 'invoice' | 'quotation' | 'replacement';
  invoiceNumber: string;
  client: ClientDetails;
  items: InvoiceItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountRate: number;
  discountAmount: number;
  refundableDepositRate: number;
  refundableDepositAmount: number;
  total: number;
  currency: string;
  status: InvoiceStatus;
  dueDate: string;
  createdAt: string;
  notes?: string;
  paymentTerms?: string;
  showTax: boolean;
  showRefundableDeposit: boolean;
  originalInvoiceId?: string; // For replacement invoices
}

export interface InventoryItem {
  id: string;
  name: string;
  category?: string;
  description?: string;
  hirePrice: number; // Rental rate
  buyPrice: number;  // Replacement cost
  stockQuantity: number;
  userId: string;
}

export interface ReturnItem {
  itemId: string;
  name: string;
  issuedQuantity: number;
  returnedQuantity: number;
  missingQuantity: number;
}

export interface ReturnRecord {
  id: string;
  invoiceId: string;
  userId: string;
  items: ReturnItem[];
  createdAt: string;
}

export interface LetterheadConfig {
  companyName: string;
  logoUrl?: string;
  address: string;
  phone: string;
  email: string;
  tagline?: string;
  website?: string;
}

export interface PayrollRecord {
  id: string;
  employeeName: string;
  role: string;
  salary: number;
  status: 'paid' | 'unpaid';
  paymentDate: string;
  month: string; // e.g., "2024-03"
}

export interface FontConfig {
  family: string;
  size: number;
}

export interface BrandingConfig {
  userId: string;
  logoUrl?: string;
  logoBase64?: string; // For direct upload storage
  headerText?: string;
  footerText?: string;
  accentColor: string;
  secondaryColor?: string;
  theme: 'minimal' | 'modern' | 'bold' | 'classic';
  fontFamily: string; // Global default
  typography?: {
    companyName?: FontConfig;
    address?: FontConfig;
    documentTitle?: FontConfig;
    itemDetails?: FontConfig;
    totals?: FontConfig;
    footer?: FontConfig;
  };
  letterhead?: LetterheadConfig;
}

export interface AnalyticsData {
  month: string;
  sales: number;
  count: number;
}
