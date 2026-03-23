import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { useMyProfile, useMyProducts, useUpdateProfile, useCreateProduct, useUpdateProduct, useDeleteProduct } from '@/hooks/use-directory';
import { REGIONS, CATEGORIES } from '@/lib/constants';
import { Button, Input, Label, Badge } from '@/components/ui-elements';
import { useScrapeUrl } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus, Trash2, Edit, ExternalLink, Globe } from 'lucide-react';

export default function Dashboard() {
  const { session, user, loading: authLoading, signOut } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'products' | 'add' | 'profile'>('products');

  const { data: profile, isLoading: profileLoading } = useMyProfile(user?.id);
  const { data: products, isLoading: productsLoading } = useMyProducts(profile?.id);

  // Profile Edit State
  const updateProfile = useUpdateProfile();
  const [profileForm, setProfileForm] = useState({
    name: '', bio: '', avatar_url: '', region_id: '', slug: '', has_abn: false, abn_number: ''
  });

  useEffect(() => {
    if (profile) {
      setProfileForm({
        name: profile.name || '',
        bio: profile.bio || '',
        avatar_url: profile.avatar_url || '',
        region_id: profile.region_id || '',
        slug: profile.slug || '',
        has_abn: profile.has_abn || false,
        abn_number: '', // Just visual toggle in UI, don't store ABN string per SSOT
      });
    }
  }, [profile]);

  // Product Add State
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const scrapeMutation = useScrapeUrl();
  
  const [scrapeUrl, setScrapeUrl] = useState('');
  const [productForm, setProductForm] = useState({
    title: '', description: '', image_url: '', external_url: '', category: 'other', category_other: '', published: true
  });

  if (authLoading) return <div className="p-12 text-center uppercase tracking-widest">Verifying Session...</div>;
  if (!session) {
    setLocation('/auth/login');
    return null;
  }

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      if (profileForm.has_abn && profileForm.abn_number && !/^\d{11}$/.test(profileForm.abn_number.replace(/\s/g, ''))) {
         toast({ title: "Invalid ABN", description: "Must be 11 digits.", variant: "destructive" });
         return;
      }

      await updateProfile.mutateAsync({
        id: user.id,
        name: profileForm.name,
        bio: profileForm.bio,
        avatar_url: profileForm.avatar_url,
        region_id: profileForm.region_id,
        slug: profileForm.slug || profileForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        has_abn: profileForm.has_abn,
        status: 'published'
      });
      toast({ title: "Profile Updated" });
    } catch (err: any) {
      toast({ title: "Error saving profile", description: err.message, variant: "destructive" });
    }
  };

  const handleScrape = async () => {
    if (!scrapeUrl) return;
    try {
      const res = await scrapeMutation.mutateAsync({ data: { url: scrapeUrl } });
      setProductForm(prev => ({
        ...prev,
        title: res.title || '',
        description: res.description || '',
        image_url: res.image || '',
        external_url: scrapeUrl
      }));
      toast({ title: "Details Extracted", description: "Review and edit below." });
    } catch (err: any) {
      toast({ title: "Scrape Failed", description: "Could not extract data. Please fill manually.", variant: "destructive" });
      setProductForm(prev => ({ ...prev, external_url: scrapeUrl }));
    }
  };

  const handleProductSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      toast({ title: "Complete Profile First", variant: "destructive" });
      setActiveTab('profile');
      return;
    }
    try {
      await createProduct.mutateAsync({
        profile_id: profile.id,
        ...productForm
      });
      toast({ title: "Product Created" });
      setProductForm({ title: '', description: '', image_url: '', external_url: '', category: 'other', category_other: '', published: true });
      setScrapeUrl('');
      setActiveTab('products');
    } catch (err: any) {
      toast({ title: "Error creating product", description: err.message, variant: "destructive" });
    }
  };

  const togglePublish = async (id: string, currentStatus: boolean) => {
    try {
      await updateProduct.mutateAsync({ id, published: !currentStatus });
    } catch (err) {
      toast({ title: "Update failed", variant: "destructive" });
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (confirm("Are you sure? This cannot be undone.")) {
      try {
        await deleteProduct.mutateAsync(id);
        toast({ title: "Product deleted" });
      } catch (err) {
        toast({ title: "Delete failed", variant: "destructive" });
      }
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-8 px-4 py-8">
      
      {/* SIDEBAR */}
      <div className="w-full md:w-64 flex flex-col gap-2 shrink-0">
        <h2 className="font-display text-2xl mb-4 px-4">WORKSPACE</h2>
        <button onClick={() => setActiveTab('products')} className={`text-left px-4 py-3 uppercase tracking-widest text-sm font-bold brutalist-border transition-colors ${activeTab === 'products' ? 'bg-foreground text-background' : 'bg-card hover:bg-secondary'}`}>
          My Drops
        </button>
        <button onClick={() => setActiveTab('add')} className={`text-left px-4 py-3 uppercase tracking-widest text-sm font-bold brutalist-border transition-colors ${activeTab === 'add' ? 'bg-primary text-primary-foreground border-primary' : 'bg-card hover:bg-secondary'}`}>
          + Add New Drop
        </button>
        <button onClick={() => setActiveTab('profile')} className={`text-left px-4 py-3 uppercase tracking-widest text-sm font-bold brutalist-border transition-colors ${activeTab === 'profile' ? 'bg-foreground text-background' : 'bg-card hover:bg-secondary'}`}>
          Profile Settings
        </button>
        
        <div className="mt-8 px-4">
          <p className="text-xs text-muted-foreground mb-4">Logged in as {user.email}</p>
          <Button variant="outline" className="w-full text-xs" onClick={signOut}>Sign Out</Button>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 bg-card brutalist-border p-6 md:p-8 min-h-[500px]">
        
        {/* TAB: PRODUCTS */}
        {activeTab === 'products' && (
          <div>
            <h3 className="text-2xl mb-6 flex justify-between items-center border-b border-border pb-4">
              MANAGE DROPS
              <Badge variant="outline">{products?.length || 0} TOTAL</Badge>
            </h3>
            
            {productsLoading ? (
              <div className="animate-pulse space-y-4">
                {[1,2].map(i => <div key={i} className="h-24 bg-secondary" />)}
              </div>
            ) : products && products.length > 0 ? (
              <div className="flex flex-col gap-4">
                {products.map(p => (
                  <div key={p.id} className="flex flex-col sm:flex-row gap-4 bg-background brutalist-border p-4 items-center">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.title} className="w-16 h-16 object-cover bg-secondary" />
                    ) : (
                      <div className="w-16 h-16 bg-secondary flex items-center justify-center"><Globe className="w-6 h-6 text-muted-foreground"/></div>
                    )}
                    <div className="flex-1 min-w-0 w-full">
                      <h4 className="font-bold truncate">{p.title}</h4>
                      <p className="text-xs text-muted-foreground truncate">{p.external_url}</p>
                      <div className="flex gap-2 mt-2">
                        <Badge variant={p.published ? "primary" : "outline"}>{p.published ? "LIVE" : "DRAFT"}</Badge>
                        <Badge>{CATEGORIES.find(c=>c.slug===p.category)?.name || p.category}</Badge>
                      </div>
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto mt-4 sm:mt-0">
                      <Button variant="outline" className="flex-1 sm:flex-none px-3" onClick={() => togglePublish(p.id, p.published)}>
                        {p.published ? "UNPUBLISH" : "PUBLISH"}
                      </Button>
                      <Button variant="outline" className="px-3 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground" onClick={() => handleDeleteProduct(p.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground uppercase tracking-widest flex flex-col items-center">
                <p className="mb-4">No drops found.</p>
                <Button onClick={() => setActiveTab('add')}>CREATE YOUR FIRST DROP</Button>
              </div>
            )}
          </div>
        )}

        {/* TAB: ADD PRODUCT */}
        {activeTab === 'add' && (
          <div>
            <h3 className="text-2xl mb-6 border-b border-border pb-4">ADD NEW DROP</h3>
            
            <div className="bg-secondary p-6 mb-8 brutalist-border">
              <Label>1. PASTE STORE/PRODUCT URL</Label>
              <div className="flex gap-2 mt-2">
                <Input 
                  value={scrapeUrl} 
                  onChange={e => setScrapeUrl(e.target.value)} 
                  placeholder="https://yourstore.com/item" 
                  className="bg-background"
                />
                <Button onClick={handleScrape} disabled={scrapeMutation.isPending || !scrapeUrl}>
                  {scrapeMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "FETCH"}
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground mt-2 uppercase tracking-widest">We will automatically extract the title, description, and image.</p>
            </div>

            <form onSubmit={handleProductSave} className="flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label>TITLE</Label>
                  <Input required value={productForm.title} onChange={e => setProductForm({...productForm, title: e.target.value})} />
                </div>
                <div>
                  <Label>EXTERNAL URL (Final Destination)</Label>
                  <Input required type="url" value={productForm.external_url} onChange={e => setProductForm({...productForm, external_url: e.target.value})} />
                </div>
              </div>

              <div>
                <Label>DESCRIPTION (Max 2 lines shown in grid)</Label>
                <textarea 
                  required
                  className="w-full bg-background border-2 border-border p-3 text-sm focus:outline-none focus:border-primary min-h-[100px]"
                  value={productForm.description} 
                  onChange={e => setProductForm({...productForm, description: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label>IMAGE URL</Label>
                  <Input value={productForm.image_url} onChange={e => setProductForm({...productForm, image_url: e.target.value})} placeholder="https://..." />
                  {productForm.image_url && (
                    <div className="mt-2 aspect-video w-32 bg-secondary brutalist-border">
                      <img src={productForm.image_url} className="w-full h-full object-cover" alt="Preview" />
                    </div>
                  )}
                </div>
                <div>
                  <Label>CATEGORY</Label>
                  <select 
                    className="w-full bg-background border-2 border-border p-3 text-sm focus:outline-none focus:border-primary h-[46px] rounded-none appearance-none"
                    value={productForm.category}
                    onChange={e => setProductForm({...productForm, category: e.target.value})}
                  >
                    {CATEGORIES.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}
                  </select>
                  {productForm.category === 'other' && (
                    <Input className="mt-2" placeholder="Specify custom category" value={productForm.category_other} onChange={e => setProductForm({...productForm, category_other: e.target.value})} />
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 mt-4 pt-6 border-t border-border">
                <input 
                  type="checkbox" 
                  id="publish" 
                  checked={productForm.published}
                  onChange={e => setProductForm({...productForm, published: e.target.checked})}
                  className="w-5 h-5 accent-primary bg-background border-2 border-border cursor-pointer appearance-none checked:bg-primary"
                />
                <Label htmlFor="publish" className="mb-0 cursor-pointer text-sm">PUBLISH IMMEDIATELY</Label>
              </div>

              <Button type="submit" disabled={createProduct.isPending} className="w-full md:w-auto self-start mt-4">
                {createProduct.isPending ? "SAVING..." : "SAVE DROP"}
              </Button>
            </form>
          </div>
        )}

        {/* TAB: PROFILE */}
        {activeTab === 'profile' && (
          <div>
            <h3 className="text-2xl mb-6 border-b border-border pb-4">PROFILE SETTINGS</h3>
            
            <form onSubmit={handleProfileSave} className="flex flex-col gap-6 max-w-2xl">
              <div className="flex items-center gap-6">
                 <div className="w-24 h-24 bg-secondary brutalist-border shrink-0 relative">
                   {profileForm.avatar_url ? (
                     <img src={profileForm.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                   ) : (
                     <div className="w-full h-full flex items-center justify-center font-display text-3xl text-muted-foreground">{profileForm.name.charAt(0) || '?'}</div>
                   )}
                 </div>
                 <div className="flex-1">
                   <Label>AVATAR IMAGE URL</Label>
                   <Input value={profileForm.avatar_url} onChange={e => setProfileForm({...profileForm, avatar_url: e.target.value})} placeholder="https://..." />
                 </div>
              </div>

              <div>
                <Label>DISPLAY NAME</Label>
                <Input required value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})} />
              </div>

              <div>
                <Label>BIO</Label>
                <textarea 
                  className="w-full bg-background border-2 border-border p-3 text-sm focus:outline-none focus:border-primary min-h-[100px]"
                  value={profileForm.bio} 
                  onChange={e => setProfileForm({...profileForm, bio: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label>REGION</Label>
                  <select 
                    required
                    className="w-full bg-background border-2 border-border p-3 text-sm focus:outline-none focus:border-primary h-[46px] rounded-none appearance-none"
                    value={profileForm.region_id}
                    onChange={e => setProfileForm({...profileForm, region_id: e.target.value})}
                  >
                    <option value="" disabled>Select a Region</option>
                    {REGIONS.map(r => <option key={r.id} value={r.slug}>{r.name}</option>)}
                  </select>
                </div>
                <div>
                  <Label>PROFILE SLUG (URL)</Label>
                  <div className="flex items-center">
                    <span className="bg-secondary border-y-2 border-l-2 border-border px-3 py-3 text-xs text-muted-foreground h-[46px] flex items-center">/creator/</span>
                    <Input className="border-l-0" value={profileForm.slug} onChange={e => setProfileForm({...profileForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')})} placeholder="your-name" />
                  </div>
                </div>
              </div>

              <div className="bg-secondary/30 p-6 brutalist-border mt-4">
                <div className="flex items-center justify-between">
                  <Label className="mb-0 text-sm">I HAVE A VALID ABN</Label>
                  <input 
                    type="checkbox" 
                    checked={profileForm.has_abn}
                    onChange={e => setProfileForm({...profileForm, has_abn: e.target.checked})}
                    className="w-6 h-6 accent-primary border-2 border-border cursor-pointer"
                  />
                </div>
                {profileForm.has_abn && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <Label>ENTER ABN (11 Digits, formatting ignored)</Label>
                    <Input 
                      placeholder="11 222 333 444" 
                      value={profileForm.abn_number}
                      onChange={e => setProfileForm({...profileForm, abn_number: e.target.value})}
                    />
                    <p className="text-[10px] text-muted-foreground mt-2 uppercase">Optional verification badge will appear on your profile.</p>
                  </div>
                )}
              </div>

              <Button type="submit" disabled={updateProfile.isPending} className="w-full md:w-auto self-start mt-4">
                {updateProfile.isPending ? "SAVING..." : "SAVE PROFILE"}
              </Button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}
