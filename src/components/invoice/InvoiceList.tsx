import React, { useEffect, useState } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { Invoice } from '@/src/types';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { MoreHorizontal, FileText, Download, Trash2, ExternalLink, RotateCcw, Plus, Search } from 'lucide-react';
import { formatCurrency } from '@/src/lib/calculations';
import { generateInvoicePDF } from '@/src/services/pdfService';
import { Link } from 'react-router-dom';
import { storage } from '@/src/lib/localStorage';
import { getBrandingWithBase64Logo } from '@/src/lib/imageUtils';
import { ReturnProcessor } from './ReturnProcessor';
import { Input } from '@/components/ui/input';

export const InvoiceList: React.FC<{ type: 'invoice' | 'quotation' | 'replacement' }> = ({ type }) => {
  const { profile } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isReturnOpen, setIsReturnOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    if (!profile) return;
    const allInvoices = storage.getInvoices();
    const filtered = allInvoices.filter(inv => inv.userId === profile.uid && inv.type === type);
    setInvoices(filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    setLoading(false);
  }, [profile, type, isReturnOpen]);

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = inv.client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleConvertToInvoice = async (quotation: Invoice) => {
    if (confirm('Convert this quotation to an invoice?')) {
      const newInvoice: Invoice = {
        ...quotation,
        id: Math.random().toString(36).substr(2, 9),
        type: 'invoice',
        invoiceNumber: quotation.invoiceNumber.replace('QT-', 'INV-'),
        createdAt: new Date().toISOString(),
        status: 'unpaid',
      };
      
      storage.saveInvoice(newInvoice);
      setInvoices([newInvoice, ...invoices]);
      alert('Quotation converted to Invoice successfully!');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this document?')) {
      storage.deleteInvoice(id);
      setInvoices(invoices.filter(inv => inv.id !== id));
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid': return <Badge className="bg-green-500">Paid</Badge>;
      case 'unpaid': return <Badge variant="destructive">Unpaid</Badge>;
      case 'overdue': return <Badge variant="destructive">Overdue</Badge>;
      case 'returned': return <Badge variant="secondary" className="bg-blue-500">Returned</Badge>;
      case 'partially_returned': return <Badge variant="secondary" className="bg-orange-500">Partial Return</Badge>;
      default: return <Badge variant="secondary">Draft</Badge>;
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
            {type === 'invoice' ? 'Invoices' : type === 'quotation' ? 'Quotations' : 'Replacement Invoices'}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Manage your {type} documents</p>
        </div>
        {type !== 'replacement' && (
          <Link to={type === 'invoice' ? '/invoices/new' : '/quotations/new'} className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto gap-2 shadow-lg shadow-primary/20">
              <Plus className="w-4 h-4" /> New {type === 'invoice' ? 'Invoice' : 'Quotation'}
            </Button>
          </Link>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            className="pl-9 h-11"
            placeholder="Search by client name or invoice number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="w-full md:w-48">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="unpaid">Unpaid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="returned">Returned</SelectItem>
              <SelectItem value="partially_returned">Partial Return</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-[120px]">Number</TableHead>
                <TableHead className="min-w-[150px]">Client</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="w-8 h-8 opacity-20" />
                      <p>{searchTerm || statusFilter !== 'all' ? 'No matches found' : `No ${type}s found. Create your first one!`}</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-bold text-primary">{invoice.invoiceNumber}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{invoice.client.name}</span>
                        <span className="text-[10px] text-muted-foreground md:hidden">{new Date(invoice.createdAt).toLocaleDateString()}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{new Date(invoice.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="font-semibold">{formatCurrency(invoice.total, invoice.currency)}</TableCell>
                    <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="rounded-full" />}>
                          <MoreHorizontal className="w-4 h-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={async () => {
                            const branding = storage.getBranding(profile?.uid || '');
                            const updatedBranding = await getBrandingWithBase64Logo(branding);
                            generateInvoicePDF(invoice, updatedBranding || undefined);
                          }}>
                            <Download className="mr-2 w-4 h-4" /> Download PDF
                          </DropdownMenuItem>
                          {invoice.type === 'quotation' && (
                            <DropdownMenuItem onClick={() => handleConvertToInvoice(invoice)}>
                              <FileText className="mr-2 w-4 h-4" /> Convert to Invoice
                            </DropdownMenuItem>
                          )}
                          {invoice.type === 'invoice' && invoice.status !== 'returned' && (
                            <DropdownMenuItem onClick={() => {
                              setSelectedInvoice(invoice);
                              setIsReturnOpen(true);
                            }}>
                              <RotateCcw className="mr-2 w-4 h-4" /> Process Return
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem render={<Link to={`/${type}s/edit/${invoice.id}`} />}>
                            <ExternalLink className="mr-2 w-4 h-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                            onClick={() => handleDelete(invoice.id)}
                          >
                            <Trash2 className="mr-2 w-4 h-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {selectedInvoice && (
        <ReturnProcessor 
          invoice={selectedInvoice}
          open={isReturnOpen}
          onOpenChange={setIsReturnOpen}
          onComplete={() => {
            const allInvoices = storage.getInvoices();
            const filtered = allInvoices.filter(inv => inv.userId === profile?.uid && inv.type === type);
            setInvoices(filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
          }}
        />
      )}
    </div>
  );
};

const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="bg-card border rounded-xl overflow-hidden">{children}</div>
);
