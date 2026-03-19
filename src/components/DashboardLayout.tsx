import { ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';
import { NotificationBell } from './NotificationBell';

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <AppSidebar />
      <main className="ml-64 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-end border-b bg-background/80 px-8 backdrop-blur-sm">
          <NotificationBell />
        </header>
        <div className="p-8 animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}
