import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GitCompare, ArrowRight, MapPin, Calendar } from 'lucide-react';
import { SignedImage } from '@/components/SignedImage';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function MyMatches() {
  const { user } = useAuth();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const fetchMatches = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('matches')
      .select('*, lost_reports!inner(*), found_items(*)')
      .eq('lost_reports.student_id', user.id)
      .order('confidence', { ascending: false });
    setMatches(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchMatches(); }, [user]);

  const requestPickup = async (match: any) => {
    if (!user) return;
    setClaimingId(match.id);
    try {
      // Use the server-side RPC for secure claim creation
      const { error } = await supabase.rpc('student_claim_item', { p_item_id: match.found_item_id });
      if (error) {
        if (error.message?.includes('already')) {
          toast.info('You already have a claim for this item.');
        } else {
          throw error;
        }
      } else {
        toast.success('Pickup requested! Staff will review your claim.');
      }
      fetchMatches();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="page-header">
        <h1 className="page-title">My Matches</h1>
        <p className="page-subtitle">Possible matches between your lost reports and found items</p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Loading...</div>
      ) : matches.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <GitCompare className="mb-3 h-10 w-10" />
          <p className="text-lg font-medium">No matches yet</p>
          <p className="text-sm">We'll notify you when we find potential matches</p>
        </div>
      ) : (
        <div className="space-y-4">
          {matches.map(match => (
            <Card key={match.id} className="transition-shadow hover:shadow-md">
              <CardContent className="p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  {/* Lost report side */}
                  <div className="flex-1 space-y-1">
                    <p className="text-xs font-medium text-muted-foreground uppercase">Your Report</p>
                    <h3 className="font-semibold">{match.lost_reports?.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-1">{match.lost_reports?.description}</p>
                    <div className="flex gap-2 text-xs text-muted-foreground">
                      {match.lost_reports?.last_seen_location && (
                        <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{match.lost_reports.last_seen_location}</span>
                      )}
                    </div>
                    <SignedImage storagePath={match.lost_reports?.image_url} alt="" className="mt-2 h-20 w-20 rounded object-cover" />
                  </div>

                  {/* Confidence */}
                  <div className="flex flex-col items-center gap-1 px-4">
                    <ArrowRight className="h-5 w-5 text-muted-foreground" />
                    <Badge variant="secondary" className={`whitespace-nowrap ${match.confidence >= 60 ? 'bg-success/20 text-success' : match.confidence >= 40 ? 'bg-warning/20 text-warning' : ''}`}>
                      {Math.round(match.confidence)}% match
                    </Badge>
                  </div>

                  {/* Found item side */}
                  <div className="flex-1 space-y-1">
                    <p className="text-xs font-medium text-muted-foreground uppercase">Found Item</p>
                    <h3 className="font-semibold">{match.found_items?.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-1">{match.found_items?.description}</p>
                    <div className="flex gap-2 text-xs text-muted-foreground">
                      {match.found_items?.location_found && (
                        <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{match.found_items.location_found}</span>
                      )}
                    </div>
                    <SignedImage storagePath={match.found_items?.image_url} alt="" className="mt-2 h-20 w-20 rounded object-cover" />
                  </div>

                  {/* Action */}
                  <Button
                    onClick={() => requestPickup(match)}
                    size="sm"
                    disabled={claimingId === match.id || match.found_items?.status === 'CLAIM_REQUESTED' || match.found_items?.status === 'RETURNED'}
                  >
                    {match.found_items?.status === 'CLAIM_REQUESTED' ? 'Claimed' : match.found_items?.status === 'RETURNED' ? 'Returned' : 'Request Pickup'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
