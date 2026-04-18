import { InvoiceItem } from '@/src/types';

export const calculateSubtotal = (items: InvoiceItem[]) => {
  return items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
};

export const calculateTax = (subtotal: number, taxRate: number) => {
  return (subtotal * taxRate) / 100;
};

export const calculateDiscount = (subtotal: number, discountRate: number) => {
  return (subtotal * discountRate) / 100;
};

export const calculateRefundableDeposit = (subtotal: number, depositRate: number) => {
  return (subtotal * depositRate) / 100;
};

export const calculateTotal = (
  subtotal: number,
  taxAmount: number,
  discountAmount: number,
  refundableDepositAmount: number
) => {
  return subtotal + taxAmount - discountAmount + refundableDepositAmount;
};

export const formatCurrency = (amount: number, currency: string) => {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: currency === 'KES' ? 'KES' : currency,
  }).format(amount).replace('KES', 'KES ');
};
