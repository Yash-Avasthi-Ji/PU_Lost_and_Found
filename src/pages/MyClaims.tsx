import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ClipboardCheck, Clock, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';

const statusConfig: Record<string, { icon: any; className: string }> = {
  PENDING: { icon: Clock, className: 'bg-warning/20 text-warning' },
  APPROVED: { icon: CheckCircle, className: 'bg-success/20 text-success' },
  REJECTED: { icon: XCircle, className: 'bg-destructive/20 text-destructive' },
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
      <div className="page-header">
        <h1 className="page-title">My Claims</h1>
        <p className="page-subtitle">Track the status of your pickup requests</p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Loading...</div>
      ) : claims.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <ClipboardCheck className="mb-3 h-10 w-10" />
          <p className="text-lg font-medium">No claims yet</p>
          <p className="text-sm">Request pickups from your matches page</p>
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map(claim => {
            const config = statusConfig[claim.status] || statusConfig.PENDING;
            const StatusIcon = config.icon;
            return (
              <Card key={claim.id} className="transition-shadow hover:shadow-md">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${config.className}`}>
                    <StatusIcon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">{claim.found_items?.title}</h3>
                    <p className="text-sm text-muted-foreground">{claim.found_items?.location_found}</p>
                  </div>
                  <Badge className={config.className}>{claim.status}</Badge>
                  <span className="text-xs text-muted-foreground">{format(new Date(claim.created_at), 'MMM d, yyyy')}</span>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
