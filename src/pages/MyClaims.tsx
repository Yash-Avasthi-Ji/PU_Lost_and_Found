import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { SignedImage } from '@/components/SignedImage';
import { Label } from '@/components/ui/label';
import { Eye, Tag, Info, Clock, CheckCircle, XCircle, ClipboardCheck, MapPin, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';

const statusConfig: Record<string, { icon: any; className: string; bg: string }> = {
  PENDING: { icon: Clock, className: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800' },
  APPROVED: { icon: CheckCircle, className: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800' },
  REJECTED: { icon: XCircle, className: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-100 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800' },
};

export default function MyClaims() {
  const { user } = useAuth();
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClaim, setSelectedClaim] = useState<any | null>(null);

  useEffect(() => {
    if (!user) return;
    
    const fetchClaims = async () => {
      const { data } = await supabase
        .from('claims')
        .select('*, found_items(title, description, location_found, image_url, category, color, brand, date_found)')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false });
      setClaims(data || []);
      setLoading(false);
    };

    fetchClaims();

    // Subscribe to status updates for the student's own claims
    const channel = supabase
      .channel(`user:claims:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'claims',
          filter: `student_id=eq.${user.id}`,
        },
        () => {
          fetchClaims();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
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
                       <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border bg-muted shadow-inner relative group-hover:shadow-md transition-shadow">
                         {claim.found_items?.image_url ? (
                            <SignedImage storagePath={claim.found_items.image_url} alt="" className="h-full w-full object-cover" />
                         ) : (
                            <div className={`flex h-full w-full items-center justify-center ${config.bg}`}>
                              <StatusIcon className={`h-7 w-7 ${config.className}`} />
                            </div>
                         )}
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

                       <div className="flex items-center">
                          <Button 
                            variant="secondary" 
                            size="sm" 
                            className="rounded-xl font-bold gap-2 px-4 shadow-sm"
                            onClick={() => setSelectedClaim(claim)}
                          >
                            <Eye className="h-4 w-4" />
                            View Details
                          </Button>
                       </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Claim Detail Dialog */}
        <Dialog open={!!selectedClaim} onOpenChange={(o) => (!o && setSelectedClaim(null))}>
          <DialogContent className="max-w-2xl p-0 overflow-hidden border-0 rounded-3xl shadow-2xl bg-background/95 backdrop-blur-xl">
            <DialogTitle className="sr-only">
              {selectedClaim?.found_items?.title ? `Claim details for ${selectedClaim.found_items.title}` : 'Claim details'}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Detailed view of your claim for a found item, including item details and status.
            </DialogDescription>
            {selectedClaim && (
              <div className="flex flex-col">
                <div className="w-full h-64 bg-muted relative">
                  {selectedClaim.found_items?.image_url ? (
                    <SignedImage storagePath={selectedClaim.found_items.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
                        <Tag className="h-16 w-16 text-muted-foreground/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                  
                  <div className="absolute bottom-6 left-6 right-6">
                    <Badge className={`mb-2 border-0 backdrop-blur-md font-bold px-3 py-1 uppercase tracking-wider text-xs ${statusConfig[selectedClaim.status]?.bg} ${statusConfig[selectedClaim.status]?.className}`}>
                       Claim Status: {selectedClaim.status}
                    </Badge>
                    <h2 className="text-3xl font-black text-white drop-shadow-md">{selectedClaim.found_items?.title}</h2>
                  </div>
                </div>
                
                <div className="p-8 flex flex-col gap-6 max-h-[60vh] overflow-y-auto">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4 bg-muted/40 p-5 rounded-2xl border border-border/50">
                      <h3 className="font-bold flex items-center gap-2 text-primary border-b border-border/50 pb-2">
                        <Info className="h-5 w-5" /> Item Details
                      </h3>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Category</span><span className="font-medium">{selectedClaim.found_items?.category}</span></div>
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Location Found</span><span className="font-medium flex items-center gap-1"><MapPin className="h-3.5 w-3.5"/>{selectedClaim.found_items?.location_found}</span></div>
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Color</span><Badge variant="outline" className="mt-1 w-fit">{selectedClaim.found_items?.color || 'N/A'}</Badge></div>
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Brand</span><Badge variant="outline" className="mt-1 w-fit">{selectedClaim.found_items?.brand || 'N/A'}</Badge></div>
                      </div>
                    </div>
                    
                    <div className="space-y-4 bg-muted/40 p-5 rounded-2xl border border-border/50">
                      <h3 className="font-bold flex items-center gap-2 text-primary border-b border-border/50 pb-2">
                        <Calendar className="h-5 w-5" /> Timeline
                      </h3>
                      <div className="grid gap-3 text-sm">
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Date Found</span><span className="font-medium">{format(new Date(selectedClaim.found_items?.date_found), 'MMM d, yyyy')}</span></div>
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Claim Date</span><span className="font-medium text-base">{format(new Date(selectedClaim.created_at), 'MMMM do, yyyy')}</span></div>
                        {selectedClaim.status === 'APPROVED' && (
                          <div className="mt-2 p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-600 font-bold text-center animate-pulse">
                            Ready for Pickup!
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-sm font-bold uppercase text-muted-foreground tracking-widest">Found Description</Label>
                    <div className="bg-muted/30 p-5 rounded-2xl border border-border/50 text-foreground/80 leading-relaxed whitespace-pre-wrap">
                      {selectedClaim.found_items?.description}
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <Button variant="ghost" onClick={() => setSelectedClaim(null)} className="rounded-xl font-bold px-8">Close Preview</Button>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
