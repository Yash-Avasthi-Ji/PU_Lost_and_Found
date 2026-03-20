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
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription,
  DialogTrigger
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Edit2, Trash2, UserPlus, Info } from 'lucide-react';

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
  const [editingUser, setEditingUser] = useState<UserWithRole | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserWithRole | null>(null);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newUser, setNewUser] = useState({ full_name: '', email: '', password: '', role: 'student' });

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

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreating) return;
    setIsCreating(true);
    try {
      // 1. Create Auth user via signUp
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: newUser.email,
        password: newUser.password,
        options: {
          data: {
            full_name: newUser.full_name,
          }
        }
      });
      
      if (signUpError) throw signUpError;
      if (!data.user) throw new Error('No user data returned');

      // 2. Assign role
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({ user_id: data.user.id, role: newUser.role as any });
      
      if (roleError) throw roleError;

      toast.success('User account created successfully');
      setIsAddingUser(false);
      setNewUser({ full_name: '', email: '', password: '', role: 'student' });
      await fetchUsers();
    } catch (err: any) {
      toast.error(`Creation failed: ${err.message}`);
    } finally {
      setIsCreating(false);
    }
  };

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

  const handleDeleteUser = async (user: UserWithRole) => {
    try {
      // 1. Delete roles first
      await supabase.from('user_roles').delete().eq('user_id', user.user_id);
      // 2. Delete profile
      const { error } = await supabase.from('profiles').delete().eq('user_id', user.user_id);
      if (error) throw error;

      toast.success(`User ${user.full_name || user.email} removed from directory`);
      setDeletingUser(null);
      await fetchUsers();
    } catch (err: any) {
      toast.error(`Deletion failed: ${err.message}`);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: editingUser.full_name,
          email: editingUser.email
        })
        .eq('user_id', editingUser.user_id);
      
      if (error) throw error;
      toast.success('Profile updated successfully');
      setEditingUser(null);
      await fetchUsers();
    } catch (err: any) {
      toast.error(`Update failed: ${err.message}`);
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
            
            <div className="flex items-center gap-4">
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 text-center min-w-[120px] shadow-lg">
                <p className="text-rose-200 text-xs font-bold uppercase tracking-wider mb-1">Total Users</p>
                <p className="text-4xl font-black">{users.length}</p>
              </div>
              
              <Dialog open={isAddingUser} onOpenChange={setIsAddingUser}>
                <DialogTrigger asChild>
                  <Button variant="secondary" className="h-16 px-6 rounded-2xl gap-2 font-bold shadow-xl transition-all hover:scale-105 active:scale-95 bg-white text-rose-900 hover:bg-white/90">
                    <UserPlus className="h-5 w-5" />
                    Add User
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px] rounded-3xl border-border/50 shadow-2xl backdrop-blur-xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-black">Register New User</DialogTitle>
                    <DialogDescription>Create a new account manually. They will receive a verification email.</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateUser} className="grid gap-6 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="name" className="font-bold text-xs uppercase tracking-widest ml-1">Full Name</Label>
                      <Input id="name" value={newUser.full_name} onChange={(e) => setNewUser({...newUser, full_name: e.target.value})} className="rounded-xl" placeholder="e.g. Rahul Sharma" required />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="email" className="font-bold text-xs uppercase tracking-widest ml-1">Email Address</Label>
                      <Input id="email" type="email" value={newUser.email} onChange={(e) => setNewUser({...newUser, email: e.target.value})} className="rounded-xl" placeholder="rahul@poornima.edu.in" required />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="pass" className="font-bold text-xs uppercase tracking-widest ml-1">Temporary Password</Label>
                      <Input id="pass" type="password" value={newUser.password} onChange={(e) => setNewUser({...newUser, password: e.target.value})} className="rounded-xl" required />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="role" className="font-bold text-xs uppercase tracking-widest ml-1">Initial Access Level</Label>
                      <Select value={newUser.role} onValueChange={(val) => setNewUser({...newUser, role: val})}>
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="student">Student Access</SelectItem>
                          <SelectItem value="staff">Staff Access</SelectItem>
                          <SelectItem value="admin">Administrator</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="submit" disabled={isCreating} className="w-full h-12 rounded-xl mt-2 font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-lg">
                      {isCreating ? 'Creating...' : 'Create Account'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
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
              <div className="hidden md:block overflow-x-auto">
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
                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-md shrink-0">
                              {u.full_name?.charAt(0) || u.email.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-foreground truncate">{u.full_name || 'Anonymous User'}</p>
                              <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                                <Mail className="h-3 w-3 shrink-0" /> {u.email}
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
                          <p className="text-sm font-medium text-muted-foreground flex items-center gap-2 text-nowrap">
                             <Calendar className="h-4 w-4 opacity-50 shrink-0" />
                             {new Date(u.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </td>
                        <td className="px-6 py-5 text-right">
                          <div className="flex justify-end gap-3 items-center">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors shrink-0"
                              onClick={() => setEditingUser(u)}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
                              onClick={() => setDeletingUser(u)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>

                            <div className="w-px h-6 bg-border/50 mx-1" />

                            <Select
                              value={u.role || 'student'}
                              onValueChange={(val) => handleRoleChange(u, val)}
                              disabled={updatingRole === u.user_id}
                            >
                              <SelectTrigger className="w-[130px] h-9 rounded-xl border-border/50 bg-background/50 hover:bg-background transition-all shadow-sm font-medium text-xs shrink-0">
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

              {/* Mobile Card View */}
              <div className="grid grid-cols-1 gap-4 p-4 md:hidden">
                {users.map((u, idx) => (
                  <motion.div 
                    key={u.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="flex flex-col gap-4 p-5 border border-border/50 rounded-2xl bg-card shadow-sm hover:shadow-md transition-shadow relative"
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-12 w-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-md shrink-0 text-lg">
                          {u.full_name?.charAt(0) || u.email.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-foreground text-base truncate">{u.full_name || 'Anonymous User'}</p>
                          <p className="text-sm text-muted-foreground flex items-center gap-1.5 truncate">
                            <Mail className="h-3.5 w-3.5 shrink-0" /> {u.email}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 py-3 border-y border-border/50">
                      <div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5">Access Level</p>
                        <Badge className={cn("px-2.5 py-1 rounded-lg border-none shadow-sm font-bold uppercase tracking-tighter text-[10px]", ROLE_COLORS[u.role || 'student'])} variant="outline">
                          {u.role || 'student'}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5">Join Date</p>
                        <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5 text-nowrap">
                           <Calendar className="h-3.5 w-3.5 opacity-50 shrink-0" />
                           {new Date(u.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-between items-center pt-1">
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="outline" 
                          size="icon" 
                          className="h-10 w-10 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors border-border/50"
                          onClick={() => setEditingUser(u)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="icon" 
                          className="h-10 w-10 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors border-border/50"
                          onClick={() => setDeletingUser(u)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <Select
                        value={u.role || 'student'}
                        onValueChange={(val) => handleRoleChange(u, val)}
                        disabled={updatingRole === u.user_id}
                      >
                        <SelectTrigger className="w-[140px] h-10 rounded-xl border-border/50 bg-background/50 hover:bg-background transition-all shadow-sm font-bold text-xs ring-offset-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-border/50 shadow-xl backdrop-blur-xl z-[100]">
                          <SelectItem value="student" className="rounded-lg focus:bg-indigo-50 focus:text-indigo-700">Student</SelectItem>
                          <SelectItem value="staff" className="rounded-lg focus:bg-indigo-50 focus:text-indigo-700">Staff</SelectItem>
                          <SelectItem value="admin" className="rounded-lg focus:bg-rose-50 focus:text-rose-700 font-bold">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Edit User Dialog */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="sm:max-w-[425px] rounded-3xl border-border/50 shadow-2xl backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">Edit User Profile</DialogTitle>
            <DialogDescription>Modify the display name and email for this campus account.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateProfile} className="grid gap-6 py-4">
            <div className="grid gap-2">
              <Label className="font-bold text-xs uppercase tracking-widest ml-1">Full Name</Label>
              <Input 
                value={editingUser?.full_name || ''} 
                onChange={(e) => setEditingUser(editingUser ? {...editingUser, full_name: e.target.value} : null)} 
                className="rounded-xl"
              />
            </div>
            <div className="grid gap-2">
              <Label className="font-bold text-xs uppercase tracking-widest ml-1">Email</Label>
              <Input 
                value={editingUser?.email || ''} 
                onChange={(e) => setEditingUser(editingUser ? {...editingUser, email: e.target.value} : null)} 
                className="rounded-xl"
              />
            </div>
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 rounded-2xl flex gap-3 text-amber-800 dark:text-amber-300 text-sm">
              <Info className="h-5 w-5 shrink-0" />
              <p>Email changes here only affect the profile. The sign-in email remains tied to the Auth account.</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingUser(null)} className="rounded-xl">Cancel</Button>
              <Button type="submit" className="rounded-xl bg-primary text-primary-foreground font-bold px-8">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete User Dialog */}
      <Dialog open={!!deletingUser} onOpenChange={(open) => !open && setDeletingUser(null)}>
        <DialogContent className="sm:max-w-[425px] rounded-3xl border-rose-500/20 shadow-2xl backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-rose-600">Delete User Account?</DialogTitle>
            <DialogDescription>
              This will permanently remove <strong>{deletingUser?.full_name || deletingUser?.email}</strong> from the system. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
             <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900 p-4 rounded-2xl text-rose-700 dark:text-rose-300 text-sm">
               <p className="font-bold mb-1">Warning:</p>
               <p>This deletes their profile and roles. Their lost reports and claim history will become orphaned or disconnected.</p>
             </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeletingUser(null)} className="rounded-xl font-bold">Cancel</Button>
            <Button onClick={() => deletingUser && handleDeleteUser(deletingUser)} className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-lg shadow-rose-500/20">Delete Permanently</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </DashboardLayout>
  );
}
