import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { marketplaceApi } from '../../api/marketplaceApi';
import { validateUploadFile, createSafeObjectUrl } from '../../utils/fileValidation';
import { formatCurrency } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  ShoppingBag, Plus, ChevronRight, Trash2, Upload, RefreshCw,
  Package, Search, Loader2, X, CheckCircle, Tag, BarChart3
} from 'lucide-react';

// ── Add Product Modal ─────────────────────────────────────────────────────────
function AddProductModal({ onClose, onSuccess }) {
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileRef = useRef();

  const [form, setForm] = useState({
    category_id: '', product_name: '', brand_name: '', description: '',
    price: '', stock_quantity: '', unit: 'KG',
    delivery_type: 'SELLER', product_status: 'AVAILABLE',
  });

  useEffect(() => {
    marketplaceApi.getCategories({ limit: 50 }).then(r => {
      setCategories(Array.isArray(r) ? r : []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleStep1 = async (e) => {
    e.preventDefault();
    if (!form.category_id || !form.product_name || !form.price || !form.stock_quantity || !form.unit) {
      toast.error('Please fill all required fields.'); return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        price: Number(form.price),
        stock_quantity: Number(form.stock_quantity),
      };
      const res = await marketplaceApi.createProduct(payload);
      setCreatedId(res?.product_id);
      toast.success('Product created! Now upload an image.');
      setStep(2);
    } catch { /* handled */ } finally { setSubmitting(false); }
  };

  const handleImageUpload = async () => {
    if (!imageFile || !createdId) { onSuccess(); return; }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('file', imageFile);
      await marketplaceApi.uploadProductImage(createdId, fd);
      toast.success('Image uploaded!');
    } catch { toast.error('Image upload failed, but product was created.'); }
    finally { setSubmitting(false); onSuccess(); }
  };

  const UNITS = ['KG', 'BAG', 'LITER', 'BOTTLE', 'PIECE', 'GRAM', 'TON'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-panel shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-sand-light">
          <div>
            <h2 className="text-base font-bold text-charcoal-900">Add New Product</h2>
            <p className="text-xs text-charcoal-400 mt-0.5">Step {step} of 2 — {step === 1 ? 'Product Details' : 'Upload Image'}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-ivory-100 text-charcoal-400"><X className="w-5 h-5" /></button>
        </div>

        <div className="px-6 py-5">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 text-forest-700 animate-spin" /></div>
          ) : step === 1 ? (
            <form onSubmit={handleStep1} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-charcoal-700 mb-1">Category *</label>
                <select value={form.category_id} onChange={e => set('category_id', e.target.value)}
                  className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-forest-600">
                  <option value="">Select category…</option>
                  {categories.map(c => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Product Name *', key: 'product_name', placeholder: 'e.g. Hybrid Tomato Seeds' },
                  { label: 'Brand Name',     key: 'brand_name',   placeholder: 'e.g. Mahyco' },
                ].map(({ label, key, placeholder }) => (
                  <div key={key}>
                    <label className="block text-xs font-bold text-charcoal-700 mb-1">{label}</label>
                    <input value={form[key]} onChange={e => set(key, e.target.value)} placeholder={placeholder}
                      className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-forest-600" />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-xs font-bold text-charcoal-700 mb-1">Description</label>
                <textarea value={form.description} onChange={e => set('description', e.target.value)}
                  placeholder="Describe your product…" rows={3}
                  className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-forest-600 resize-none" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 mb-1">Price (₹) *</label>
                  <input type="number" value={form.price} onChange={e => set('price', e.target.value)} placeholder="0"
                    className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-forest-600" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 mb-1">Stock *</label>
                  <input type="number" value={form.stock_quantity} onChange={e => set('stock_quantity', e.target.value)} placeholder="0"
                    className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-forest-600" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 mb-1">Unit *</label>
                  <select value={form.unit} onChange={e => set('unit', e.target.value)}
                    className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-forest-600">
                    {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 mb-1">Delivery</label>
                  <select value={form.delivery_type} onChange={e => set('delivery_type', e.target.value)}
                    className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-forest-600">
                    <option value="SELLER">Seller Delivery</option>
                    <option value="PLATFORM">Platform Delivery</option>
                    <option value="PICKUP">Self Pickup</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 mb-1">Status</label>
                  <select value={form.product_status} onChange={e => set('product_status', e.target.value)}
                    className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm bg-ivory-50 focus:outline-none focus:ring-2 focus:ring-forest-600">
                    <option value="AVAILABLE">Available</option>
                    <option value="OUT_OF_STOCK">Out of Stock</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
              </div>
              <button type="submit" disabled={submitting}
                className="w-full py-3 bg-forest-800 hover:bg-forest-700 text-white font-bold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-60">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
                Create Product
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-forest-800 bg-forest-50 border border-forest-200 rounded-xl px-3 py-2 font-semibold">
                ✅ Product created! Upload a photo to attract buyers. You can skip this step.
              </p>
              <div onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-sand hover:border-forest-500 rounded-card p-8 flex flex-col items-center gap-3 cursor-pointer transition-all group">
                {imagePreview
                  ? <img src={imagePreview} alt="Selected agricultural product photo preview" className="w-32 h-32 object-cover rounded-xl shadow-md" />
                  : <div className="w-16 h-16 rounded-card bg-ivory-100 group-hover:bg-forest-50 flex items-center justify-center transition-colors">
                      <Upload className="w-7 h-7 text-charcoal-400 group-hover:text-forest-600 transition-colors" />
                    </div>
                }
                <p className="text-sm font-bold text-charcoal-700">{imagePreview ? 'Change Photo' : 'Upload Product Photo'}</p>
                <p className="text-xs text-charcoal-400">JPG, PNG, WebP · Max 5MB</p>
                <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const val = validateUploadFile(f, { maxSizeBytes: 5 * 1024 * 1024 });
                    if (!val.valid) {
                      toast.error(val.error);
                      e.target.value = '';
                      return;
                    }
                    setImageFile(f);
                    setImagePreview(prev => createSafeObjectUrl(f, prev));
                  }} />
              </div>
              <div className="flex gap-3">
                <button onClick={onSuccess} className="flex-1 py-3 bg-ivory-100 hover:bg-ivory-200 text-charcoal-700 font-bold rounded-xl">Skip</button>
                <button onClick={handleImageUpload} disabled={submitting}
                  className="flex-1 py-3 bg-forest-800 hover:bg-forest-700 text-white font-bold rounded-xl shadow-sm flex items-center justify-center gap-2 disabled:opacity-60">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Upload & Finish
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Product Card ──────────────────────────────────────────────────────────────
function ProductCard({ product, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const primaryImage = product.images?.find(i => i.is_primary) || product.images?.[0];
  const isActive = product.product_status === 'AVAILABLE';

  const handleDelete = async () => {
    if (!window.confirm('Remove this product?')) return;
    setDeleting(true);
    try {
      await marketplaceApi.deleteProduct(product.product_id);
      toast.success('Product removed.');
      onDelete(product.product_id);
    } catch { /* handled */ } finally { setDeleting(false); }
  };

  return (
    <div className="bg-white rounded-card border border-sand overflow-hidden hover:shadow-md transition-all group">
      <div className="relative h-36 bg-ivory-100 border-b border-sand-light flex items-center justify-center overflow-hidden">
        {primaryImage?.image_url
          ? <img src={primaryImage.image_url} alt={product.product_name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          : <ShoppingBag className="w-12 h-12 text-forest-200" />
        }
        <div className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${isActive ? 'bg-forest-100 text-forest-800 border-forest-200' : 'bg-ivory-100 text-charcoal-500 border-sand'}`}>
          {product.product_status}
        </div>
      </div>
      <div className="p-4">
        <p className="text-[10px] text-forest-700 font-bold uppercase tracking-wider">{product.category?.category_name || '—'}</p>
        <p className="text-sm font-bold text-charcoal-900 truncate mt-0.5">{product.product_name}</p>
        <p className="text-xs text-charcoal-400">{product.brand_name || ''}</p>
        <div className="flex items-center justify-between mt-3">
          <p className="text-base font-bold text-charcoal-900">{formatCurrency(product.price)}<span className="text-xs font-normal text-charcoal-400">/{product.unit}</span></p>
          <p className="text-[10px] text-charcoal-400">{product.stock_quantity} left</p>
        </div>
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-sand-light">
          <Link to={`/marketplace/${product.product_id}`}
            className="flex-1 text-center py-1.5 text-xs font-bold text-forest-700 bg-forest-50 hover:bg-forest-100 rounded-xl border border-forest-200 transition-colors">
            View
          </Link>
          <button onClick={handleDelete} disabled={deleting}
            className="p-2 text-charcoal-400 hover:text-red-500 hover:bg-red-50 rounded-xl border border-transparent hover:border-red-100 transition-colors">
            {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function MyProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [searchQ, setSearchQ] = useState('');

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await marketplaceApi.getMyProducts({ limit: 100 });
      setProducts(Array.isArray(res) ? res : []);
    } catch { toast.error('Failed to load products'); } finally { setLoading(false); }
  };

  useEffect(() => { fetchProducts(); }, []);

  const filtered = products.filter(p =>
    !searchQ || p.product_name?.toLowerCase().includes(searchQ.toLowerCase()) || p.brand_name?.toLowerCase().includes(searchQ.toLowerCase())
  );

  return (
    <div className="bg-ivory-50 min-h-screen">
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-charcoal-400 mb-4">
            <Link to="/" className="hover:text-forest-400">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">My Products</span>
          </div>
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-forest-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <Tag className="w-3.5 h-3.5" /> Seller Portal
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold">My Product Listings</h1>
              <p className="text-charcoal-400 text-sm mt-1">{products.length} listing{products.length !== 1 ? 's' : ''}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={fetchProducts} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all">
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
              <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-forest-800 hover:bg-forest-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-900/30 transition-all">
                <Plus className="w-3.5 h-3.5" /> Add Product
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="relative mb-6 max-w-xs">
          <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-2.5" />
          <input type="text" placeholder="Search products…" value={searchQ} onChange={e => setSearchQ(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-sand rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-sm" />
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[1,2,3,4].map(n => <div key={n} className="h-60 rounded-card bg-white border border-sand animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-card border border-dashed border-sand">
            <ShoppingBag className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <h3 className="text-base font-bold text-charcoal-600">{searchQ ? 'No matching products' : 'No products listed yet'}</h3>
            <p className="text-xs text-charcoal-400 mt-1">Start selling by adding your first product!</p>
            {!searchQ && (
              <button onClick={() => setShowModal(true)}
                className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 bg-forest-800 hover:bg-forest-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all">
                <Plus className="w-3.5 h-3.5" /> Add Your First Product
              </button>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map(p => (
              <ProductCard key={p.product_id} product={p}
                onDelete={id => setProducts(ps => ps.filter(p => p.product_id !== id))} />
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <AddProductModal onClose={() => setShowModal(false)} onSuccess={() => { setShowModal(false); fetchProducts(); }} />
      )}
    </div>
  );
}
