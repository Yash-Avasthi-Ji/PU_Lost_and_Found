import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { updatePassword } = useAuth();
  const navigate = useNavigate();

  // Supabase auth handles the hash parsing automatically in the browser upon redirect,
  // making the user virtually 'logged in' for the duration of the reset.
  useEffect(() => {
    // If user hit this page directly without an access token hash, they shouldn't be here.
    const hash = window.location.hash;
    if (!hash || !hash.includes('access_token')) {
      toast.error('Invalid or expired password reset link.');
      navigate('/auth');
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    
    setLoading(true);
    try {
      const { error } = await updatePassword(password);
      if (error) throw error;
      
      toast.success('Password updated successfully! You can now log in.');
      navigate('/auth');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4 sm:p-8 bg-slate-50 dark:bg-slate-950">
       <div className="absolute inset-0 overflow-hidden pointer-events-none">
         <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
         <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3" />
       </div>

       <Card className="w-full max-w-md border-0 bg-background shadow-2xl rounded-3xl p-2 sm:p-4 z-10 relative">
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
         </CardContent>
       </Card>
    </main>
  );
}
