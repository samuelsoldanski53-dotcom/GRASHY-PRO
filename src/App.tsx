/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/src/hooks/useAuth';
import { ThemeProvider } from '@/src/components/theme-provider';
import { Layout } from '@/src/components/layout/Layout';
import { AuthPage } from '@/src/components/auth/AuthPage';
import { InvoiceList } from '@/src/components/invoice/InvoiceList';
import { InvoiceEditor } from '@/src/components/invoice/InvoiceEditor';
import { SettingsPage } from '@/src/components/dashboard/SettingsPage';
import { AnalyticsPage } from '@/src/components/dashboard/AnalyticsPage';
import { PayrollPage } from '@/src/components/admin/PayrollPage';
import { InventoryPage } from '@/src/components/inventory/InventoryPage';
import { UserManagementPage } from '@/src/components/admin/UserManagementPage';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/src/lib/firebase';
import { Invoice } from '@/src/types';

import { storage } from '@/src/lib/localStorage';

const Dashboard = () => {
  const { profile } = useAuth();
  const [stats, setStats] = useState({ revenue: 0, invoices: 0, quotations: 0, pending: 0 });

  useEffect(() => {
    if (!profile) return;
    const all = storage.getInvoices().filter(i => i.userId === profile.uid);
    const revenue = all.filter(i => i.type === 'invoice' && i.status === 'paid').reduce((sum, i) => sum + i.total, 0);
    const invoices = all.filter(i => i.type === 'invoice').length;
    const quotations = all.filter(i => i.type === 'quotation').length;
    const pending = all.filter(i => i.type === 'invoice' && i.status === 'unpaid').length;
    setStats({ revenue, invoices, quotations, pending });
  }, [profile]);

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Welcome back, {profile?.displayName}</h1>
          <p className="text-sm text-muted-foreground mt-1">Here's what's happening with your business today.</p>
        </div>
      </div>
      
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="p-6 bg-card border rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Revenue</p>
          <h3 className="text-2xl font-bold mt-2 truncate">KES {stats.revenue.toLocaleString()}</h3>
        </div>
        <div className="p-6 bg-card border rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Active Invoices</p>
          <h3 className="text-2xl font-bold mt-2">{stats.invoices}</h3>
        </div>
        <div className="p-6 bg-card border rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Active Quotations</p>
          <h3 className="text-2xl font-bold mt-2">{stats.quotations}</h3>
        </div>
        <div className="p-6 bg-card border rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Pending Payments</p>
          <h3 className="text-2xl font-bold mt-2">{stats.pending}</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recent Invoices</h2>
          </div>
          <InvoiceList type="invoice" />
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recent Quotations</h2>
          </div>
          <InvoiceList type="quotation" />
        </div>
      </div>
    </div>
  );
};

const EditInvoiceWrapper = ({ type }: { type: 'invoice' | 'quotation' | 'replacement' }) => {
  const { id } = useParams();
  const [data, setData] = useState<Invoice | undefined>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    const fetch = async () => {
      const allInvoices = storage.getInvoices();
      const invoice = allInvoices.find(inv => inv.id === id);
      if (invoice) setData(invoice);
      setLoading(false);
    };
    fetch();
  }, [id]);

  if (loading) return <div>Loading...</div>;
  return <InvoiceEditor initialData={data} type={type} />;
};

const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ children, adminOnly }) => {
  const { user, loading, isAdmin } = useAuth();
  
  if (loading) return <div className="h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/auth" />;
  if (adminOnly && !isAdmin) return <Navigate to="/" />;
  
  return <Layout>{children}</Layout>;
};

export default function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="grashy-pro-theme">
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            
            <Route path="/invoices" element={<ProtectedRoute><InvoiceList type="invoice" /></ProtectedRoute>} />
            <Route path="/invoices/new" element={<ProtectedRoute><InvoiceEditor type="invoice" /></ProtectedRoute>} />
            <Route path="/invoices/edit/:id" element={<ProtectedRoute><EditInvoiceWrapper type="invoice" /></ProtectedRoute>} />
            
            <Route path="/quotations" element={<ProtectedRoute><InvoiceList type="quotation" /></ProtectedRoute>} />
            <Route path="/quotations/new" element={<ProtectedRoute><InvoiceEditor type="quotation" /></ProtectedRoute>} />
            <Route path="/quotations/edit/:id" element={<ProtectedRoute><EditInvoiceWrapper type="quotation" /></ProtectedRoute>} />

            <Route path="/replacements" element={<ProtectedRoute><InvoiceList type="replacement" /></ProtectedRoute>} />
            <Route path="/replacements/edit/:id" element={<ProtectedRoute><EditInvoiceWrapper type="replacement" /></ProtectedRoute>} />
            <Route path="/inventory" element={<ProtectedRoute><InventoryPage /></ProtectedRoute>} />
            
            <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
            
            <Route path="/admin/analytics" element={<ProtectedRoute adminOnly><AnalyticsPage /></ProtectedRoute>} />
            <Route path="/admin/payroll" element={<ProtectedRoute adminOnly><PayrollPage /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute adminOnly><UserManagementPage /></ProtectedRoute>} />
            
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}
