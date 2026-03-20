import { ReactNode, useState, useEffect } from 'react';
import { AppSidebar } from './AppSidebar';
import { NotificationBell } from './NotificationBell';
import { Menu, Package } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useLocation } from 'react-router-dom';

export function DashboardLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the mobile sidebar when a route change happens
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-[#0a0f1c] text-slate-900 dark:text-slate-100 font-sans selection:bg-primary/30">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <AppSidebar />
      </div>

      <main className="flex-1 md:ml-64 flex flex-col min-h-screen relative">
        {/* Subtle background glow effect globally */}
        <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none -translate-y-10" />

        <header className="sticky top-0 z-30 flex h-16 md:h-20 items-center justify-between md:justify-end border-b border-border/40 bg-background/70 backdrop-blur-xl px-4 md:px-8 shadow-sm transition-all">
          <div className="md:hidden flex items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="mr-1 hover:bg-muted/80 active:scale-95 transition-transform rounded-xl">
                  <Menu className="h-6 w-6 text-foreground" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-[280px] pt-0 border-r-border/50 shadow-2xl">
                <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                <SheetDescription className="sr-only">
                  Access navigation links and user profile settings.
                </SheetDescription>
                <AppSidebar isMobile />
              </SheetContent>
            </Sheet>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/80 shadow-sm">
                <Package className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-extrabold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">L&F Portal</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <NotificationBell />
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-6 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-7xl mx-auto w-full relative z-10">
          {children}
        </div>
      </main>
    </div>
  );
}
