import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { marketplaceApi } from '../../api/marketplaceApi';
import { useCartStore } from '../../context/useCartStore';
import { useAuthStore } from '../../context/useAuthStore';
import { formatCurrency } from '../../utils/formatters';
import { getCachedReferenceData } from '../../utils/referenceDataCache';
import { useVirtualList } from '../../hooks/useVirtualList';
import {
  ShoppingBag, Search, Filter, ShoppingCart,
  Package, ChevronRight, Leaf, Droplets, Bug, Wrench,
  Loader2, RefreshCw
} from 'lucide-react';

// ── Category icon map ─────────────────────────────────────────────────────────
const CATEGORY_ICONS = {
  seeds:        Leaf,
  fertilizers:  Droplets,
  pesticides:   Bug,
  tools:        Wrench,
  default:      Package,
};

function getCategoryIcon(name = '') {
  const key = name.toLowerCase();
  return Object.entries(CATEGORY_ICONS).find(([k]) => key.includes(k))?.[1] || CATEGORY_ICONS.default;
}

// ── Status badge ──────────────────────────────────────────────────────────────
const STATUS_STYLES = {
  AVAILABLE:    'bg-forest-100 text-forest-800 border-forest-200',
  OUT_OF_STOCK: 'bg-red-100 text-red-600 border-red-200',
  INACTIVE:     'bg-ivory-100 text-charcoal-500 border-sand',
};

// ── Memoized Product Card ─────────────────────────────────────────────────────
const ProductCard = React.memo(function ProductCard({ product }) {
  const addToCart = useCartStore((s) => s.addToCart);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [adding, setAdding] = useState(false);
  const isAvailable = product.product_status === 'AVAILABLE' && product.stock_quantity > 0;
  const primaryImage = product.images?.find(i => i.is_primary) || product.images?.[0];

  const handleAddToCart = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { window.location.href = '/login'; return; }
    setAdding(true);
    await addToCart(product.product_id);
    setAdding(false);
  };

  return (
    <Link to={`/marketplace/${product.product_id}`} className="group bg-white rounded-card border border-sand overflow-hidden hover:shadow-lg hover:border-forest-200 transition-all duration-300 flex flex-col">
      {/* Image */}
      <div className="relative h-44 bg-ivory-100 overflow-hidden">
        {primaryImage?.image_url ? (
          <img
            src={primaryImage.image_url}
            alt={product.product_name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ShoppingBag className="w-14 h-14 text-forest-200" />
          </div>
        )}
        {/* Status badge */}
        <div className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_STYLES[product.product_status] || STATUS_STYLES.INACTIVE}`}>
          {isAvailable ? 'In Stock' : 'Out of Stock'}
        </div>
        {/* Category chip */}
        {product.category?.category_name && (
          <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/80 backdrop-blur-sm text-charcoal-600 border border-white/60">
            {product.category.category_name}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-4">
        <p className="text-xs text-forest-700 font-bold uppercase tracking-wider mb-0.5">{product.brand_name || 'AgriConnect'}</p>
        <h3 className="text-sm font-bold text-charcoal-900 line-clamp-2 leading-snug flex-1">{product.product_name}</h3>

        {/* Price row */}
        <div className="flex items-end justify-between mt-3">
          <div>
            <p className="text-lg font-bold text-charcoal-900">{formatCurrency(product.price)}</p>
            <p className="text-[10px] text-charcoal-400">per {product.unit}</p>
          </div>
          <p className="text-[10px] text-charcoal-400">
            {product.stock_quantity > 0 ? `${product.stock_quantity} ${product.unit} left` : 'Sold out'}
          </p>
        </div>

        {/* Add to cart */}
        <button
          onClick={handleAddToCart}
          disabled={!isAvailable || adding}
          className={`mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
            isAvailable
              ? 'bg-forest-800 hover:bg-forest-700 text-white shadow-sm hover:scale-[1.02]'
              : 'bg-ivory-100 text-charcoal-400 cursor-not-allowed'
          }`}
        >
          {adding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShoppingCart className="w-3.5 h-3.5" />}
          {adding ? 'Adding…' : isAvailable ? 'Add to Cart' : 'Unavailable'}
        </button>
      </div>
    </Link>
  );
});

// ── Skeleton ──────────────────────────────────────────────────────────────────
function ProductSkeleton() {
  return (
    <div className="bg-white rounded-card border border-sand overflow-hidden animate-pulse">
      <div className="h-44 bg-ivory-100" />
      <div className="p-4 space-y-2">
        <div className="h-3 bg-ivory-100 rounded w-1/3" />
        <div className="h-4 bg-ivory-100 rounded w-3/4" />
        <div className="h-4 bg-ivory-100 rounded w-1/2" />
        <div className="h-9 bg-ivory-100 rounded-xl mt-3" />
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function MarketplacePage() {
  const [products, setProducts]     = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [activeCat, setActiveCat]   = useState(null);
  const [searchQ, setSearchQ]       = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('AVAILABLE');

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(searchQ), 400);
    return () => clearTimeout(t);
  }, [searchQ]);

  // 1. Fetch categories with static reference cache (once per session)
  useEffect(() => {
    getCachedReferenceData('marketplace_categories', () =>
      marketplaceApi.getCategories({ limit: 50 }).catch(() => [])
    )
      .then((cats) => setCategories(Array.isArray(cats) ? cats : []))
      .catch(() => {});
  }, []);

  // 2. Fetch products whenever category or status filter changes
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const prods = await marketplaceApi.getProducts({
        category_id: activeCat || undefined,
        status: statusFilter || undefined,
        limit: 100,
      }).catch(() => []);
      setProducts(Array.isArray(prods) ? prods : []);
    } finally {
      setLoading(false);
    }
  }, [activeCat, statusFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // 3. Memoized client-side search filter
  const filtered = useMemo(() => {
    if (!debouncedQ.trim()) return products;
    const q = debouncedQ.toLowerCase().trim();
    return products.filter(
      (p) =>
        p.product_name?.toLowerCase().includes(q) ||
        p.brand_name?.toLowerCase().includes(q)
    );
  }, [products, debouncedQ]);

  // 4. Virtualize high-volume product list
  const { virtualItems } = useVirtualList({
    items: filtered,
    itemHeight: 380,
    overscan: 4,
  });

  return (
    <div className="bg-ivory-50 min-h-screen">
      {/* ── Hero Header ──────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center gap-2 text-xs text-charcoal-400 mb-4">
            <Link to="/" className="hover:text-forest-400">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Agri-Marketplace</span>
          </div>
          <div className="flex items-start justify-between flex-wrap gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-forest-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <ShoppingBag className="w-3.5 h-3.5" /> Agri-Marketplace
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold leading-tight">
                Buy Seeds, Fertilizers<br />
                <span className="text-forest-400">&amp; Agri Supplies</span>
              </h1>
              <p className="text-charcoal-400 text-sm mt-2 max-w-md">
                Certified agri-inputs sourced directly from verified sellers. Fast delivery to your farm gate.
              </p>
            </div>
            {/* Search bar in hero */}
            <div className="w-full sm:w-auto sm:min-w-[340px]">
              <div className="relative">
                <Search className="w-4 h-4 text-charcoal-400 absolute left-4 top-3.5" />
                <input
                  type="text"
                  placeholder="Search seeds, fertilizers, pesticides…"
                  value={searchQ}
                  onChange={e => setSearchQ(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-card text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-forest-600 focus:bg-white/20 transition-all"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* ── Category Pills ────────────────────────────────────────────────── */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
          <button
            onClick={() => setActiveCat(null)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
              activeCat === null
                ? 'bg-forest-800 text-white border-forest-700 shadow-sm'
                : 'bg-white text-charcoal-600 border-sand hover:border-forest-200'
            }`}
          >
            <Package className="w-3.5 h-3.5" /> All Products
          </button>
          {categories.map(cat => {
            const Icon = getCategoryIcon(cat.category_name);
            return (
              <button
                key={cat.category_id}
                onClick={() => setActiveCat(cat.category_id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
                  activeCat === cat.category_id
                    ? 'bg-forest-800 text-white border-forest-700 shadow-sm'
                    : 'bg-white text-charcoal-600 border-sand hover:border-forest-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {cat.category_name}
              </button>
            );
          })}
        </div>

        {/* Filter bar */}
        <div className="flex items-center justify-between flex-wrap gap-4 bg-white p-4 rounded-card border border-sand">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-forest-700" />
            <span className="text-xs font-bold text-charcoal-700">Filter:</span>
          </div>

          <div className="flex items-center gap-2">
            {['AVAILABLE', ''].map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  statusFilter === s
                    ? 'bg-forest-100 text-forest-800'
                    : 'text-charcoal-600 hover:bg-ivory-100'
                }`}
              >
                {s === 'AVAILABLE' ? 'In Stock Only' : 'All'}
              </button>
            ))}
            <button onClick={fetchProducts} className="p-2 bg-white border border-sand rounded-xl hover:border-forest-200 text-charcoal-500 hover:text-forest-700 transition-all">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ── Product Grid ──────────────────────────────────────────────────── */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => <ProductSkeleton key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-card border border-dashed border-sand">
            <ShoppingBag className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <h3 className="text-base font-bold text-charcoal-600">No products found</h3>
            <p className="text-xs text-charcoal-400 mt-1">
              {debouncedQ ? `No results for "${debouncedQ}"` : 'Try selecting a different category or filter.'}
            </p>
            <button
              onClick={() => { setActiveCat(null); setSearchQ(''); setStatusFilter('AVAILABLE'); }}
              className="mt-4 px-5 py-2 bg-forest-800 text-white text-xs font-bold rounded-xl hover:bg-forest-800 transition-all"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {virtualItems.map(({ item }) => <ProductCard key={item.product_id} product={item} />)}
          </div>
        )}
      </div>
    </div>
  );
}
