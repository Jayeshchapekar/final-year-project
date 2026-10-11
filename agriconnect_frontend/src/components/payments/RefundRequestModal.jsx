import React, { useState } from 'react';
import { paymentsApi } from '../../api/paymentsApi';
import { formatCurrency } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import { RotateCcw, XCircle, Check, Loader2, DollarSign } from 'lucide-react';

export default function RefundRequestModal({
  isOpen,
  onClose,
  payment,
  onRefundRequested,
}) {
  const [refundType, setRefundType] = useState('FULL');
  const [refundAmount, setRefundAmount] = useState(payment?.amount || 0);
  const [refundReason, setRefundReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !payment) return null;

  const maxAmount = Number(payment.amount);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amt = refundType === 'FULL' ? maxAmount : Number(refundAmount);
    if (!amt || amt <= 0 || amt > maxAmount) {
      toast.error(`Refund amount must be between ₹1 and ${formatCurrency(maxAmount)}`);
      return;
    }
    if (!refundReason.trim()) {
      toast.error('Please specify a reason for the refund request');
      return;
    }

    setSubmitting(true);
    try {
      await paymentsApi.requestRefund({
        payment_id: payment.payment_id,
        refund_amount: amt,
        refund_type: refundType,
        refund_reason: refundReason.trim(),
      });
      toast.success('Refund request submitted for admin review');
      onClose();
      if (onRefundRequested) onRefundRequested();
    } catch {
      toast.error('Failed to submit refund request. A refund may already be pending.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-panel border border-sand max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-sand-light">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-charcoal-900">Request Refund</h3>
              <p className="text-[11px] text-charcoal-400 font-mono">Payment #{payment.payment_id}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-charcoal-400 hover:text-charcoal-600 rounded-lg">
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="p-3 bg-ivory-50 rounded-card border border-sand-light flex items-center justify-between">
            <span className="text-charcoal-500 font-bold">Original Paid Amount:</span>
            <span className="text-sm font-black text-charcoal-900">{formatCurrency(payment.amount)}</span>
          </div>

          <div>
            <label className="block font-bold text-charcoal-700 mb-1">Refund Type</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setRefundType('FULL');
                  setRefundAmount(maxAmount);
                }}
                className={`py-2 px-3 rounded-xl font-bold border text-center transition-all ${
                  refundType === 'FULL'
                    ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                    : 'bg-ivory-50 text-charcoal-700 border-sand hover:bg-ivory-100'
                }`}
              >
                Full Refund ({formatCurrency(maxAmount)})
              </button>
              <button
                type="button"
                onClick={() => setRefundType('PARTIAL')}
                className={`py-2 px-3 rounded-xl font-bold border text-center transition-all ${
                  refundType === 'PARTIAL'
                    ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                    : 'bg-ivory-50 text-charcoal-700 border-sand hover:bg-ivory-100'
                }`}
              >
                Partial Refund
              </button>
            </div>
          </div>

          {refundType === 'PARTIAL' && (
            <div>
              <label className="block font-bold text-charcoal-700 mb-1">Refund Amount (₹)</label>
              <input
                type="number"
                min="1"
                max={maxAmount}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-ivory-50 border border-sand rounded-xl font-bold text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>
          )}

          <div>
            <label className="block font-bold text-charcoal-700 mb-1">Reason for Refund Request *</label>
            <textarea
              rows="3"
              placeholder="State reason (e.g. Booking cancelled due to weather, damaged item received, defective product)..."
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-ivory-50 border border-sand rounded-xl text-charcoal-800 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-sand-light">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-charcoal-600 font-bold hover:bg-ivory-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold shadow-md shadow-amber-600/20 flex items-center gap-1.5"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {submitting ? 'Submitting...' : 'Submit Claim'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
