import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ITEM_CATEGORIES, CAMPUS_LOCATIONS } from '@/lib/types';
import { uploadItemImage } from '@/lib/uploadImage';
import { toast } from 'sonner';
import { ImagePlus, X, Box } from 'lucide-react';
import { motion } from 'framer-motion';

export default function RegisterItem() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '', description: '', category: '', color: '', brand: '',
    location_found: '', date_found: new Date().toISOString().split('T')[0],
  });
  const [customCategory, setCustomCategory] = useState('');
  const [customLocation, setCustomLocation] = useState('');

  const refreshMatchesForFoundItem = async (foundItemId: string) => {
    const { error } = await supabase.rpc('refresh_found_item_matches', {
      p_found_item_id: foundItemId,
    });

    if (error) {
      console.error('Failed to refresh matches for found item', error);
      toast.warning('Item registered, but match refresh is still pending.');
    }
  };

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
      const finalLocation = form.location_found === 'Other' ? customLocation : form.location_found;

      if (!finalCategory || !finalLocation) {
        toast.error('Please specify the category and location.');
        setLoading(false);
        return;
      }

      const { data: insertedItem, error } = await supabase
        .from('found_items')
        .insert({
          ...form,
          category: finalCategory,
          location_found: finalLocation,
          image_url,
          deposited_by: user.id,
          status: 'STORED' as any,
        })
        .select('id')
        .single();

      if (error) throw error;
      if (insertedItem?.id) {
        await refreshMatchesForFoundItem(insertedItem.id);
      }

      toast.success('Item registered successfully!');
      navigate('/found-items');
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
        <title>Register Found Item | PU Lost & Found</title>
      </Helmet>
      <div className="flex flex-col gap-8 pb-12 w-full max-w-4xl mx-auto">
        
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 p-8 sm:p-10 text-white shadow-xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="h-16 w-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/30 shadow-inner">
               <Box className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 drop-shadow-md">Register Found Item</h1>
              <p className="text-emerald-100 text-lg font-medium max-w-xl">
                Log a newly discovered item into the secure inventory. This will trigger auto-matching against student lost reports.
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ delay: 0.1 }}
           className="bg-background/80 backdrop-blur-xl border border-border/50 shadow-sm rounded-3xl overflow-hidden"
        >
           <form onSubmit={handleSubmit} className="p-6 sm:p-10 space-y-8">
             <div className="space-y-6">
                <div className="pb-4 border-b border-border/50">
                  <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-teal-600">Core Information</h3>
                </div>
                
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="title" className="font-semibold text-foreground/80">Title *</Label>
                    <Input id="title" value={form.title} onChange={e => update('title', e.target.value)} placeholder="e.g. Silver Dell Laptop" required className="rounded-xl bg-muted/30 border-transparent focus:bg-background h-12 transition-all shadow-inner" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category" className="font-semibold text-foreground/80">Category *</Label>
                    <Select value={form.category} onValueChange={v => update('category', v)}>
                      <SelectTrigger className="rounded-xl bg-muted/30 border-transparent focus:bg-background h-12 transition-all shadow-inner"><SelectValue placeholder="Select category" /></SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {ITEM_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {form.category === 'Other' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-2">
                        <Input 
                          placeholder="Specify custom category" 
                          value={customCategory} 
                          onChange={e => setCustomCategory(e.target.value)}
                          className="rounded-xl h-11 border-emerald-500/30 focus:border-emerald-500"
                        />
                      </motion.div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="font-semibold text-foreground/80">Description *</Label>
                  <Textarea id="description" value={form.description} onChange={e => update('description', e.target.value)} placeholder="Provide detailed identifiers such as wallpaper, unique stickers, internal contents..." required className="rounded-xl bg-muted/30 border-transparent focus:bg-background min-h-[120px] resize-none transition-all shadow-inner" />
                </div>
             </div>

             <div className="space-y-6 pt-2">
                <div className="pb-4 border-b border-border/50">
                  <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-teal-600">Attributes & Discovery</h3>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="color" className="font-semibold text-foreground/80">Color</Label>
                    <Input id="color" value={form.color} onChange={e => update('color', e.target.value)} placeholder="Silver" className="rounded-xl bg-muted/30 border-transparent focus:bg-background h-12 transition-all shadow-inner" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="brand" className="font-semibold text-foreground/80">Brand</Label>
                    <Input id="brand" value={form.brand} onChange={e => update('brand', e.target.value)} placeholder="Dell" className="rounded-xl bg-muted/30 border-transparent focus:bg-background h-12 transition-all shadow-inner" />
                  </div>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="location" className="font-semibold text-foreground/80">Location Found *</Label>
                    <Select value={form.location_found} onValueChange={v => update('location_found', v)}>
                      <SelectTrigger className="rounded-xl bg-muted/30 border-transparent focus:bg-background h-12 transition-all shadow-inner"><SelectValue placeholder="Select location" /></SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {CAMPUS_LOCATIONS.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {form.location_found === 'Other' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-2">
                        <Input 
                          placeholder="Specify custom location" 
                          value={customLocation} 
                          onChange={e => setCustomLocation(e.target.value)}
                          className="rounded-xl h-11 border-emerald-500/30 focus:border-emerald-500"
                        />
                      </motion.div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date" className="font-semibold text-foreground/80">Date Found *</Label>
                    <Input id="date" type="date" value={form.date_found} onChange={e => update('date_found', e.target.value)} required className="rounded-xl bg-muted/30 border-transparent focus:bg-background h-12 transition-all shadow-inner block" />
                  </div>
                </div>
             </div>

             <div className="space-y-6 pt-2">
                <div className="pb-4 border-b border-border/50">
                  <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-teal-600">Visual Evidence</h3>
                </div>
                
                {/* Image Upload */}
                <div className="space-y-3">
                  <Label className="font-semibold text-foreground/80">Photo (optional)</Label>
                  <p className="text-sm text-muted-foreground mb-4">A clear photo dramatically improves claim verification speed.</p>
                  
                  {imagePreview ? (
                    <div className="relative group w-fit">
                      <div className="h-48 w-48 rounded-2xl overflow-hidden border-4 border-emerald-500/20 shadow-md">
                        <img src={imagePreview} alt="Preview" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                      </div>
                      <button type="button" onClick={removeImage} className="absolute -right-3 -top-3 rounded-full bg-destructive p-2 text-destructive-foreground shadow-lg hover:bg-destructive/90 transition-all hover:scale-110">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex h-32 w-full max-w-md cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-900/10 hover:bg-emerald-100/50 dark:hover:bg-emerald-900/20 hover:border-emerald-500/60 transition-all text-emerald-700 dark:text-emerald-400">
                      <ImagePlus className="h-8 w-8 mb-2 opacity-80" />
                      <span className="font-semibold">Click to upload image</span>
                      <span className="text-xs opacity-70 mt-1">PNG, JPG, up to 5MB</span>
                      <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                    </label>
                  )}
                </div>
             </div>

             <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-border/50">
               <Button type="submit" disabled={loading} size="lg" className="flex-1 rounded-xl h-14 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-lg shadow-emerald-600/20 transition-all hover:shadow-emerald-600/30">
                 {loading ? 'Registering Item...' : 'Register Found Item'}
               </Button>
               <Button type="button" variant="outline" size="lg" onClick={() => navigate(-1)} className="rounded-xl h-14 font-semibold text-base px-8 border-2">
                 Cancel
               </Button>
             </div>
           </form>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
