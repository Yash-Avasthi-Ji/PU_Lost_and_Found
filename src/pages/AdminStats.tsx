import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { DashboardLayout } from '@/components/DashboardLayout';
import { StatCard } from '@/components/StatCard';
import { supabase } from '@/integrations/supabase/client';
import { Package, CheckCircle, Clock, AlertTriangle, Users, FileText, BarChart3 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AdminStats() {
  const [stats, setStats] = useState({ total: 0, returned: 0, pending: 0, expired: 0, users: 0, reports: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      const [totalRes, returnedRes, pendingRes, expiredRes, usersRes, reportsRes] = await Promise.all([
        supabase.from('found_items').select('id', { count: 'exact', head: true }),
        supabase.from('found_items').select('id', { count: 'exact', head: true }).eq('status', 'RETURNED'),
        supabase.from('claims').select('id', { count: 'exact', head: true }).eq('status', 'PENDING'),
        supabase.from('found_items').select('id', { count: 'exact', head: true }).eq('status', 'EXPIRED'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('lost_reports').select('id', { count: 'exact', head: true }),
      ]);
      setStats({
        total: totalRes.count || 0,
        returned: returnedRes.count || 0,
        pending: pendingRes.count || 0,
        expired: expiredRes.count || 0,
        users: usersRes.count || 0,
        reports: reportsRes.count || 0,
      });
    };
    fetchStats();
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <DashboardLayout>
      <Helmet>
        <title>System Analytics | PU Lost & Found</title>
      </Helmet>
      <div className="flex flex-col gap-8 pb-12 w-full max-w-7xl mx-auto">
        
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-8 sm:p-10 text-white shadow-2xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="h-16 w-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/20 shadow-xl">
                 <BarChart3 className="h-8 w-8 text-indigo-300" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 drop-shadow-md">System Analytics</h1>
                <p className="text-indigo-200/80 text-lg font-medium max-w-xl">
                  Real-time overview of the Lost & Found infrastructure performance.
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          <motion.div variants={itemVariants}><StatCard title="Total Found Items" value={stats.total} icon={Package} variant="primary" /></motion.div>
          <motion.div variants={itemVariants}><StatCard title="Items Returned" value={stats.returned} icon={CheckCircle} variant="success" /></motion.div>
          <motion.div variants={itemVariants}><StatCard title="Pending Claims" value={stats.pending} icon={Clock} variant="warning" /></motion.div>
          <motion.div variants={itemVariants}><StatCard title="Expired Items" value={stats.expired} icon={AlertTriangle} variant="default" /></motion.div>
          <motion.div variants={itemVariants}><StatCard title="Registered Users" value={stats.users} icon={Users} variant="primary" /></motion.div>
          <motion.div variants={itemVariants}><StatCard title="Lost Reports" value={stats.reports} icon={FileText} variant="default" /></motion.div>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
