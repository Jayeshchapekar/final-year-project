import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { equipmentApi } from '../../api/equipmentApi';
import { formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  CalendarDays, ChevronRight, RefreshCw, Plus, Trash2, Loader2,
  CheckCircle2, XCircle, AlertCircle, Clock, ArrowLeft
} from 'lucide-react';

// ─── Slot Card ─────────────────────────────────────────────────────────────────
function SlotCard({ slot, onDelete, deleting }) {
  const isBlocked = slot.status === 'BLOCKED';
  return (
    <div className={`bg-white rounded-2xl border p-4 flex items-center gap-4 hover:shadow-md transition-all ${isBlocked ? 'border-red-200' : 'border-emerald-200'}`}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isBlocked ? 'bg-red-100' : 'bg-emerald-100'}`}>
        {isBlocked
          ? <XCircle className="w-5 h-5 text-red-500" />
          : <CheckCircle2 className="w-5 h-5 text-emerald-600" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold border ${isBlocked ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
            {isBlocked ? 'BLOCKED' : 'AVAILABLE'}
          </span>
        </div>
        <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-600 flex-wrap">
          <span className="flex items-center gap-1">
            <CalendarDays className="w-3 h-3 text-emerald-500" />
            <strong>From:</strong> {formatDate(slot.available_from)}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-emerald-500" />
            <strong>To:</strong> {formatDate(slot.available_to)}
          </span>
        </div>
        {slot.reason && (
          <p className="text-[10px] text-slate-400 mt-1 italic">"{slot.reason}"</p>
        )}
      </div>
      <button
        onClick={() => onDelete(slot.id)}
        disabled={deleting === slot.id}
        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-100"
      >
        {deleting === slot.id
          ? <Loader2 className="w-4 h-4 animate-spin" />
          : <Trash2 className="w-4 h-4" />
        }
      </button>
    </div>
  );
}

// ─── Add Slot Form ─────────────────────────────────────────────────────────────
function AddSlotForm({ equipmentId, onAdded }) {
  const [form, setForm] = useState({
    available_from: '',
    available_to: '',
    status: 'BLOCKED',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.available_from || !form.available_to) {
      toast.error('Please select both start and end dates.');
      return;
    }
    if (new Date(form.available_from) >= new Date(form.available_to)) {
      toast.error('End date must be after start date.');
      return;
    }
    setSubmitting(true);
    try {
      await equipmentApi.addAvailability(equipmentId, form);
      toast.success('Slot added successfully!');
      setForm({ available_from: '', available_to: '', status: 'BLOCKED', reason: '' });
      onAdded();
    } catch {
      // handled by interceptor
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
        <div className="flex items-center gap-2">
          <Plus className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-extrabold text-slate-800">Add New Slot</h3>
        </div>
        <p className="text-xs text-slate-400 mt-0.5">Block dates for maintenance or mark as available.</p>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">From *</label>
            <input
              type="datetime-local"
              name="available_from"
              value={form.available_from}
              onChange={handleChange}
              required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">To *</label>
            <input
              type="datetime-local"
              name="available_to"
              value={form.available_to}
              onChange={handleChange}
              required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">Status</label>
          <div className="grid grid-cols-2 gap-2">
            {['BLOCKED', 'AVAILABLE'].map(s => (
              <label
                key={s}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border cursor-pointer transition-all ${
                  form.status === s
                    ? s === 'BLOCKED' ? 'bg-red-50 border-red-300 text-red-700' : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="status"
                  value={s}
                  checked={form.status === s}
                  onChange={handleChange}
                  className="hidden"
                />
                {s === 'BLOCKED'
                  ? <XCircle className="w-3.5 h-3.5" />
                  : <CheckCircle2 className="w-3.5 h-3.5" />
                }
                <span className="text-xs font-bold">{s === 'BLOCKED' ? 'Blocked' : 'Available'}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Reason <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <textarea
            name="reason"
            value={form.reason}
            onChange={handleChange}
            placeholder="e.g. Annual maintenance, holiday, already booked externally..."
            rows={2}
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 disabled:opacity-60"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Add Slot
        </button>
      </form>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function AvailabilityPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');

  const fetchSlots = async () => {
    setLoading(true);
    try {
      const res = await equipmentApi.getAvailability(id);
      setSlots(Array.isArray(res) ? res : []);
    } catch {
      toast.error('Failed to load availability slots');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSlots(); }, [id]);

  const handleDelete = async (slotId) => {
    if (!window.confirm('Delete this availability slot?')) return;
    setDeleting(slotId);
    try {
      await equipmentApi.deleteAvailability(slotId);
      toast.success('Slot deleted.');
      setSlots(s => s.filter(sl => sl.id !== slotId));
    } catch {
      // handled by interceptor
    } finally {
      setDeleting(null);
    }
  };

  const filtered = slots.filter(s =>
    filterStatus === 'all' || s.status === filterStatus
  );

  const stats = {
    total: slots.length,
    blocked: slots.filter(s => s.status === 'BLOCKED').length,
    available: slots.filter(s => s.status === 'AVAILABLE').length,
  };

  return (
    <div className="bg-slate-50 min-h-screen">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
            <Link to="/" className="hover:text-emerald-400">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <Link to="/owner/equipment" className="hover:text-emerald-400">My Equipment</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">Availability</span>
          </div>

          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10">
                <CalendarDays className="w-3.5 h-3.5" /> Equipment #{id}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">Availability Calendar</h1>
              <p className="text-slate-400 text-sm mt-1">
                Block or open time slots for this equipment.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <button
                onClick={fetchSlots}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>
          </div>

          {/* Stats mini row */}
          <div className="flex items-center gap-4 mt-6">
            {[
              { label: 'Total Slots', value: stats.total, color: 'text-white',       bg: 'bg-white/10'        },
              { label: 'Blocked',     value: stats.blocked,   color: 'text-red-400',    bg: 'bg-red-500/10'     },
              { label: 'Available',   value: stats.available, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
            ].map((s, i) => (
              <div key={i} className={`px-4 py-2 rounded-xl ${s.bg} flex items-center gap-2`}>
                <p className={`text-lg font-extrabold ${s.color}`}>{s.value}</p>
                <p className="text-[10px] text-slate-400">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">

          {/* ── Add Slot Form ─────────────────────────────────────────────────── */}
          <div className="lg:col-span-1">
            <AddSlotForm equipmentId={id} onAdded={fetchSlots} />
          </div>

          {/* ── Slots List ────────────────────────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-4">
            {/* Filter pills */}
            <div className="flex items-center gap-2">
              {[
                { key: 'all', label: `All (${stats.total})` },
                { key: 'BLOCKED', label: `Blocked (${stats.blocked})` },
                { key: 'AVAILABLE', label: `Available (${stats.available})` },
              ].map(f => (
                <button
                  key={f.key}
                  onClick={() => setFilterStatus(f.key)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all ${
                    filterStatus === f.key
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1,2,3].map(n => (
                  <div key={n} className="h-20 rounded-2xl bg-white border border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
                <CalendarDays className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-500">
                  {filterStatus !== 'all' ? `No ${filterStatus.toLowerCase()} slots` : 'No slots added yet'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Use the form on the left to add your first availability slot.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map(slot => (
                  <SlotCard
                    key={slot.id}
                    slot={slot}
                    onDelete={handleDelete}
                    deleting={deleting}
                  />
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
