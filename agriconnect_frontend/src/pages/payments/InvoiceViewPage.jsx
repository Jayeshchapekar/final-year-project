import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { paymentsApi } from '../../api/paymentsApi';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  FileText, Printer, ArrowLeft, Download, ShieldCheck,
  CheckCircle2, Building2, User, Calendar, DollarSign, Loader2
} from 'lucide-react';

export default function InvoiceViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    setLoading(true);
    try {
      const data = await paymentsApi.getInvoiceById(id);
      setInvoice(data);
    } catch {
      toast.error('Invoice not found or unauthorized');
      navigate('/payments');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory-50 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 text-forest-700 animate-spin mx-auto" />
          <p className="text-xs font-bold text-charcoal-500">Loading GST Tax Invoice #{id}...</p>
        </div>
      </div>
    );
  }

  if (!invoice) return null;

  return (
    <div className="bg-ivory-100 min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      {/* Top Action Bar (hidden on print) */}
      <div className="max-w-4xl mx-auto mb-6 flex items-center justify-between print:hidden">
        <Link
          to="/payments"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-charcoal-600 hover:text-forest-800 bg-white px-3 py-2 rounded-xl border border-sand shadow-xs transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Payments Ledger
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-forest-800 hover:bg-forest-700 px-4 py-2 rounded-xl shadow-sm transition-all hover:scale-[1.02]"
          >
            <Printer className="w-4 h-4" />
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Invoice Document Paper */}
      <div className="max-w-4xl mx-auto bg-white rounded-panel border border-sand p-8 sm:p-12 shadow-xl print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-full">
        
        {/* Document Header */}
        <div className="flex items-start justify-between border-b border-sand pb-8 gap-6 flex-wrap">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-card bg-forest-800 text-white font-black text-xl flex items-center justify-center shadow-md">
                🌱
              </div>
              <div>
                <h1 className="text-xl font-black text-charcoal-900 tracking-tight">AgriConnect India</h1>
                <p className="text-[11px] font-semibold text-forest-800">Digital Agriculture & Equipment Escrow</p>
              </div>
            </div>
            <div className="text-[11px] text-charcoal-500 mt-3 space-y-0.5 font-medium">
              <p>AgriConnect Services Private Limited</p>
              <p>GSTIN: <strong>27AAACA9999P1ZV</strong> (Maharashtra)</p>
              <p>SAC Code: <strong>9986</strong> (Support services to agriculture)</p>
              <p>Email: support@agriconnect.in | Helpline: 1800-3000-2434</p>
            </div>
          </div>

          <div className="text-right space-y-1">
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-forest-50 text-forest-800 border border-forest-200 text-xs font-black uppercase rounded-full tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5" /> Official Tax Invoice
            </span>
            <h2 className="text-lg font-black text-charcoal-900 pt-1">#{invoice.invoice_number}</h2>
            <p className="text-xs text-charcoal-500 font-semibold">
              Invoice Date: <strong>{formatDate(invoice.invoice_date || invoice.created_at)}</strong>
            </p>
            <p className="text-[11px] text-charcoal-400 font-mono">Payment Ref: #{invoice.payment_id}</p>
          </div>
        </div>

        {/* Bill To & Supplier Info */}
        <div className="grid sm:grid-cols-2 gap-6 py-6 border-b border-sand text-xs">
          <div className="space-y-1.5 p-4 rounded-card bg-ivory-50/70 border border-sand-light">
            <h3 className="font-bold text-charcoal-900 uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
              <User className="w-3.5 h-3.5 text-forest-700" /> Billed To (Customer)
            </h3>
            <p className="font-bold text-charcoal-800">User ID: {invoice.customer_id}</p>
            <p className="text-charcoal-600 leading-relaxed font-medium">
              {invoice.billing_address || 'Registered Farmer Address, India'}
            </p>
            <p className="text-[10px] text-charcoal-400 font-mono">Place of Supply: Maharashtra (27)</p>
          </div>

          <div className="space-y-1.5 p-4 rounded-card bg-ivory-50/70 border border-sand-light">
            <h3 className="font-bold text-charcoal-900 uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
              <Building2 className="w-3.5 h-3.5 text-indigo-600" /> Seller / Service Provider
            </h3>
            <p className="font-bold text-charcoal-800">Merchant ID: {invoice.seller_id}</p>
            <p className="text-charcoal-600 font-medium">
              GSTIN: {invoice.seller_gst_number || 'Composition / Exempt Farmer Scheme'}
            </p>
            <p className="text-charcoal-600 font-medium">Transaction ID: #{invoice.transaction_id}</p>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="py-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b-2 border-sand text-charcoal-500 font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-2">#</th>
                <th className="py-3 px-2">Item Description</th>
                <th className="py-3 px-2 text-center">Qty / Unit</th>
                <th className="py-3 px-2 text-right">Unit Price</th>
                <th className="py-3 px-2 text-right">GST %</th>
                <th className="py-3 px-2 text-right">Tax (₹)</th>
                <th className="py-3 px-2 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-charcoal-700">
              {invoice.items && invoice.items.length > 0 ? (
                invoice.items.map((item, idx) => (
                  <tr key={item.invoice_item_id || idx} className="hover:bg-ivory-50/50">
                    <td className="py-3.5 px-2 font-bold text-charcoal-400">{idx + 1}</td>
                    <td className="py-3.5 px-2">
                      <p className="font-bold text-charcoal-900">{item.item_name}</p>
                      {item.item_description && (
                        <p className="text-[10px] text-charcoal-400">{item.item_description}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-2 text-center font-bold">
                      {Number(item.quantity)} {item.unit || 'unit'}
                    </td>
                    <td className="py-3.5 px-2 text-right">{formatCurrency(item.unit_price)}</td>
                    <td className="py-3.5 px-2 text-right font-bold text-charcoal-600">
                      {Number(item.tax_percentage || 0)}%
                    </td>
                    <td className="py-3.5 px-2 text-right text-charcoal-600">
                      {formatCurrency(item.tax_amount || 0)}
                    </td>
                    <td className="py-3.5 px-2 text-right font-bold text-charcoal-900">
                      {formatCurrency(item.line_total)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="py-3.5 px-2 font-bold text-charcoal-400">1</td>
                  <td className="py-3.5 px-2">
                    <p className="font-bold text-charcoal-900">Agriculture Escrow Payment</p>
                    <p className="text-[10px] text-charcoal-400">Equipment Rental / Crop Product Order</p>
                  </td>
                  <td className="py-3.5 px-2 text-center font-bold">1 order</td>
                  <td className="py-3.5 px-2 text-right">{formatCurrency(invoice.subtotal)}</td>
                  <td className="py-3.5 px-2 text-right font-bold text-charcoal-600">18%</td>
                  <td className="py-3.5 px-2 text-right text-charcoal-600">{formatCurrency(invoice.tax_amount)}</td>
                  <td className="py-3.5 px-2 text-right font-bold text-charcoal-900">
                    {formatCurrency(invoice.total_amount)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Calculation Totals */}
        <div className="border-t-2 border-sand pt-4 flex flex-col sm:flex-row items-start justify-between gap-6">
          <div className="text-[11px] text-charcoal-500 space-y-1 max-w-sm">
            <p className="font-bold text-charcoal-700">Notes & Terms:</p>
            <p>1. This is a computer-generated tax invoice and requires no physical signature.</p>
            <p>2. Escrow amount disbursed according to AgriConnect Settlement Protocol.</p>
            <p>3. For dispute queries or invoice corrections, email billing@agriconnect.in.</p>
          </div>

          <div className="w-full sm:w-72 space-y-2 text-xs">
            <div className="flex justify-between text-charcoal-600">
              <span>Subtotal:</span>
              <span className="font-bold">{formatCurrency(invoice.subtotal)}</span>
            </div>
            {Number(invoice.discount_amount) > 0 && (
              <div className="flex justify-between text-forest-700 font-bold">
                <span>Discount:</span>
                <span>-{formatCurrency(invoice.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-charcoal-600">
              <span>GST (CGST 9% + SGST 9%):</span>
              <span className="font-bold">{formatCurrency(invoice.tax_amount)}</span>
            </div>
            <div className="flex justify-between text-base font-black text-charcoal-900 pt-2 border-t border-sand">
              <span>Total Amount Paid:</span>
              <span className="text-forest-800">{formatCurrency(invoice.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* Footer Stamp */}
        <div className="mt-12 pt-6 border-t border-sand-light flex items-center justify-between text-[11px] text-charcoal-400">
          <div className="flex items-center gap-1 text-forest-800 font-bold">
            <ShieldCheck className="w-4 h-4" /> 100% Escrow Verified & Digitally Certified
          </div>
          <span>AgriConnect Digital Platform • India</span>
        </div>

      </div>
    </div>
  );
}
