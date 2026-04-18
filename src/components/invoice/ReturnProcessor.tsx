import React, { useState } from 'react';
import { Invoice, ReturnItem, ReturnRecord, InventoryItem } from '@/src/types';
import { storage } from '@/src/lib/localStorage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { formatCurrency } from '@/src/lib/calculations';

interface ReturnProcessorProps {
  invoice: Invoice;
  onComplete: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ReturnProcessor: React.FC<ReturnProcessorProps> = ({ invoice, onComplete, open, onOpenChange }) => {
  const [returnItems, setReturnItems] = useState<ReturnItem[]>(
    invoice.items.map(item => ({
      itemId: item.id,
      name: item.name,
      issuedQuantity: item.quantity,
      returnedQuantity: item.quantity,
      missingQuantity: 0
    }))
  );

  const handleQuantityChange = (itemId: string, returned: number) => {
    setReturnItems(items => items.map(item => {
      if (item.itemId === itemId) {
        const missing = Math.max(0, item.issuedQuantity - returned);
        return { ...item, returnedQuantity: returned, missingQuantity: missing };
      }
      return item;
    }));
  };

  const handleSubmit = async () => {
    const missingItems = returnItems.filter(item => item.missingQuantity > 0);
    
    // 1. Save Return Record
    const returnRecord: ReturnRecord = {
      id: Math.random().toString(36).substr(2, 9),
      invoiceId: invoice.id,
      userId: invoice.userId,
      items: returnItems,
      createdAt: new Date().toISOString()
    };
    storage.saveReturn(returnRecord);

    // 2. Update Stock
    const inventory = storage.getInventory();
    returnItems.forEach(retItem => {
      const invItem = inventory.find(i => i.name === retItem.name); // Matching by name for now
      if (invItem) {
        invItem.stockQuantity += retItem.returnedQuantity;
        storage.saveInventoryItem(invItem);
      }
    });

    // 3. Generate Replacement Invoice if missing items exist
    if (missingItems.length > 0) {
      const inventory = storage.getInventory();
      const replacementItems = missingItems.map(m => {
        const invItem = inventory.find(i => i.name === m.name);
        const buyPrice = invItem?.buyPrice || 0;
        return {
          id: Math.random().toString(36).substr(2, 9),
          name: `REPLACEMENT: ${m.name}`,
          quantity: m.missingQuantity,
          price: buyPrice
        };
      });

      const subtotal = replacementItems.reduce((sum, i) => sum + (i.price * i.quantity), 0);
      
      const replacementInvoice: Invoice = {
        ...invoice,
        id: Math.random().toString(36).substr(2, 9),
        type: 'replacement',
        invoiceNumber: `REP-${invoice.invoiceNumber.split('-')[1] || Math.floor(1000 + Math.random() * 9000)}`,
        items: replacementItems,
        subtotal,
        taxAmount: 0, // Usually no tax on replacement? Or same as original?
        discountAmount: 0,
        refundableDepositAmount: 0,
        total: subtotal,
        status: 'unpaid',
        createdAt: new Date().toISOString(),
        originalInvoiceId: invoice.id,
        notes: `Replacement invoice for missing items from ${invoice.invoiceNumber}`
      };
      storage.saveInvoice(replacementInvoice);
      alert(`Return processed. A Replacement Invoice (${replacementInvoice.invoiceNumber}) has been generated for ${missingItems.length} missing items.`);
    } else {
      alert('Return processed successfully. All items accounted for.');
    }

    // 4. Update Original Invoice Status
    const updatedInvoice: Invoice = {
      ...invoice,
      status: missingItems.length > 0 ? 'partially_returned' : 'returned'
    };
    storage.saveInvoice(updatedInvoice);

    onComplete();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Process Item Return</DialogTitle>
          <DialogDescription>
            Mark items as returned. Any missing items will trigger a Replacement Invoice at buy price.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[150px]">Item</TableHead>
                <TableHead className="text-center">Issued</TableHead>
                <TableHead className="text-center">Returned</TableHead>
                <TableHead className="text-center">Missing</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {returnItems.map((item) => (
                <TableRow key={item.itemId}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="text-center">{item.issuedQuantity}</TableCell>
                  <TableCell>
                    <div className="flex justify-center">
                      <Input 
                        type="number" 
                        className="w-20 text-center"
                        value={item.returnedQuantity}
                        max={item.issuedQuantity}
                        min={0}
                        onChange={(e) => handleQuantityChange(item.itemId, Number(e.target.value))}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className={item.missingQuantity > 0 ? "text-destructive font-bold" : "text-green-600"}>
                      {item.missingQuantity}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">Cancel</Button>
          <Button onClick={handleSubmit} className="w-full sm:w-auto gap-2">
            <CheckCircle2 className="w-4 h-4" /> Complete Return
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
