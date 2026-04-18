import React, { useState, useEffect } from 'react';
import { storage } from '@/src/lib/localStorage';
import { InventoryItem } from '@/src/types';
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
import { Plus, Trash2, Package, DollarSign, Tag } from 'lucide-react';
import { formatCurrency } from '@/src/lib/calculations';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/src/hooks/useAuth';

export const InventoryPage: React.FC = () => {
  const { profile } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newItem, setNewItem] = useState<Partial<InventoryItem>>({
    name: '',
    category: '',
    hirePrice: 0,
    buyPrice: 0,
    stockQuantity: 0,
  });

  useEffect(() => {
    if (profile) {
      setItems(storage.getInventory().filter(i => i.userId === profile.uid));
    }
  }, [profile]);

  const handleAdd = () => {
    if (!profile) return;
    const item: InventoryItem = {
      id: Math.random().toString(36).substr(2, 9),
      userId: profile.uid,
      name: newItem.name || '',
      category: newItem.category || '',
      hirePrice: Number(newItem.hirePrice) || 0,
      buyPrice: Number(newItem.buyPrice) || 0,
      stockQuantity: Number(newItem.stockQuantity) || 0,
    };
    storage.saveInventoryItem(item);
    setItems([...items, item]);
    setIsAddOpen(false);
    setNewItem({ name: '', category: '', hirePrice: 0, buyPrice: 0, stockQuantity: 0 });
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this inventory item?')) {
      storage.deleteInventoryItem(id);
      setItems(items.filter(i => i.id !== id));
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Inventory Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your stock, rental rates, and replacement costs.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger render={<Button className="w-full sm:w-auto gap-2 shadow-lg shadow-primary/20" />}>
            <Plus className="w-4 h-4" /> Add Item
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add Inventory Item</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Item Name</Label>
                <Input 
                  value={newItem.name}
                  onChange={e => setNewItem({...newItem, name: e.target.value})}
                  placeholder="e.g. Professional Camera"
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Input 
                  value={newItem.category}
                  onChange={e => setNewItem({...newItem, category: e.target.value})}
                  placeholder="e.g. Electronics"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Hire Price</Label>
                  <Input 
                    type="number"
                    value={newItem.hirePrice}
                    onChange={e => setNewItem({...newItem, hirePrice: Number(e.target.value)})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Buy Price</Label>
                  <Input 
                    type="number"
                    value={newItem.buyPrice}
                    onChange={e => setNewItem({...newItem, buyPrice: Number(e.target.value)})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Stock Quantity</Label>
                <Input 
                  type="number"
                  value={newItem.stockQuantity}
                  onChange={e => setNewItem({...newItem, stockQuantity: Number(e.target.value)})}
                />
              </div>
              <Button className="w-full" onClick={handleAdd}>Save Item</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Items</CardTitle>
            <Package className="h-4 w-4 text-primary opacity-50" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{items.length}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Stock Value</CardTitle>
            <DollarSign className="h-4 w-4 text-primary opacity-50" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold truncate">
              {formatCurrency(items.reduce((sum, i) => sum + (i.buyPrice * i.stockQuantity), 0), 'KES')}
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm sm:col-span-2 md:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Categories</CardTitle>
            <Tag className="h-4 w-4 text-primary opacity-50" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{new Set(items.map(i => i.category)).size}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="min-w-[150px]">Item Name</TableHead>
                <TableHead className="hidden sm:table-cell">Category</TableHead>
                <TableHead className="text-center">Stock</TableHead>
                <TableHead>Hire Price</TableHead>
                <TableHead className="hidden md:table-cell">Buy Price</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    No inventory items found.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow key={item.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span>{item.name}</span>
                        <span className="text-[10px] text-muted-foreground sm:hidden">{item.category}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{item.category}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant={item.stockQuantity < 5 ? "destructive" : "secondary"}>
                        {item.stockQuantity}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{formatCurrency(item.hirePrice, 'KES')}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">{formatCurrency(item.buyPrice, 'KES')}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)} className="rounded-full hover:bg-destructive/10">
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
