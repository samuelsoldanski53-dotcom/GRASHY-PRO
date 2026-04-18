import React, { useEffect, useState } from 'react';
import { Invoice } from '@/src/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { formatCurrency } from '@/src/lib/calculations';
import { storage } from '@/src/lib/localStorage';

export const AnalyticsPage: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const allInvoices = storage.getInvoices();
    setInvoices(allInvoices.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
    setLoading(false);
  }, []);

  // Process data for charts
  const monthlyData = invoices.reduce((acc: any[], invoice) => {
    const date = new Date(invoice.createdAt);
    const month = date.toLocaleString('default', { month: 'short' });
    const existing = acc.find(d => d.month === month);
    
    if (existing) {
      existing.sales += invoice.total;
      existing.count += 1;
    } else {
      acc.push({ month, sales: invoice.total, count: 1 });
    }
    return acc;
  }, []);

  const totalSales = invoices.reduce((sum, inv) => sum + inv.total, 0);
  const totalInvoices = invoices.length;
  const averageValue = totalInvoices > 0 ? totalSales / totalInvoices : 0;

  if (loading) return <div>Loading Analytics...</div>;

  return (
    <div className="space-y-6 md:space-y-8">
      <h1 className="text-2xl md:text-3xl font-bold tracking-tight">System Analytics</h1>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold truncate">{formatCurrency(totalSales, 'KES')}</div>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-1">+20.1% from last month</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold">{totalInvoices}</div>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-1">+12 since last week</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm sm:col-span-2 md:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Average Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold truncate">{formatCurrency(averageValue, 'KES')}</div>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-1">+4% from last month</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Revenue Over Time</CardTitle>
          </CardHeader>
          <CardContent className="h-[250px] md:h-[300px] px-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `KES ${v/1000}k`} />
                <Tooltip 
                  formatter={(value: number) => formatCurrency(value, 'KES')}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '12px' }}
                />
                <Bar dataKey="sales" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Document Count</CardTitle>
          </CardHeader>
          <CardContent className="h-[250px] md:h-[300px] px-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '12px' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="count" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2} 
                  dot={{ r: 4, fill: 'hsl(var(--primary))' }} 
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
