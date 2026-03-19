import { useAuth } from '@/hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Search, Package, FileText, GitCompare, ClipboardCheck,
  BarChart3, Bell, LogOut, Shield, Users, Home, User
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const studentLinks = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/my-reports', icon: FileText, label: 'My Lost Reports' },
  { to: '/my-matches', icon: GitCompare, label: 'My Matches' },
  { to: '/my-claims', icon: ClipboardCheck, label: 'My Claims' },
  { to: '/profile', icon: User, label: 'Profile' },
];

const staffLinks = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/register-item', icon: Package, label: 'Register Found Item' },
  { to: '/found-items', icon: Search, label: 'All Found Items' },
  { to: '/review-claims', icon: ClipboardCheck, label: 'Review Claims' },
  { to: '/profile', icon: User, label: 'Profile' },
];

const adminLinks = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/admin/stats', icon: BarChart3, label: 'Statistics' },
  { to: '/admin/users', icon: Users, label: 'Manage Users' },
  { to: '/found-items', icon: Search, label: 'All Items' },
  { to: '/review-claims', icon: ClipboardCheck, label: 'All Claims' },
  { to: '/admin/audit', icon: Shield, label: 'Audit Logs' },
  { to: '/profile', icon: User, label: 'Profile' },
];

interface AppSidebarProps {
  className?: string;
  isMobile?: boolean;
}

export function AppSidebar({ className, isMobile }: AppSidebarProps) {
  const { role, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const links = role === 'admin' ? adminLinks : role === 'staff' ? staffLinks : studentLinks;
  const roleLabel = role === 'admin' ? 'Administrator' : role === 'staff' ? 'Staff' : 'Student';

  return (
    <aside className={cn(
      "flex flex-col bg-sidebar text-sidebar-foreground shadow-2xl transition-all duration-300",
      !isMobile && "fixed left-0 top-0 z-40 h-screen w-64 border-r border-sidebar-border bg-sidebar/95 backdrop-blur-xl",
      isMobile && "h-full w-full bg-sidebar/95",
      className
    )}>
      <div className="flex flex-col h-full bg-gradient-to-b from-transparent to-sidebar-accent/10">
        <div className="flex items-center gap-3 border-b border-sidebar-border/50 px-6 py-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/80 shadow-md">
            <Package className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-display text-lg font-extrabold tracking-tight leading-tight text-white/90">Lost & Found</h1>
            <p className="text-xs text-sidebar-foreground/60 font-medium tracking-wide">UNIVERSITY PORTAL</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-6 custom-scrollbar">
          {links.map(link => {
            const isActive = location.pathname === link.to;
            return (
              <button
                key={link.to}
                onClick={() => navigate(link.to)}
                className={cn(
                  "group flex w-full items-center gap-3.5 rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-200 relative overflow-hidden",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground hover:shadow-sm"
                )}
              >
                {isActive && (
                  <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
                <div className={cn("flex items-center justify-center rounded-lg p-1 transition-colors", isActive ? "bg-white/20" : "")}>
                  <link.icon className={cn("h-4 w-4 transition-transform group-hover:scale-110", isActive ? "text-primary-foreground" : "text-sidebar-foreground/70 group-hover:text-sidebar-foreground")} />
                </div>
                {link.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-sidebar-border/50 p-5 mt-auto bg-sidebar/40 backdrop-blur-sm">
          <button
            onClick={() => navigate('/profile')}
            className="mb-4 flex w-full items-center gap-3 bg-sidebar-accent/30 p-2.5 rounded-xl border border-sidebar-border/30 hover:bg-sidebar-accent/50 hover:border-sidebar-border/60 transition-all text-left group"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/80 to-primary/40 text-primary-foreground shadow-inner text-sm font-bold uppercase ring-2 ring-background group-hover:ring-primary/50 transition-all">
              {profile?.full_name?.charAt(0) || '?'}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="truncate text-sm font-bold text-white/90 group-hover:text-white transition-colors">{profile?.full_name || 'User'}</p>
              <Badge variant="secondary" className="mt-1 bg-sidebar-accent/80 text-[10px] uppercase font-bold text-sidebar-foreground px-1.5 py-0 group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                {roleLabel}
              </Badge>
            </div>
          </button>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 rounded-xl text-sidebar-foreground/70 hover:bg-destructive/10 hover:text-destructive group transition-all"
            onClick={signOut}
          >
            <div className="flex items-center justify-center rounded-lg p-1.5 bg-sidebar-accent/50 group-hover:bg-destructive/20 transition-colors">
              <LogOut className="h-4 w-4" />
            </div>
            <span className="font-semibold">Sign Out</span>
          </Button>
        </div>
      </div>
    </aside>
  );
}
