import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { marketplaceApi } from '../../api/marketplaceApi';
import { reviewsApi } from '../../api/reviewsApi';
import RatingSummaryCard from '../../components/reviews/RatingSummaryCard';
import ReviewList from '../../components/reviews/ReviewList';
import WriteReviewModal from '../../components/reviews/WriteReviewModal';
import { useCartStore } from '../../context/useCartStore';
import { useAuthStore } from '../../context/useAuthStore';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  ShoppingBag, ShoppingCart, ChevronRight, Star, Package,
  Truck, CheckCircle2, XCircle, Loader2, Minus, Plus,
  Tag, BarChart3, User, Clock, ArrowLeft, Shield, MessageSquare
} from 'lucide-react';

// ── Status badge ──────────────────────────────────────────────────────────────
const StatusBadge = React.memo(function StatusBadge({ status }) {
  const cfg = {
    AVAILABLE:    { label: 'In Stock',      cls: 'bg-forest-100 text-forest-800 border-forest-200', icon: CheckCircle2 },
    OUT_OF_STOCK: { label: 'Out of Stock',  cls: 'bg-red-100 text-red-600 border-red-200',             icon: XCircle },
    INACTIVE:     { label: 'Unavailable',   cls: 'bg-ivory-100 text-charcoal-500 border-sand',       icon: XCircle },
  }[status] || { label: status, cls: 'bg-ivory-100 text-charcoal-500 border-sand', icon: Package };
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${cfg.cls}`}>
      <Icon className="w-3.5 h-3.5" /> {cfg.label}
    </span>
  );
});

// ── Delivery badge ────────────────────────────────────────────────────────────
const DELIVERY_LABELS = { SELLER: 'Seller Delivery', PLATFORM: 'Platform Delivery', PICKUP: 'Self Pickup' };

// ── Image Gallery ─────────────────────────────────────────────────────────────
const ImageGallery = React.memo(function ImageGallery({ images, name }) {
  const sorted = [...(images || [])].sort((a, b) => a.display_order - b.display_order);
  const [active, setActive] = useState(sorted[0]?.image_url || null);

  return (
    <div className="space-y-3">
      {/* Main image */}
      <div className="aspect-square rounded-card overflow-hidden bg-ivory-100 border border-sand flex items-center justify-center">
        {active ? (
          <img
            src={active}
            alt={name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        ) : (
          <ShoppingBag className="w-20 h-20 text-forest-200" />
        )}
      </div>
      {/* Thumbnails */}
      {sorted.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {sorted.map((img, i) => (
            <button
              key={i}
              onClick={() => setActive(img.image_url)}
              className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${active === img.image_url ? 'border-forest-600 shadow-md' : 'border-sand hover:border-forest-200'}`}
            >
              <img
                src={img.image_url}
                alt={`${name} ${i + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const addToCart = useCartStore((s) => s.addToCart);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  // Reviews state
  const [ratingSummary, setRatingSummary] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [writeReviewOpen, setWriteReviewOpen] = useState(false);

  const fetchReviewsData = useCallback(async () => {
    try {
      const [sumRes, revRes] = await Promise.all([
        reviewsApi.getRatingSummary('PRODUCT', Number(id)).catch(() => null),
        reviewsApi.getReviews('PRODUCT', Number(id)).catch(() => ({ items: [] })),
      ]);
      setRatingSummary(sumRes);
      setReviews(revRes?.items || []);
    } catch {
      // ignore
    }
  }, [id]);

  // Parallelized fetch eliminating waterfall requests
  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(true);
      try {
        const [p] = await Promise.all([
          marketplaceApi.getProductById(id),
          fetchReviewsData(),
        ]);
        if (!active) return;
        setProduct(p);
      } catch {
        if (active) navigate('/marketplace');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAll();
    return () => { active = false; };
  }, [id, navigate, fetchReviewsData]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    setAdding(true);
    await addToCart(product.product_id, qty);
    setAdding(false);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 grid lg:grid-cols-2 gap-10 animate-pulse">
        <div className="aspect-square bg-ivory-100 rounded-card" />
        <div className="space-y-4">
          <div className="h-5 bg-ivory-100 rounded w-1/3" />
          <div className="h-8 bg-ivory-100 rounded w-3/4" />
          <div className="h-10 bg-ivory-100 rounded w-1/4" />
          <div className="h-24 bg-ivory-100 rounded" />
          <div className="h-12 bg-ivory-100 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!product) return null;

  const isAvailable = product.product_status === 'AVAILABLE' && product.stock_quantity > 0;

  return (
    <div className="bg-ivory-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-charcoal-400 mb-6">
          <Link to="/" className="hover:text-forest-700">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to="/marketplace" className="hover:text-forest-700">Marketplace</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-charcoal-800 font-semibold truncate max-w-[180px]">{product.product_name}</span>
        </div>

        <div className="grid lg:grid-cols-2 gap-10">
          {/* Left — Images */}
          <ImageGallery images={product.images} name={product.product_name} />

          {/* Right — Info */}
          <div className="space-y-5">
            {/* Header */}
            <div>
              {product.category?.category_name && (
                <span className="text-xs text-forest-700 font-bold uppercase tracking-wider bg-forest-50 border border-forest-100 px-2.5 py-0.5 rounded-full">
                  {product.category.category_name}
                </span>
              )}
              <h1 className="text-2xl font-bold text-charcoal-900 mt-2 leading-tight">{product.product_name}</h1>
              {product.brand_name && (
                <p className="text-sm text-charcoal-500 mt-1">by <span className="text-forest-700 font-semibold">{product.brand_name}</span></p>
              )}
              <p className="text-[10px] text-charcoal-400 font-mono mt-1">SKU: {product.product_code}</p>
            </div>

            {/* Price */}
            <div className="flex items-end gap-3">
              <p className="text-4xl font-bold text-charcoal-900">{formatCurrency(product.price)}</p>
              <p className="text-sm text-charcoal-400 mb-1">per {product.unit}</p>
            </div>

            {/* Status + Stock */}
            <div className="flex items-center gap-3 flex-wrap">
              <StatusBadge status={product.product_status} />
              {product.stock_quantity > 0 && (
                <span className="text-xs text-charcoal-500 font-semibold">
                  {product.stock_quantity} {product.unit}s available
                </span>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <div className="bg-ivory-50 rounded-card p-4 border border-sand-light">
                <p className="text-xs font-bold text-charcoal-600 uppercase tracking-wider mb-2">Description</p>
                <p className="text-sm text-charcoal-600 leading-relaxed">{product.description}</p>
              </div>
            )}

            {/* Delivery type */}
            <div className="flex items-center gap-2 text-sm text-charcoal-600">
              <Truck className="w-4 h-4 text-forest-600" />
              <span className="font-semibold">{DELIVERY_LABELS[product.delivery_type] || product.delivery_type}</span>
            </div>

            {/* Quantity + Add to Cart */}
            {isAvailable && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <p className="text-xs font-bold text-charcoal-700 uppercase tracking-wider">Quantity</p>
                  <div className="flex items-center gap-0 border border-sand rounded-xl overflow-hidden">
                    <button
                      onClick={() => setQty(q => Math.max(1, q - 1))}
                      className="w-9 h-9 flex items-center justify-center hover:bg-ivory-100 text-charcoal-600 transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-bold text-charcoal-900">{qty}</span>
                    <button
                      onClick={() => setQty(q => Math.min(product.stock_quantity, q + 1))}
                      className="w-9 h-9 flex items-center justify-center hover:bg-ivory-100 text-charcoal-600 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-charcoal-400">
                    Total: <span className="font-bold text-charcoal-700">{formatCurrency(product.price * qty)}</span>
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleAddToCart}
                    disabled={adding}
                    className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-forest-800 hover:bg-forest-700 text-white font-bold rounded-card shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-60"
                  >
                    {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
                    {adding ? 'Adding to Cart…' : 'Add to Cart'}
                  </button>
                  {product.seller_id && (
                    <button
                      onClick={() => {
                        if (!isAuthenticated) {
                          navigate('/login');
                          return;
                        }
                        navigate(`/chat?targetUserId=${product.seller_id}`);
                      }}
                      className="px-4 py-3.5 bg-white hover:bg-ivory-50 text-charcoal-700 font-bold rounded-card border border-sand hover:border-forest-200 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                      title="Chat with Seller"
                    >
                      <MessageSquare className="w-4 h-4 text-forest-700" />
                      <span className="hidden sm:inline text-xs">Chat</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {!isAvailable && (
              <div className="py-3 text-center text-sm text-charcoal-500 bg-ivory-50 rounded-card border border-dashed border-sand">
                This product is currently unavailable.
              </div>
            )}

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-sand-light">
              {[
                { icon: Shield, label: 'Verified Seller' },
                { icon: Truck,  label: 'Fast Delivery' },
                { icon: Tag,    label: 'Best Price' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="text-center">
                  <Icon className="w-5 h-5 text-forest-600 mx-auto mb-1" />
                  <p className="text-[10px] font-semibold text-charcoal-500">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Customer Ratings & Reviews Section ────────────────────────────── */}
        <div className="mt-12 space-y-6">
          <RatingSummaryCard
            summary={ratingSummary}
            onWriteReview={() => {
              if (!isAuthenticated) {
                toast.error('Please log in to review this product');
                navigate('/login');
                return;
              }
              setWriteReviewOpen(true);
            }}
            title="Customer Reviews & Experience"
          />

          <ReviewList
            reviews={reviews}
            onRefresh={fetchReviewsData}
            canReply={Boolean(user && (user.id === product.seller_id))}
            emptyMessage="No customer reviews for this product yet. Order and be the first to review!"
          />
        </div>

        {/* Write Review Modal */}
        <WriteReviewModal
          isOpen={writeReviewOpen}
          onClose={() => setWriteReviewOpen(false)}
          reviewType="PRODUCT"
          referenceId={id}
          itemName={product.product_name}
          onReviewSubmitted={fetchReviewsData}
        />

      </div>
    </div>
  );
}
