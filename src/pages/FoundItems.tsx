import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { SignedImage } from '@/components/SignedImage';
import { ITEM_CATEGORIES } from '@/lib/types';
import { Search, MapPin, Calendar, Clock, Filter, Eye, Tag } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

const statusColors: Record<string, string> = {
  STORED: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800',
  MATCHED: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800',
  CLAIM_REQUESTED: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800',
  VERIFIED: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800',
  RETURNED: 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400 dark:border-teal-800',
  EXPIRED: 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700',
};

export default function FoundItems() {
  const { user, role } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [claiming, setClaiming] = useState(false);

  const fetchItems = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    let query = supabase.from('found_items').select('*').order('created_at', { ascending: false });
    if (category !== 'all') query = query.eq('category', category);
    if (search) {
      const sanitized = search.replace(/[%_,()."]/g, '');
      if (sanitized) query = query.or(`title.ilike.%${sanitized}%,description.ilike.%${sanitized}%`);
    }
    const { data } = await query;
    setItems(data || []);
    setLoading(false);
  };

  useEffect(() => {
    // Debounce the search/filter fetch
    const timeoutId = setTimeout(() => fetchItems(true), 300);
    
    // Subscribe to real-time changes
    const channel = supabase
      .channel('marketplace:realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'found_items',
        },
        () => {
          fetchItems(false); // Refresh list without full page loading state
        }
      )
      .subscribe();

    return () => {
      clearTimeout(timeoutId);
      supabase.removeChannel(channel);
    };
  }, [search, category]);

  const handleClaim = async (item: any) => {
    if (!user) return;
    setClaiming(true);
    try {
      const { error } = await supabase.rpc('student_claim_item', { p_item_id: item.id });
      if (error) throw error;
      toast.success('Claim submitted! Staff will review your request.');
      setSelectedItem(null);
      // Refresh list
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
      <Helmet>
        <title>Campus Found Items | PU Lost & Found</title>
      </Helmet>
      <div className="flex flex-col gap-8 pb-12 w-full max-w-7xl mx-auto">
        
        {/* Header Section */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-600 to-emerald-700 p-8 sm:p-10 text-white shadow-xl"
        >
          <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-400/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none" />
          
          <div className="relative z-10">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 drop-shadow-md">Campus Found Items</h1>
            <p className="text-teal-100 text-lg font-medium max-w-2xl">
              Browse the global inventory of items currently securely stored in the lost and found facility.
            </p>
          </div>
        </motion.div>

        {/* Filters Section */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-background/80 backdrop-blur-xl border p-4 sm:p-5 rounded-2xl shadow-sm flex flex-col sm:flex-row gap-4 items-center sticky top-20 md:top-24 z-20"
        >
          <div className="relative flex-1 w-full group">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
            <Input 
              className="pl-12 h-14 bg-muted/40 border-transparent focus:bg-background rounded-xl text-md transition-all focus:ring-2 focus:ring-primary/20 shadow-inner" 
              placeholder="Search by title, description, or brand..." 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
            />
          </div>
          <div className="flex w-full sm:w-auto items-center gap-2">
            <Filter className="h-5 w-5 text-muted-foreground hidden sm:block ml-2" />
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full sm:w-[220px] h-14 rounded-xl bg-muted/40 border-transparent focus:bg-background transition-all focus:ring-2 focus:ring-primary/20 shadow-inner">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-xl shadow-xl">
                <SelectItem value="all" className="font-medium">All Categories</SelectItem>
                {ITEM_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        {/* Items Grid */}
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 animate-pulse">
            {[1,2,3,4,5,6].map(i => (
               <div key={i} className="rounded-3xl border bg-muted/30 h-[380px]"></div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-24 px-4 text-center bg-muted/20 border border-dashed rounded-3xl"
          >
            <div className="h-24 w-24 bg-background rounded-full flex items-center justify-center mb-5 shadow-sm border">
               <PackageSearchIcon className="h-10 w-10 text-muted-foreground/50" />
            </div>
            <h3 className="text-2xl font-bold text-foreground">No items found</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">We couldn't find any items matching your current filters. Try adjusting your search criteria.</p>
            {(search || category !== 'all') && (
              <Button variant="outline" className="mt-6 rounded-full px-6" onClick={() => { setSearch(''); setCategory('all'); }}>
                Clear Filters
              </Button>
            )}
          </motion.div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {items.map((item, i) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2, delay: i * 0.03 }}
                  className="group flex flex-col overflow-hidden rounded-3xl border bg-background/60 backdrop-blur-md shadow-sm transition-all hover:shadow-xl hover:-translate-y-1.5 cursor-pointer"
                  onClick={() => setSelectedItem(item)}
                >
                  <div className="relative h-56 w-full bg-muted overflow-hidden">
                     {item.image_url ? (
                        <SignedImage 
                          storagePath={item.image_url} 
                          alt={item.title} 
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" 
                        />
                     ) : (
                        <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
                           <Tag className="h-12 w-12 text-slate-300 dark:text-slate-700" />
                        </div>
                     )}
                     <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80" />
                     
                     {/* Floating status badge */}
                     <div className="absolute top-4 left-4 z-10 transition-transform group-hover:scale-105">
                        <Badge className={`border shadow-sm backdrop-blur-md font-bold px-3 py-1 ${statusColors[item.status] || ''}`}>
                           {item.status}
                        </Badge>
                     </div>
                     
                     {/* Hover Overlay Action */}
                     <div className="absolute inset-0 bg-primary/20 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-20">
                        <div className="bg-background text-foreground rounded-full px-4 py-2 font-bold shadow-lg flex items-center gap-2 transform translate-y-4 group-hover:translate-y-0 transition-transform">
                          <Eye className="h-4 w-4" /> View Details
                        </div>
                     </div>

                     <div className="absolute bottom-4 left-4 right-4 z-10">
                        <h3 className="text-xl font-bold tracking-tight text-white line-clamp-1 drop-shadow-md">{item.title}</h3>
                     </div>
                  </div>
                  
                  <div className="flex flex-1 flex-col p-5">
                    <p className="mb-4 text-sm text-muted-foreground line-clamp-2 leading-relaxed flex-1">{item.description}</p>
                    
                    <div className="space-y-3 pt-4 border-t border-border/50">
                       <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-muted-foreground/80">
                         <span className="flex items-center gap-1.5 bg-muted/50 p-2 rounded-xl">
                           <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                           <span className="truncate">{item.location_found}</span>
                         </span>
                         <span className="flex items-center gap-1.5 bg-muted/50 p-2 rounded-xl">
                           <Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                           <span className="truncate">{item.date_found ? format(new Date(item.date_found), 'MMM d, yy') : 'Unknown'}</span>
                         </span>
                       </div>
                       
                       <div className="flex flex-wrap gap-1.5 pt-1">
                         {item.category && <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100 border-0">{item.category}</Badge>}
                         {item.brand && <Badge variant="secondary" className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-0">{item.brand}</Badge>}
                         {item.color && <Badge variant="secondary" className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-0">{item.color}</Badge>}
                       </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Item Detail Dialog */}
        <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
          <DialogContent className="max-w-2xl p-0 overflow-hidden border-0 rounded-3xl shadow-2xl bg-background/95 backdrop-blur-xl">
            <DialogHeader className="sr-only">
              <DialogTitle>{selectedItem?.title || "Item Details"}</DialogTitle>
              <DialogDescription>{selectedItem?.description || "View details of the found item."}</DialogDescription>
            </DialogHeader>
            {selectedItem && (
              <div className="flex flex-col md:flex-row h-[80vh] md:h-[600px]">
                <div className="w-full md:w-1/2 h-64 md:h-full bg-muted relative">
                  {selectedItem.image_url ? (
                    <SignedImage storagePath={selectedItem.image_url} alt={selectedItem.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
                      <Tag className="h-16 w-16 text-slate-300 dark:text-slate-700" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/0 to-transparent md:bg-gradient-to-r md:from-black/0 md:via-black/20 md:to-background pointer-events-none" />
                  <div className="absolute bottom-4 left-4 md:hidden">
                    <Badge className={`border shadow-sm backdrop-blur-md font-bold px-3 py-1 ${statusColors[selectedItem.status] || ''}`}>
                      {selectedItem.status}
                    </Badge>
                  </div>
                </div>
                
                <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col items-start overflow-y-auto">
                  <div className="hidden md:block mb-4">
                    <Badge className={`border shadow-sm font-bold px-3 py-1 ${statusColors[selectedItem.status] || ''}`}>
                      {selectedItem.status}
                    </Badge>
                  </div>
                  
                  <DialogHeader className="text-left w-full space-y-2 mb-6 pt-0">
                    <DialogTitle className="text-3xl font-black tracking-tight leading-tight">{selectedItem.title}</DialogTitle>
                    <DialogDescription className="text-base text-muted-foreground leading-relaxed mt-2">
                      {selectedItem.description}
                    </DialogDescription>
                  </DialogHeader>

                  <div className="w-full space-y-4 bg-muted/30 p-5 rounded-2xl border border-muted-foreground/10 flex-1">
                    <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
                      <div className="flex flex-col gap-1">
                        <span className="text-muted-foreground font-medium text-xs uppercase tracking-wider">Category</span>
                        <span className="font-semibold">{selectedItem.category}</span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-muted-foreground font-medium text-xs uppercase tracking-wider">Location Found</span>
                        <span className="font-semibold flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-primary" />{selectedItem.location_found}</span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-muted-foreground font-medium text-xs uppercase tracking-wider">Date Found</span>
                        <span className="font-semibold flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-primary" />{selectedItem.date_found ? format(new Date(selectedItem.date_found), 'MMM d, yyyy') : 'Unknown'}</span>
                      </div>
                      {(selectedItem.brand || selectedItem.color) && (
                        <div className="flex flex-col gap-1 col-span-2">
                          <span className="text-muted-foreground font-medium text-xs uppercase tracking-wider">Attributes</span>
                          <div className="flex gap-2 mt-1">
                            {selectedItem.brand && <Badge variant="outline" className="bg-background">{selectedItem.brand}</Badge>}
                            {selectedItem.color && <Badge variant="outline" className="bg-background">{selectedItem.color}</Badge>}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {role === 'student' && selectedItem.status === 'STORED' && (
                    <div className="w-full mt-6">
                      <Button 
                        size="lg"
                        onClick={() => handleClaim(selectedItem)} 
                        disabled={claiming} 
                        className="w-full h-14 rounded-xl text-base font-bold shadow-lg shadow-primary/20 transition-transform active:scale-95"
                      >
                        {claiming ? 'Submitting Request...' : 'Claim This Item'}
                      </Button>
                      <p className="text-center text-xs text-muted-foreground mt-3">Staff will review your claim request before handoff.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

      </div>
    </DashboardLayout>
  );
}

// Helper icon component
function PackageSearchIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.29 7 12 12 20.71 7" />
      <line x1="12" y1="22" x2="12" y2="12" />
      <circle cx="18" cy="18" r="3" />
      <line x1="20.2" y1="20.2" x2="22" y2="22" />
    </svg>
  );
}
