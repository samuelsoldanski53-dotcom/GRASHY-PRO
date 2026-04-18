import React, { useState, useEffect } from 'react';
import { storage } from '@/src/lib/localStorage';
import { PayrollRecord } from '@/src/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, DollarSign, Calendar, Users } from 'lucide-react';
import { formatCurrency } from '@/src/lib/calculations';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export const PayrollPage: React.FC = () => {
  const [records, setRecords] = useState<PayrollRecord[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newRecord, setNewRecord] = useState<Partial<PayrollRecord>>({
    employeeName: '',
    role: '',
    salary: 0,
    status: 'unpaid',
    paymentDate: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    setRecords(storage.getPayroll());
  }, []);

  const handleAdd = () => {
    const record: PayrollRecord = {
      id: Math.random().toString(36).substr(2, 9),
      employeeName: newRecord.employeeName || '',
      role: newRecord.role || '',
      salary: Number(newRecord.salary) || 0,
      status: newRecord.status as any || 'unpaid',
      paymentDate: newRecord.paymentDate || '',
      month: (newRecord.paymentDate || '').substring(0, 7),
    };
    storage.savePayroll(record);
    setRecords([...records, record]);
    setIsAddOpen(false);
    setNewRecord({
      employeeName: '',
      role: '',
      salary: 0,
      status: 'unpaid',
      paymentDate: new Date().toISOString().split('T')[0],
    });
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this payroll record?')) {
      storage.deletePayroll(id);
      setRecords(records.filter(r => r.id !== id));
    }
  };

  const toggleStatus = (record: PayrollRecord) => {
    const updated = { ...record, status: record.status === 'paid' ? 'unpaid' : 'paid' as any };
    storage.savePayroll(updated);
    setRecords(records.map(r => r.id === record.id ? updated : r));
  };

  const totalExpenses = records.reduce((sum, r) => sum + r.salary, 0);
  const paidExpenses = records.filter(r => r.status === 'paid').reduce((sum, r) => sum + r.salary, 0);

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Payroll Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Track employee payments and monthly expenses.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger render={<Button className="w-full sm:w-auto gap-2 shadow-lg shadow-primary/20" />}>
            <Plus className="w-4 h-4" /> Add Payment
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add Payroll Record</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Employee Name</Label>
                <Input 
                  value={newRecord.employeeName}
                  onChange={e => setNewRecord({...newRecord, employeeName: e.target.value})}
                  placeholder="e.g. John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Input 
                  value={newRecord.role}
                  onChange={e => setNewRecord({...newRecord, role: e.target.value})}
                  placeholder="e.g. Technician"
                />
              </div>
              <div className="space-y-2">
                <Label>Salary Amount</Label>
                <Input 
                  type="number"
                  value={newRecord.salary}
                  onChange={e => setNewRecord({...newRecord, salary: Number(e.target.value)})}
                />
              </div>
              <div className="space-y-2">
                <Label>Payment Date</Label>
                <Input 
                  type="date"
                  value={newRecord.paymentDate}
                  onChange={e => setNewRecord({...newRecord, paymentDate: e.target.value})}
                />
              </div>
              <Button className="w-full" onClick={handleAdd}>Save Record</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Payroll</CardTitle>
            <DollarSign className="h-4 w-4 text-primary opacity-50" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold truncate">{formatCurrency(totalExpenses, 'KES')}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Paid Amount</CardTitle>
            <Calendar className="h-4 w-4 text-primary opacity-50" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600 truncate">{formatCurrency(paidExpenses, 'KES')}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm sm:col-span-2 md:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Employees</CardTitle>
            <Users className="h-4 w-4 text-primary opacity-50" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{new Set(records.map(r => r.employeeName)).size}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="min-w-[150px]">Employee</TableHead>
                <TableHead className="hidden sm:table-cell">Role</TableHead>
                <TableHead className="text-center">Month</TableHead>
                <TableHead>Salary</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    No payroll records found.
                  </TableCell>
                </TableRow>
              ) : (
                records.map((record) => (
                  <TableRow key={record.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span>{record.employeeName}</span>
                        <span className="text-[10px] text-muted-foreground sm:hidden">{record.role}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{record.role}</TableCell>
                    <TableCell className="text-center text-xs">{record.month}</TableCell>
                    <TableCell className="font-semibold">{formatCurrency(record.salary, 'KES')}</TableCell>
                    <TableCell>
                      <Badge 
                        className="cursor-pointer transition-transform active:scale-95"
                        variant={record.status === 'paid' ? 'default' : 'destructive'}
                        onClick={() => toggleStatus(record)}
                      >
                        {record.status === 'paid' ? 'Paid' : 'Unpaid'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(record.id)} className="rounded-full hover:bg-destructive/10">
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
};
