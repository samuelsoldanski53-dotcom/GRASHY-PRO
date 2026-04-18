import React, { useState, useEffect } from 'react';
import { storage } from '@/src/lib/localStorage';
import { UserProfile } from '@/src/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Shield, User, ShieldAlert, Search, Trash2 } from 'lucide-react';
import { useAuth } from '@/src/hooks/useAuth';

export const UserManagementPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setUsers(storage.getUsers());
  }, []);

  const toggleRole = (user: UserProfile) => {
    if (user.uid === currentUser?.uid) {
      alert("You cannot change your own role to prevent losing admin access.");
      return;
    }

    const newRole = user.role === 'admin' ? 'user' : 'admin';
    if (confirm(`Are you sure you want to change ${user.displayName}'s role to ${newRole}?`)) {
      const updatedUser = { ...user, role: newRole as any };
      storage.saveUser(updatedUser);
      setUsers(users.map(u => u.uid === user.uid ? updatedUser : u));
    }
  };

  const deleteUser = (user: UserProfile) => {
    if (user.uid === currentUser?.uid) {
      alert("You cannot delete your own account from this panel.");
      return;
    }

    if (confirm(`Are you sure you want to delete user ${user.displayName}? This action cannot be undone.`)) {
      const allUsers = storage.getUsers();
      const filtered = allUsers.filter(u => u.uid !== user.uid);
      localStorage.setItem('grashy_pro_users', JSON.stringify(filtered));
      setUsers(filtered);
    }
  };

  const filteredUsers = users.filter(u => 
    u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">User Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage application users and their access levels.</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search users..." 
            className="pl-9 shadow-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <Card className="shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="min-w-[180px]">User</TableHead>
                <TableHead className="hidden md:table-cell">Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="hidden sm:table-cell">Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    No users found matching your search.
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.uid} className="hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold border border-primary/20">
                          {user.displayName.charAt(0)}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-bold truncate">
                            {user.displayName}
                            {user.uid === currentUser?.uid && (
                              <span className="ml-2 text-[10px] text-muted-foreground font-normal">(You)</span>
                            )}
                          </span>
                          <span className="text-[10px] text-muted-foreground md:hidden truncate">{user.email}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{user.email}</TableCell>
                    <TableCell>
                      <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="text-[10px] font-bold tracking-wider">
                        {user.role === 'admin' ? (
                          <Shield className="w-3 h-3 mr-1 inline" />
                        ) : (
                          <User className="w-3 h-3 mr-1 inline" />
                        )}
                        {user.role.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="outline" 
                          size="icon" 
                          onClick={() => toggleRole(user)}
                          disabled={user.uid === currentUser?.uid}
                          className="rounded-full h-8 w-8"
                          title={`Make ${user.role === 'admin' ? 'User' : 'Admin'}`}
                        >
                          <ShieldAlert className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => deleteUser(user)}
                          disabled={user.uid === currentUser?.uid}
                          className="rounded-full h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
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
