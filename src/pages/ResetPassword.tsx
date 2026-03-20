import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { LockKeyhole, CheckCircle2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [success, setSuccess] = useState(false);
  const { updatePassword } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Listen for the PASSWORD_RECOVERY event from Supabase.
    // When Supabase processes the recovery URL hash, it fires this event
    // and establishes a temporary session for the user.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setReady(true);
      }
    });

    // Also check if there's already a session (user may have landed here with a valid token)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setReady(true);
      } else {
        // Give Supabase a moment to parse the hash fragment
        const timer = setTimeout(() => {
          supabase.auth.getSession().then(({ data: { session: s } }) => {
            if (!s) {
              toast.error('Invalid or expired password reset link.');
              navigate('/auth');
            }
          });
        }, 3000);
        return () => clearTimeout(timer);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await updatePassword(password);
      if (error) throw error;

      setSuccess(true);
      toast.success('Password updated successfully!');
      // Redirect to dashboard after a short delay
      setTimeout(() => navigate('/dashboard'), 2000);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
        <Helmet>
          <title>Resetting Password... | PU Lost & Found</title>
        </Helmet>
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-muted-foreground animate-pulse">Verifying reset link…</p>
        </div>
      </main>
    );
  }

  if (success) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
        <Card className="w-full max-w-md border-0 bg-background shadow-2xl rounded-3xl p-2 sm:p-4">
          <Helmet>
            <title>Password Updated | PU Lost & Found</title>
          </Helmet>
          <CardContent className="pt-8 flex flex-col items-center gap-4 text-center">
            <div className="h-16 w-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h2 className="font-display text-2xl font-bold">Password Updated!</h2>
            <p className="text-muted-foreground">Redirecting you to your dashboard…</p>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4 sm:p-8 bg-slate-50 dark:bg-slate-950">
       <div className="absolute inset-0 overflow-hidden pointer-events-none">
         <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
         <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3" />
       </div>

        <Card className="w-full max-w-md border-0 bg-background shadow-2xl rounded-3xl p-2 sm:p-4 z-10 relative">
          <Helmet>
            <title>Set New Password | PU Lost & Found</title>
          </Helmet>
          <CardHeader className="text-center pb-6">
           <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900/30">
             <LockKeyhole className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
           </div>

           <CardTitle className="font-display text-3xl font-bold tracking-tight">
             Create New Password
           </CardTitle>
           <CardDescription className="text-base mt-2">
             Please enter your new strong password below.
           </CardDescription>
         </CardHeader>

         <CardContent>
           <form onSubmit={handleSubmit} className="space-y-5">
             <div className="space-y-2">
               <Label htmlFor="password" className="font-semibold">New Password</Label>
               <Input
                 id="password"
                 type="password"
                 value={password}
                 onChange={e => setPassword(e.target.value)}
                 placeholder="••••••••"
                 required
                 minLength={6}
                 className="h-12 rounded-xl bg-muted/50 border-transparent focus:bg-background transition-colors"
               />
             </div>

             <div className="space-y-2">
               <Label htmlFor="confirmPassword" className="font-semibold">Confirm Password</Label>
               <Input
                 id="confirmPassword"
                 type="password"
                 value={confirmPassword}
                 onChange={e => setConfirmPassword(e.target.value)}
                 placeholder="••••••••"
                 required
                 minLength={6}
                 className="h-12 rounded-xl bg-muted/50 border-transparent focus:bg-background transition-colors"
               />
             </div>

             <Button type="submit" className="w-full h-12 rounded-xl font-bold text-base mt-4 shadow-lg shadow-emerald-600/20 bg-emerald-600 hover:bg-emerald-700 transition-all active:scale-95" disabled={loading}>
               {loading ? 'Updating Password...' : 'Save New Password'}
             </Button>
           </form>

           <div className="mt-6 text-center">
             <button
               type="button"
               onClick={() => navigate('/auth')}
               className="text-sm font-semibold flex items-center justify-center gap-2 w-full text-muted-foreground hover:text-foreground transition-colors"
             >
               <ArrowLeft className="h-4 w-4" /> Back to sign in
             </button>
           </div>
         </CardContent>
       </Card>
    </main>
  );
}
