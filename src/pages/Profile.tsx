import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { User, Mail, Shield, Save, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Profile() {
  const { user, profile, role, updateProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await updateProfile(fullName);
      if (error) throw error;
      toast.success('Profile updated successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <Helmet>
        <title>Profile | PU Lost & Found</title>
      </Helmet>
      <div className="flex flex-col gap-8 pb-12 w-full max-w-4xl mx-auto">
        
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-700 p-8 sm:p-10 text-white shadow-xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="h-20 w-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center shrink-0 border border-white/30 shadow-inner">
               <User className="h-10 w-10 text-white" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 drop-shadow-md">User Profile</h1>
              <p className="text-indigo-100 text-lg font-medium max-w-xl">
                Manage your personal information and account settings.
              </p>
            </div>
          </div>
        </motion.div>

        <div className="grid gap-8 md:grid-cols-3">
          {/* Account Status Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="md:col-span-1 space-y-6"
          >
            <Card className="rounded-3xl border-border/50 shadow-sm overflow-hidden bg-background/60 backdrop-blur-xl">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <Shield className="h-5 w-5 text-indigo-500" />
                  Account Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Current Role</p>
                  <div className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 text-sm font-bold border border-indigo-200 dark:border-indigo-800">
                    {role?.toUpperCase()}
                  </div>
                </div>
                <div className="space-y-1 pt-2">
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Email Verified</p>
                  <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Verified Account
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Profile Edit Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="md:col-span-2"
          >
            <Card className="rounded-3xl border-border/50 shadow-sm overflow-hidden bg-background/60 backdrop-blur-xl">
              <CardHeader className="pb-8 border-b border-border/50 mb-6 bg-muted/30">
                <CardTitle className="text-2xl font-bold">Personal Information</CardTitle>
                <CardDescription>Update your display name and contact details.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="font-semibold text-foreground/80 flex items-center gap-2">
                      <Mail className="h-4 w-4" /> 
                      Email Address
                    </Label>
                    <Input 
                      id="email" 
                      value={user?.email || ''} 
                      disabled 
                      className="rounded-xl bg-muted/50 border-transparent h-12 cursor-not-allowed opacity-70" 
                    />
                    <p className="text-[10px] text-muted-foreground font-medium px-1">Email cannot be changed as it is tied to your Poornima University identity.</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="font-semibold text-foreground/80 flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Full Name
                    </Label>
                    <Input 
                      id="fullName" 
                      value={fullName} 
                      onChange={e => setFullName(e.target.value)} 
                      placeholder="Enter your full name"
                      required
                      className="rounded-xl bg-muted/30 border-transparent focus:bg-background h-12 transition-all shadow-inner"
                    />
                  </div>

                  <div className="pt-4">
                    <Button 
                      type="submit" 
                      disabled={loading || fullName === profile?.full_name} 
                      className="w-full sm:w-auto px-8 h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-600/20 transition-all active:scale-95 flex items-center gap-2"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </DashboardLayout>
  );
}
