import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { SignedImage } from '@/components/SignedImage';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ITEM_CATEGORIES, CAMPUS_LOCATIONS } from '@/lib/types';
import { uploadItemImage } from '@/lib/uploadImage';
import { Plus, Calendar, MapPin, ImagePlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function MyReports() {
  const { user } = useAuth();
  const [reports, setReports] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '', description: '', category: 'Other', color: '',
    last_seen_location: '', date_lost: new Date().toISOString().split('T')[0],
  });

  const fetchReports = async () => {
    if (!user) return;
    const { data } = await supabase.from('lost_reports').select('*').eq('student_id', user.id).order('created_at', { ascending: false });
    setReports(data || []);
  };

  useEffect(() => { fetchReports(); }, [user]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      let image_url: string | null = null;
      if (imageFile) {
        image_url = await uploadItemImage(imageFile, user.id);
      }

      const { error } = await supabase.from('lost_reports').insert({ ...form, image_url, student_id: user.id });
      if (error) throw error;
      toast.success('Report submitted!');
      setOpen(false);
      setForm({ title: '', description: '', category: 'Other', color: '', last_seen_location: '', date_lost: new Date().toISOString().split('T')[0] });
      setImageFile(null);
      setImagePreview(null);
      fetchReports();

      // Trigger matching engine for the new report
      try {
        await supabase.functions.invoke('match-items', { body: {} });
      } catch { /* best-effort */ }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  return (
    <DashboardLayout>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">My Lost Reports</h1>
          <p className="page-subtitle">Items you've reported as lost</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Report Lost Item</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Report a Lost Item</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Title *</Label>
                  <Input value={form.title} onChange={e => update('title', e.target.value)} placeholder="My Blue Backpack" required />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={v => update('category', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{ITEM_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description *</Label>
                <Textarea value={form.description} onChange={e => update('description', e.target.value)} placeholder="Describe what you lost..." required />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Color</Label>
                  <Input value={form.color} onChange={e => update('color', e.target.value)} placeholder="Blue" />
                </div>
                <div className="space-y-2">
                  <Label>Last Seen Location</Label>
                  <Select value={form.last_seen_location} onValueChange={v => update('last_seen_location', v)}>
                    <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
                    <SelectContent>{CAMPUS_LOCATIONS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Date Lost</Label>
                <Input type="date" value={form.date_lost} onChange={e => update('date_lost', e.target.value)} />
              </div>
              {/* Image Upload */}
              <div className="space-y-2">
                <Label>Photo (optional)</Label>
                {imagePreview ? (
                  <div className="relative w-fit">
                    <img src={imagePreview} alt="Preview" className="h-24 w-24 rounded-lg object-cover border border-border" />
                    <button type="button" onClick={removeImage} className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-destructive-foreground">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border hover:border-primary/50 transition-colors">
                    <ImagePlus className="h-5 w-5 text-muted-foreground" />
                    <span className="mt-1 text-xs text-muted-foreground">Upload</span>
                    <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                  </label>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Submitting...' : 'Submit Report'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <p className="text-lg font-medium">No reports yet</p>
          <p className="text-sm">Click "Report Lost Item" to get started</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reports.map(r => (
            <Card key={r.id} className="overflow-hidden transition-shadow hover:shadow-md">
              <SignedImage storagePath={r.image_url} alt={r.title} className="h-40 w-full object-cover" />
              <CardContent className="p-5">
                <h3 className="mb-1 font-semibold">{r.title}</h3>
                <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">{r.description}</p>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {r.last_seen_location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{r.last_seen_location}</span>}
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{format(new Date(r.date_lost), 'MMM d, yyyy')}</span>
                </div>
                {(r.category || r.color) && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.category && <Badge variant="outline" className="text-xs">{r.category}</Badge>}
                    {r.color && <Badge variant="outline" className="text-xs">{r.color}</Badge>}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
