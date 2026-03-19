import { useEffect, useState } from 'react';
import { Package, CheckCircle, Clock, AlertTriangle, BarChart3 } from 'lucide-react';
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
  }, []);

  return (
    <div className="dashboard-section">
      <div className="page-header">
        <h1 className="page-title">Admin Overview</h1>
        <p className="page-subtitle">System-wide statistics and management</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Items" value={stats.total} icon={Package} variant="primary" />
        <StatCard title="Returned" value={stats.returned} icon={CheckCircle} variant="success" />
        <StatCard title="Pending Claims" value={stats.pending} icon={Clock} variant="warning" />
        <StatCard title="Expired" value={stats.expired} icon={AlertTriangle} />
      </div>
    </div>
  );
}
