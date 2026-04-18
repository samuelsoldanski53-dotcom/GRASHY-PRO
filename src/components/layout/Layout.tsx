import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  Quote, 
  Settings, 
  Users, 
  LogOut,
  Menu,
  X,
  TrendingUp,
  Wallet,
  Package,
  History,
  Sun,
  Moon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/src/hooks/useAuth';
import { useTheme } from '@/src/components/theme-provider';
import { cn } from '@/lib/utils';

import { motion, AnimatePresence } from 'motion/react';

const navItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Invoices', href: '/invoices', icon: FileText },
  { name: 'Quotations', href: '/quotations', icon: Quote },
  { name: 'Replacements', href: '/replacements', icon: History },
  { name: 'Inventory', href: '/inventory', icon: Package },
  { name: 'Settings', href: '/settings', icon: Settings },
];

const adminItems = [
  { name: 'Analytics', href: '/admin/analytics', icon: TrendingUp },
  { name: 'Payroll', href: '/admin/payroll', icon: Wallet },
  { name: 'User Management', href: '/admin/users', icon: Users },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, isAdmin, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  // Close mobile menu when route changes
  React.useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full py-6 px-4">
      <div className="flex items-center gap-2 px-2 mb-10">
        <img src="/input_file_1.png" className="w-8 h-8 object-contain rounded-lg" alt="Grashy Pro Logo" />
        <span className="text-xl font-bold tracking-tight">Grashy Pro</span>
      </div>

      <nav className="flex-1 space-y-1">
        <p className="px-2 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider opacity-60">Main</p>
        {navItems.map((item) => (
          <Link
            key={item.name}
            to={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
              location.pathname === item.href 
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/10" 
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <item.icon className="w-4 h-4" />
            {item.name}
          </Link>
        ))}

        {isAdmin && (
          <>
            <p className="px-2 mt-8 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider opacity-60">Admin</p>
            {adminItems.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                  location.pathname === item.href 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/10" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className="w-4 h-4" />
                {item.name}
              </Link>
            ))}
          </>
        )}
      </nav>

      <div className="mt-auto pt-6 border-t border-border/50 space-y-4">
        <div className="flex items-center justify-between px-2">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider opacity-60">Appearance</p>
          <div className="flex bg-muted rounded-lg p-0.5">
            <Button 
              variant="ghost" 
              size="icon" 
              className={cn("h-7 w-7 rounded-md", theme === 'light' && "bg-background shadow-sm")} 
              onClick={() => setTheme('light')}
            >
              <Sun className="h-3.5 w-3.5" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className={cn("h-7 w-7 rounded-md", theme === 'dark' && "bg-background shadow-sm")} 
              onClick={() => setTheme('dark')}
            >
              <Moon className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3 px-2 mb-4">
          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold border border-primary/20">
            {profile?.displayName?.charAt(0) || 'U'}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-sm font-bold truncate">{profile?.displayName}</span>
            <span className="text-[10px] text-muted-foreground truncate uppercase tracking-tight">{isAdmin ? 'Administrator' : 'User'}</span>
          </div>
        </div>
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/5"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 border-r bg-card shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Header */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="md:hidden flex items-center justify-between p-4 border-b bg-card/80 backdrop-blur-md sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <img src="/input_file_1.png" className="w-8 h-8 object-contain rounded-lg" alt="Grashy Pro Logo" />
            <span className="text-lg font-bold tracking-tight">Grashy Pro</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(true)} className="rounded-full">
            <Menu className="w-6 h-6" />
          </Button>
        </header>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm md:hidden"
              />
              <motion.div 
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed inset-y-0 left-0 z-50 w-[280px] bg-card border-r shadow-2xl md:hidden"
              >
                <div className="flex justify-end p-4 absolute right-0 top-0">
                  <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(false)} className="rounded-full">
                    <X className="w-6 h-6" />
                  </Button>
                </div>
                <SidebarContent />
              </motion.div>
            </>
          )}
        </AnimatePresence>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
