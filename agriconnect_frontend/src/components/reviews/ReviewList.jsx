import React, { useState, useCallback } from 'react';
import { reviewsApi } from '../../api/reviewsApi';
import { formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  Star, ThumbsUp, ShieldCheck, CornerDownRight, MessageSquare,
  Check, Loader2, MessageCircle
} from 'lucide-react';

// ── Memoized Review Item Row ──────────────────────────────────────────────────
const ReviewItem = React.memo(function ReviewItem({
  rev,
  onHelpful,
  isHelpfulLoading,
  canReply,
  onReplySubmit,
  submittingReply,
}) {
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState('');

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const success = await onReplySubmit(rev.review_id, replyText.trim());
    if (success) {
      setReplying(false);
      setReplyText('');
    }
  };

  return (
    <div className="bg-white rounded-panel border border-sand p-6 shadow-sm hover:border-sand transition-all space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-ivory-100 text-charcoal-700 font-bold text-xs flex items-center justify-center border border-sand shadow-inner">
            {rev.is_anonymous
              ? 'A'
              : (rev.reviewer?.first_name?.[0]?.toUpperCase() || 'U')}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-charcoal-900">
                {rev.is_anonymous
                  ? 'Anonymous Farmer'
                  : `${rev.reviewer?.first_name || 'Farmer'} ${rev.reviewer?.last_name || ''}`}
              </h4>
              {rev.is_verified && (
                <span className="inline-flex items-center gap-1 text-[10px] font-black text-forest-800 bg-forest-50 px-2 py-0.5 rounded-full border border-forest-200">
                  <ShieldCheck className="w-3 h-3" /> Verified Transaction
                </span>
              )}
            </div>
            <p className="text-[10px] text-charcoal-400 font-medium mt-0.5">
              Reviewed on {formatDate(rev.created_at)}
            </p>
          </div>
        </div>

        {/* Stars */}
        <div className="flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-100">
          <div className="flex">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-3.5 h-3.5 ${
                  star <= rev.rating
                    ? 'text-harvest fill-harvest'
                    : 'text-slate-200 fill-slate-100'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-black text-amber-900 ml-1">{rev.rating}.0</span>
        </div>
      </div>

      {/* Title & Body */}
      {rev.review_title && (
        <h5 className="text-xs font-bold text-charcoal-900 leading-snug">
          {rev.review_title}
        </h5>
      )}

      {rev.review_text && (
        <p className="text-xs text-charcoal-600 leading-relaxed">
          {rev.review_text}
        </p>
      )}

      {/* Action Row: Helpful button & Owner Reply Trigger */}
      <div className="flex items-center justify-between pt-2 border-t border-sand-light text-xs">
        <button
          onClick={() => onHelpful(rev.review_id)}
          disabled={isHelpfulLoading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-charcoal-600 hover:bg-ivory-50 border border-sand hover:border-sand font-semibold transition-colors"
        >
          <ThumbsUp className="w-3.5 h-3.5 text-charcoal-400" />
          <span>Helpful</span>
          {rev.helpful_count > 0 && (
            <span className="font-bold text-charcoal-900 ml-0.5">({rev.helpful_count})</span>
          )}
        </button>

        {canReply && (
          <button
            onClick={() => {
              setReplying((p) => !p);
              setReplyText('');
            }}
            className="text-forest-800 hover:text-forest-800 font-bold flex items-center gap-1"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            {replying ? 'Cancel Reply' : 'Reply as Owner / Seller'}
          </button>
        )}
      </div>

      {/* Inline Reply Form for Owner / Seller */}
      {replying && (
        <form onSubmit={handleFormSubmit} className="pt-3 space-y-2">
          <textarea
            rows="3"
            placeholder="Write your official response to this customer..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-ivory-50 border border-sand rounded-card text-xs text-charcoal-800 font-medium focus:outline-none focus:ring-2 focus:ring-forest-600"
            required
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submittingReply}
              className="px-4 py-2 bg-forest-800 hover:bg-forest-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center gap-1.5"
            >
              {submittingReply ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {submittingReply ? 'Posting...' : 'Post Official Reply'}
            </button>
          </div>
        </form>
      )}

      {/* Existing Replies List */}
      {rev.replies && rev.replies.length > 0 && (
        <div className="space-y-2 pt-2">
          {rev.replies.map((reply) => (
            <div
              key={reply.reply_id}
              className="p-3.5 bg-ivory-50 rounded-card border border-sand-light flex items-start gap-2.5"
            >
              <CornerDownRight className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-forest-900 bg-forest-100/70 px-2 py-0.5 rounded-md">
                    Official Response from Seller / Owner
                  </span>
                  <span className="text-[10px] text-charcoal-400">
                    {formatDate(reply.created_at)}
                  </span>
                </div>
                <p className="text-xs text-charcoal-700 leading-relaxed font-medium">
                  {reply.reply_text}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

function ReviewListComponent({
  reviews = [],
  onRefresh,
  canReply = false,
  emptyMessage = 'No customer reviews yet. Be the first to share your experience!',
}) {
  const [helpfulLoadingId, setHelpfulLoadingId] = useState(null);
  const [submittingReply, setSubmittingReply] = useState(false);

  const handleHelpful = useCallback(async (reviewId) => {
    setHelpfulLoadingId(reviewId);
    try {
      await reviewsApi.markHelpful(reviewId);
      toast.success('Marked review as helpful');
      if (onRefresh) onRefresh();
    } catch {
      toast.error('Unable to record vote. You may have already voted.');
    } finally {
      setHelpfulLoadingId(null);
    }
  }, [onRefresh]);

  const handleReplySubmit = useCallback(async (reviewId, replyText) => {
    setSubmittingReply(true);
    try {
      await reviewsApi.submitReply(reviewId, { reply_text: replyText });
      toast.success('Official reply posted successfully');
      if (onRefresh) onRefresh();
      return true;
    } catch {
      toast.error('Failed to post reply');
      return false;
    } finally {
      setSubmittingReply(false);
    }
  }, [onRefresh]);

  if (!reviews || reviews.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-panel border border-dashed border-sand">
        <MessageCircle className="w-10 h-10 text-charcoal-400 mx-auto mb-2" />
        <h4 className="text-sm font-bold text-charcoal-700">No Reviews Yet</h4>
        <p className="text-xs text-charcoal-400 mt-1 max-w-sm mx-auto">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((rev) => (
        <ReviewItem
          key={rev.review_id}
          rev={rev}
          onHelpful={handleHelpful}
          isHelpfulLoading={helpfulLoadingId === rev.review_id}
          canReply={canReply}
          onReplySubmit={handleReplySubmit}
          submittingReply={submittingReply}
        />
      ))}
    </div>
  );
}

const ReviewList = React.memo(ReviewListComponent);
export default ReviewList;
