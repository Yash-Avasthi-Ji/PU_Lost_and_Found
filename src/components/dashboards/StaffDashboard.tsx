import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, ClipboardCheck, CheckCircle, Clock, ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { StatCard } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';

export function StaffDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ stored: 0, pendingClaims: 0, returned: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const [storedRes, pendingRes, returnedRes] = await Promise.all([
        supabase.from('found_items').select('id', { count: 'exact', head: true }).eq('status', 'STORED'),
        supabase.from('claims').select('id', { count: 'exact', head: true }).eq('status', 'PENDING'),
        supabase.from('found_items').select('id', { count: 'exact', head: true }).eq('status', 'RETURNED'),
      ]);
      setStats({
        stored: storedRes.count || 0,
        pendingClaims: pendingRes.count || 0,
        returned: returnedRes.count || 0,
      });
      setLoading(false);
    };

    fetchStats();

    // Real-time subscription for staff dashboard stats
    const channel = supabase
      .channel('staff:dashboard:stats')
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
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-800 via-teal-900 to-cyan-900 p-8 md:p-12 text-white shadow-2xl"
      >
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-white/10 blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between md:items-center gap-6">
          <div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-3 drop-shadow-lg">
              Staff Portal
            </h1>
            <p className="text-emerald-100 text-lg md:text-xl max-w-2xl font-medium drop-shadow-sm">
              Manage incoming found items, review student claims securely, and keep the campus lost & found system running smoothly.
            </p>
          </div>
          <div className="hidden lg:flex items-center justify-center p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20">
             <div className="text-center px-4">
                <p className="text-emerald-200 text-sm font-semibold uppercase tracking-wider mb-1">Items Stored</p>
                <p className="text-4xl font-black">{stats.stored}</p>
             </div>
          </div>
        </div>
      </motion.div>

      {!loading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard title="Items in Storage" value={stats.stored} icon={Package} variant="primary" delay={0.1} />
          <StatCard title="Pending Claims" value={stats.pendingClaims} icon={Clock} variant="warning" delay={0.2} />
          <StatCard title="Items Returned" value={stats.returned} icon={CheckCircle} variant="success" delay={0.3} />
        </div>
      )}

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="mt-6 flex flex-col sm:flex-row gap-4"
      >
        <Button 
          onClick={() => navigate('/register-item')} 
          size="lg" 
          className="gap-2 rounded-2xl shadow-lg transition-transform hover:scale-105 active:scale-95 text-base h-14 px-8 bg-emerald-600 text-white hover:bg-emerald-700"
        >
          <Package className="h-5 w-5" />
          Register Found Item
        </Button>
        <Button 
          onClick={() => navigate('/review-claims')} 
          size="lg" 
          variant="outline"
          className="gap-2 rounded-2xl shadow-sm transition-transform hover:scale-105 active:scale-95 text-base h-14 px-8 border-2"
        >
          Review Claims
          {stats.pendingClaims > 0 && (
            <span className="ml-2 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-xs font-bold text-destructive-foreground">
              {stats.pendingClaims}
            </span>
          )}
          <ArrowRight className="hidden sm:inline-block h-5 w-5 ml-1" />
        </Button>
      </motion.div>
    </div>
  );
}
