import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { SignedImage } from '@/components/SignedImage';
import { useAuth } from '@/hooks/useAuth';
import { CheckCircle, XCircle, Clock, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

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
      .select('*, found_items(title, description, location_found, image_url, category, color, brand, date_found)')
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

  useEffect(() => { fetchClaims(); }, []);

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
    const { error } = await supabase.from('claims').update({ status: 'REJECTED' as any }).eq('id', claimId);
    if (error) { toast.error(error.message); return; }

    // Reset item status back to STORED
    await supabase.from('found_items').update({ status: 'STORED' as any }).eq('id', foundItemId);

    toast.success('Claim rejected');
    fetchClaims();
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !returnDialog) return;
    try {
      // Create return record
      const { error: returnError } = await supabase.from('return_records').insert({
        found_item_id: returnDialog.found_item_id,
        student_id: returnDialog.student_id,
        staff_verifier: user.id,
        ...returnForm,
      });
      if (returnError) throw returnError;

      // Update claim status
      await supabase.from('claims').update({ status: 'APPROVED' as any }).eq('id', returnDialog.id);
      // Update item status to RETURNED
      await supabase.from('found_items').update({ status: 'RETURNED' as any }).eq('id', returnDialog.found_item_id);

      // Audit log
      await supabase.from('audit_logs').insert({
        action: 'ITEM_RETURNED',
        entity_type: 'found_items',
        entity_id: returnDialog.found_item_id,
        performed_by: user.id,
        details: { claim_id: returnDialog.id, student_id: returnDialog.student_id, student_name: returnForm.student_name, student_id_card: returnForm.student_id_card_number } as any,
      });

      // Notify the student
      await supabase.from('notifications').insert({
        user_id: returnDialog.student_id,
        title: 'Claim Approved!',
        message: `Your claim for "${returnDialog.found_items?.title}" has been approved and the item has been returned.`,
        link: '/my-claims',
      });

      toast.success('Item return recorded successfully!');
      setReturnDialog(null);
      fetchClaims();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardLayout>
      <div className="page-header">
        <h1 className="page-title">Review Claims</h1>
        <p className="page-subtitle">Verify ownership and process returns</p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Loading...</div>
      ) : claims.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Clock className="mb-3 h-10 w-10" />
          <p className="text-lg font-medium">No claims to review</p>
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map(claim => (
            <Card key={claim.id} className="transition-shadow hover:shadow-md">
              <CardContent className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <SignedImage storagePath={claim.found_items?.image_url} alt="" className="h-16 w-16 rounded-lg object-cover flex-shrink-0" />
                  <div className="flex-1">
                    <h3 className="font-semibold">{claim.found_items?.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      Claimed by: {(claim as any).profiles?.full_name || 'Unknown'} • {format(new Date(claim.created_at), 'MMM d, yyyy')}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Location: {claim.found_items?.location_found} • Category: {claim.found_items?.category}
                    </p>
                  </div>
                  <Badge className={claim.status === 'PENDING' ? 'bg-warning/20 text-warning' : claim.status === 'APPROVED' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'}>
                    {claim.status}
                  </Badge>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setDetailDialog(claim)} className="gap-1">
                      <Eye className="h-4 w-4" /> View
                    </Button>
                    {claim.status === 'PENDING' && (
                      <>
                        <Button size="sm" onClick={() => handleApprove(claim)} className="gap-1">
                          <CheckCircle className="h-4 w-4" /> Approve & Return
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleReject(claim.id, claim.found_item_id)} className="gap-1 text-destructive">
                          <XCircle className="h-4 w-4" /> Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Claim Detail Dialog */}
      <Dialog open={!!detailDialog} onOpenChange={() => setDetailDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Claim Details</DialogTitle>
          </DialogHeader>
          {detailDialog && (
            <div className="space-y-4">
              <SignedImage storagePath={detailDialog.found_items?.image_url} alt="" className="w-full rounded-lg object-cover max-h-48" />
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="font-medium">Item:</span> {detailDialog.found_items?.title}</div>
                <div><span className="font-medium">Category:</span> {detailDialog.found_items?.category}</div>
                <div><span className="font-medium">Location:</span> {detailDialog.found_items?.location_found}</div>
                <div><span className="font-medium">Date Found:</span> {detailDialog.found_items?.date_found && format(new Date(detailDialog.found_items.date_found), 'MMM d, yyyy')}</div>
                {detailDialog.found_items?.color && <div><span className="font-medium">Color:</span> {detailDialog.found_items.color}</div>}
                {detailDialog.found_items?.brand && <div><span className="font-medium">Brand:</span> {detailDialog.found_items.brand}</div>}
                <div><span className="font-medium">Claimed by:</span> {(detailDialog as any).profiles?.full_name}</div>
                <div><span className="font-medium">Email:</span> {(detailDialog as any).profiles?.email}</div>
              </div>
              <div><span className="font-medium text-sm">Description:</span> <p className="text-sm text-muted-foreground">{detailDialog.found_items?.description}</p></div>
              {detailDialog.proof && <div><span className="font-medium text-sm">Proof:</span> <p className="text-sm text-muted-foreground">{detailDialog.proof}</p></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Return Record Dialog */}
      <Dialog open={!!returnDialog} onOpenChange={() => setReturnDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Item Return</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReturnSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Student Name *</Label>
              <Input value={returnForm.student_name} onChange={e => setReturnForm(p => ({ ...p, student_name: e.target.value }))} required />
            </div>
            <div className="space-y-2">
              <Label>Student Email *</Label>
              <Input type="email" value={returnForm.student_email} onChange={e => setReturnForm(p => ({ ...p, student_email: e.target.value }))} required />
            </div>
            <div className="space-y-2">
              <Label>Student ID Card Number *</Label>
              <Input value={returnForm.student_id_card_number} onChange={e => setReturnForm(p => ({ ...p, student_id_card_number: e.target.value }))} required />
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea value={returnForm.notes} onChange={e => setReturnForm(p => ({ ...p, notes: e.target.value }))} placeholder="Any additional notes..." />
            </div>
            <Button type="submit" className="w-full">Confirm Return</Button>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
