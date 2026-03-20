import { useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GitCompare, ArrowRight, MapPin, Search } from 'lucide-react';
import { SignedImage } from '@/components/SignedImage';
import { toast } from 'sonner';
import { motion, type Variants } from 'framer-motion';

const tierClasses: Record<string, string> = {
  HIGH_CONFIDENCE: 'bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/25 dark:text-emerald-300',
  STRONG: 'bg-blue-500/15 text-blue-700 ring-1 ring-blue-500/25 dark:text-blue-300',
  POTENTIAL: 'bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/25 dark:text-amber-300',
};

export default function MyMatches() {
  const { user } = useAuth();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const refreshMatches = useCallback(async () => {
    if (!user) return;

    const { error } = await supabase.rpc('refresh_my_matches');
    if (error) {
      console.error('Failed to refresh matches', error);
    }
  }, [user]);

  const fetchMatches = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('matches')
      .select('*, lost_reports!inner(*), found_items(*)')
      .eq('lost_reports.student_id', user.id)
      .order('confidence', { ascending: false });
    setMatches(data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!user) return;

    let isActive = true;

    const loadMatches = async () => {
      setLoading(true);
      await refreshMatches();
      if (!isActive) return;
      await fetchMatches();
    };

    void loadMatches();

    return () => {
      isActive = false;
    };
  }, [fetchMatches, refreshMatches, user]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('public:matches')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
        },
        () => {
          void fetchMatches();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchMatches, user]);

  const requestPickup = async (match: any) => {
    if (!user) return;
    setClaimingId(match.id);
    try {
      const { error } = await supabase.rpc('student_claim_item', {
        p_item_id: match.found_item_id,
        p_lost_report_id: match.lost_report_id
      });
      if (error) {
        if (error.message?.includes('already')) {
          toast.info('This item already has a pending claim.');
        } else {
          throw error;
        }
      } else {
        toast.success('Pickup requested! Staff will review your claim.');
      }
      await fetchMatches();
    } catch (err: any) {
      toast.error(err.message || 'Failed to send claim request');
    } finally {
      setClaimingId(null);
    }
  };

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  return (
    <DashboardLayout>
      <Helmet>
        <title>My Matches | PU Lost & Found</title>
      </Helmet>
      <div className="flex flex-col gap-8 pb-12 w-full max-w-6xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-purple-900 to-indigo-900 p-8 text-white shadow-2xl"
        >
          <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-white/10 blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl pointer-events-none"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight mb-2 flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md">
                  <GitCompare className="h-8 w-8 text-white" />
                </div>
                My Matches
              </h1>
              <p className="text-indigo-100 text-lg max-w-xl font-medium">
                We've automatically scanned all found items to find the best possible matches for your lost belongings.
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 text-center min-w-[150px] shadow-lg">
              <p className="text-indigo-200 text-sm font-semibold uppercase tracking-wider mb-1">Total Matches</p>
              <p className="text-5xl font-black">{matches.length}</p>
            </div>
          </div>
        </motion.div>

        {loading ? (
          <div className="flex justify-center items-center py-32">
            <div className="h-14 w-14 rounded-full border-4 border-primary/20 border-t-primary animate-spin"></div>
          </div>
        ) : matches.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-24 text-center bg-white/50 dark:bg-black/20 backdrop-blur-xl rounded-3xl border border-border shadow-lg"
          >
            <div className="bg-muted h-28 w-28 rounded-full flex items-center justify-center mb-6 shadow-inner ring-1 ring-border">
              <Search className="h-14 w-14 text-muted-foreground/50" />
            </div>
            <h3 className="text-3xl font-extrabold text-foreground mb-3 tracking-tight">No matches found yet</h3>
            <p className="text-muted-foreground max-w-md text-lg">
              Don't worry! We continuously scan new found items. When something matching your report is turned in, it will appear here instantly.
            </p>
          </motion.div>
        ) : (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="space-y-8"
          >
            {matches.map(match => (
              <motion.div key={match.id} variants={itemVariants}>
                <Card className="overflow-hidden border-0 shadow-xl ring-1 ring-border/50 transition-all hover:shadow-2xl hover:ring-primary/30 bg-card">
                  <div className="flex flex-col xl:flex-row relative">
                    
                    {/* Lost Report Side */}
                    <div className="flex-1 p-8 relative z-10">
                      <div className="flex items-center gap-2 mb-5">
                        <Badge variant="outline" className="bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800 uppercase tracking-wider text-xs font-bold px-3 py-1">Your Report</Badge>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-6">
                        <div className="shrink-0 group">
                          <SignedImage storagePath={match.lost_reports?.image_url} alt="" className="h-32 w-32 rounded-2xl object-cover shadow-md ring-1 ring-border group-hover:scale-105 transition-transform duration-300" />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                          <h3 className="text-2xl font-bold truncate mb-2 text-foreground">{match.lost_reports?.title}</h3>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-4 leading-relaxed">{match.lost_reports?.description}</p>
                          <div className="flex flex-wrap gap-2 text-xs font-semibold">
                            {match.lost_reports?.category && <span className="bg-secondary px-3 py-1.5 rounded-lg text-secondary-foreground shadow-sm">{match.lost_reports.category}</span>}
                            {match.lost_reports?.brand && <span className="bg-secondary px-3 py-1.5 rounded-lg text-secondary-foreground shadow-sm">{match.lost_reports.brand}</span>}
                            {match.lost_reports?.last_seen_location && (
                              <span className="flex items-center gap-1.5 text-muted-foreground bg-muted px-3 py-1.5 rounded-lg shadow-sm"><MapPin className="h-4 w-4" />{match.lost_reports.last_seen_location}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Desktop Connecting Element */}
                    <div className="hidden xl:flex flex-col items-center justify-center w-32 relative z-20">
                      <div className="absolute inset-y-0 left-1/2 w-px bg-gradient-to-b from-transparent via-border to-transparent -translate-x-1/2"></div>
                      <div className="relative bg-background p-3 rounded-full shadow-lg ring-1 ring-border my-2">
                        <ArrowRight className="h-7 w-7 text-primary" />
                      </div>
                      <div className={`relative mt-3 px-4 py-1.5 rounded-full text-sm font-black shadow-md backdrop-blur-md ${tierClasses[match.match_tier] || 'bg-muted text-muted-foreground'}`}>
                        {Math.round(match.confidence)}% Match
                      </div>
                      <div className="mt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                        {match.match_tier?.replace('_', ' ') || 'Potential'}
                      </div>
                    </div>

                    {/* Mobile Connecting Element */}
                    <div className="xl:hidden flex items-center justify-center py-4 relative bg-muted/30">
                      <div className="absolute inset-x-0 mx-8 top-1/2 h-px bg-gradient-to-r from-transparent via-border to-transparent -translate-y-1/2"></div>
                      <div className="relative bg-background px-4 py-1.5 rounded-full shadow-md ring-1 ring-border flex items-center gap-3">
                         <div className={`text-sm font-black ${match.match_tier === 'HIGH_CONFIDENCE' ? 'text-emerald-600 dark:text-emerald-300' : match.match_tier === 'STRONG' ? 'text-blue-600 dark:text-blue-300' : 'text-amber-600 dark:text-amber-300'}`}>
                          {Math.round(match.confidence)}% Match
                        </div>
                        <ArrowRight className="h-5 w-5 text-primary" />
                      </div>
                    </div>

                    {/* Found Item Side */}
                    <div className="flex-1 p-8 relative z-10 bg-gradient-to-br from-muted/10 to-muted/30 border-t xl:border-t-0 xl:border-l border-border/50">
                      <div className="flex items-center justify-between mb-5">
                        <Badge variant="outline" className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 uppercase tracking-wider text-xs font-bold px-3 py-1">Found Item</Badge>
                        <Button
                          onClick={() => requestPickup(match)}
                          size="default"
                          className="shadow-md rounded-xl px-6 font-bold transition-all hover:scale-105 active:scale-95"
                          disabled={claimingId === match.id || match.found_items?.status === 'CLAIM_REQUESTED' || match.found_items?.status === 'RETURNED'}
                        >
                          {claimingId === match.id ? 'Requesting...' : match.found_items?.status === 'CLAIM_REQUESTED' ? 'Claim Requested' : match.found_items?.status === 'RETURNED' ? 'Returned' : 'Claim Item'}
                        </Button>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-6">
                        <div className="shrink-0 group">
                          <SignedImage storagePath={match.found_items?.image_url} alt="" className="h-32 w-32 rounded-2xl object-cover shadow-md ring-1 ring-border group-hover:scale-105 transition-transform duration-300" />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                          <h3 className="text-2xl font-bold truncate mb-2 text-foreground">{match.found_items?.title}</h3>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-4 leading-relaxed">{match.found_items?.description}</p>
                          {match.match_summary && (
                            <div className="mb-4 rounded-xl border border-primary/10 bg-primary/5 px-3 py-2 text-sm text-foreground/80">
                              {match.match_summary}
                            </div>
                          )}
                          {Array.isArray(match.match_reasons) && match.match_reasons.length > 0 && (
                            <div className="mb-4 flex flex-wrap gap-2">
                              {match.match_reasons.slice(0, 3).map((reason: string) => (
                                <span
                                  key={reason}
                                  className="rounded-full bg-muted px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                                >
                                  {reason}
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="flex flex-wrap gap-2 text-xs font-semibold">
                            {match.found_items?.category && <span className="bg-background border border-border px-3 py-1.5 rounded-lg text-muted-foreground shadow-sm">{match.found_items.category}</span>}
                            {match.found_items?.brand && <span className="bg-background border border-border px-3 py-1.5 rounded-lg text-muted-foreground shadow-sm">{match.found_items.brand}</span>}
                            {match.found_items?.location_found && (
                              <span className="flex items-center gap-1.5 text-muted-foreground bg-background border border-border px-3 py-1.5 rounded-lg shadow-sm"><MapPin className="h-4 w-4" />{match.found_items.location_found}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
