import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { marketplaceApi } from '../../api/marketplaceApi';
import { useCartStore } from '../../context/useCartStore';
import { useAuthStore } from '../../context/useAuthStore';
import { initiateRazorpayPayment } from '../../utils/razorpay';
import { formatCurrency } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  MapPin, ShoppingBag, CreditCard, CheckCircle2, ChevronRight,
  Plus, Loader2, Package, Truck, Banknote, X, Home, Edit3
} from 'lucide-react';

// ── Step indicator ────────────────────────────────────────────────────────────
function Steps({ current }) {
  const steps = ['Delivery', 'Payment', 'Review'];
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
            i + 1 < current ? 'text-emerald-600' :
            i + 1 === current ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20' :
            'text-slate-400'
          }`}>
            {i + 1 < current ? <CheckCircle2 className="w-4 h-4" /> : <span className="w-4 h-4 flex items-center justify-center">{i + 1}</span>}
            {s}
          </div>
          {i < steps.length - 1 && (
            <div className={`flex-1 h-0.5 mx-1 ${i + 1 < current ? 'bg-emerald-500' : 'bg-slate-200'}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// ── Address Card ──────────────────────────────────────────────────────────────
function AddressCard({ addr, selected, onSelect }) {
  return (
    <button
      onClick={() => onSelect(addr.address_id)}
      className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
        selected ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-white hover:border-emerald-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-sm font-extrabold text-slate-900">{addr.full_name}</p>
            <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full font-bold border border-slate-200">
              {addr.address_type}
            </span>
            {addr.is_default && (
              <span className="text-[10px] px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full font-bold border border-emerald-200">Default</span>
            )}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {addr.address_line1}{addr.address_line2 ? `, ${addr.address_line2}` : ''},<br />
            {addr.village_city}, {addr.district}, {addr.state} — {addr.pincode}
          </p>
          <p className="text-xs text-slate-500 mt-1">📞 {addr.mobile_number}</p>
        </div>
        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${selected ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300'}`}>
          {selected && <div className="w-2 h-2 rounded-full bg-white" />}
        </div>
      </div>
    </button>
  );
}

// ── Add Address Form ──────────────────────────────────────────────────────────
function AddAddressForm({ onSaved, onCancel }) {
  const [form, setForm] = useState({
    address_type: 'HOME', full_name: '', mobile_number: '',
    address_line1: '', address_line2: '', village_city: '',
    taluka: '', district: '', state: '', pincode: '', country: 'India', is_default: false,
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name || !form.mobile_number || !form.address_line1 || !form.village_city || !form.district || !form.state || !form.pincode) {
      toast.error('Please fill all required fields.'); return;
    }
    setSaving(true);
    try {
      const addr = await marketplaceApi.createAddress(form);
      toast.success('Address saved!');
      onSaved(addr);
    } catch { /* handled */ } finally { setSaving(false); }
  };

  const field = (label, key, placeholder, required = true, type = 'text') => (
    <div>
      <label className="block text-xs font-bold text-slate-700 mb-1">{label}{required ? ' *' : ''}</label>
      <input type={type} value={form[key]} onChange={e => set(key, e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50" />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-3">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-extrabold text-slate-800">Add New Address</h3>
        <button type="button" onClick={onCancel} className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400"><X className="w-4 h-4" /></button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {field('Full Name', 'full_name', 'Recipient name')}
        {field('Mobile', 'mobile_number', '10-digit number')}
        {field('Address Line 1', 'address_line1', 'Street, Colony', true)}
        {field('Address Line 2', 'address_line2', 'Landmark (optional)', false)}
        {field('Village / City', 'village_city', 'e.g. Shirpur')}
        {field('District', 'district', 'e.g. Dhule')}
        {field('State', 'state', 'e.g. Maharashtra')}
        {field('Pincode', 'pincode', '6-digit PIN')}
      </div>
      <div className="flex items-center gap-2">
        <input type="checkbox" id="is_default" checked={form.is_default} onChange={e => set('is_default', e.target.checked)} className="accent-emerald-600" />
        <label htmlFor="is_default" className="text-xs text-slate-600 font-semibold">Set as default address</label>
      </div>
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel} className="flex-1 py-2.5 text-xs font-bold bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">Cancel</button>
        <button type="submit" disabled={saving} className="flex-1 py-2.5 text-xs font-bold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null} Save Address
        </button>
      </div>
    </form>
  );
}

// ── Main Checkout Page ────────────────────────────────────────────────────────
export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, resetCart } = useCartStore();
  const { user } = useAuthStore();
  const [step, setStep] = useState(1);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddr, setSelectedAddr] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (!cart?.items?.length) { navigate('/marketplace'); return; }
    const load = async () => {
      try {
        const addrs = await marketplaceApi.getAddresses();
        const list = Array.isArray(addrs) ? addrs : [];
        setAddresses(list);
        const def = list.find(a => a.is_default) || list[0];
        if (def) setSelectedAddr(def.address_id);
      } catch { /* handled */ } finally { setLoading(false); }
    };
    load();
  }, []);

  const handleAddressSaved = (addr) => {
    setAddresses(a => [...a, addr]);
    setSelectedAddr(addr.address_id);
    setShowAddForm(false);
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddr) { toast.error('Please select a delivery address.'); return; }
    setPlacing(true);
    try {
      const res = await marketplaceApi.checkout({ address_id: selectedAddr, payment_method: paymentMethod });
      const orderList = Array.isArray(res) ? res : [res];
      const primaryOrder = orderList[0];

      if (paymentMethod === 'ONLINE' && primaryOrder) {
        await initiateRazorpayPayment({
          payee_id: primaryOrder.seller_id,
          reference_type: 'MARKETPLACE_ORDER',
          reference_id: primaryOrder.order_id,
          amount: primaryOrder.total_amount,
          user,
          onSuccess: () => {
            resetCart();
            toast.success('🎉 Payment completed & order confirmed!');
            navigate('/my-orders');
          },
          onDismiss: () => {
            resetCart();
            toast('Order created! You can pay later from My Orders.', { icon: '📦' });
            navigate('/my-orders');
          },
        });
      } else {
        resetCart();
        toast.success('🎉 Order placed successfully!');
        navigate('/my-orders');
      }
    } catch { /* handled */ } finally { setPlacing(false); }
  };

  const items = cart?.items || [];
  const total = cart?.total_cart_amount ?? 0;

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/marketplace" className="hover:text-emerald-400">Marketplace</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Checkout</span>
          </div>
          <h1 className="text-2xl font-extrabold">Secure Checkout</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <Steps current={step} />

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main step content */}
          <div className="lg:col-span-2 space-y-4">

            {/* ── Step 1: Address ─────────────────────────────────────────── */}
            {step === 1 && (
              <div className="space-y-3">
                <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">Delivery Address</h2>
                {loading ? (
                  <div className="space-y-3">
                    {[1,2].map(n => <div key={n} className="h-24 bg-white rounded-2xl border border-slate-200 animate-pulse" />)}
                  </div>
                ) : (
                  <>
                    {addresses.map(addr => (
                      <AddressCard key={addr.address_id} addr={addr} selected={selectedAddr === addr.address_id} onSelect={setSelectedAddr} />
                    ))}
                    {!showAddForm && (
                      <button onClick={() => setShowAddForm(true)} className="w-full flex items-center gap-2 p-4 border-2 border-dashed border-slate-200 hover:border-emerald-400 rounded-2xl text-sm text-slate-500 hover:text-emerald-600 font-semibold transition-all">
                        <Plus className="w-4 h-4" /> Add New Address
                      </button>
                    )}
                    {showAddForm && <AddAddressForm onSaved={handleAddressSaved} onCancel={() => setShowAddForm(false)} />}
                  </>
                )}
                <button onClick={() => { if (selectedAddr) setStep(2); else toast.error('Select an address first.'); }}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2">
                  Continue to Payment <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* ── Step 2: Payment ─────────────────────────────────────────── */}
            {step === 2 && (
              <div className="space-y-3">
                <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">Payment Method</h2>
                {[
                  { method: 'COD', icon: Banknote, label: 'Cash on Delivery', desc: 'Pay when your order arrives at your doorstep' },
                  { method: 'ONLINE', icon: CreditCard, label: 'Online Payment', desc: 'Pay securely via UPI, Card, or Net Banking' },
                ].map(({ method, icon: Icon, label, desc }) => (
                  <button
                    key={method}
                    onClick={() => setPaymentMethod(method)}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${paymentMethod === method ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-white hover:border-emerald-300'}`}
                  >
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${paymentMethod === method ? 'bg-emerald-600' : 'bg-slate-100'}`}>
                      <Icon className={`w-5 h-5 ${paymentMethod === method ? 'text-white' : 'text-slate-500'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{label}</p>
                      <p className="text-xs text-slate-500">{desc}</p>
                    </div>
                    <div className={`ml-auto w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${paymentMethod === method ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300'}`}>
                      {paymentMethod === method && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                  </button>
                ))}
                <div className="flex gap-3 pt-1">
                  <button onClick={() => setStep(1)} className="flex-1 py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-2xl transition-all">← Back</button>
                  <button onClick={() => setStep(3)} className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2">
                    Review Order <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ── Step 3: Review + Place Order ────────────────────────────── */}
            {step === 3 && (
              <div className="space-y-4">
                <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">Order Review</h2>
                {/* Address summary */}
                {(() => {
                  const addr = addresses.find(a => a.address_id === selectedAddr);
                  return addr ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <MapPin className="w-4 h-4 text-emerald-500" />
                        <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Delivering to</p>
                      </div>
                      <p className="text-sm font-bold text-slate-900">{addr.full_name}</p>
                      <p className="text-xs text-slate-600">{addr.address_line1}, {addr.village_city}, {addr.district} — {addr.pincode}</p>
                    </div>
                  ) : null;
                })()}
                {/* Items */}
                <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
                  {items.map(item => (
                    <div key={item.cart_item_id} className="flex items-center gap-3 px-4 py-3">
                      <Package className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{item.product?.product_name}</p>
                        <p className="text-[10px] text-slate-400">{item.quantity} × {formatCurrency(item.unit_price)}</p>
                      </div>
                      <p className="text-xs font-extrabold text-slate-800">{formatCurrency(item.total_price)}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-3 pt-1">
                  <button onClick={() => setStep(2)} className="flex-1 py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-2xl transition-all">← Back</button>
                  <button onClick={handlePlaceOrder} disabled={placing}
                    className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 disabled:opacity-60">
                    {placing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    {placing ? 'Placing Order…' : 'Place Order'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary sidebar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 h-fit shadow-sm">
            <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-4">Order Summary</h3>
            <div className="space-y-2 mb-4">
              {items.map(item => (
                <div key={item.cart_item_id} className="flex justify-between text-xs">
                  <span className="text-slate-600 truncate mr-2">{item.product?.product_name} ×{item.quantity}</span>
                  <span className="font-bold text-slate-800 shrink-0">{formatCurrency(item.total_price)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-100 pt-3 flex justify-between items-center">
              <p className="text-sm font-extrabold text-slate-900">Total</p>
              <p className="text-xl font-extrabold text-emerald-600">{formatCurrency(total)}</p>
            </div>
            <p className="text-[10px] text-slate-400 mt-2">Payment: <strong>{paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online'}</strong></p>
          </div>
        </div>
      </div>
    </div>
  );
}
