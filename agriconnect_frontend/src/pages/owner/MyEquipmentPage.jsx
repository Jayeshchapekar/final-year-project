import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { equipmentApi } from '../../api/equipmentApi';
import { referenceDataCache } from '../../utils/referenceDataCache';
import { validateUploadFile, createSafeObjectUrl } from '../../utils/fileValidation';
import { formatCurrency } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  Tractor, Plus, ChevronRight, Trash2, Edit, Image as ImageIcon,
  RefreshCw, Package, CheckCircle, Circle, X, Upload, IndianRupee,
  ChevronLeft, Settings, AlertCircle, ToggleLeft, ToggleRight,
  CalendarDays, ArrowRight, Search, Loader2
} from 'lucide-react';

// ─── Step Indicator ────────────────────────────────────────────────────────────
const StepIndicator = memo(function StepIndicator({ step, total }) {
  return (
    <div className="flex items-center gap-0 mb-6">
      {Array.from({ length: total }).map((_, i) => (
        <React.Fragment key={i}>
          <div className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold border-2 transition-all ${
            i + 1 < step ? 'bg-forest-800 border-forest-700 text-white' :
            i + 1 === step ? 'bg-white border-forest-700 text-forest-700' :
            'bg-white border-sand text-charcoal-400'
          }`}>
            {i + 1 < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
          </div>
          {i < total - 1 && (
            <div className={`flex-1 h-0.5 mx-1 transition-all ${i + 1 < step ? 'bg-forest-500' : 'bg-ivory-200'}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
});

// ─── Add Equipment Wizard Modal ────────────────────────────────────────────────
const AddEquipmentModal = memo(function AddEquipmentModal({ onClose, onSuccess }) {
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState(null);
  const fileInputRef = useRef();

  const [form, setForm] = useState({
    category_id: '',
    equipment_name: '',
    brand_name: '',
    description: '',
    operator_requirement: 'BOTH',
    operator_charge: '',
  });

  const [pricingRows, setPricingRows] = useState([{ service_id: '', price: '' }]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [cats, svcs] = await Promise.all([
          referenceDataCache.getOrFetch('equipment-categories', () => equipmentApi.getCategories().catch(() => [])),
          referenceDataCache.getOrFetch('equipment-services', () => equipmentApi.getServices().catch(() => [])),
        ]);
        setCategories(Array.isArray(cats) ? cats : []);
        setServices(Array.isArray(svcs) ? svcs : []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleFormChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handlePricingChange = (i, field, value) => {
    setPricingRows(rows => rows.map((r, idx) => idx === i ? { ...r, [field]: value } : r));
  };

  const addPricingRow = () => {
    setPricingRows(rows => [...rows, { service_id: '', price: '' }]);
  };

  const removePricingRow = (i) => {
    setPricingRows(rows => rows.filter((_, idx) => idx !== i));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateUploadFile(file, { maxSizeBytes: 5 * 1024 * 1024 });
    if (!validation.valid) {
      toast.error(validation.error);
      e.target.value = '';
      return;
    }
    setImageFile(file);
    setImagePreview((prev) => createSafeObjectUrl(file, prev));
  };

  // ── Step 1: Basic info validation & submit → Step 2
  const handleStep1Next = () => {
    if (!form.category_id || !form.equipment_name.trim() || !form.brand_name.trim()) {
      toast.error('Please fill in Category, Equipment Name, and Brand.');
      return;
    }
    setStep(2);
  };

  // ── Step 2: Pricing validation → Create equipment
  const handleStep2Next = async () => {
    const validPricing = pricingRows.filter(r => r.service_id && r.price);
    if (validPricing.length === 0) {
      toast.error('Add at least one service pricing row.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        operator_charge: form.operator_charge ? Number(form.operator_charge) : null,
        pricing: validPricing.map(r => ({
          service_id: Number(r.service_id),
          price: Number(r.price),
        })),
      };
      const res = await equipmentApi.createEquipment(payload);
      const newId = res?.id || res?.equipment_id;
      setCreatedId(newId);
      toast.success('Equipment created! Now upload an image.');
      setStep(3);
    } catch {
      // handled by interceptor
    } finally {
      setSubmitting(false);
    }
  };

  // ── Step 3: Image upload (optional)
  const handleImageUpload = async () => {
    if (!imageFile || !createdId) {
      onSuccess();
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('file', imageFile);
      await equipmentApi.uploadEquipmentImage(createdId, fd);
      toast.success('Image uploaded successfully!');
    } catch {
      toast.error('Image upload failed, but equipment was created.');
    } finally {
      setSubmitting(false);
      onSuccess();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-panel shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-sand-light">
          <div>
            <h2 className="text-base font-bold text-charcoal-900">Add New Equipment</h2>
            <p className="text-xs text-charcoal-400 mt-0.5">
              Step {step} of 3 — {step === 1 ? 'Basic Details' : step === 2 ? 'Service Pricing' : 'Upload Image'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-ivory-100 text-charcoal-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5">
          <StepIndicator step={step} total={3} />

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-forest-700 animate-spin" />
            </div>
          ) : (

            /* ── Step 1 ── */
            step === 1 ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 mb-1.5">Category *</label>
                  <select
                    name="category_id"
                    value={form.category_id}
                    onChange={handleFormChange}
                    className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-600 bg-ivory-50"
                  >
                    <option value="">Select category...</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.category_name || c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 mb-1.5">Equipment Name *</label>
                  <input
                    name="equipment_name"
                    value={form.equipment_name}
                    onChange={handleFormChange}
                    placeholder="e.g. John Deere 5310 Tractor"
                    className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 bg-ivory-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 mb-1.5">Brand Name *</label>
                  <input
                    name="brand_name"
                    value={form.brand_name}
                    onChange={handleFormChange}
                    placeholder="e.g. John Deere"
                    className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 bg-ivory-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-charcoal-700 mb-1.5">Description</label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleFormChange}
                    placeholder="Describe your equipment, its condition, and capabilities..."
                    rows={3}
                    className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 bg-ivory-50 resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 mb-1.5">Operator Requirement</label>
                    <select
                      name="operator_requirement"
                      value={form.operator_requirement}
                      onChange={handleFormChange}
                      className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 bg-ivory-50"
                    >
                      <option value="BOTH">Both (Optional)</option>
                      <option value="WITH_OPERATOR_ONLY">With Operator Only</option>
                      <option value="WITHOUT_OPERATOR_ONLY">Without Operator</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 mb-1.5">Operator Charge (₹/day)</label>
                    <input
                      name="operator_charge"
                      type="number"
                      value={form.operator_charge}
                      onChange={handleFormChange}
                      placeholder="e.g. 500"
                      className="w-full px-3 py-2.5 border border-sand rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-forest-600 bg-ivory-50"
                    />
                  </div>
                </div>
                <button
                  onClick={handleStep1Next}
                  className="w-full py-3 bg-forest-800 hover:bg-forest-700 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  Next: Service Pricing <ChevronRight className="w-4 h-4" />
                </button>
              </div>

            /* ── Step 2 ── */
            ) : step === 2 ? (
              <div className="space-y-4">
                <p className="text-xs text-charcoal-500 bg-ivory-50 rounded-xl px-3 py-2 border border-sand">
                  Add the services your equipment supports and the price you charge per unit.
                </p>
                <div className="space-y-2">
                  {pricingRows.map((row, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <select
                        value={row.service_id}
                        onChange={e => handlePricingChange(i, 'service_id', e.target.value)}
                        className="flex-1 px-3 py-2.5 border border-sand rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 bg-ivory-50"
                      >
                        <option value="">Select service...</option>
                        {services.map(s => (
                          <option key={s.id} value={s.id}>{s.service_name || s.name} ({s.unit || 'unit'})</option>
                        ))}
                      </select>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs text-charcoal-400 font-bold">₹</span>
                        <input
                          type="number"
                          value={row.price}
                          onChange={e => handlePricingChange(i, 'price', e.target.value)}
                          placeholder="Price"
                          className="w-28 pl-7 pr-3 py-2.5 border border-sand rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 bg-ivory-50"
                        />
                      </div>
                      <button
                        onClick={() => removePricingRow(i)}
                        disabled={pricingRows.length === 1}
                        className="p-2 rounded-xl hover:bg-red-50 text-charcoal-400 hover:text-red-500 transition-colors disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={addPricingRow}
                  className="w-full py-2 border-2 border-dashed border-sand hover:border-forest-500 text-xs text-charcoal-500 hover:text-forest-700 font-semibold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Service Row
                </button>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setStep(1)}
                    className="flex-1 py-3 bg-ivory-100 hover:bg-ivory-200 text-charcoal-700 font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <ChevronLeft className="w-4 h-4" /> Back
                  </button>
                  <button
                    onClick={handleStep2Next}
                    disabled={submitting}
                    className="flex-1 py-3 bg-forest-800 hover:bg-forest-700 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    Create Equipment <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

            /* ── Step 3 ── */
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-charcoal-500 bg-forest-50 rounded-xl px-3 py-2 border border-forest-200 text-forest-800 font-semibold">
                  ✅ Equipment created! Upload a photo to make it stand out. You can skip this and add it later.
                </p>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-sand hover:border-forest-500 rounded-card p-8 flex flex-col items-center gap-3 cursor-pointer transition-all group"
                >
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Selected farm equipment photo preview"
                      loading="lazy"
                      decoding="async"
                      className="w-32 h-32 object-cover rounded-xl shadow-md"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-card bg-ivory-100 group-hover:bg-forest-50 flex items-center justify-center transition-colors">
                      <Upload className="w-7 h-7 text-charcoal-400 group-hover:text-forest-600 transition-colors" />
                    </div>
                  )}
                  <div className="text-center">
                    <p className="text-sm font-bold text-charcoal-700">{imagePreview ? 'Change Photo' : 'Upload Equipment Photo'}</p>
                    <p className="text-xs text-charcoal-400 mt-0.5">JPG, PNG, WEBP · Max 5MB</p>
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={onSuccess}
                    className="flex-1 py-3 bg-ivory-100 hover:bg-ivory-200 text-charcoal-700 font-bold rounded-xl transition-colors"
                  >
                    Skip for Now
                  </button>
                  <button
                    onClick={handleImageUpload}
                    disabled={submitting}
                    className="flex-1 py-3 bg-forest-800 hover:bg-forest-700 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    Upload & Finish
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
});

// ─── Equipment Card ─────────────────────────────────────────────────────────────
const EquipmentCard = memo(function EquipmentCard({ equipment, onDelete, onAvailability }) {
  const [deleting, setDeleting] = useState(false);
  const isActive = equipment.status === 'AVAILABLE' || equipment.is_active !== false;

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to remove this listing?')) return;
    setDeleting(true);
    try {
      await equipmentApi.deleteEquipment(equipment.id);
      toast.success('Equipment removed.');
      onDelete(equipment.id);
    } catch {
      // handled by interceptor
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-white rounded-card border border-sand overflow-hidden hover:shadow-md transition-all group">
      {/* Image area */}
      <div className="relative h-36 bg-ivory-100 border-b border-sand-light flex items-center justify-center overflow-hidden">
        {equipment.images?.[0]?.image_url ? (
          <img
            src={equipment.images[0].image_url}
            alt={equipment.equipment_name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <Tractor className="w-12 h-12 text-forest-200" />
        )}
        <div className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-bold border ${isActive ? 'bg-forest-100 text-forest-800 border-forest-200' : 'bg-ivory-100 text-charcoal-500 border-sand'}`}>
          {isActive ? 'Active' : 'Inactive'}
        </div>
      </div>

      <div className="p-4">
        <p className="text-sm font-bold text-charcoal-900 truncate">{equipment.equipment_name}</p>
        <p className="text-xs text-forest-700 font-semibold mt-0.5">{equipment.brand_name}</p>
        {equipment.category?.category_name && (
          <p className="text-[10px] text-charcoal-400 mt-1 uppercase tracking-wider">{equipment.category.category_name}</p>
        )}

        {/* Pricing preview */}
        {equipment.pricing?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {equipment.pricing.slice(0, 2).map((p, i) => (
              <span key={i} className="text-[10px] px-2 py-0.5 bg-ivory-50 border border-sand rounded-full text-charcoal-600 font-semibold">
                {formatCurrency(p.price)}
              </span>
            ))}
            {equipment.pricing.length > 2 && (
              <span className="text-[10px] px-2 py-0.5 bg-ivory-50 border border-sand rounded-full text-charcoal-500">
                +{equipment.pricing.length - 2} more
              </span>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-sand-light">
          <button
            onClick={() => onAvailability(equipment.id)}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-forest-50 hover:bg-forest-100 text-forest-800 text-xs font-bold rounded-xl transition-colors border border-forest-200"
          >
            <CalendarDays className="w-3.5 h-3.5" /> Availability
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="p-2 text-charcoal-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-100"
          >
            {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
});

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function MyEquipmentPage() {
  const navigate = useNavigate();
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);
  const [searchQ, setSearchQ] = useState('');

  const fetchEquipment = useCallback(async () => {
    setLoading(true);
    try {
      const res = await equipmentApi.getMyEquipment();
      setEquipment(Array.isArray(res) ? res : []);
    } catch {
      toast.error('Failed to load equipment');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEquipment(); }, [fetchEquipment]);

  const handleDelete = useCallback((id) => setEquipment(eq => eq.filter(e => e.id !== id)), []);
  const handleAvailability = useCallback((id) => navigate(`/owner/equipment/${id}/availability`), [navigate]);

  const filtered = useMemo(() => {
    if (!searchQ) return equipment;
    const lower = searchQ.toLowerCase();
    return equipment.filter(e =>
      e.equipment_name?.toLowerCase().includes(lower) ||
      e.brand_name?.toLowerCase().includes(lower)
    );
  }, [equipment, searchQ]);

  return (
    <div className="bg-ivory-50 min-h-screen">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-charcoal-400 mb-4">
            <Link to="/" className="hover:text-forest-400">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <Link to="/owner/dashboard" className="hover:text-forest-400">Owner Dashboard</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">My Equipment</span>
          </div>
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-forest-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <Package className="w-3.5 h-3.5" /> Equipment Management
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold">My Equipment Listings</h1>
              <p className="text-charcoal-400 text-sm mt-1">
                {equipment.length} listing{equipment.length !== 1 ? 's' : ''} · Manage, add, and track your machinery.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={fetchEquipment} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all">
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
              <button
                onClick={() => setShowWizard(true)}
                className="flex items-center gap-2 px-4 py-2 bg-forest-800 hover:bg-forest-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-900/30 transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Add Equipment
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Search */}
        <div className="relative mb-6 max-w-xs">
          <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search equipment..."
            value={searchQ}
            onChange={e => setSearchQ(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-sand rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-forest-600 shadow-sm"
          />
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[1,2,3,4].map(n => (
              <div key={n} className="h-64 rounded-card bg-white border border-sand animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-card border border-dashed border-sand">
            <div className="w-16 h-16 rounded-card bg-ivory-100 flex items-center justify-center mx-auto mb-4 border border-forest-100">
              <Tractor className="w-8 h-8 text-forest-200" />
            </div>
            <h3 className="text-base font-bold text-charcoal-700">
              {searchQ ? 'No matching equipment' : 'No equipment listed yet'}
            </h3>
            <p className="text-xs text-charcoal-400 mt-1 max-w-xs mx-auto leading-relaxed">
              {searchQ ? 'Try a different search term.' : 'Add your first equipment listing and start earning from rentals!'}
            </p>
            {!searchQ && (
              <button
                onClick={() => setShowWizard(true)}
                className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 bg-forest-800 hover:bg-forest-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all hover:scale-105"
              >
                <Plus className="w-3.5 h-3.5" /> Add Your First Equipment
              </button>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map(eq => (
              <EquipmentCard
                key={eq.id}
                equipment={eq}
                onDelete={handleDelete}
                onAvailability={handleAvailability}
              />
            ))}
          </div>
        )}
      </div>

      {/* Wizard Modal */}
      {showWizard && (
        <AddEquipmentModal
          onClose={() => setShowWizard(false)}
          onSuccess={() => { setShowWizard(false); fetchEquipment(); }}
        />
      )}
    </div>
  );
}
