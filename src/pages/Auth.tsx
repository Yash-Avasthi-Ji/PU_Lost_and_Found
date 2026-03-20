import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Package, KeyRound, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

type AuthMode = 'signin' | 'signup' | 'reset';

export default function Auth() {
  const [searchParams] = useSearchParams();
  const initialMode = (searchParams.get('mode') as AuthMode) || 'signin';
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { signIn, signUp, sendPasswordResetEmail } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // Prevent multiple rapid submissions via Enter key
    setLoading(true);
    try {
      if (mode === 'signup') {
        const { error } = await signUp(email, password, fullName);
        if (error) throw error;
        toast.success('Account created! Check your email to verify.');
      } else if (mode === 'signin') {
        const { error } = await signIn(email, password);
        if (error) throw error;
        navigate('/dashboard');
      } else if (mode === 'reset') {
        const { error } = await sendPasswordResetEmail(email);
        if (error) throw error;
        toast.success('Password reset link sent! Please check your email inbox.');
        setMode('signin');
      }
    } catch (err: any) {
      toast.error(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Helmet>
        <title>{mode === 'signup' ? 'Sign Up' : mode === 'reset' ? 'Reset Password' : 'Sign In'} | PU Lost & Found</title>
      </Helmet>
      {/* Left side - branding */}
      <div className="hidden w-1/2 flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-primary via-primary/90 to-blue-900 pointer-events-none" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/4 -right-20 w-80 h-80 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md border border-white/30 shadow-inner">
            <Package className="h-7 w-7 text-white" />
          </div>
          <span className="font-display text-2xl font-black tracking-tight drop-shadow-md">Lost & Found</span>
        </div>
        
        <div className="relative z-10">
          <h2 className="font-display text-5xl font-black leading-tight drop-shadow-lg">
            Reuniting the campus<br />with what matters.
          </h2>
          <p className="text-primary-foreground/90 mt-6 text-lg max-w-lg font-medium">
            Report lost items and get matched to found items automatically.
            Poornima University's definitive, secure inventory system.
          </p>
        </div>
        
        <p className="relative z-10 text-sm font-medium text-primary-foreground/60">
          © {new Date().getFullYear()} Poornima University Lost & Found Portal
        </p>
      </div>

      {/* Right side - form */}
      <div className="flex w-full items-center justify-center p-8 lg:w-1/2 relative bg-background">
        <Card className="w-full max-w-md border-0 bg-transparent shadow-none lg:bg-card lg:border lg:shadow-xl lg:rounded-3xl lg:p-4">
          <CardHeader className="text-center pb-8">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 lg:hidden">
              <Package className="h-8 w-8 text-primary" />
            </div>
            
            {mode === 'reset' ? (
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
                <KeyRound className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
            ) : null}

            <CardTitle className="font-display text-3xl font-bold tracking-tight">
              {mode === 'signup' ? 'Create an account' : mode === 'reset' ? 'Reset Password' : 'Welcome back'}
            </CardTitle>
            <CardDescription className="text-base mt-2">
              {mode === 'signup' 
                ? 'Sign up to report lost items and find matches' 
                : mode === 'reset' 
                  ? 'Enter your email to receive a password reset link' 
                  : 'Enter your credentials to access your account'}
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              
              {mode === 'signup' && (
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="font-semibold">Full Name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="John Doe"
                    required
                    disabled={loading}
                    className="h-12 rounded-xl bg-muted/50 border-transparent focus:bg-background transition-colors"
                  />
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email" className="font-semibold">Poornima University Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@poornima.edu.in"
                  required
                  disabled={loading}
                  className="h-12 rounded-xl bg-muted/50 border-transparent focus:bg-background transition-colors"
                />
              </div>
              
              {mode !== 'reset' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="font-semibold">Password</Label>
                    {mode === 'signin' && (
                      <button 
                        type="button" 
                        onClick={() => setMode('reset')}
                        className="text-sm font-semibold text-primary hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    disabled={loading}
                    className="h-12 rounded-xl bg-muted/50 border-transparent focus:bg-background transition-colors"
                  />
                </div>
              )}
              
              <Button type="submit" className="w-full h-12 rounded-xl font-bold text-base shadow-lg shadow-primary/20 transition-all active:scale-95" disabled={loading}>
                {loading 
                  ? 'Please wait...' 
                  : mode === 'signup' 
                    ? 'Create Account' 
                    : mode === 'reset' 
                      ? 'Send Reset Link' 
                      : 'Sign In'}
              </Button>
            </form>
            
            <div className="mt-8 text-center space-y-4">
              {mode === 'reset' ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setMode('signin')}
                  className="text-sm font-semibold flex items-center justify-center gap-2 w-full text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to sign in
                </button>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  {mode === 'signin' ? (
                    <>Don't have an account? <span className="text-primary font-bold">Sign up</span></>
                  ) : (
                    <>Already have an account? <span className="text-primary font-bold">Sign in</span></>
                  )}
                </button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
