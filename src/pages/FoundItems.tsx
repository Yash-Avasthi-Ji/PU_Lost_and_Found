import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { SignedImage } from '@/components/SignedImage';
import { ITEM_CATEGORIES } from '@/lib/types';
import { Search, MapPin, Calendar, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

const statusColors: Record<string, string> = {
  STORED: 'bg-primary/10 text-primary',
  MATCHED: 'bg-secondary/20 text-secondary-foreground',
  CLAIM_REQUESTED: 'bg-warning/20 text-warning',
  VERIFIED: 'bg-success/20 text-success',
  RETURNED: 'bg-success/10 text-success',
  EXPIRED: 'bg-muted text-muted-foreground',
};

export default function FoundItems() {
  const { user, role } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);
      let query = supabase.from('found_items').select('*').order('created_at', { ascending: false });
      if (category !== 'all') query = query.eq('category', category);
      if (search) {
        // Sanitize PostgREST special chars to prevent filter injection
        const sanitized = search.replace(/[%_,()."]/g, '');
        if (sanitized) {
          query = query.or(`title.ilike.%${sanitized}%,description.ilike.%${sanitized}%`);
        }
      }
      const { data } = await query;
      setItems(data || []);
      setLoading(false);
    };
    fetchItems();
  }, [search, category]);

  const handleClaim = async (item: any) => {
    if (!user) return;
    setClaiming(true);
    try {
      const { error } = await supabase.rpc('student_claim_item', { p_item_id: item.id });
      if (error) throw error;

      toast.success('Claim submitted! Staff will review your request.');
      setSelectedItem(null);
      const { data } = await supabase.from('found_items').select('*').order('created_at', { ascending: false });
      setItems(data || []);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="page-header">
        <h1 className="page-title">Found Items</h1>
        <p className="page-subtitle">Browse items deposited in the Lost & Found room</p>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-10" placeholder="Search items..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {ITEM_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground">Loading...</div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Search className="mb-3 h-10 w-10" />
          <p className="text-lg font-medium">No items found</p>
          <p className="text-sm">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(item => (
            <Card key={item.id} className="overflow-hidden transition-shadow hover:shadow-md cursor-pointer" onClick={() => setSelectedItem(item)}>
              <SignedImage storagePath={item.image_url} alt={item.title} className="h-40 w-full object-cover" />
              <CardContent className="p-5">
                <div className="mb-3 flex items-start justify-between">
                  <h3 className="font-semibold">{item.title}</h3>
                  <Badge className={statusColors[item.status] || ''} variant="secondary">
                    {item.status}
                  </Badge>
                </div>
                <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{item.location_found}</span>
                  {item.date_found && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{format(new Date(item.date_found), 'MMM d, yyyy')}</span>}
                </div>
                {(item.color || item.brand || item.category) && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.category && <Badge variant="outline" className="text-xs">{item.category}</Badge>}
                    {item.color && <Badge variant="outline" className="text-xs">{item.color}</Badge>}
                    {item.brand && <Badge variant="outline" className="text-xs">{item.brand}</Badge>}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Item Detail Dialog */}
      <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedItem?.title}</DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-4">
              <SignedImage storagePath={selectedItem.image_url} alt={selectedItem.title} className="w-full rounded-lg object-cover max-h-64" />
              <p className="text-sm text-muted-foreground">{selectedItem.description}</p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="font-medium">Category:</span> {selectedItem.category}</div>
                <div><span className="font-medium">Status:</span> <Badge className={statusColors[selectedItem.status]} variant="secondary">{selectedItem.status}</Badge></div>
                {selectedItem.color && <div><span className="font-medium">Color:</span> {selectedItem.color}</div>}
                {selectedItem.brand && <div><span className="font-medium">Brand:</span> {selectedItem.brand}</div>}
                <div><span className="font-medium">Location:</span> {selectedItem.location_found}</div>
                {selectedItem.date_found && <div><span className="font-medium">Date Found:</span> {format(new Date(selectedItem.date_found), 'MMM d, yyyy')}</div>}
              </div>
              {role === 'student' && selectedItem.status === 'STORED' && (
                <Button onClick={() => handleClaim(selectedItem)} disabled={claiming} className="w-full">
                  {claiming ? 'Submitting...' : 'Request Pickup / Claim This Item'}
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
