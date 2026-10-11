import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { reviewsApi } from '../../api/reviewsApi';
import RatingSummaryCard from '../../components/reviews/RatingSummaryCard';
import ReviewList from '../../components/reviews/ReviewList';
import WriteReviewModal from '../../components/reviews/WriteReviewModal';
import {
  Star, ChevronRight, Tractor, ShoppingBag, UserCheck, Sprout,
  Loader2, RefreshCw, Filter, SlidersHorizontal
} from 'lucide-react';

// Map review_type to a display config
const TYPE_CONFIG = {
  EQUIPMENT: {
    label: 'Equipment',
    icon: Tractor,
    color: 'text-forest-800',
    bg: 'bg-forest-50',
    border: 'border-forest-200',
    heroGradient: 'from-emerald-950 via-emerald-900 to-slate-900',
    accentColor: 'text-forest-400',
  },
  PRODUCT: {
    label: 'Marketplace Product',
    icon: ShoppingBag,
    color: 'text-blue-700',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    heroGradient: 'from-blue-950 via-blue-900 to-slate-900',
    accentColor: 'text-blue-400',
  },
  SELLER: {
    label: 'Seller',
    icon: UserCheck,
    color: 'text-orange-700',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    heroGradient: 'from-orange-950 via-orange-900 to-slate-900',
    accentColor: 'text-orange-400',
  },
  CROP: {
    label: 'Crop Advisory',
    icon: Sprout,
    color: 'text-teal-700',
    bg: 'bg-teal-50',
    border: 'border-teal-200',
    heroGradient: 'from-teal-950 via-teal-900 to-slate-900',
    accentColor: 'text-teal-400',
  },
};

export default function ReviewsPage() {
  const { reviewType = 'EQUIPMENT', referenceId } = useParams();
  const [searchParams] = useSearchParams();
  const itemName = searchParams.get('name') || `${reviewType} #${referenceId}`;
  const canReview = searchParams.get('canReview') !== 'false';
  const canReply = searchParams.get('canReply') === 'true';

  const type = reviewType.toUpperCase();
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.EQUIPMENT;
  const TypeIcon = config.icon;

  const [summary, setSummary] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starFilter, setStarFilter] = useState(0);
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'highest' | 'lowest' | 'helpful'
  const [refreshKey, setRefreshKey] = useState(0);
  const [writeModalOpen, setWriteModalOpen] = useState(false);

  const fetchData = useCallback(async () => {
    if (!referenceId) return;
    setLoading(true);
    try {
      const [summaryRes, reviewsRes] = await Promise.all([
        reviewsApi.getRatingSummary(type, Number(referenceId)),
        reviewsApi.getReviews(type, Number(referenceId), { skip: 0, limit: 100 }),
      ]);
      setSummary(summaryRes);
      setReviews(reviewsRes?.items || []);
    } catch {
      setSummary(null);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [type, referenceId, refreshKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Apply client-side star filter + sort
  const filtered = (() => {
    let list = starFilter > 0 ? reviews.filter((r) => r.rating === starFilter) : [...reviews];
    switch (sortBy) {
      case 'highest':  list.sort((a, b) => b.rating - a.rating); break;
      case 'lowest':   list.sort((a, b) => a.rating - b.rating); break;
      case 'helpful':  list.sort((a, b) => (b.helpful_count || 0) - (a.helpful_count || 0)); break;
      default:         list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); break;
    }
    return list;
  })();

  return (
    <div className="bg-ivory-50 min-h-screen pb-16">
      {/* ── Hero Header ─────────────────────────────────────────────────────────── */}
      <div className={`bg-gradient-to-r ${config.heroGradient} text-white`}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-charcoal-400 mb-4 flex-wrap">
            <Link to="/" className="hover:text-forest-400 transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="hover:text-forest-400 cursor-pointer transition-colors">{config.label}</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Reviews</span>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-6">
            <div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 ${config.accentColor} text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10`}>
                <TypeIcon className="w-3.5 h-3.5" />
                {config.label} Reviews
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold leading-tight truncate max-w-lg">
                {itemName}
              </h1>
              <p className="text-charcoal-400 text-sm mt-2">
                Community ratings &amp; verified reviews from farmers across the platform.
              </p>
            </div>

            {/* Star summary pill */}
            {summary && (
              <div className="flex items-center gap-4">
                <div className="text-center">
                  <div className="flex items-baseline gap-1 justify-center">
                    <span className="text-5xl font-black text-white">
                      {(summary.average_rating || 0).toFixed(1)}
                    </span>
                    <span className="text-lg text-charcoal-400 font-bold">/ 5</span>
                  </div>
                  <div className="flex justify-center gap-0.5 my-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-5 h-5 ${s <= Math.round(summary.average_rating) ? 'text-harvest fill-harvest' : 'text-white/20 fill-white/10'}`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-charcoal-400 font-semibold">
                    {summary.total_reviews || 0} reviews
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Content Area ─────────────────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="w-10 h-10 text-forest-700 animate-spin" />
            <p className="text-sm font-bold text-charcoal-500 mt-4">Loading reviews...</p>
          </div>
        ) : (
          <>
            {/* Rating Summary Card */}
            {summary && (
              <RatingSummaryCard
                summary={summary}
                onWriteReview={() => setWriteModalOpen(true)}
                canReview={canReview}
                title={`Customer Reviews for ${itemName}`}
              />
            )}

            {/* Filter & Sort Bar */}
            <div className="bg-white rounded-panel border border-sand p-4 shadow-sm flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3 flex-wrap">
                {/* Star filter */}
                <div className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-charcoal-400" />
                  {[0, 5, 4, 3, 2, 1].map((s) => (
                    <button
                      key={s}
                      onClick={() => setStarFilter(starFilter === s ? 0 : s)}
                      className={`flex items-center gap-0.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                        starFilter === s
                          ? 'bg-amber-500 text-white'
                          : 'bg-ivory-100 text-charcoal-600 hover:bg-amber-50 hover:text-amber-700'
                      }`}
                    >
                      {s === 0 ? 'All' : <>{s}<Star className="w-2.5 h-2.5 fill-current" /></>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Sort dropdown */}
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-charcoal-400" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-2 bg-ivory-50 border border-sand rounded-xl text-xs font-bold text-charcoal-700 focus:outline-none focus:ring-2 focus:ring-forest-600"
                  >
                    <option value="newest">Newest First</option>
                    <option value="highest">Highest Rated</option>
                    <option value="lowest">Lowest Rated</option>
                    <option value="helpful">Most Helpful</option>
                  </select>
                </div>

                <button
                  onClick={() => setRefreshKey((k) => k + 1)}
                  className="p-2 bg-ivory-50 hover:bg-ivory-100 border border-sand rounded-xl text-charcoal-600 transition-colors"
                  title="Refresh"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Count */}
            <div className="flex items-center justify-between text-xs font-semibold text-charcoal-500">
              <span>
                {filtered.length} review{filtered.length !== 1 ? 's' : ''}
                {starFilter > 0 && ` with ${starFilter} star${starFilter !== 1 ? 's' : ''}`}
              </span>
            </div>

            {/* Reviews */}
            <ReviewList
              reviews={filtered}
              onRefresh={() => setRefreshKey((k) => k + 1)}
              canReply={canReply}
              emptyMessage="No reviews match your filters. Be the first to share your experience with the community!"
            />
          </>
        )}
      </div>

      {/* Write Review Modal */}
      <WriteReviewModal
        isOpen={writeModalOpen}
        onClose={() => setWriteModalOpen(false)}
        reviewType={type}
        referenceId={Number(referenceId)}
        itemName={itemName}
        onReviewSubmitted={() => {
          setWriteModalOpen(false);
          setRefreshKey((k) => k + 1);
        }}
      />
    </div>
  );
}
