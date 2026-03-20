import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { ErrorBoundary } from "@/components/ErrorBoundary";

/* ─── Seamless Chunk Reloading ─── */
const lazyRetry = (componentImport: () => Promise<any>) =>
  lazy(async () => {
    try {
      return await componentImport();
    } catch (error) {
      // If a deployment happens while a user has the app open, old chunks become 404s
      if (error instanceof TypeError && 
         (error.message.includes('Failed to fetch dynamically imported module') || 
          error.message.includes('Importing a module script failed'))) {
        window.location.reload();
      }
      throw error;
    }
  });

/* ─── Lazy-loaded pages (code-splitting for performance) ─── */
const Index = lazyRetry(() => import("./pages/Index"));
const Auth = lazyRetry(() => import("./pages/Auth"));
const Dashboard = lazyRetry(() => import("./pages/Dashboard"));
const FoundItems = lazyRetry(() => import("./pages/FoundItems"));
const RegisterItem = lazyRetry(() => import("./pages/RegisterItem"));
const MyReports = lazyRetry(() => import("./pages/MyReports"));
const MyMatches = lazyRetry(() => import("./pages/MyMatches"));
const MyClaims = lazyRetry(() => import("./pages/MyClaims"));
const ReviewClaims = lazyRetry(() => import("./pages/ReviewClaims"));
const AdminStats = lazyRetry(() => import("./pages/AdminStats"));
const AdminUsers = lazyRetry(() => import("./pages/AdminUsers"));
const AdminAudit = lazyRetry(() => import("./pages/AdminAudit"));
const NotFound = lazyRetry(() => import("./pages/NotFound"));
const ResetPassword = lazyRetry(() => import("./pages/ResetPassword"));
const Profile = lazyRetry(() => import("./pages/Profile"));

/* ─── QueryClient with stale-while-revalidate for snappier UX ─── */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,     // Data fresh for 2 min
      gcTime: 1000 * 60 * 10,       // Cache retained for 10 min
      refetchOnWindowFocus: true,    // Auto-refresh on tab return
      retry: 2,                      // Retry failed requests twice
    },
  },
});

/* ─── Loading fallback ─── */
function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm font-medium text-muted-foreground animate-pulse">Loading…</p>
      </div>
    </div>
  );
}

/* ─── Route guards ─── */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

function RoleRoute({ children, roles }: { children: React.ReactNode; roles: string[] }) {
  const { user, role, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!role || !roles.includes(role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

/* ─── Routes ─── */
function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/auth" element={<PublicRoute><Auth /></PublicRoute>} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/found-items" element={<RoleRoute roles={['staff', 'admin']}><FoundItems /></RoleRoute>} />
        <Route path="/register-item" element={<RoleRoute roles={['staff', 'admin']}><RegisterItem /></RoleRoute>} />
        <Route path="/my-reports" element={<ProtectedRoute><MyReports /></ProtectedRoute>} />
        <Route path="/my-matches" element={<ProtectedRoute><MyMatches /></ProtectedRoute>} />
        <Route path="/my-claims" element={<ProtectedRoute><MyClaims /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/review-claims" element={<RoleRoute roles={['staff', 'admin']}><ReviewClaims /></RoleRoute>} />
        <Route path="/admin/stats" element={<RoleRoute roles={['admin']}><AdminStats /></RoleRoute>} />
        <Route path="/admin/users" element={<RoleRoute roles={['admin']}><AdminUsers /></RoleRoute>} />
        <Route path="/admin/audit" element={<RoleRoute roles={['admin']}><AdminAudit /></RoleRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

/* ─── App ─── */
const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
