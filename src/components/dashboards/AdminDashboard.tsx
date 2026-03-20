import { useEffect, useState } from 'react';
import { Package, CheckCircle, Clock, AlertTriangle, BarChart3, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { StatCard } from '@/components/StatCard';

export function AdminDashboard() {
  const [stats, setStats] = useState({ total: 0, returned: 0, pending: 0, expired: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      const [totalRes, returnedRes, pendingRes, expiredRes] = await Promise.all([
        supabase.from('found_items').select('id', { count: 'exact', head: true }),
        supabase.from('found_items').select('id', { count: 'exact', head: true }).eq('status', 'RETURNED'),
        supabase.from('claims').select('id', { count: 'exact', head: true }).eq('status', 'PENDING'),
        supabase.from('found_items').select('id', { count: 'exact', head: true }).eq('status', 'EXPIRED'),
      ]);
      setStats({
        total: totalRes.count || 0,
        returned: returnedRes.count || 0,
        pending: pendingRes.count || 0,
        expired: expiredRes.count || 0,
      });
    };

    fetchStats();

    // Global real-time listener for admin stats synchronization
    const channel = supabase
      .channel('admin:dashboard:stats')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'found_items' }, fetchStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'claims' }, fetchStats)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="flex flex-col gap-8 pb-12 w-full max-w-6xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-8 md:p-12 text-white shadow-2xl"
      >
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-slate-400/10 blur-3xl pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between md:items-center gap-6">
          <div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-3 drop-shadow-lg flex items-center gap-4">
              <ShieldCheck className="h-10 w-10 text-indigo-400" />
              Admin Control Center
            </h1>
            <p className="text-slate-300 text-lg md:text-xl max-w-2xl font-medium drop-shadow-sm">
              Global system monitoring and infrastructure management. View real-time status updates across all Poornima University departments.
            </p>
          </div>
        </div>
      </motion.div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Items" value={stats.total} icon={Package} variant="primary" delay={0.1} />
        <StatCard title="Returned" value={stats.returned} icon={CheckCircle} variant="success" delay={0.2} />
        <StatCard title="Pending Claims" value={stats.pending} icon={Clock} variant="warning" delay={0.3} />
        <StatCard title="Expired" value={stats.expired} icon={AlertTriangle} delay={0.4} />
      </div>
    </div>
  );
}
