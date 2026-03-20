import { useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ITEM_CATEGORIES, CAMPUS_LOCATIONS } from '@/lib/types';
import { uploadItemImage } from '@/lib/uploadImage';
import { Plus, Calendar, MapPin, ImagePlus, X, Tag, Search, Eye } from 'lucide-react';
import { SignedImage } from '@/components/SignedImage';

import { toast } from 'sonner';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

export default function MyReports() {
  const { user } = useAuth();
  const [reports, setReports] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [form, setForm] = useState({
    title: '', description: '', category: '', color: '', brand: '',
    last_seen_location: '', date_lost: new Date().toISOString().split('T')[0],
  });
  const [customCategory, setCustomCategory] = useState('');
  const [customLocation, setCustomLocation] = useState('');

  const refreshMatchesForReport = useCallback(async (reportId: string) => {
    const { error } = await supabase.rpc('refresh_my_matches', {
      p_lost_report_id: reportId,
    });

    if (error) {
      console.error('Failed to refresh matches for report', error);
      toast.warning('Report saved, but match refresh is still pending.');
    }
  }, []);

  const fetchReports = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    const { data } = await supabase.from('lost_reports').select('*').eq('student_id', user.id).order('created_at', { ascending: false });
    setReports(data || []);
    setFetching(false);
  }, [user]);

  useEffect(() => {
    void fetchReports();
  }, [fetchReports]);

  useEffect(() => () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
  }, [imagePreview]);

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

      const finalCategory = form.category === 'Other' ? customCategory : form.category;
      const finalLocation = form.last_seen_location === 'Other' ? customLocation : form.last_seen_location;

      if (!finalCategory || !finalLocation) {
        toast.error('Please specify the category and location.');
        setLoading(false);
        return;
      }

      const { data: insertedReport, error } = await supabase
        .from('lost_reports')
        .insert({
          ...form,
          category: finalCategory,
          last_seen_location: finalLocation,
          image_url,
          student_id: user.id,
        })
        .select('id')
        .single();

      if (error) throw error;

      if (insertedReport?.id) {
        await refreshMatchesForReport(insertedReport.id);
      }

      toast.success('Report submitted successfully!');
      setOpen(false);
      setForm({ title: '', description: '', category: '', color: '', brand: '', last_seen_location: '', date_lost: new Date().toISOString().split('T')[0] });
      setCustomCategory('');
      setCustomLocation('');
      setImageFile(null);
      setImagePreview(null);
      await fetchReports();

    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  return (
    <DashboardLayout>
      <Helmet>
        <title>My Lost Reports | PU Lost & Found</title>
      </Helmet>
      <div className="flex flex-col gap-8 pb-12 w-full max-w-7xl mx-auto">
        
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-700 p-8 sm:p-10 text-white shadow-xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 drop-shadow-md">My Lost Reports</h1>
              <p className="text-blue-100 text-lg font-medium max-w-xl">
                Track items you've lost. We automatically match these against found items and notify you.
              </p>
            </div>
            
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="gap-2 shrink-0 bg-white text-blue-700 hover:bg-blue-50 shadow-lg font-bold rounded-2xl h-14 px-6 transition-transform active:scale-95">
                  <Plus className="h-5 w-5" />
                  Report New Item
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-xl p-0 overflow-hidden border-0 rounded-3xl shadow-2xl bg-background/95 backdrop-blur-xl">
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white pb-8">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-bold tracking-tight text-white drop-shadow-sm">Report a Lost Item</DialogTitle>
                    <DialogDescription className="sr-only">
                      Fill out the form below to report an item you've lost on campus.
                    </DialogDescription>
                  </DialogHeader>
                  <p className="text-blue-100 text-sm mt-1">Provide as many details as possible for better matching.</p>
                </div>
                
                <form onSubmit={handleSubmit} className="p-6 pt-2 space-y-6 -mt-4 bg-background rounded-t-3xl relative z-10">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="font-semibold text-foreground/80">Title *</Label>
                      <Input value={form.title} onChange={e => update('title', e.target.value)} placeholder="E.g. Blue Nike Backpack" required className="rounded-xl bg-muted/50 border-transparent focus:bg-background h-11 transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-semibold text-foreground/80">Category</Label>
                      <Select value={form.category} onValueChange={v => update('category', v)}>
                        <SelectTrigger className="rounded-xl bg-muted/50 border-transparent focus:bg-background h-11"><SelectValue placeholder="Select category" /></SelectTrigger>
                        <SelectContent className="rounded-xl">{ITEM_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                      </Select>
                      {form.category === 'Other' && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-2">
                          <Input 
                            placeholder="Specify custom category" 
                            value={customCategory} 
                            onChange={e => setCustomCategory(e.target.value)}
                            className="rounded-xl h-10 border-primary/30"
                          />
                        </motion.div>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="font-semibold text-foreground/80">Description *</Label>
                    <Textarea value={form.description} onChange={e => update('description', e.target.value)} placeholder="Describe identifying features, contents, damage, etc..." required className="rounded-xl bg-muted/50 border-transparent focus:bg-background min-h-[100px] resize-none transition-colors" />
                  </div>
                  
                  <div className="grid gap-5 sm:grid-cols-3">
                    <div className="space-y-2">
                      <Label className="font-semibold text-foreground/80">Color</Label>
                      <Input value={form.color} onChange={e => update('color', e.target.value)} placeholder="Blue" className="rounded-xl bg-muted/50 border-transparent focus:bg-background h-11 transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-semibold text-foreground/80">Brand</Label>
                      <Input value={form.brand} onChange={e => update('brand', e.target.value)} placeholder="Nike, Apple..." className="rounded-xl bg-muted/50 border-transparent focus:bg-background h-11 transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-semibold text-foreground/80">Date Lost</Label>
                      <Input type="date" value={form.date_lost} onChange={e => update('date_lost', e.target.value)} className="rounded-xl bg-muted/50 border-transparent focus:bg-background h-11 transition-colors block" />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                        <Label className="font-semibold text-foreground/80">Last Seen Location</Label>
                        <Select value={form.last_seen_location} onValueChange={v => update('last_seen_location', v)}>
                          <SelectTrigger className="rounded-xl bg-muted/50 border-transparent focus:bg-background h-11"><SelectValue placeholder="Select location" /></SelectTrigger>
                          <SelectContent className="rounded-xl">{CAMPUS_LOCATIONS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                        </Select>
                        {form.last_seen_location === 'Other' && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-2">
                            <Input 
                              placeholder="Specify custom location" 
                              value={customLocation} 
                              onChange={e => setCustomLocation(e.target.value)}
                              className="rounded-xl h-10 border-primary/30"
                            />
                          </motion.div>
                        )}
                    </div>
                    <div className="space-y-3">
                      <Label className="font-semibold text-foreground/80">Reference Photo</Label>
                      <div className="flex items-center gap-4">
                        {imagePreview ? (
                          <div className="relative group">
                            <div className="h-16 w-16 rounded-xl overflow-hidden border-2 border-primary/20 bg-muted/50">
                               <img src={imagePreview} alt="Preview" className="h-full w-full object-cover transition-transform group-hover:scale-110" />
                            </div>
                            <button type="button" onClick={removeImage} className="absolute -right-2 -top-2 rounded-full bg-destructive p-1.5 text-destructive-foreground shadow-md transition-transform hover:scale-110">
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <label className="flex h-16 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/20 hover:bg-muted/50 hover:border-primary/50 transition-all text-muted-foreground">
                            <ImagePlus className="h-5 w-5" />
                            <span className="text-sm font-medium">Upload Image</span>
                            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <Button type="submit" className="w-full rounded-2xl h-12 text-base font-bold shadow-lg shadow-primary/20 transition-all hover:shadow-primary/30" disabled={loading}>
                    {loading ? 'Submitting Report...' : 'Submit Report'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </motion.div>

        {fetching ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-muted-foreground animate-pulse font-medium">Synchronizing reports...</p>
          </div>
        ) : reports.length === 0 ? (

          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            className="flex flex-col items-center justify-center py-20 px-4 text-center bg-muted/30 border border-dashed border-muted-foreground/30 rounded-3xl"
          >
            <div className="h-20 w-20 bg-muted rounded-full flex items-center justify-center mb-4 border-8 border-background shadow-inner">
               <Search className="h-8 w-8 text-muted-foreground/60" />
            </div>
            <h3 className="text-2xl font-bold text-foreground">No reports found</h3>
            <p className="text-muted-foreground mt-2 max-w-sm mb-6">You haven't reported any lost items yet. When you do, they will appear here.</p>
            <Button onClick={() => setOpen(true)} className="rounded-full px-8 shadow-sm">Report Lost Item</Button>
          </motion.div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence>
              {reports.map((r, i) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="group flex flex-col overflow-hidden rounded-3xl border bg-background/60 backdrop-blur-md shadow-sm transition-all hover:shadow-xl hover:-translate-y-1 hover:border-primary/20"
                >
                  <div className="relative h-48 w-full bg-muted/30 overflow-hidden">
                     {r.image_url ? (
                        <SignedImage
                          storagePath={r.image_url}
                          alt={r.title}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                     ) : (
                        <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50 border-b">
                           <Tag className="h-10 w-10 text-muted-foreground/30" />
                        </div>
                     )}
                     <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0 opacity-60" />
                                          <div className="absolute top-3 right-3 flex gap-2">
                        <Button 
                          size="icon" 
                          variant="secondary" 
                          className="h-8 w-8 rounded-full bg-white/90 text-slate-800 hover:bg-white border-0 shadow-sm backdrop-blur-md"
                          onClick={() => setSelectedReport(r)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="absolute top-3 left-3">
                         <Badge className="bg-white/90 text-slate-800 hover:bg-white border-0 shadow-sm backdrop-blur-md font-bold px-3">
                            {r.status || 'SEARCHING'}
                         </Badge>
                      </div>
                  </div>
                  
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-bold tracking-tight mb-2 line-clamp-1 group-hover:text-primary transition-colors">{r.title}</h3>
                    <p className="mb-4 text-sm text-muted-foreground line-clamp-2 leading-relaxed flex-1">{r.description}</p>
                    
                    <div className="space-y-3 pt-4 border-t border-border/50">
                       <div className="grid grid-cols-2 gap-2 text-xs font-medium text-muted-foreground/80">
                         {r.last_seen_location && (
                           <span className="flex items-center gap-1.5 bg-muted/50 p-1.5 rounded-lg">
                             <MapPin className="h-3.5 w-3.5 text-primary/70 shrink-0" />
                             <span className="truncate">{r.last_seen_location}</span>
                           </span>
                         )}
                         <span className="flex items-center gap-1.5 bg-muted/50 p-1.5 rounded-lg">
                           <Calendar className="h-3.5 w-3.5 text-primary/70 shrink-0" />
                           <span className="truncate">{format(new Date(r.date_lost), 'MMM d, yy')}</span>
                         </span>
                       </div>
                       
                       {(r.category || r.color || r.brand) && (
                         <div className="flex flex-wrap gap-1.5 pt-1">
                           {r.category && <Badge variant="secondary" className="bg-primary/5 text-primary hover:bg-primary/10 border-0">{r.category}</Badge>}
                           {r.brand && <Badge variant="secondary" className="bg-secondary/50 border-0">{r.brand}</Badge>}
                           {r.color && <Badge variant="secondary" className="bg-secondary/50 border-0">{r.color}</Badge>}
                         </div>
                       )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Report Detail Dialog */}
        <Dialog open={!!selectedReport} onOpenChange={(o) => (!o && setSelectedReport(null))}>
          <DialogContent className="max-w-2xl p-0 overflow-hidden border-0 rounded-3xl shadow-2xl bg-background/95 backdrop-blur-xl">
            <DialogTitle className="sr-only">
              {selectedReport?.title ? `Lost report details for ${selectedReport.title}` : 'Lost report details'}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Detailed view of the lost item report including description and status.
            </DialogDescription>
            {selectedReport && (
              <div className="flex flex-col">
                <div className="w-full h-64 bg-muted relative">
                  {selectedReport.image_url ? (
                    <SignedImage storagePath={selectedReport.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
                        <Tag className="h-16 w-16 text-muted-foreground/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                  
                  <div className="absolute bottom-6 left-6 right-6">
                    <Badge className="mb-2 bg-white/20 text-white border-white/30 backdrop-blur-md font-bold px-3 py-1 uppercase tracking-wider text-xs">
                       Report Status: {selectedReport.status || 'SEARCHING'}
                    </Badge>
                    <h2 className="text-3xl font-black text-white drop-shadow-md">{selectedReport.title}</h2>
                  </div>
                </div>
                
                <div className="p-8 flex flex-col gap-6 max-h-[60vh] overflow-y-auto">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4 bg-muted/40 p-5 rounded-2xl border border-border/50">
                      <h3 className="font-bold flex items-center gap-2 text-primary border-b border-border/50 pb-2">
                        <Search className="h-5 w-5" /> Report Metadata
                      </h3>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Category</span><span className="font-medium">{selectedReport.category}</span></div>
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Last Seen</span><span className="font-medium flex items-center gap-1"><MapPin className="h-3.5 w-3.5"/>{selectedReport.last_seen_location}</span></div>
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Color</span><Badge variant="outline" className="mt-1 w-fit">{selectedReport.color || 'N/A'}</Badge></div>
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Brand</span><Badge variant="outline" className="mt-1 w-fit">{selectedReport.brand || 'N/A'}</Badge></div>
                      </div>
                    </div>
                    
                    <div className="space-y-4 bg-muted/40 p-5 rounded-2xl border border-border/50">
                      <h3 className="font-bold flex items-center gap-2 text-primary border-b border-border/50 pb-2">
                        <Calendar className="h-5 w-5" /> Timeline
                      </h3>
                      <div className="grid gap-3 text-sm">
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Date Lost</span><span className="font-medium text-base">{format(new Date(selectedReport.date_lost), 'MMMM do, yyyy')}</span></div>
                        <div className="flex flex-col"><span className="text-muted-foreground text-xs uppercase font-semibold">Report Created</span><span className="font-medium">{format(new Date(selectedReport.created_at), 'MMM d, yyyy h:mm a')}</span></div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-sm font-bold uppercase text-muted-foreground tracking-widest">Full Description</Label>
                    <div className="bg-muted/30 p-5 rounded-2xl border border-border/50 text-foreground/80 leading-relaxed whitespace-pre-wrap">
                      {selectedReport.description}
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <Button variant="ghost" onClick={() => setSelectedReport(null)} className="rounded-xl font-bold px-8">Close Details</Button>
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
