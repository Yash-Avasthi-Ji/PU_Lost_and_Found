import { useAuth } from '@/hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Search, Package, FileText, GitCompare, ClipboardCheck,
  BarChart3, Bell, LogOut, Shield, Users, Home
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const studentLinks = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/found-items', icon: Search, label: 'Browse Found Items' },
  { to: '/my-reports', icon: FileText, label: 'My Lost Reports' },
  { to: '/my-matches', icon: GitCompare, label: 'My Matches' },
  { to: '/my-claims', icon: ClipboardCheck, label: 'My Claims' },
];

const staffLinks = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/register-item', icon: Package, label: 'Register Found Item' },
  { to: '/found-items', icon: Search, label: 'All Found Items' },
  { to: '/review-claims', icon: ClipboardCheck, label: 'Review Claims' },
];

const adminLinks = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/admin/stats', icon: BarChart3, label: 'Statistics' },
  { to: '/admin/users', icon: Users, label: 'Manage Users' },
  { to: '/found-items', icon: Search, label: 'All Items' },
  { to: '/review-claims', icon: ClipboardCheck, label: 'All Claims' },
  { to: '/admin/audit', icon: Shield, label: 'Audit Logs' },
];

export function AppSidebar() {
  const { role, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const links = role === 'admin' ? adminLinks : role === 'staff' ? staffLinks : studentLinks;
  const roleLabel = role === 'admin' ? 'Administrator' : role === 'staff' ? 'Staff' : 'Student';

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 border-b border-sidebar-border px-6 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sidebar-primary">
          <Package className="h-5 w-5 text-sidebar-primary-foreground" />
        </div>
        <div>
          <h1 className="font-display text-lg font-bold leading-tight">Lost & Found</h1>
          <p className="text-xs text-sidebar-foreground/60">University Portal</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {links.map(link => (
          <button
            key={link.to}
            onClick={() => navigate(link.to)}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              location.pathname === link.to
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
            )}
          >
            <link.icon className="h-4 w-4" />
            {link.label}
          </button>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sidebar-accent text-xs font-bold uppercase">
            {profile?.full_name?.charAt(0) || '?'}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="truncate text-sm font-medium">{profile?.full_name || 'User'}</p>
            <Badge variant="outline" className="mt-0.5 border-sidebar-border text-[10px] text-sidebar-foreground/60">
              {roleLabel}
            </Badge>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
          onClick={signOut}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
