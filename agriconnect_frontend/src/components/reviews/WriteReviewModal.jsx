import React, { useState } from 'react';
import { reviewsApi } from '../../api/reviewsApi';
import { toast } from 'react-hot-toast';
import { Star, XCircle, Check, Loader2, PenTool } from 'lucide-react';

const STAR_LABELS = {
  1: 'Poor / असंतोषजनक',
  2: 'Fair / ठीक है',
  3: 'Average / औसत',
  4: 'Good / अच्छा',
  5: 'Excellent / उत्कृष्ट',
};

export default function WriteReviewModal({
  isOpen,
  onClose,
  reviewType,
  referenceId,
  itemName = 'Item',
  onReviewSubmitted,
}) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      toast.error('Please select a rating between 1 and 5 stars');
      return;
    }
    setSubmitting(true);
    try {
      await reviewsApi.submitReview({
        review_type: reviewType,
        reference_id: Number(referenceId),
        rating: Number(rating),
        review_title: reviewTitle.trim() || undefined,
        review_text: reviewText.trim() || undefined,
        is_anonymous: isAnonymous,
      });
      toast.success('Thank you! Your review has been published.');
      onClose();
      if (onReviewSubmitted) onReviewSubmitted();
    } catch {
      toast.error('Failed to submit review. You may have already reviewed this item.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
              <PenTool className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Write a Review</h3>
              <p className="text-[11px] text-slate-400 truncate max-w-xs">{itemName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          {/* Star Rating Picker */}
          <div>
            <label className="block font-bold text-slate-700 mb-2">Overall Rating *</label>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating || rating) >= star;
                  return (
                    <button
                      type="button"
                      key={star}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1 text-slate-300 hover:scale-110 transition-transform focus:outline-none"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          active ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-100'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="ml-2 text-xs font-bold text-slate-600">
                {STAR_LABELS[hoverRating || rating]}
              </span>
            </div>
          </div>

          {/* Review Title */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Headline / Summary</label>
            <input
              type="text"
              placeholder="e.g. Excellent tractor performance, very fuel efficient!"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              maxLength={255}
            />
          </div>

          {/* Review Text */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Detailed Experience</label>
            <textarea
              rows="4"
              placeholder="Share how the equipment or product performed in your field (plowing depth, delivery condition, operator support)..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              maxLength={3000}
            />
          </div>

          {/* Anonymous checkbox */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="anonymous-check"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 accent-emerald-600"
            />
            <label htmlFor="anonymous-check" className="text-slate-600 font-medium select-none cursor-pointer">
              Post review anonymously (hide my full name)
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-slate-600 font-bold hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold shadow-md shadow-emerald-600/20 flex items-center gap-1.5"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {submitting ? 'Submitting...' : 'Post Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
