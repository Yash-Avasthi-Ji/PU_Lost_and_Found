import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ClipboardCheck, Clock, CheckCircle, XCircle, MapPin, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

const statusConfig: Record<string, { icon: any; className: string; bg: string }> = {
  PENDING: { icon: Clock, className: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800' },
  APPROVED: { icon: CheckCircle, className: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800' },
  REJECTED: { icon: XCircle, className: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-100 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800' },
};

export default function MyClaims() {
  const { user } = useAuth();
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchClaims = async () => {
      const { data } = await supabase
        .from('claims')
        .select('*, found_items(title, description, location_found)')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false });
      setClaims(data || []);
      setLoading(false);
    };
    fetchClaims();
  }, [user]);

  return (
    <DashboardLayout>
      <Helmet>
        <title>My Claims | PU Lost & Found</title>
      </Helmet>
      <div className="flex flex-col gap-8 pb-12 w-full max-w-5xl mx-auto">
        
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-600 to-fuchsia-700 p-8 sm:p-10 text-white shadow-xl"
        >
          <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row justify-between md:items-center gap-6">
             <div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 drop-shadow-md">My Claims</h1>
                <p className="text-violet-100 text-lg font-medium max-w-xl">
                  Track the status of your pickup requests for matched items.
                </p>
             </div>
             
             <div className="flex items-center gap-4 bg-black/20 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
                <div className="flex flex-col">
                  <span className="text-violet-200 text-sm font-bold uppercase tracking-wider">Total Claims</span>
                  <span className="text-4xl font-black text-white">{claims.length}</span>
                </div>
                <div className="h-12 w-12 bg-white/20 rounded-full flex items-center justify-center shrink-0">
                  <ClipboardCheck className="h-6 w-6" />
                </div>
             </div>
          </div>
        </motion.div>

        {loading ? (
          <div className="py-20 text-center text-muted-foreground animate-pulse flex flex-col items-center">
             <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4"></div>
             Checking your claims...
          </div>
        ) : claims.length === 0 ? (
          <motion.div 
             initial={{ opacity: 0 }} animate={{ opacity: 1 }}
             className="flex flex-col items-center justify-center py-24 text-muted-foreground border border-dashed rounded-3xl bg-muted/20"
          >
            <div className="h-20 w-20 bg-background rounded-full flex items-center justify-center mb-5 shadow-sm border">
               <ClipboardCheck className="h-10 w-10 text-violet-500/50" />
            </div>
            <p className="text-2xl font-bold text-foreground">No claims yet</p>
            <p className="max-w-sm mt-2 text-center text-muted-foreground">You haven't requested to pick up any items. When you have an active match, you can request a pickup from your Matches page.</p>
          </motion.div>
        ) : (
          <div className="grid gap-4">
            <AnimatePresence>
              {claims.map((claim, idx) => {
                const config = statusConfig[claim.status] || statusConfig.PENDING;
                const StatusIcon = config.icon;
                
                return (
                  <motion.div
                    key={claim.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="group relative overflow-hidden rounded-2xl border bg-background/80 backdrop-blur-md shadow-sm transition-all hover:shadow-md hover:border-violet-500/30"
                  >
                    <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${
                      claim.status === 'PENDING' ? 'bg-amber-500' : claim.status === 'APPROVED' ? 'bg-emerald-500' : 'bg-rose-500'
                    }`} />
                    
                    <div className="p-5 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6 ml-2">
                       <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border shadow-inner ${config.bg}`}>
                         <StatusIcon className={`h-7 w-7 ${config.className}`} />
                       </div>
                       
                       <div className="flex-1 min-w-0">
                         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                            <h3 className="font-bold text-lg leading-tight truncate">{claim.found_items?.title}</h3>
                            <Badge className={`shrink-0 border shadow-sm ${config.bg} ${config.className} font-bold px-3 py-1`}>
                              {claim.status}
                            </Badge>
                         </div>
                         
                         <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                           <span className="flex items-center gap-1.5">
                              <MapPin className="h-4 w-4 text-violet-500/70" />
                              <span className="truncate">Found at: {claim.found_items?.location_found}</span>
                           </span>
                           <span className="flex items-center gap-1.5 opacity-80">
                              <Calendar className="h-4 w-4" />
                              Requested on {format(new Date(claim.created_at), 'MMM d, yyyy')}
                           </span>
                         </div>
                       </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
