import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Save, Download, Send, Share2, Search, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { Invoice, InvoiceItem, ClientDetails, InvoiceStatus, BrandingConfig, InventoryItem } from '@/src/types';
import { 
  calculateSubtotal, 
  calculateTax, 
  calculateDiscount, 
  calculateRefundableDeposit, 
  calculateTotal,
  formatCurrency
} from '@/src/lib/calculations';
import { db } from '@/src/lib/firebase';
import { collection, addDoc, updateDoc, doc } from 'firebase/firestore';
import { useAuth } from '@/src/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { generateInvoicePDF, getInvoicePDFBase64, generateInvoicePDFDoc } from '@/src/services/pdfService';
import { storage } from '@/src/lib/localStorage';
import { getBase64ImageFromURL, getBrandingWithBase64Logo } from '@/src/lib/imageUtils';
import { InvoiceHTMLPreview } from './InvoiceHTMLPreview';

interface InvoiceEditorProps {
  initialData?: Invoice;
  type: 'invoice' | 'quotation' | 'replacement';
}

export const InvoiceEditor: React.FC<InvoiceEditorProps> = ({ initialData, type }) => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [branding, setBranding] = useState<BrandingConfig | null>(null);

  const [client, setClient] = useState<ClientDetails>(initialData?.client || {
    name: '',
    email: '',
    phone: '',
    address: '',
  });

  const [confirmEmail, setConfirmEmail] = useState(initialData?.client?.email || '');

  const [items, setItems] = useState<InvoiceItem[]>(initialData?.items || [
    { id: Math.random().toString(36).substr(2, 9), name: '', quantity: 1, price: 0 }
  ]);

  const [taxRate, setTaxRate] = useState(initialData?.taxRate || 16);
  const [discountRate, setDiscountRate] = useState(initialData?.discountRate || 0);
  const [depositRate, setDepositRate] = useState(initialData?.refundableDepositRate || 0);
  const [currency, setCurrency] = useState(initialData?.currency || 'KES');
  const [status, setStatus] = useState<InvoiceStatus>(initialData?.status || 'draft');
  const [dueDate, setDueDate] = useState(initialData?.dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [showTax, setShowTax] = useState(initialData?.showTax ?? true);
  const [showDeposit, setShowDeposit] = useState(initialData?.showRefundableDeposit ?? false);
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [invoiceNumber, setInvoiceNumber] = useState(initialData?.invoiceNumber || `${type === 'invoice' ? 'INV' : type === 'quotation' ? 'QT' : 'REP'}-${Math.floor(1000 + Math.random() * 9000)}`);
  
  const [stockSearch, setStockSearch] = useState('');
  const [isStockDialogOpen, setIsStockDialogOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<'minimal' | 'modern' | 'bold'>('modern');
  const [selectedColor, setSelectedColor] = useState('#FF5349');

  useEffect(() => {
    if (profile) {
      const config = storage.getBranding(profile.uid);
      if (config) {
        setBranding(config);
        setSelectedTheme(config.theme || 'modern');
        setSelectedColor(config.accentColor || '#FF5349');
      }
    }
  }, [profile]);

  // Clean up object URL when dialog closes
  useEffect(() => {
    if (!isPreviewOpen && pdfUrl) {
      URL.revokeObjectURL(pdfUrl);
      setPdfUrl(null);
    }
  }, [isPreviewOpen, pdfUrl]);

  const accentColor = branding?.accentColor || '#FF5349';

  // Calculations
  const subtotal = calculateSubtotal(items);
  const taxAmount = showTax ? calculateTax(subtotal, taxRate) : 0;
  const discountAmount = calculateDiscount(subtotal, discountRate);
  const depositAmount = showDeposit ? calculateRefundableDeposit(subtotal, depositRate) : 0;
  const total = calculateTotal(subtotal, taxAmount, discountAmount, depositAmount);

  const addItem = () => {
    setItems([...items, { id: Math.random().toString(36).substr(2, 9), name: '', quantity: 1, price: 0 }]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: string | number) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const addFromStock = (stockItem: InventoryItem) => {
    const newItem: InvoiceItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: stockItem.name,
      quantity: 1,
      price: type === 'replacement' ? (stockItem.buyPrice || 0) : (stockItem.hirePrice || 0)
    };
    
    // Check if we are replacing a dummy first item or adding
    if (items.length === 1 && items[0].name === '' && items[0].price === 0) {
      setItems([newItem]);
    } else {
      setItems([...items, newItem]);
    }
    
    setIsStockDialogOpen(false);
    setStockSearch('');
  };

  const inventory = storage.getInventory().filter(i => 
    i.name.toLowerCase().includes(stockSearch.toLowerCase()) ||
    i.category?.toLowerCase().includes(stockSearch.toLowerCase())
  );

  const getInvoiceData = (): Invoice => {
    return {
      id: initialData?.id || 'preview',
      userId: profile?.uid || '',
      type,
      invoiceNumber,
      client,
      items,
      subtotal,
      taxRate,
      taxAmount,
      discountRate,
      discountAmount,
      refundableDepositRate: depositRate,
      refundableDepositAmount: depositAmount,
      total,
      currency,
      status,
      dueDate,
      createdAt: initialData?.createdAt || new Date().toISOString(),
      notes,
      showTax,
      showRefundableDeposit: showDeposit,
    };
  };

  const handleSave = async () => {
    if (!profile) return;
    
    if (client.email && client.email !== confirmEmail) {
      alert("Client email and confirmation email do not match.");
      return;
    }
    
    setLoading(true);
    
    const invoiceData: Invoice = {
      id: initialData?.id || Math.random().toString(36).substr(2, 9),
      userId: profile.uid,
      type,
      invoiceNumber,
      client,
      items,
      subtotal,
      taxRate,
      taxAmount,
      discountRate,
      discountAmount,
      refundableDepositRate: depositRate,
      refundableDepositAmount: depositAmount,
      total,
      currency,
      status,
      dueDate,
      createdAt: initialData?.createdAt || new Date().toISOString(),
      notes,
      showTax,
      showRefundableDeposit: showDeposit,
    };

    try {
      storage.saveInvoice(invoiceData);
      navigate(type === 'invoice' ? '/invoices' : '/quotations');
    } catch (error) {
      console.error("Error saving invoice:", error);
    } finally {
      setLoading(false);
    }
  };

  // Get current working branding (mixing storage branding with UI selected theme/color)
  const getCurrentBranding = (): BrandingConfig | null => {
    if (!branding) return null;
    return {
      ...branding,
      theme: selectedTheme,
      accentColor: selectedColor
    };
  };

  const handleDownloadPDF = async () => {
    const currentBranding = getCurrentBranding();
    const updatedBranding = await getBrandingWithBase64Logo(currentBranding);
    generateInvoicePDF(getInvoiceData(), updatedBranding || undefined);
  };

  const handlePreviewPDF = async () => {
    setLoading(true);
    setPdfError(null);
    try {
      const currentBranding = getCurrentBranding();
      const updatedBranding = await getBrandingWithBase64Logo(currentBranding);
      const doc = generateInvoicePDFDoc(getInvoiceData(), updatedBranding || undefined);
      
      const blob = doc.output('blob');
      if (!blob || blob.size === 0) throw new Error("Generated PDF is empty");
      
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
      setIsPreviewOpen(true);
    } catch (error: any) {
      console.error('Error generating PDF preview:', error);
      setPdfError(error.message || "Failed to generate preview");
      setIsPreviewOpen(true); // Open dialog to show error
    } finally {
      setLoading(false);
    }
  };

  const handlePopOutPDF = () => {
    if (pdfUrl) {
      window.open(pdfUrl, '_blank');
    }
  };

  const handleShareWhatsApp = () => {
    const lh = branding?.letterhead;
    const mpesaInfo = lh?.phone || profile?.phoneNumber || "N/A";
    
    const text = `*${type.toUpperCase()}*
Client: ${client.name}
Ref: ${invoiceNumber}
Amount: ${formatCurrency(total, currency)}
Due Date: ${new Date(dueDate).toLocaleDateString()}

*Payment Details:*
Lipa na M-Pesa
Till Number: ${mpesaInfo}

Thank you for your business!`;

    window.open(`https://wa.me/${client.phone?.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleSendEmail = async () => {
    if (!client.email) {
      alert("Client email is required to send the invoice.");
      return;
    }

    if (client.email !== confirmEmail) {
      alert("Client email and confirmation email do not match.");
      return;
    }

    setLoading(true);
    try {
      const currentBranding = getCurrentBranding();
      const updatedBranding = await getBrandingWithBase64Logo(currentBranding);
      const invoiceData = getInvoiceData();
      const pdfBase64 = getInvoicePDFBase64(invoiceData, updatedBranding || undefined);

      const response = await fetch('/api/send-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: client.email,
          subject: `${type.toUpperCase()} ${invoiceNumber} from Grashy Pro`,
          body: `Hello ${client.name},\n\nPlease find attached your ${type} ${invoiceNumber} for ${formatCurrency(total, currency)}.\n\nThank you for your business!`,
          pdfBase64,
          fileName: `${type}-${invoiceNumber}.pdf`
        })
      });

      const result = await response.json();
      if (result.success) {
        alert("Email sent successfully!");
      } else {
        throw new Error(result.error || "Failed to send email");
      }
    } catch (error: any) {
      console.error("Error sending email:", error);
      alert(`Failed to send email: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
      <div className="lg:col-span-2 space-y-6">
        <Card className="shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <CardTitle className="text-xl">{initialData ? 'Edit' : 'Create'} {type === 'invoice' ? 'Invoice' : type === 'quotation' ? 'Quotation' : 'Replacement Invoice'}</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">Fill in the details below</p>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border" style={{ backgroundColor: `${accentColor}10`, borderColor: `${accentColor}40` }}>
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: accentColor }}>Number:</span>
                <span className="text-sm font-bold" style={{ color: accentColor }}>{invoiceNumber}</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-8">
            {/* Client Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">Client Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Client Name</Label>
                  <Input 
                    placeholder="e.g. Acme Corp" 
                    value={client.name}
                    onChange={(e) => setClient({...client, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Client Email</Label>
                  <Input 
                    type="email" 
                    placeholder="client@example.com" 
                    value={client.email}
                    onChange={(e) => setClient({...client, email: e.target.value})}
                  />
                  <p className="text-[10px] text-muted-foreground italic">Important: This address will receive the document via email.</p>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label>Confirm Email</Label>
                    {client.email && confirmEmail && (
                      <span className={`text-[10px] font-bold uppercase px-1.5 rounded ${client.email === confirmEmail ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {client.email === confirmEmail ? 'Matches' : 'Mismatch'}
                      </span>
                    )}
                  </div>
                  <Input 
                    type="email" 
                    placeholder="Confirm client@example.com" 
                    value={confirmEmail}
                    onChange={(e) => setConfirmEmail(e.target.value)}
                    className={confirmEmail && client.email !== confirmEmail ? 'border-red-500 bg-red-50/30' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input 
                    placeholder="+254..." 
                    value={client.phone}
                    onChange={(e) => setClient({...client, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Address</Label>
                  <Input 
                    placeholder="Street, City" 
                    value={client.address}
                    onChange={(e) => setClient({...client, address: e.target.value})}
                  />
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b pb-2">
                <h3 className="text-lg font-semibold">Items</h3>
                <div className="flex gap-2">
                  <Dialog open={isStockDialogOpen} onOpenChange={setIsStockDialogOpen}>
                    <DialogTrigger render={<Button variant="outline" size="sm" className="gap-2 border-primary/20 text-primary hover:bg-primary/5" />}>
                      <Search className="w-4 h-4" /> Add from Stock
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Select from Stock</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 pt-4">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input 
                            placeholder="Search inventory..." 
                            className="pl-9"
                            value={stockSearch}
                            onChange={(e) => setStockSearch(e.target.value)}
                          />
                        </div>
                        <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
                          {inventory.length > 0 ? (
                            inventory.map(item => (
                              <button
                                key={item.id}
                                className="w-full flex justify-between items-center p-3 rounded-lg border hover:border-primary hover:bg-primary/5 transition-colors text-left group"
                                onClick={() => addFromStock(item)}
                              >
                                <div>
                                  <p className="font-semibold text-sm group-hover:text-primary transition-colors">{item.name}</p>
                                  <p className="text-xs text-muted-foreground">{item.category || 'No category'}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-xs font-bold text-primary">
                                    {formatCurrency(type === 'replacement' ? item.buyPrice : item.hirePrice, currency)}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground">In Stock: {item.stockQuantity}</p>
                                </div>
                              </button>
                            ))
                          ) : (
                            <p className="text-center py-8 text-sm text-muted-foreground">No stock items found.</p>
                          )}
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button variant="outline" size="sm" onClick={addItem} className="gap-2">
                    <Plus className="w-4 h-4" /> Add Item
                  </Button>
                </div>
              </div>
              <div className="space-y-4">
                {items.map((item, index) => (
                  <div key={item.id} className="relative flex flex-col gap-4 bg-muted/30 p-4 rounded-xl border border-transparent hover:border-primary/20 transition-colors">
                    <div className="flex justify-between items-start">
                      <div className="flex-1 space-y-2">
                        <Label className="text-xs uppercase tracking-wider opacity-70">Item Name</Label>
                        <Input 
                          placeholder="Service or Product name" 
                          value={item.name}
                          onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                          className="bg-background"
                        />
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-destructive hover:bg-destructive/10 ml-2"
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider opacity-70">Qty</Label>
                        <Input 
                          type="number" 
                          value={item.quantity}
                          onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                          className="bg-background"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider opacity-70">Price</Label>
                        <Input 
                          type="number" 
                          value={item.price}
                          onChange={(e) => updateItem(item.id, 'price', parseFloat(e.target.value) || 0)}
                          className="bg-background"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider opacity-70">Total</Label>
                        <div className="h-10 flex items-center px-3 bg-muted/50 rounded-md font-bold text-sm">
                          {formatCurrency(item.quantity * item.price, currency)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label>Notes / Payment Terms</Label>
              <textarea 
                className="w-full min-h-[100px] p-3 rounded-md border bg-transparent text-sm focus:ring-1 focus:ring-primary outline-none"
                placeholder="Additional notes, payment instructions, etc."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="lg:sticky lg:top-8 shadow-md border-primary/10 overflow-hidden">
          <CardHeader 
            className="border-b transition-colors duration-500"
            style={{ 
              backgroundColor: branding?.theme === 'bold' ? accentColor : `${accentColor}05`,
              color: branding?.theme === 'bold' ? 'white' : 'inherit'
            }}
          >
            <CardTitle className="text-lg">Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal, currency)}</span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Switch checked={showTax} onCheckedChange={setShowTax} />
                    <Label className="text-sm">Tax (VAT %)</Label>
                  </div>
                  {showTax && (
                    <Input 
                      type="number" 
                      className="w-20 h-8" 
                      value={taxRate}
                      onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                    />
                  )}
                </div>
                {showTax && (
                  <div className="flex justify-between text-sm pl-12">
                    <span className="text-muted-foreground">Tax Amount</span>
                    <span className="font-medium">{formatCurrency(taxAmount, currency)}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Discount (%)</Label>
                  <Input 
                    type="number" 
                    className="w-20 h-8" 
                    value={discountRate}
                    onChange={(e) => setDiscountRate(parseFloat(e.target.value) || 0)}
                  />
                </div>
                {discountRate > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Discount Amount</span>
                    <span className="font-medium text-destructive">-{formatCurrency(discountAmount, currency)}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Switch checked={showDeposit} onCheckedChange={setShowDeposit} />
                    <Label className="text-sm">Refundable Deposit (%)</Label>
                  </div>
                  {showDeposit && (
                    <Input 
                      type="number" 
                      className="w-20 h-8" 
                      value={depositRate}
                      onChange={(e) => setDepositRate(parseFloat(e.target.value) || 0)}
                    />
                  )}
                </div>
                {showDeposit && (
                  <div className="flex justify-between text-sm pl-12">
                    <span className="text-muted-foreground">Deposit Amount</span>
                    <span className="font-medium">{formatCurrency(depositAmount, currency)}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t flex justify-between items-center">
                <span className="text-lg font-bold">Total</span>
                <span className="text-2xl font-bold" style={{ color: accentColor }}>{formatCurrency(total, currency)}</span>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Live Preview</Label>
              <div className="relative border rounded-xl bg-muted/20 overflow-hidden h-[350px] group transition-all hover:border-primary/50">
                <div 
                  className="absolute top-0 left-0 transition-transform duration-300 origin-top-left"
                  style={{ transform: 'scale(0.35)', width: '210mm' }}
                >
                  <InvoiceHTMLPreview 
                    invoice={getInvoiceData()} 
                    branding={getCurrentBranding()}
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center p-4">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button className="gap-2 shadow-lg" size="sm">
                        <Eye className="w-4 h-4" /> View Full Scale
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-[1000px] h-[90vh] overflow-y-auto p-8 bg-muted/50">
                      <DialogHeader className="mb-8">
                        <DialogTitle>Document Preview</DialogTitle>
                      </DialogHeader>
                      <div className="flex justify-center">
                        <InvoiceHTMLPreview 
                          invoice={getInvoiceData()} 
                          branding={getCurrentBranding()}
                        />
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="KES">KES - Kenyan Shilling</SelectItem>
                    <SelectItem value="USD">USD - US Dollar</SelectItem>
                    <SelectItem value="EUR">EUR - Euro</SelectItem>
                    <SelectItem value="GBP">GBP - British Pound</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as InvoiceStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="unpaid">Unpaid</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Document Style</Label>
                  <Select value={selectedTheme} onValueChange={(v: any) => setSelectedTheme(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select theme" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="minimal">Minimal</SelectItem>
                      <SelectItem value="modern">Modern</SelectItem>
                      <SelectItem value="bold">Bold</SelectItem>
                      <SelectItem value="classic">Classic (Booklet)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Accent Color</Label>
                  <div className="flex gap-2">
                    <Input 
                      type="color" 
                      value={selectedColor} 
                      onChange={(e) => setSelectedColor(e.target.value)}
                      className="w-12 p-0 h-10 border-none bg-transparent"
                    />
                    <Input 
                      type="text" 
                      value={selectedColor} 
                      onChange={(e) => setSelectedColor(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <Button className="w-full gap-2" onClick={handleSave} disabled={loading}>
                <Save className="w-4 h-4" /> {loading ? "Saving..." : "Save Document"}
              </Button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button variant="outline" className="gap-2" onClick={handlePreviewPDF} disabled={loading}>
                  <Eye className="w-4 h-4" /> Preview
                </Button>
                <Button variant="outline" className="gap-2" onClick={handleDownloadPDF} disabled={loading}>
                  <Download className="w-4 h-4" /> PDF
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button variant="outline" className="gap-2" onClick={handleSendEmail} disabled={loading}>
                  <Send className="w-4 h-4" /> Email
                </Button>
                <Button variant="outline" className="gap-2" onClick={handleShareWhatsApp} disabled={loading}>
                  <Share2 className="w-4 h-4" /> WhatsApp
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
        </Card>
      </div>

      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl w-[95vw] h-[90vh] flex flex-col p-0 overflow-hidden shadow-2xl">
          <DialogHeader className="p-4 border-b flex flex-row justify-between items-center space-y-0">
            <DialogTitle>Document Preview</DialogTitle>
            <div className="flex gap-2 mr-6">
              <Button variant="outline" size="sm" onClick={handlePopOutPDF} disabled={!pdfUrl}>
                <Share2 className="w-3.5 h-3.5 mr-1" /> Pop-out
              </Button>
            </div>
          </DialogHeader>
          <div className="flex-1 bg-muted relative overflow-hidden">
            {pdfError ? (
              <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                  <Trash2 className="w-8 h-8 text-red-600" />
                </div>
                <h3 className="text-lg font-bold text-red-700">Preview Failed</h3>
                <p className="text-muted-foreground mt-2 max-w-xs">{pdfError}</p>
                <div className="mt-6 flex gap-3">
                  <Button onClick={handlePreviewPDF} variant="outline">Try Again</Button>
                  <Button onClick={handleDownloadPDF}>Download PDF Instead</Button>
                </div>
              </div>
            ) : pdfUrl ? (
              <div className="w-full h-full flex flex-col">
                <iframe 
                  src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=0`} 
                  className="w-full h-full border-none shadow-inner"
                  title="PDF Preview"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                <p className="text-sm font-medium animate-pulse">Catering your preview...</p>
              </div>
            )}
          </div>
          <div className="p-4 border-t flex flex-col sm:flex-row justify-between items-center gap-4 bg-background">
            <p className="text-[10px] text-muted-foreground">
              If the preview is blocked, use the <strong>Pop-out</strong> or <strong>Download</strong> buttons.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>Close</Button>
              <Button onClick={handleDownloadPDF} className="gap-2">
                <Download className="w-4 h-4" /> Download
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
