import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { StatCard } from '@/components/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Package, CheckCircle, Clock, AlertTriangle, Users, FileText } from 'lucide-react';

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

  return (
    <DashboardLayout>
      <div className="page-header">
        <h1 className="page-title">System Statistics</h1>
        <p className="page-subtitle">Comprehensive overview of the Lost & Found system</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Total Found Items" value={stats.total} icon={Package} variant="primary" />
        <StatCard title="Items Returned" value={stats.returned} icon={CheckCircle} variant="success" />
        <StatCard title="Pending Claims" value={stats.pending} icon={Clock} variant="warning" />
        <StatCard title="Expired Items" value={stats.expired} icon={AlertTriangle} />
        <StatCard title="Registered Users" value={stats.users} icon={Users} variant="primary" />
        <StatCard title="Lost Reports" value={stats.reports} icon={FileText} />
      </div>
    </DashboardLayout>
  );
}
