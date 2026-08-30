import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { reviewsApi } from '../../api/reviewsApi';
import { formatDate } from '../../utils/formatters';
import RatingSummaryCard from '../../components/reviews/RatingSummaryCard';
import WriteReviewModal from '../../components/reviews/WriteReviewModal';
import {
  Star, ChevronRight, PenTool, Tractor, ShoppingBag,
  UserCheck, Sprout, RefreshCw, Loader2, Filter,
  MessageCircle, ThumbsUp, CornerDownRight, ShieldCheck,
  AlertCircle
} from 'lucide-react';

const REVIEW_TYPES = [
  { key: 'ALL',       label: 'All Reviews',     icon: MessageCircle,  color: 'text-slate-600',  bg: 'bg-slate-50',  border: 'border-slate-200' },
  { key: 'EQUIPMENT', label: 'Equipment',        icon: Tractor,        color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  { key: 'PRODUCT',   label: 'Marketplace',      icon: ShoppingBag,   color: 'text-blue-700',   bg: 'bg-blue-50',   border: 'border-blue-200' },
  { key: 'SELLER',    label: 'Sellers',          icon: UserCheck,     color: 'text-orange-700', bg: 'bg-orange-50', border: 'border-orange-200' },
  { key: 'CROP',      label: 'Crop Advisory',    icon: Sprout,        color: 'text-teal-700',   bg: 'bg-teal-50',   border: 'border-teal-200' },
];

const STAR_LABELS = { 1: 'Poor', 2: 'Fair', 3: 'Average', 4: 'Good', 5: 'Excellent' };

function StarDisplay({ rating, size = 'sm' }) {
  const cls = size === 'lg' ? 'w-5 h-5' : 'w-3.5 h-3.5';
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`${cls} ${s <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-100'}`}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review, onRefresh }) {
  const [helpfulLoading, setHelpfulLoading] = useState(false);
  const [showReplies, setShowReplies] = useState(false);

  const handleHelpful = async () => {
    setHelpfulLoading(true);
    try {
      await reviewsApi.markHelpful(review.review_id);
      if (onRefresh) onRefresh();
    } catch {
      // silently fail — may have already voted
    } finally {
      setHelpfulLoading(false);
    }
  };

  const typeConfig = REVIEW_TYPES.find((t) => t.key === review.review_type) || REVIEW_TYPES[0];
  const TypeIcon = typeConfig.icon;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm hover:border-slate-300 hover:shadow-md transition-all duration-200 space-y-3.5">
      {/* Top row: type badge + date + stars */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${typeConfig.bg} ${typeConfig.color} border ${typeConfig.border}`}>
            <TypeIcon className="w-3 h-3" />
            {typeConfig.label}
          </span>
          <span className="text-[10px] text-slate-400 font-medium">
            Reference #{review.reference_id}
          </span>
          {review.is_verified && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <ShieldCheck className="w-3 h-3" /> Verified
            </span>
          )}
        </div>

        {/* Star badge */}
        <div className="flex items-center gap-1.5 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-100">
          <StarDisplay rating={review.rating} />
          <span className="text-xs font-black text-amber-900 ml-0.5">{review.rating}.0</span>
          <span className="text-[10px] text-amber-700 font-semibold">
            — {STAR_LABELS[review.rating]}
          </span>
        </div>
      </div>

      {/* Title & Body */}
      {review.review_title && (
        <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
          {review.review_title}
        </h4>
      )}
      {review.review_text && (
        <p className="text-xs text-slate-600 leading-relaxed">
          {review.review_text}
        </p>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-slate-400 font-medium">
            Posted {formatDate(review.created_at)}
          </span>
          {review.is_anonymous && (
            <span className="text-[10px] text-slate-400 italic">(Anonymous)</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Helpful count */}
          <button
            onClick={handleHelpful}
            disabled={helpfulLoading}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-500 hover:bg-slate-50 border border-slate-200 font-semibold transition-colors disabled:opacity-50"
            title="Mark as helpful"
          >
            <ThumbsUp className="w-3.5 h-3.5 text-slate-400" />
            <span>Helpful</span>
            {review.helpful_count > 0 && (
              <span className="font-extrabold text-slate-800">({review.helpful_count})</span>
            )}
          </button>

          {/* Replies toggle */}
          {review.replies && review.replies.length > 0 && (
            <button
              onClick={() => setShowReplies((v) => !v)}
              className="flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-bold transition-colors"
            >
              <CornerDownRight className="w-3.5 h-3.5" />
              {showReplies ? 'Hide' : `${review.replies.length} Repl${review.replies.length === 1 ? 'y' : 'ies'}`}
            </button>
          )}
        </div>
      </div>

      {/* Replies */}
      {showReplies && review.replies && review.replies.length > 0 && (
        <div className="space-y-2 pt-1">
          {review.replies.map((reply) => (
            <div
              key={reply.reply_id}
              className="p-3.5 bg-emerald-50/60 rounded-2xl border border-emerald-100 flex items-start gap-2.5"
            >
              <CornerDownRight className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <span className="text-[10px] font-extrabold text-emerald-900 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                    Official Response
                  </span>
                  <span className="text-[10px] text-slate-400">{formatDate(reply.created_at)}</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">{reply.reply_text}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyReviewsPage() {
  const [activeType, setActiveType] = useState('ALL');
  const [starFilter, setStarFilter] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Write Review modal state
  const [writeModalOpen, setWriteModalOpen] = useState(false);
  const [writeModalType, setWriteModalType] = useState('EQUIPMENT');
  const [writeModalRefId, setWriteModalRefId] = useState(null);
  const [writeModalName, setWriteModalName] = useState('');

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch across all reference types or by filter
      // We load all and filter client-side for responsive filtering UX
      const promises = activeType === 'ALL'
        ? ['EQUIPMENT', 'PRODUCT', 'SELLER', 'CROP'].map((t) =>
            reviewsApi.getReviews(t, 0, { skip: 0, limit: 50 }).catch(() => ({ items: [] }))
          )
        : [reviewsApi.getReviews(activeType, 0, { skip: 0, limit: 100 }).catch(() => ({ items: [] }))];

      const results = await Promise.all(promises);
      let all = results.flatMap((r) => r?.items || []);
      all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setReviews(all);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [activeType, refreshKey]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const filtered = starFilter > 0
    ? reviews.filter((r) => r.rating === starFilter)
    : reviews;

  const stats = {
    total: reviews.length,
    avgRating: reviews.length
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : 0,
    verified: reviews.filter((r) => r.is_verified).length,
  };

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      {/* ── Hero Header ─────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/" className="hover:text-emerald-400 transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">My Reviews & Ratings</span>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-amber-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <Star className="w-3.5 h-3.5 fill-amber-400" /> My Review History
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                Reviews I've Written<br />
                <span className="text-emerald-400">&amp; My Feedback</span>
              </h1>
              <p className="text-slate-400 text-sm mt-2 max-w-xl">
                All ratings and reviews you've submitted for equipment rentals, marketplace products, and sellers on the AgriConnect platform.
              </p>
            </div>

            {/* Quick stats */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-sm text-center">
                <p className="text-[10px] text-slate-400 uppercase font-bold">Total Reviews</p>
                <p className="text-2xl font-black text-white">{stats.total}</p>
              </div>
              <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-sm text-center">
                <p className="text-[10px] text-amber-300 uppercase font-bold">Avg Rating</p>
                <p className="text-2xl font-black text-amber-400">{stats.avgRating} ★</p>
              </div>
              <div className="px-4 py-3 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-sm text-center">
                <p className="text-[10px] text-emerald-300 uppercase font-bold">Verified</p>
                <p className="text-2xl font-black text-emerald-400">{stats.verified}</p>
              </div>
            </div>
          </div>

          {/* Type filter tabs */}
          <div className="flex items-center gap-2 mt-8 border-b border-white/10 pb-1 overflow-x-auto">
            {REVIEW_TYPES.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveType(key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all ${
                  activeType === key
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Content Area ─────────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* Filter + Write Review bar */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span>Filter by Stars:</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setStarFilter(0)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  starFilter === 0
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Stars
              </button>
              {[5, 4, 3, 2, 1].map((s) => (
                <button
                  key={s}
                  onClick={() => setStarFilter(starFilter === s ? 0 : s)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    starFilter === s
                      ? 'bg-amber-500 text-white'
                      : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                  }`}
                >
                  {s} <Star className="w-3 h-3 fill-current" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setRefreshKey((k) => k + 1)}
              className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 transition-colors"
              title="Refresh reviews"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setWriteModalType('EQUIPMENT');
                setWriteModalRefId(1);
                setWriteModalName('New Equipment Review');
                setWriteModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-2xl shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.02]"
            >
              <PenTool className="w-3.5 h-3.5" />
              Write a Review
            </button>
          </div>
        </div>

        {/* Reviews List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
            <p className="text-sm font-bold text-slate-500">Loading your reviews...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-16 text-center shadow-sm">
            <div className="w-20 h-20 bg-gradient-to-br from-amber-50 to-amber-100 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-amber-200">
              <Star className="w-10 h-10 text-amber-400" />
            </div>
            <h3 className="text-base font-extrabold text-slate-800 mb-2">
              {starFilter > 0
                ? `No ${starFilter}-star reviews found`
                : 'No reviews written yet'}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed mb-6">
              {starFilter > 0
                ? 'Try selecting a different star rating filter to see your other reviews.'
                : 'Share your experience with equipment, marketplace products, and sellers to help the AgriConnect community.'}
            </p>
            {starFilter === 0 && (
              <button
                onClick={() => {
                  setWriteModalType('EQUIPMENT');
                  setWriteModalRefId(1);
                  setWriteModalName('Review');
                  setWriteModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-2xl shadow-md shadow-emerald-600/20 transition-all"
              >
                <PenTool className="w-3.5 h-3.5" />
                Write Your First Review
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-500">
                Showing <strong className="text-slate-900">{filtered.length}</strong> review{filtered.length !== 1 ? 's' : ''}
                {starFilter > 0 && ` with ${starFilter} star${starFilter !== 1 ? 's' : ''}`}
              </p>
            </div>
            {filtered.map((review) => (
              <ReviewCard
                key={review.review_id}
                review={review}
                onRefresh={() => setRefreshKey((k) => k + 1)}
              />
            ))}
          </div>
        )}

        {/* Info notice */}
        <div className="flex items-start gap-3 p-4 bg-blue-50/70 rounded-2xl border border-blue-100 text-xs text-blue-800">
          <AlertCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
          <p className="font-medium leading-relaxed">
            <strong>About your reviews:</strong> Reviews are linked to actual transactions and verified automatically. 
            Anonymous reviews hide your name but are still linked to your account. 
            You can only review items you've rented or purchased.
          </p>
        </div>
      </div>

      {/* Write Review Modal */}
      <WriteReviewModal
        isOpen={writeModalOpen}
        onClose={() => setWriteModalOpen(false)}
        reviewType={writeModalType}
        referenceId={writeModalRefId}
        itemName={writeModalName}
        onReviewSubmitted={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
