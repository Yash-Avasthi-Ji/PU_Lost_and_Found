import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, GitCompare, ClipboardCheck, ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { StatCard } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';

export function StudentDashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ reports: 0, matches: 0, claims: 0 });
  const [loading, setLoading] = useState(true);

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
      setLoading(false);
    };

    fetchStats();

    // Combined real-time subscription for dashboard stats
    const channel = supabase
      .channel(`student:stats:${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lost_reports', filter: `student_id=eq.${user.id}` }, fetchStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'claims', filter: `student_id=eq.${user.id}` }, fetchStats)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, fetchStats)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return (
    <div className="flex flex-col gap-8 pb-12 w-full max-w-6xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-800 to-violet-900 p-8 md:p-12 text-white shadow-2xl"
      >
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-white/10 blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl pointer-events-none"></div>
        
        <div className="relative z-10">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-3 drop-shadow-lg">
            Welcome back, <span className="text-blue-200">{profile?.full_name?.split(' ')[0] || 'Student'}</span>!
          </h1>
          <p className="text-blue-100 text-lg md:text-xl max-w-2xl font-medium drop-shadow-sm">
            Quickly track your lost items, review automated matches, and manage your claims all from one unified dashboard.
          </p>
        </div>
      </motion.div>

      {!loading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard title="Lost Reports" value={stats.reports} icon={FileText} variant="primary" delay={0.1} />
          <StatCard title="Matches Found" value={stats.matches} icon={GitCompare} variant="success" delay={0.2} />
          <StatCard title="Active Claims" value={stats.claims} icon={ClipboardCheck} variant="warning" delay={0.3} />
        </div>
      )}

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="mt-6 flex flex-col sm:flex-row gap-4"
      >
        <Button 
          onClick={() => navigate('/my-reports')} 
          size="lg" 
          className="gap-2 rounded-2xl shadow-lg transition-transform hover:scale-105 active:scale-95 text-base h-14 px-8 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <FileText className="h-5 w-5" />
          Report Lost Item
        </Button>
        <Button 
          onClick={() => navigate('/my-matches')} 
          size="lg" 
          variant="outline"
          className="gap-2 rounded-2xl shadow-sm transition-transform hover:scale-105 active:scale-95 text-base h-14 px-8 border-2"
        >
          View My Matches
          <ArrowRight className="h-5 w-5" />
        </Button>
      </motion.div>
    </div>
  );
}
