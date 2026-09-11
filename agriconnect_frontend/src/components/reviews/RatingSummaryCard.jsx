import React from 'react';
import { Star, ShieldCheck, PenTool, MessageSquarePlus } from 'lucide-react';

function RatingSummaryCardComponent({
  summary,
  onWriteReview,
  canReview = true,
  title = 'Customer Reviews & Ratings',
}) {
  const averageRating = summary?.average_rating || 0;
  const totalReviews = summary?.total_reviews || 0;
  const verifiedCount = summary?.verified_reviews_count || 0;
  const dist = summary?.star_distribution || {
    '5_star': 0,
    '4_star': 0,
    '3_star': 0,
    '2_star': 0,
    '1_star': 0,
  };

  const getPercent = (count) => {
    if (totalReviews === 0) return 0;
    return Math.round((count / totalReviews) * 100);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-wrap gap-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Verified ratings from farmers and buyers across the platform
          </p>
        </div>

        {canReview && (
          <button
            onClick={onWriteReview}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-emerald-600/20 transition-all flex items-center gap-1.5 hover:scale-[1.02]"
          >
            <PenTool className="w-3.5 h-3.5" />
            Write a Review
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-12 gap-6 mt-6 items-center">
        {/* Left Column: Big Average Score */}
        <div className="md:col-span-4 text-center md:text-left p-4 md:border-r md:border-slate-100 flex flex-col justify-center">
          <div className="flex items-baseline justify-center md:justify-start gap-2">
            <span className="text-4xl sm:text-5xl font-black text-slate-900">
              {averageRating.toFixed(1)}
            </span>
            <span className="text-sm font-bold text-slate-400">/ 5.0</span>
          </div>

          {/* Star Icons */}
          <div className="flex items-center justify-center md:justify-start gap-1 my-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-5 h-5 ${
                  star <= Math.round(averageRating)
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-slate-200 fill-slate-100'
                }`}
              />
            ))}
          </div>

          <p className="text-xs text-slate-500 font-semibold">
            Based on <strong>{totalReviews}</strong> {totalReviews === 1 ? 'review' : 'reviews'}
          </p>

          {verifiedCount > 0 && (
            <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 justify-center md:justify-start">
              <ShieldCheck className="w-3.5 h-3.5" />
              {verifiedCount} Verified Transactions
            </div>
          )}
        </div>

        {/* Right Column: Star Breakdown Bars */}
        <div className="md:col-span-8 space-y-2">
          {[5, 4, 3, 2, 1].map((stars) => {
            const key = `${stars}_star`;
            const count = dist[key] || 0;
            const pct = getPercent(count);
            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="w-12 text-slate-600 font-bold flex items-center gap-1">
                  {stars} <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                </span>

                <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      stars >= 4
                        ? 'bg-emerald-500'
                        : stars === 3
                        ? 'bg-amber-400'
                        : 'bg-orange-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <span className="w-14 text-right text-slate-400 font-medium text-[11px]">
                  {count} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const RatingSummaryCard = React.memo(RatingSummaryCardComponent);
export default RatingSummaryCard;
