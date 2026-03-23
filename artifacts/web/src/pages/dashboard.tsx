import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { useMyProfile, useMyProducts, useUpdateProfile, useCreateProduct, useUpdateProduct, useDeleteProduct } from '@/hooks/use-directory';
import { REGIONS, CATEGORIES } from '@/lib/constants';
import { Button, Input, Label, Badge } from '@/components/ui-elements';
import { useScrapeUrl } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Trash2, Globe, Plus, X, Package, Settings, LogOut, Pencil, Eye, EyeOff } from 'lucide-react';
import type { Product, SocialLink } from '@/lib/supabase';

const MAX_PUBLISHED = 5;
const MAX_SOCIAL_LINKS = 2;

type ProductFormState = {
  title: string;
  description: string;
  image_url: string;
  external_url: string;
  category: string;
  category_other: string;
  published: boolean;
};

const EMPTY_PRODUCT_FORM: ProductFormState = {
  title: '', description: '', image_url: '', external_url: '',
  category: 'design-art', category_other: '', published: true
};

export default function Dashboard() {
  const { session, user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'products' | 'add' | 'edit' | 'profile'>('products');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const { data: profile } = useMyProfile(user?.id);
  const { data: products, isLoading: productsLoading } = useMyProducts(profile?.id);

  const updateProfile = useUpdateProfile();
  const [profileForm, setProfileForm] = useState({
    name: '', bio: '', avatar_url: '', cover_image_url: '', region_id: '', slug: '', has_abn: false, abn_number: '',
  });
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        name: profile.name || '',
        bio: profile.bio || '',
        avatar_url: profile.avatar_url || '',
        cover_image_url: profile.cover_image_url || '',
        region_id: profile.region_id || '',
        slug: profile.slug || '',
        has_abn: profile.has_abn || false,
        abn_number: '',
      });
      setSocialLinks(Array.isArray(profile.social_links) ? profile.social_links.slice(0, MAX_SOCIAL_LINKS) : []);
    }
  }, [profile]);

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const scrapeMutation = useScrapeUrl();

  const [scrapeUrl, setScrapeUrl] = useState('');
  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);

  const publishedCount = products?.filter(p => p.published).length ?? 0;
  const atLimit = publishedCount >= MAX_PUBLISHED;

  const startEdit = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      title: product.title,
      description: product.description || '',
      image_url: product.image_url || '',
      external_url: product.external_url,
      category: product.category,
      category_other: product.category_other || '',
      published: product.published,
    });
    setScrapeUrl('');
    setActiveTab('edit');
  };

  if (authLoading) return <div className="p-12 text-center uppercase tracking-widest">Verifying Session...</div>;
  if (!session) {
    navigate('/auth/login');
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
      const validLinks = socialLinks
        .map(l => ({ label: l.label.trim(), url: l.url.trim() }))
        .filter(l => l.label && /^https?:\/\/.+/.test(l.url));

      await updateProfile.mutateAsync({
        id: user.id,
        name: profileForm.name,
        bio: profileForm.bio,
        avatar_url: profileForm.avatar_url,
        cover_image_url: profileForm.cover_image_url || null,
        social_links: validLinks,
        region_id: profileForm.region_id,
        slug: profileForm.slug || profileForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        has_abn: profileForm.has_abn,
        status: 'published'
      });
      toast({ title: "Profile Updated" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      toast({ title: "Error saving profile", description: msg, variant: "destructive" });
    }
  };

  const handleScrape = async () => {
    if (!scrapeUrl) return;
    try {
      const res = await scrapeMutation.mutateAsync({ data: { url: scrapeUrl } });
      setProductForm(prev => ({
        ...prev,
        title: res.title || prev.title,
        description: res.description || prev.description,
        image_url: res.image || prev.image_url,
        external_url: scrapeUrl
      }));
      toast({ title: "Details Extracted", description: "Review and edit below." });
    } catch {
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
    if (atLimit && productForm.published) {
      toast({ title: "5-drop limit reached", description: "Unpublish an existing drop first.", variant: "destructive" });
      return;
    }
    try {
      await createProduct.mutateAsync({ profile_id: profile.id, ...productForm });
      toast({ title: "Drop Created!" });
      setProductForm(EMPTY_PRODUCT_FORM);
      setScrapeUrl('');
      setActiveTab('products');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      toast({ title: "Error creating drop", description: msg, variant: "destructive" });
    }
  };

  const handleProductEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (atLimit && productForm.published && !editingProduct.published) {
      toast({ title: "5-drop limit reached", description: "Unpublish an existing drop first.", variant: "destructive" });
      return;
    }
    try {
      await updateProduct.mutateAsync({ id: editingProduct.id, ...productForm });
      toast({ title: "Drop Updated!" });
      setEditingProduct(null);
      setProductForm(EMPTY_PRODUCT_FORM);
      setActiveTab('products');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      toast({ title: "Error updating drop", description: msg, variant: "destructive" });
    }
  };

  const togglePublish = async (id: string, currentStatus: boolean) => {
    if (!currentStatus && atLimit) {
      toast({ title: "5-drop limit reached", description: "Unpublish another drop first.", variant: "destructive" });
      return;
    }
    try {
      await updateProduct.mutateAsync({ id, published: !currentStatus });
    } catch {
      toast({ title: "Update failed", variant: "destructive" });
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (confirm("Are you sure? This cannot be undone.")) {
      try {
        await deleteProduct.mutateAsync(id);
        toast({ title: "Drop deleted" });
      } catch {
        toast({ title: "Delete failed", variant: "destructive" });
      }
    }
  };

  const addSocialLink = () => {
    if (socialLinks.length < MAX_SOCIAL_LINKS) {
      setSocialLinks([...socialLinks, { label: '', url: '' }]);
    }
  };

  const updateSocialLink = (index: number, field: keyof SocialLink, value: string) => {
    const updated = [...socialLinks];
    updated[index] = { ...updated[index], [field]: value };
    setSocialLinks(updated);
  };

  const removeSocialLink = (index: number) => {
    setSocialLinks(socialLinks.filter((_, i) => i !== index));
  };

  const ProductFormFields = ({ onSubmit, isPending, submitLabel, isAdd = false }: {
    onSubmit: (e: React.FormEvent) => void;
    isPending: boolean;
    submitLabel: string;
    isAdd?: boolean;
  }) => {
    if (isAdd && atLimit) {
      return (
        <div className="py-16 text-center brutalist-border border-dashed flex flex-col items-center gap-4">
          <p className="text-2xl font-display">LIMIT REACHED</p>
          <p className="text-sm text-muted-foreground uppercase tracking-widest max-w-xs">
            You have {MAX_PUBLISHED} published drops — the maximum allowed. Unpublish or delete one to add a new drop.
          </p>
          <Button variant="outline" onClick={() => setActiveTab('products')}>MANAGE DROPS</Button>
        </div>
      );
    }

    return (
      <form onSubmit={onSubmit} className="flex flex-col gap-6">
        <div className="bg-secondary p-6 mb-2 brutalist-border">
          <Label>PASTE STORE/PRODUCT URL TO AUTO-FILL</Label>
          <div className="flex gap-2 mt-2">
            <Input value={scrapeUrl} onChange={e => setScrapeUrl(e.target.value)} placeholder="https://yourstore.com/item" className="bg-background" />
            <Button type="button" onClick={handleScrape} disabled={scrapeMutation.isPending || !scrapeUrl}>
              {scrapeMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "FETCH"}
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2 uppercase tracking-widest">Auto-extracts title, description, and image.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label>TITLE</Label>
            <Input required value={productForm.title} onChange={e => setProductForm({...productForm, title: e.target.value})} />
          </div>
          <div>
            <Label>EXTERNAL URL</Label>
            <Input required type="url" value={productForm.external_url} onChange={e => setProductForm({...productForm, external_url: e.target.value})} />
          </div>
        </div>

        <div>
          <Label>DESCRIPTION</Label>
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
              <div className="mt-2 aspect-video w-32 bg-secondary brutalist-border overflow-hidden">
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
              <Input className="mt-2" placeholder="Specify category" value={productForm.category_other} onChange={e => setProductForm({...productForm, category_other: e.target.value})} />
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-4 border-t border-border">
          <input
            type="checkbox"
            id="publish-check"
            checked={productForm.published}
            onChange={e => setProductForm({...productForm, published: e.target.checked})}
            className="w-5 h-5 cursor-pointer accent-primary"
          />
          <Label htmlFor="publish-check" className="mb-0 cursor-pointer">PUBLISH IMMEDIATELY</Label>
          {atLimit && productForm.published && (
            <span className="text-xs text-destructive uppercase tracking-widest">5-drop limit — unpublish one first</span>
          )}
        </div>

        <div className="flex gap-3">
          <Button type="submit" disabled={isPending}>
            {isPending ? "SAVING..." : submitLabel}
          </Button>
          <Button type="button" variant="outline" onClick={() => { setActiveTab('products'); setEditingProduct(null); setProductForm(EMPTY_PRODUCT_FORM); }}>
            CANCEL
          </Button>
        </div>
      </form>
    );
  };

  return (
    <div className="flex flex-col md:flex-row gap-0 md:gap-8 md:px-4 md:py-8">

      {/* MOBILE TAB STRIP — visible on mobile only, sticky below nav */}
      <div className="md:hidden sticky top-16 z-30 bg-background/95 backdrop-blur-md border-b border-border">
        <div className="flex">
          <button
            onClick={() => { setActiveTab('products'); setEditingProduct(null); setProductForm(EMPTY_PRODUCT_FORM); }}
            className={`flex-1 flex flex-col items-center gap-1 py-3 px-2 text-[9px] font-bold uppercase tracking-widest border-r border-border transition-colors ${activeTab === 'products' || activeTab === 'edit' ? 'text-primary bg-primary/5' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <Package className="w-4 h-4" />
            <span>My Drops</span>
          </button>
          <button
            onClick={() => { if (!atLimit) { setActiveTab('add'); setEditingProduct(null); setProductForm(EMPTY_PRODUCT_FORM); } }}
            disabled={atLimit}
            className={`flex-1 flex flex-col items-center gap-1 py-3 px-2 text-[9px] font-bold uppercase tracking-widest border-r border-border transition-colors ${
              atLimit ? 'opacity-40 cursor-not-allowed text-muted-foreground' : activeTab === 'add' ? 'text-primary bg-primary/5' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{atLimit ? `${MAX_PUBLISHED}/${MAX_PUBLISHED}` : 'Add Drop'}</span>
          </button>
          <button
            onClick={() => { setActiveTab('profile'); setEditingProduct(null); setProductForm(EMPTY_PRODUCT_FORM); }}
            className={`flex-1 flex flex-col items-center gap-1 py-3 px-2 text-[9px] font-bold uppercase tracking-widest border-r border-border transition-colors ${activeTab === 'profile' ? 'text-primary bg-primary/5' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <Settings className="w-4 h-4" />
            <span>Profile</span>
          </button>
          <button
            onClick={signOut}
            className="flex-1 flex flex-col items-center gap-1 py-3 px-2 text-[9px] font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* DESKTOP SIDEBAR — hidden on mobile */}
      <div className="hidden md:flex w-64 flex-col gap-2 shrink-0">
        <h2 className="font-display text-2xl mb-4 px-4">WORKSPACE</h2>

        <button
          onClick={() => { setActiveTab('products'); setEditingProduct(null); setProductForm(EMPTY_PRODUCT_FORM); }}
          className={`text-left px-4 py-3 uppercase tracking-widest text-sm font-bold brutalist-border transition-colors ${activeTab === 'products' ? 'bg-foreground text-background' : 'bg-card hover:bg-secondary'}`}
        >
          My Drops
        </button>

        <button
          onClick={() => { if (!atLimit) { setActiveTab('add'); setEditingProduct(null); setProductForm(EMPTY_PRODUCT_FORM); } }}
          disabled={atLimit}
          className={`text-left px-4 py-3 uppercase tracking-widest text-sm font-bold brutalist-border transition-colors ${
            atLimit
              ? 'opacity-40 cursor-not-allowed bg-card'
              : activeTab === 'add'
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card hover:bg-secondary'
          }`}
        >
          {atLimit ? `+ Add New Drop (${MAX_PUBLISHED}/${MAX_PUBLISHED})` : '+ Add New Drop'}
        </button>

        <button
          onClick={() => { setActiveTab('profile'); setEditingProduct(null); setProductForm(EMPTY_PRODUCT_FORM); }}
          className={`text-left px-4 py-3 uppercase tracking-widest text-sm font-bold brutalist-border transition-colors ${activeTab === 'profile' ? 'bg-foreground text-background' : 'bg-card hover:bg-secondary'}`}
        >
          Profile Settings
        </button>

        {activeTab === 'edit' && (
          <button className="text-left px-4 py-3 uppercase tracking-widest text-sm font-bold brutalist-border bg-foreground text-background">
            Edit Drop
          </button>
        )}

        {atLimit && (
          <p className="px-4 mt-2 text-[10px] text-primary uppercase tracking-widest">
            {MAX_PUBLISHED}/{MAX_PUBLISHED} published drops — limit reached
          </p>
        )}

        <div className="mt-8 px-4">
          <p className="text-xs text-muted-foreground mb-4">Logged in as {user?.email}</p>
          <Button variant="outline" className="w-full text-xs" onClick={signOut}>Sign Out</Button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 bg-card md:brutalist-border p-4 md:p-8 min-h-[500px]">

        {/* MY DROPS */}
        {activeTab === 'products' && (
          <div>
            <h3 className="text-2xl mb-6 flex justify-between items-center border-b border-border pb-4">
              MANAGE DROPS
              <div className="flex items-center gap-2">
                <Badge variant={atLimit ? "primary" : "outline"}>{publishedCount}/{MAX_PUBLISHED} PUBLISHED</Badge>
              </div>
            </h3>
            {productsLoading ? (
              <div className="animate-pulse space-y-4">
                {[1,2].map(i => <div key={i} className="h-24 bg-secondary" />)}
              </div>
            ) : products && products.length > 0 ? (
              <div className="flex flex-col gap-3">
                {products.map(p => (
                  <div key={p.id} className="flex flex-row gap-3 bg-background brutalist-border p-3 md:p-4 items-center">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.title} className="w-12 h-12 md:w-16 md:h-16 object-cover bg-secondary shrink-0" />
                    ) : (
                      <div className="w-12 h-12 md:w-16 md:h-16 bg-secondary flex items-center justify-center shrink-0">
                        <Globe className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold truncate text-sm">{p.title}</h4>
                      <p className="text-xs text-muted-foreground truncate hidden sm:block">{p.external_url}</p>
                      <div className="flex gap-1.5 mt-1">
                        <Badge variant={p.published ? "primary" : "outline"}>{p.published ? "LIVE" : "DRAFT"}</Badge>
                        <Badge className="hidden sm:inline-flex">{CATEGORIES.find(c => c.slug === p.category)?.name || p.category}</Badge>
                      </div>
                    </div>
                    {/* Mobile: icon-only buttons */}
                    <div className="flex gap-1 shrink-0 sm:hidden">
                      <button className="w-9 h-9 flex items-center justify-center border border-border hover:border-foreground transition-colors" onClick={() => startEdit(p)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        className="w-9 h-9 flex items-center justify-center border border-border hover:border-foreground transition-colors disabled:opacity-40"
                        disabled={!p.published && atLimit}
                        onClick={() => togglePublish(p.id, p.published)}
                      >
                        {p.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button className="w-9 h-9 flex items-center justify-center border border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors" onClick={() => handleDeleteProduct(p.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {/* Desktop: labelled buttons */}
                    <div className="hidden sm:flex gap-2 shrink-0">
                      <Button variant="outline" className="px-3 text-xs" onClick={() => startEdit(p)}>EDIT</Button>
                      <Button
                        variant="outline"
                        className="px-3 text-xs"
                        disabled={!p.published && atLimit}
                        onClick={() => togglePublish(p.id, p.published)}
                      >
                        {p.published ? "UNPUBLISH" : "PUBLISH"}
                      </Button>
                      <Button
                        variant="outline"
                        className="px-3 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => handleDeleteProduct(p.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground uppercase tracking-widest flex flex-col items-center">
                <p className="mb-4">No drops yet.</p>
                <Button onClick={() => setActiveTab('add')}>CREATE YOUR FIRST DROP</Button>
              </div>
            )}
          </div>
        )}

        {/* ADD DROP */}
        {activeTab === 'add' && (
          <div>
            <h3 className="text-2xl mb-6 border-b border-border pb-4">ADD NEW DROP</h3>
            <ProductFormFields onSubmit={handleProductSave} isPending={createProduct.isPending} submitLabel="SAVE DROP" isAdd />
          </div>
        )}

        {/* EDIT DROP */}
        {activeTab === 'edit' && editingProduct && (
          <div>
            <h3 className="text-2xl mb-6 border-b border-border pb-4">
              EDIT DROP <span className="text-muted-foreground text-base font-normal truncate">— {editingProduct.title}</span>
            </h3>
            <ProductFormFields onSubmit={handleProductEdit} isPending={updateProduct.isPending} submitLabel="SAVE CHANGES" />
          </div>
        )}

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <div>
            <h3 className="text-2xl mb-6 border-b border-border pb-4">PROFILE SETTINGS</h3>
            <form onSubmit={handleProfileSave} className="flex flex-col gap-6 max-w-2xl">

              {/* AVATAR */}
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 bg-secondary brutalist-border shrink-0 overflow-hidden rounded-full">
                  {profileForm.avatar_url ? (
                    <img src={profileForm.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-display text-3xl text-muted-foreground">
                      {profileForm.name.charAt(0) || '?'}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <Label>AVATAR IMAGE URL</Label>
                  <Input value={profileForm.avatar_url} onChange={e => setProfileForm({...profileForm, avatar_url: e.target.value})} placeholder="https://..." />
                </div>
              </div>

              {/* COVER IMAGE */}
              <div>
                <Label>COVER IMAGE URL <span className="text-muted-foreground font-normal normal-case tracking-normal">(optional)</span></Label>
                <Input
                  value={profileForm.cover_image_url}
                  onChange={e => setProfileForm({...profileForm, cover_image_url: e.target.value})}
                  placeholder="https://... — displayed as a banner above your profile"
                />
                {profileForm.cover_image_url && (
                  <div className="mt-2 aspect-[3/1] max-h-24 bg-secondary brutalist-border overflow-hidden">
                    <img src={profileForm.cover_image_url} className="w-full h-full object-cover" alt="Cover preview" />
                  </div>
                )}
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

              {/* SOCIAL LINKS */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label className="mb-0">SOCIAL LINKS <span className="text-muted-foreground font-normal normal-case tracking-normal">(max {MAX_SOCIAL_LINKS})</span></Label>
                  {socialLinks.length < MAX_SOCIAL_LINKS && (
                    <button type="button" onClick={addSocialLink} className="flex items-center gap-1 text-xs text-primary font-bold uppercase tracking-widest hover:underline">
                      <Plus className="w-3 h-3" /> ADD LINK
                    </button>
                  )}
                </div>
                {socialLinks.length === 0 && (
                  <p className="text-xs text-muted-foreground uppercase tracking-widest">No links added yet.</p>
                )}
                <div className="flex flex-col gap-3">
                  {socialLinks.map((link, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <Input
                        placeholder="Label (e.g. Twitter)"
                        value={link.label}
                        onChange={e => updateSocialLink(i, 'label', e.target.value)}
                        className="w-32 shrink-0"
                      />
                      <Input
                        placeholder="https://..."
                        type="url"
                        value={link.url}
                        onChange={e => updateSocialLink(i, 'url', e.target.value)}
                        className="flex-1"
                      />
                      <button type="button" onClick={() => removeSocialLink(i)} className="text-muted-foreground hover:text-destructive transition-colors shrink-0">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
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
                    <Input
                      className="border-l-0"
                      value={profileForm.slug}
                      onChange={e => setProfileForm({...profileForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')})}
                      placeholder="your-name"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-secondary/30 p-6 brutalist-border">
                <div className="flex items-center justify-between">
                  <Label className="mb-0">I HAVE A VALID ABN</Label>
                  <input
                    type="checkbox"
                    checked={profileForm.has_abn}
                    onChange={e => setProfileForm({...profileForm, has_abn: e.target.checked})}
                    className="w-6 h-6 cursor-pointer accent-primary"
                  />
                </div>
                {profileForm.has_abn && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <Label>ABN NUMBER (11 Digits)</Label>
                    <Input
                      placeholder="11 222 333 444"
                      value={profileForm.abn_number}
                      onChange={e => setProfileForm({...profileForm, abn_number: e.target.value})}
                    />
                    <p className="text-[10px] text-muted-foreground mt-2 uppercase">A verified badge will appear on your profile.</p>
                  </div>
                )}
              </div>

              <Button type="submit" disabled={updateProfile.isPending} className="w-full md:w-auto self-start">
                {updateProfile.isPending ? "SAVING..." : "SAVE PROFILE"}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
