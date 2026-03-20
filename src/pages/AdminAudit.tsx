import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { Shield, Activity, Clock, Database, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

export default function AdminAudit() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      setLogs(data || []);
      setLoading(false);
    };
    fetch();
  }, []);

  return (
    <DashboardLayout>
      <Helmet>
        <title>Audit Logs | PU Lost & Found</title>
      </Helmet>
      <div className="flex flex-col gap-8 pb-12 w-full max-w-7xl mx-auto">
        
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 p-8 sm:p-10 text-white shadow-2xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="h-16 w-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/20 shadow-xl">
                 <Shield className="h-8 w-8 text-emerald-300" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 drop-shadow-md">Audit Integrity</h1>
                <p className="text-emerald-100/80 text-lg font-medium max-w-xl">
                  Immutable record of all system events, security changes, and data modifications.
                </p>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 text-center min-w-[140px] shadow-lg">
              <p className="text-emerald-200 text-xs font-bold uppercase tracking-wider mb-1">Total Logs</p>
              <p className="text-4xl font-black">{logs.length}</p>
            </div>
          </div>
        </motion.div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 text-muted-foreground gap-4">
          <div className="h-12 w-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
          <p className="font-bold animate-pulse">Retrieving Audit Trail...</p>
        </div>
      ) : logs.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-24 text-center bg-white/50 dark:bg-black/20 backdrop-blur-xl rounded-3xl border border-border shadow-lg"
        >
          <div className="bg-muted h-24 w-24 rounded-full flex items-center justify-center mb-6 shadow-inner ring-1 ring-border">
            <Activity className="h-10 w-10 text-muted-foreground/50" />
          </div>
          <h3 className="text-2xl font-black text-foreground mb-2">No activity recorded</h3>
          <p className="text-muted-foreground max-w-sm">The audit system is ready and waiting for events.</p>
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
                      <th className="px-6 py-5 text-left text-xs font-black uppercase tracking-widest text-muted-foreground">Action Type</th>
                      <th className="px-6 py-5 text-left text-xs font-black uppercase tracking-widest text-muted-foreground">Entity Scope</th>
                      <th className="px-6 py-5 text-left text-xs font-black uppercase tracking-widest text-muted-foreground">Timestamp</th>
                      <th className="px-6 py-5 text-left text-xs font-black uppercase tracking-widest text-muted-foreground">Trace Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {logs.map((log, idx) => (
                      <motion.tr 
                        key={log.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.02 }}
                        className="hover:bg-muted/20 transition-colors group"
                      >
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                              <Database className="h-4 w-4" />
                            </div>
                            <Badge variant="secondary" className="bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-none font-black text-[10px] uppercase">
                              {log.action}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                           <p className="font-bold text-foreground flex items-center gap-2">
                             <ChevronRight className="h-3 w-3 text-muted-foreground" />
                             {log.entity_type}
                           </p>
                        </td>
                        <td className="px-6 py-5">
                          <p className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                             <Clock className="h-3.5 w-3.5 opacity-50" />
                             {format(new Date(log.created_at), 'MMM d, yyyy · HH:mm:ss')}
                          </p>
                        </td>
                        <td className="px-6 py-5">
                          <div className="bg-muted/30 p-2.5 rounded-xl border border-border/30 max-w-[300px] overflow-hidden">
                            <code className="text-[10px] text-muted-foreground block truncate font-mono">
                              {log.details ? JSON.stringify(log.details) : '—'}
                            </code>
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
