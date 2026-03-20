import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { Users, Mail, Calendar, Settings2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type UserWithRole = {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  created_at: string;
  role?: string;
  role_id?: string;
};

const ROLE_COLORS: Record<string, string> = {
  admin: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  staff: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  student: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export default function AdminUsers() {
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingRole, setUpdatingRole] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    const { data: roles } = await supabase
      .from('user_roles')
      .select('*');

    const rolesMap = new Map((roles || []).map(r => [r.user_id, r]));

    const combined: UserWithRole[] = (profiles || []).map(p => ({
      ...p,
      role: rolesMap.get(p.user_id)?.role || 'student',
      role_id: rolesMap.get(p.user_id)?.id,
    }));

    setUsers(combined);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleRoleChange = async (user: UserWithRole, newRole: string) => {
    setUpdatingRole(user.user_id);
    try {
      if (user.role_id) {
        const { error } = await supabase
          .from('user_roles')
          .update({ role: newRole as any })
          .eq('id', user.role_id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: user.user_id, role: newRole as any });
        if (error) throw error;
      }
      toast.success(`Role updated to ${newRole} for ${user.full_name || user.email}`);
      await fetchUsers();
    } catch (err: any) {
      toast.error(`Failed to update role: ${err.message}`);
    } finally {
      setUpdatingRole(null);
    }
  };

  return (
    <DashboardLayout>
      <Helmet>
        <title>User Management | PU Lost & Found</title>
      </Helmet>
      <div className="flex flex-col gap-8 pb-12 w-full max-w-7xl mx-auto">
        
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-900 via-indigo-950 to-slate-900 p-8 sm:p-10 text-white shadow-2xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="h-16 w-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/20 shadow-xl">
                 <Users className="h-8 w-8 text-rose-300" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 drop-shadow-md">User Management</h1>
                <p className="text-rose-100/80 text-lg font-medium max-w-xl">
                  Control system access and assign administrative roles to campus users.
                </p>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 text-center min-w-[140px] shadow-lg">
              <p className="text-rose-200 text-xs font-bold uppercase tracking-wider mb-1">Total Users</p>
              <p className="text-4xl font-black">{users.length}</p>
            </div>
          </div>
        </motion.div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 text-muted-foreground gap-4">
          <div className="h-12 w-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
          <p className="font-bold animate-pulse">Syncing User Directory...</p>
        </div>
      ) : users.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-24 text-center bg-white/50 dark:bg-black/20 backdrop-blur-xl rounded-3xl border border-border shadow-lg"
        >
          <div className="bg-muted h-24 w-24 rounded-full flex items-center justify-center mb-6 shadow-inner ring-1 ring-border">
            <Users className="h-10 w-10 text-muted-foreground/50" />
          </div>
          <h3 className="text-2xl font-black text-foreground mb-2">No users found</h3>
          <p className="text-muted-foreground max-w-sm">The user database appears to be empty.</p>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="rounded-3xl border-border/50 shadow-xl overflow-hidden bg-background/60 backdrop-blur-xl">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50 bg-muted/30">
                      <th className="px-6 py-5 text-left text-xs font-black uppercase tracking-widest text-muted-foreground">User Information</th>
                      <th className="px-6 py-5 text-left text-xs font-black uppercase tracking-widest text-muted-foreground">Access Level</th>
                      <th className="px-6 py-5 text-left text-xs font-black uppercase tracking-widest text-muted-foreground">Join Date</th>
                      <th className="px-6 py-5 text-right text-xs font-black uppercase tracking-widest text-muted-foreground">Modify Access</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {users.map((u, idx) => (
                      <motion.tr 
                        key={u.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.03 }}
                        className="hover:bg-muted/20 transition-colors group"
                      >
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-md">
                              {u.full_name?.charAt(0) || u.email.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-foreground truncate">{u.full_name || 'Anonymous User'}</p>
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <Mail className="h-3 w-3" /> {u.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <Badge className={cn("px-2.5 py-1 rounded-lg border-none shadow-sm font-bold uppercase tracking-tighter text-[10px]", ROLE_COLORS[u.role || 'student'])} variant="outline">
                            {u.role || 'student'}
                          </Badge>
                        </td>
                        <td className="px-6 py-5">
                          <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                             <Calendar className="h-4 w-4 opacity-50" />
                             {new Date(u.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </td>
                        <td className="px-6 py-5 text-right">
                          <div className="flex justify-end gap-2 items-center">
                            <Settings2 className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors duration-500" />
                            <Select
                              value={u.role || 'student'}
                              onValueChange={(val) => handleRoleChange(u, val)}
                              disabled={updatingRole === u.user_id}
                            >
                              <SelectTrigger className="w-[140px] h-9 rounded-xl border-border/50 bg-background/50 hover:bg-background transition-all shadow-sm">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="rounded-xl border-border/50 shadow-2xl backdrop-blur-xl">
                                <SelectItem value="student" className="rounded-lg focus:bg-indigo-50 focus:text-indigo-700">Student Access</SelectItem>
                                <SelectItem value="staff" className="rounded-lg focus:bg-indigo-50 focus:text-indigo-700">Staff Access</SelectItem>
                                <SelectItem value="admin" className="rounded-lg focus:bg-rose-50 focus:text-rose-700 font-bold">Administrator</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
      </div>
    </DashboardLayout>
  );
}
