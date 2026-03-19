import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, ClipboardCheck, CheckCircle, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { StatCard } from '@/components/StatCard';
import { Button } from '@/components/ui/button';

export function StaffDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ stored: 0, pendingClaims: 0, returned: 0 });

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
    };
    fetchStats();
  }, []);

  return (
    <div className="dashboard-section">
      <div className="page-header">
        <h1 className="page-title">Staff Dashboard</h1>
        <p className="page-subtitle">Manage found items and review claims</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Items in Storage" value={stats.stored} icon={Package} variant="primary" />
        <StatCard title="Pending Claims" value={stats.pendingClaims} icon={Clock} variant="warning" />
        <StatCard title="Items Returned" value={stats.returned} icon={CheckCircle} variant="success" />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => navigate('/register-item')} className="gap-2">
          <Package className="h-4 w-4" />
          Register Found Item
        </Button>
        <Button variant="outline" onClick={() => navigate('/review-claims')} className="gap-2">
          <ClipboardCheck className="h-4 w-4" />
          Review Claims
        </Button>
      </div>
    </div>
  );
}
