import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { SignedImage } from '@/components/SignedImage';
import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Info, UserCheck, AlertTriangle, ShieldCheck, CheckCircle, Eye, Clock, Tag, XCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function ReviewClaims() {
  const { user } = useAuth();
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [returnDialog, setReturnDialog] = useState<any>(null);
  const [detailDialog, setDetailDialog] = useState<any>(null);
  const [returnForm, setReturnForm] = useState({
    student_name: '', student_email: '', student_id_card_number: '', notes: '',
  });

  const fetchClaims = async () => {
    const { data } = await supabase
      .from('claims')
      .select('*, found_items(*), lost_reports(*)')
      .order('created_at', { ascending: false });
    
    // Fetch profiles for each unique student_id
    const claimsData = data || [];
    const studentIds = [...new Set(claimsData.map((c: any) => c.student_id))];
    const profilesMap: Record<string, any> = {};
    if (studentIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', studentIds);
      (profiles || []).forEach((p: any) => { profilesMap[p.user_id] = p; });
    }
    setClaims(claimsData.map((c: any) => ({ ...c, profiles: profilesMap[c.student_id] || null })));
    setLoading(false);
  };

  useEffect(() => {
    fetchClaims();

    // Subscribe to all claim changes for real-time administrative oversight
    const channel = supabase
      .channel('admin:claims')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'claims',
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            toast.info('New item claim received', {
              description: 'A student has submitted a new claim for review.',
            });
          }
          fetchClaims();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleApprove = (claim: any) => {
    setReturnForm({
      student_name: (claim as any).profiles?.full_name || '',
      student_email: (claim as any).profiles?.email || '',
      student_id_card_number: '',
      notes: '',
    });
    setReturnDialog(claim);
  };

  const handleReject = async (claimId: string, foundItemId: string) => {
    try {
      const { error } = await supabase.rpc('reject_item_claim', { p_claim_id: claimId });
      if (error) throw error;

      toast.success('Claim rejected');
      fetchClaims();
    } catch (err: any) {
      toast.error(err.message || 'Failed to reject claim');
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !returnDialog) return;
    try {
      // Use the ACID compliant RPC for all-or-nothing transactional return
      const { error: rpcError } = await supabase.rpc('finalise_item_return', {
        p_claim_id: returnDialog.id,
        p_student_id_card_number: returnForm.student_id_card_number,
        p_notes: returnForm.notes || null,
      });

      if (rpcError) throw rpcError;

      toast.success('Item successfully returned and record finalized');
      setReturnDialog(null);
      fetchClaims();
    } catch (err: any) {
      console.error('Return Error:', err);
      toast.error(err.message || 'Failed to finalize return');
    }
  };

  const pendingCount = claims.filter(c => c.status === 'PENDING').length;

  return (
    <DashboardLayout>
      <Helmet>
        <title>Review Claims | PU Lost & Found</title>
      </Helmet>
      <div className="flex flex-col gap-8 pb-12 w-full max-w-6xl mx-auto">
        
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-600 to-orange-600 p-8 sm:p-10 text-white shadow-xl"
        >
          <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row justify-between md:items-center gap-6">
             <div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 drop-shadow-md">Review Claims</h1>
                <p className="text-amber-100 text-lg font-medium max-w-xl">
                  Verify ownership requests and securely hand off items back to their rightful owners.
                </p>
             </div>
             
             <div className="flex items-center gap-4 bg-black/20 p-4 rounded-2xl backdrop-blur-sm border border-white/10">
                <div className="flex flex-col">
                  <span className="text-amber-200 text-sm font-bold uppercase tracking-wider">Pending Action</span>
                  <span className="text-4xl font-black text-white">{pendingCount}</span>
                </div>
                <div className="h-12 w-12 bg-white/20 rounded-full flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-6 w-6" />
                </div>
             </div>
          </div>
        </motion.div>

        {loading ? (
          <div className="py-20 text-center text-muted-foreground animate-pulse flex flex-col items-center">
             <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4"></div>
             Loading claims database...
          </div>
        ) : claims.length === 0 ? (
          <motion.div 
             initial={{ opacity: 0 }} animate={{ opacity: 1 }}
             className="flex flex-col items-center justify-center py-24 text-muted-foreground border border-dashed rounded-3xl bg-muted/20"
          >
            <div className="h-20 w-20 bg-background rounded-full flex items-center justify-center mb-5 shadow-sm border">
               <CheckCircle className="h-10 w-10 text-emerald-500/50" />
            </div>
            <p className="text-2xl font-bold text-foreground">All caught up!</p>
            <p className="max-w-sm mt-2 text-center text-muted-foreground">There are currently no claims pending your review.</p>
          </motion.div>
        ) : (
          <div className="grid gap-4">
            <AnimatePresence>
              {claims.map((claim, idx) => (
                <motion.div
                  key={claim.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`group relative overflow-hidden rounded-2xl border backdrop-blur-md shadow-sm transition-all hover:shadow-md ${
                    claim.status === 'PENDING' ? 'bg-background hover:border-warning/50' : 'bg-muted/30 border-transparent opacity-80'
                  }`}
                >
                  <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${
                    claim.status === 'PENDING' ? 'bg-warning' : claim.status === 'APPROVED' ? 'bg-success' : 'bg-destructive'
                  }`} />
                  
                  <div className="p-5 flex flex-col md:flex-row md:items-center gap-5 sm:gap-6 ml-2">
                    {/* Visual Identifier */}
                    <div className="relative h-20 w-20 md:h-24 md:w-24 shrink-0 overflow-hidden rounded-xl border border-muted bg-muted flex items-center justify-center">
                       {claim.found_items?.image_url ? (
                          <SignedImage storagePath={claim.found_items.image_url} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-110" />
                       ) : (
                          <Tag className="h-8 w-8 text-muted-foreground/30" />
                       )}
                    </div>
                    
                    {/* Core Details */}
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <div className="flex items-start justify-between gap-4 mb-2">
                         <h3 className="font-bold text-lg leading-tight truncate">{claim.found_items?.title}</h3>
                         <Badge className={`shrink-0 ml-auto border shadow-sm ${
                           claim.status === 'PENDING' ? 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400' :
                           claim.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400' :
                           'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400'
                         }`}>
                           {claim.status}
                         </Badge>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                           <ShieldCheck className="h-4 w-4 text-primary/70" />
                           Claimed by: <span className="font-semibold text-foreground/90">{(claim as any).profiles?.full_name || 'Unknown User'}</span>
                        </span>
                        <span className="flex items-center gap-1.5 opacity-80">
                           <Clock className="h-4 w-4" />
                           {format(new Date(claim.created_at), 'MMM d, yyyy h:mm a')}
                        </span>
                      </div>
                    </div>
                    
                    {/* Actions */}
                    <div className="flex flex-row md:flex-col shrink-0 gap-2 w-full md:w-[160px] mt-2 md:mt-0">
                      <Button size="sm" variant="outline" onClick={() => setDetailDialog(claim)} className="flex-1 md:w-full gap-2 rounded-xl h-10 border-2">
                        <Eye className="h-4 w-4" /> View Details
                      </Button>
                      
                      {claim.status === 'PENDING' && (
                        <div className="flex flex-row md:flex-col gap-2 w-full">
                          <Button size="sm" onClick={() => handleApprove(claim)} className="flex-1 md:w-full gap-2 rounded-xl h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                            <CheckCircle className="h-4 w-4" /> Return Item
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => handleReject(claim.id, claim.found_item_id)} className="flex-none px-4 md:w-full gap-2 rounded-xl h-10 text-destructive hover:bg-destructive/10 hover:text-destructive font-semibold">
                            <XCircle className="h-4 w-4" /> Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Claim Detail Dialog */}
        <Dialog open={!!detailDialog} onOpenChange={(o) => (!o && setDetailDialog(null))}>
          <DialogContent className="max-w-2xl p-0 overflow-hidden border-0 rounded-3xl shadow-2xl bg-background/95 backdrop-blur-xl">
            <DialogHeader className="sr-only">
              <DialogTitle>{detailDialog?.found_items?.title || "Claim Details"}</DialogTitle>
              <DialogDescription>
                {detailDialog?.found_items?.description || "View comparison between found item and claim proof."}
              </DialogDescription>
            </DialogHeader>
            {detailDialog && (
              <div className="flex flex-col">
                <div className="w-full h-48 bg-muted relative">
                  {detailDialog.found_items?.image_url ? (
                    <SignedImage storagePath={detailDialog.found_items?.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-muted">
                        <Tag className="h-16 w-16 text-muted-foreground/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
                  
                  <div className="absolute bottom-6 left-6 right-6">
                    <Badge className={`mb-2 border font-bold px-3 py-1 ${
                       detailDialog.status === 'PENDING' ? 'bg-warning text-warning-foreground border-warning-foreground/20' :
                       detailDialog.status === 'APPROVED' ? 'bg-success text-success-foreground border-success-foreground/20' :
                       'bg-destructive text-destructive-foreground border-destructive-foreground/20'
                     }`}>
                       STATUS: {detailDialog.status}
                    </Badge>
                    <h2 className="text-3xl font-black text-white drop-shadow-md">{detailDialog.found_items?.title}</h2>
                  </div>
                </div>
                
                <div className="p-6 md:p-8 flex flex-col gap-8 max-h-[70vh] overflow-y-auto">
                  
                  {/* Student Identity Section */}
                  <div className="bg-muted/40 p-5 rounded-2xl border border-border/50">
                    <h3 className="font-bold flex items-center gap-2 text-primary border-b border-border/50 pb-2 mb-4">
                      <ShieldCheck className="h-5 w-5" /> Claimant Identity
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Full Name</span><span className="font-bold text-base">{(detailDialog as any).profiles?.full_name}</span></div>
                      <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Email Address</span><span className="font-medium">{(detailDialog as any).profiles?.email}</span></div>
                    </div>
                  </div>

                  {/* Comparison Section */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                       <h3 className="font-black text-xl uppercase tracking-tighter flex items-center gap-2">
                         <Search className="h-6 w-6 text-primary" /> Verification Comparison
                       </h3>
                       {detailDialog.lost_reports && (
                         <Badge className="bg-primary/10 text-primary border-primary/20 animate-pulse font-bold">
                           Associated Report Found
                         </Badge>
                       )}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Found Item Details */}
                      <div className="flex flex-col gap-4 p-5 rounded-2xl bg-amber-500/5 border border-amber-500/20 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-2 opacity-10"><Info className="h-12 w-12" /></div>
                        <h4 className="font-black text-amber-600 border-b border-amber-500/20 pb-2 flex items-center gap-2">
                           <Tag className="h-4 w-4" /> FOUND ITEM
                        </h4>
                        
                        <div className="space-y-3">
                           <div className="aspect-video rounded-xl overflow-hidden border bg-muted">
                              {detailDialog.found_items?.image_url ? (
                                <SignedImage storagePath={detailDialog.found_items.image_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center"><Tag className="text-muted-foreground/30 h-8 w-8" /></div>
                              )}
                           </div>
                           <div className="grid grid-cols-2 gap-3 text-xs">
                              <div className="flex flex-col"><span className="text-muted-foreground uppercase font-bold">Title</span><span className="font-medium truncate">{detailDialog.found_items?.title}</span></div>
                              <div className="flex flex-col"><span className="text-muted-foreground uppercase font-bold">Category</span><span className="font-medium">{detailDialog.found_items?.category}</span></div>
                              <div className="flex flex-col"><span className="text-muted-foreground uppercase font-bold">Location</span><span className="font-medium">{detailDialog.found_items?.location_found}</span></div>
                              <div className="flex flex-col"><span className="text-muted-foreground uppercase font-bold">Color/Brand</span><span className="font-medium">{detailDialog.found_items?.color || 'N/A'} / {detailDialog.found_items?.brand || 'N/A'}</span></div>
                           </div>
                           <div className="p-3 bg-white/50 rounded-lg text-xs leading-relaxed border italic">
                              "{detailDialog.found_items?.description}"
                           </div>
                        </div>
                      </div>

                      {/* Lost Report Details (If any) */}
                      <div className={`flex flex-col gap-4 p-5 rounded-2xl border shadow-sm relative overflow-hidden ${
                        detailDialog.lost_reports ? 'bg-violet-500/5 border-violet-500/20' : 'bg-muted/20 border-border border-dashed'
                      }`}>
                        <div className="absolute top-0 right-0 p-2 opacity-10"><AlertTriangle className="h-12 w-12" /></div>
                        <h4 className={`font-black border-b pb-2 flex items-center gap-2 ${
                          detailDialog.lost_reports ? 'text-violet-600 border-violet-500/20' : 'text-muted-foreground border-border'
                        }`}>
                           <Search className="h-4 w-4" /> STUDENT'S LOST REPORT
                        </h4>

                        {detailDialog.lost_reports ? (
                          <div className="space-y-3">
                            <div className="aspect-video rounded-xl overflow-hidden border bg-muted">
                                {detailDialog.lost_reports.image_url ? (
                                  <SignedImage storagePath={detailDialog.lost_reports.image_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center"><Search className="text-muted-foreground/30 h-8 w-8" /></div>
                                )}
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                                <div className="flex flex-col"><span className="text-muted-foreground uppercase font-bold">Title</span><span className="font-medium truncate">{detailDialog.lost_reports.title}</span></div>
                                <div className="flex flex-col"><span className="text-muted-foreground uppercase font-bold">Category</span><span className="font-medium">{detailDialog.lost_reports.category}</span></div>
                                <div className="flex flex-col"><span className="text-muted-foreground uppercase font-bold">Last Seen</span><span className="font-medium">{detailDialog.lost_reports.last_seen_location}</span></div>
                                <div className="flex flex-col"><span className="text-muted-foreground uppercase font-bold">Color/Brand</span><span className="font-medium">{detailDialog.lost_reports.color || 'N/A'} / {detailDialog.lost_reports.brand || 'N/A'}</span></div>
                            </div>
                            <div className="p-3 bg-white/50 rounded-lg text-xs leading-relaxed border italic">
                                "{detailDialog.lost_reports.description}"
                            </div>
                          </div>
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center text-center opacity-60 py-10">
                            <AlertTriangle className="h-8 w-8 mb-2 text-muted-foreground/50" />
                            <p className="text-sm font-bold">No linked report</p>
                            <p className="text-[10px] max-w-[150px]">Student claimed this item directly from the marketplace.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Proof Section */}
                  <div className="bg-primary p-5 rounded-2xl border shadow-lg shadow-primary/20 relative overflow-hidden group">
                     <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
                     <span className="text-white font-black text-sm uppercase flex items-center gap-2 mb-3 tracking-widest">
                       <UserCheck className="h-4 w-4" /> CLAIMANT'S STATEMENT / PROOF
                     </span>
                     <div className="bg-white/95 p-5 rounded-xl border-l-4 border-amber-500 shadow-inner">
                        <p className="text-sm font-bold text-slate-800 leading-relaxed italic">
                          "{detailDialog.proof || 'No specific statement provided. Verifier should ask for more details if necessary.'}"
                        </p>
                     </div>
                  </div>
                  
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button variant="ghost" onClick={() => setDetailDialog(null)} className="rounded-xl font-bold px-8">Close Comparison</Button>
                    {detailDialog.status === 'PENDING' && (
                      <Button onClick={() => { setDetailDialog(null); handleApprove(detailDialog); }} className="rounded-xl font-bold px-8 bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-600/20">
                        Proceed to Return
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Return Record Dialog */}
        <Dialog open={!!returnDialog} onOpenChange={(o) => (!o && setReturnDialog(null))}>
          <DialogContent className="sm:max-w-md p-0 overflow-hidden border-0 rounded-3xl shadow-2xl">
               <DialogTitle className="sr-only">Record Item Return</DialogTitle>
               <DialogDescription className="sr-only">
                  Verify the physical student ID card against these details before handing over the item.
               </DialogDescription>
               <div className="bg-emerald-600 p-6 text-white text-center pb-8">
                  <div className="mx-auto bg-white/20 h-16 w-16 flex items-center justify-center rounded-full mb-4 shadow-inner">
                     <CheckCircle className="h-8 w-8 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight">Record Item Return</h2>
                  <p className="text-emerald-100 mt-2 text-sm font-medium">
                     Verify the physical student ID card against these details before handing over the item.
                  </p>
               </div>
            
            <form onSubmit={handleReturnSubmit} className="p-6 pt-2 space-y-5 -mt-4 bg-background rounded-t-3xl relative z-10">
              <div className="space-y-2">
                <Label className="font-semibold">Student Name *</Label>
                <Input value={returnForm.student_name} onChange={e => setReturnForm(p => ({ ...p, student_name: e.target.value }))} required className="rounded-xl h-12 bg-muted/50 border-transparent focus:bg-background transition-colors" />
              </div>
              <div className="space-y-2">
                <Label className="font-semibold">Student Email *</Label>
                <Input type="email" value={returnForm.student_email} onChange={e => setReturnForm(p => ({ ...p, student_email: e.target.value }))} required className="rounded-xl h-12 bg-muted/50 border-transparent focus:bg-background transition-colors" />
              </div>
              <div className="space-y-2">
                <Label className="font-bold text-primary flex justify-between items-center">
                   Student ID Card Number *
                   <Badge variant="outline" className="text-[10px] text-primary border-primary/30 uppercase">Required for Handoff</Badge>
                </Label>
                <Input value={returnForm.student_id_card_number} onChange={e => setReturnForm(p => ({ ...p, student_id_card_number: e.target.value }))} required className="rounded-xl h-12 bg-primary/5 border-primary/20 focus:border-primary/50 focus:bg-background transition-colors shadow-inner" placeholder="e.g. 210xxxx" />
              </div>
              <div className="space-y-2">
                <Label className="font-semibold">Additional Notes</Label>
                <Textarea value={returnForm.notes} onChange={e => setReturnForm(p => ({ ...p, notes: e.target.value }))} placeholder="Any condition notes upon return..." className="rounded-xl bg-muted/50 border-transparent focus:bg-background resize-none transition-colors" />
              </div>
              <div className="pt-2">
                 <Button type="submit" className="w-full h-14 rounded-xl font-bold text-lg bg-emerald-600 hover:bg-emerald-700 shadow-lg transition-transform active:scale-95 shadow-emerald-600/20">
                    Confirm identity & Return Item
                 </Button>
                 <Button type="button" variant="ghost" onClick={() => setReturnDialog(null)} className="w-full h-12 rounded-xl font-semibold mt-2 text-muted-foreground">
                    Cancel
                 </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

      </div>
    </DashboardLayout>
  );
}
