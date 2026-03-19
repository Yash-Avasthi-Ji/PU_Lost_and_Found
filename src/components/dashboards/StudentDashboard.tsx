import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, GitCompare, ClipboardCheck, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { StatCard } from '@/components/StatCard';
import { Button } from '@/components/ui/button';

export function StudentDashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ reports: 0, matches: 0, claims: 0 });

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      const [reportsRes, matchesRes, claimsRes] = await Promise.all([
        supabase.from('lost_reports').select('id', { count: 'exact', head: true }).eq('student_id', user.id),
        supabase.from('matches').select('id, lost_reports!inner(student_id)', { count: 'exact', head: true }).eq('lost_reports.student_id', user.id),
        supabase.from('claims').select('id', { count: 'exact', head: true }).eq('student_id', user.id),
      ]);
      setStats({
        reports: reportsRes.count || 0,
        matches: matchesRes.count || 0,
        claims: claimsRes.count || 0,
      });
    };
    fetchStats();
  }, [user]);

  return (
    <div className="dashboard-section">
      <div className="page-header">
        <h1 className="page-title">Welcome back, {profile?.full_name || 'Student'}</h1>
        <p className="page-subtitle">Track your lost items and view matches</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Lost Reports" value={stats.reports} icon={FileText} variant="primary" />
        <StatCard title="Matches Found" value={stats.matches} icon={GitCompare} variant="success" />
        <StatCard title="Active Claims" value={stats.claims} icon={ClipboardCheck} variant="warning" />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => navigate('/my-reports')} className="gap-2">
          <FileText className="h-4 w-4" />
          Report Lost Item
        </Button>
        <Button variant="outline" onClick={() => navigate('/found-items')} className="gap-2">
          <Search className="h-4 w-4" />
          Browse Found Items
        </Button>
      </div>
    </div>
  );
}
