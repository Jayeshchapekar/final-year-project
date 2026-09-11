import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../context/useAuthStore';
import { authApi } from '../../api/authApi';
import { sanitizeUrl } from '../../utils/security';
import { formatDate } from '../../utils/formatters';
import { toast } from 'react-hot-toast';
import {
  User, Phone, Mail, MapPin, ShieldCheck, Edit3, Save,
  X, ChevronRight, BadgeCheck, Tractor, Calendar,
  LogOut, Camera, Lock, Bell, Globe, Award, Zap,
  CheckCircle2, AlertCircle, TrendingUp, UploadCloud,
  FileText, Loader2, Eye, RotateCcw
} from 'lucide-react';

// ── KYC Documents Config ──────────────────────────────────────────────────────
const KYC_DOCS = [
  { key: 'AADHAAR_CARD',    label: 'Aadhaar Card',     icon: '🪪', mandatory: true,  desc: '12-digit Aadhaar number required' },
  { key: 'PAN_CARD',        label: 'PAN Card',          icon: '💳', mandatory: true,  desc: 'Required for financial transactions' },
  { key: 'BANK_PASSBOOK',   label: 'Bank Passbook',     icon: '🏦', mandatory: false, desc: 'First page showing account details' },
  { key: 'LAND_RECORD',     label: 'Land Record / 7/12',icon: '📋', mandatory: false, desc: 'Proof of agricultural land ownership' },
];

const VERIFY_BADGE = {
  PENDING:  { label: 'Under Review',  color: 'text-amber-700 bg-amber-100 border-amber-200' },
  VERIFIED: { label: 'Verified ✓',   color: 'text-emerald-700 bg-emerald-100 border-emerald-200' },
  REJECTED: { label: 'Rejected',     color: 'text-red-700 bg-red-100 border-red-200' },
};

// ── Info Row ─────────────────────────────────────────────────────────────────
function InfoRow({ icon: Icon, label, value, accent }) {
  return (
    <div className="flex items-center gap-4 py-3.5 border-b border-slate-100 last:border-0">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accent ? 'bg-emerald-100' : 'bg-slate-100'}`}>
        <Icon className={`w-4 h-4 ${accent ? 'text-emerald-600' : 'text-slate-500'}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-semibold text-slate-800 mt-0.5 truncate">{value || '—'}</p>
      </div>
    </div>
  );
}

// ── Settings Row ──────────────────────────────────────────────────────────────
function SettingsRow({ icon: Icon, label, description, children, danger }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-slate-100 last:border-0 gap-4">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${danger ? 'bg-red-100' : 'bg-slate-100'}`}>
          <Icon className={`w-4 h-4 ${danger ? 'text-red-500' : 'text-slate-500'}`} />
        </div>
        <div>
          <p className={`text-sm font-semibold ${danger ? 'text-red-600' : 'text-slate-800'}`}>{label}</p>
          {description && <p className="text-[11px] text-slate-400 mt-0.5">{description}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

// ── Profile Avatar ────────────────────────────────────────────────────────────
function ProfileAvatar({ user }) {
  const initials = [user?.first_name?.[0], user?.last_name?.[0]].filter(Boolean).join('').toUpperCase() || 'U';
  return (
    <div className="relative inline-block">
      <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white font-extrabold text-3xl flex items-center justify-center shadow-xl shadow-emerald-500/20">
        {initials}
      </div>
      <button className="absolute -bottom-1 -right-1 w-7 h-7 bg-white border-2 border-emerald-500 rounded-xl flex items-center justify-center shadow hover:bg-emerald-50 transition-colors">
        <Camera className="w-3.5 h-3.5 text-emerald-600" />
      </button>
    </div>
  );
}

// ── Edit Profile Form ─────────────────────────────────────────────────────────
function EditProfileForm({ user, onCancel, onSave }) {
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name:  user?.last_name  || '',
    email:      user?.email      || '',
    district:   user?.district   || '',
    state:      user?.state      || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updateProfile(form);
      toast.success('Profile updated successfully!');
      onSave(form);
    } catch {
      // handled by interceptor
    } finally {
      setSaving(false);
    }
  };

  const Field = ({ id, label, name, placeholder, type = 'text' }) => (
    <div>
      <label htmlFor={id} className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">{label}</label>
      <input
        id={id} type={type} placeholder={placeholder} value={form[name]}
        onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
        className="w-full py-2.5 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Field id="edit-first"    label="First Name"     name="first_name" placeholder="Rajesh" />
        <Field id="edit-last"     label="Last Name"      name="last_name"  placeholder="Patel" />
      </div>
      <Field id="edit-email"    label="Email Address" name="email"      placeholder="rajesh@farm.com" type="email" />
      <div className="grid grid-cols-2 gap-4">
        <Field id="edit-district" label="District"      name="district"   placeholder="Anand" />
        <Field id="edit-state"    label="State"         name="state"      placeholder="Gujarat" />
      </div>
      <div className="flex items-center gap-3 pt-2">
        <button type="submit" disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-all shadow-md shadow-emerald-600/20 disabled:opacity-60">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
        <button type="button" onClick={onCancel}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-colors">
          <X className="w-4 h-4" /> Cancel
        </button>
      </div>
    </form>
  );
}

// ── KYC Document Row ──────────────────────────────────────────────────────────
function KycDocumentRow({ doc, uploadedDoc, onUpload }) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver]   = useState(false);
  const inputRef = useRef(null);

  const status = uploadedDoc?.verification_status?.toUpperCase();
  const badge  = status ? VERIFY_BADGE[status] : null;

  const handleFile = async (file) => {
    if (!file) return;
    const valid = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!valid.includes(file.type)) { toast.error('Only JPEG, PNG, WebP or PDF allowed'); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error('File must be under 10MB'); return; }

    setUploading(true);
    try {
      await authApi.uploadKycDocument(doc.key, file);
      toast.success(`${doc.label} uploaded successfully! Under review.`);
      onUpload();
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className={`rounded-xl border transition-all ${
      status === 'VERIFIED' ? 'border-emerald-200 bg-emerald-50/40' :
      status === 'PENDING'  ? 'border-amber-200 bg-amber-50/30' :
      status === 'REJECTED' ? 'border-red-200 bg-red-50/30' :
                              'border-slate-200 bg-slate-50'
    }`}>
      <div className="flex items-center gap-3 p-3.5">
        {/* Icon */}
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${
          status === 'VERIFIED' ? 'bg-emerald-100' : status ? 'bg-amber-100' : 'bg-slate-200'
        }`}>
          {status === 'VERIFIED' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : doc.icon}
        </div>

        {/* Label */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold text-slate-800">{doc.label}</p>
            {doc.mandatory && <span className="text-[9px] font-extrabold text-red-500 uppercase tracking-wider">Required</span>}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">{doc.desc}</p>
          {badge && (
            <span className={`inline-block mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${badge.color}`}>
              {badge.label}
            </span>
          )}
          {uploadedDoc?.uploaded_at && (
            <p className="text-[9px] text-slate-400 mt-1">Uploaded {formatDate(uploadedDoc.uploaded_at)}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {uploadedDoc?.document_url && (
            <a href={sanitizeUrl(uploadedDoc.document_url)} target="_blank" rel="noopener noreferrer"
              className="w-8 h-8 flex items-center justify-center bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              title="View uploaded document">
              <Eye className="w-3.5 h-3.5 text-slate-500" />
            </a>
          )}
          {status !== 'VERIFIED' && (
            <button
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-extrabold rounded-lg transition-all ${
                status === 'PENDING'
                  ? 'bg-amber-100 text-amber-700 border border-amber-200 hover:bg-amber-200'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
              } disabled:opacity-60`}
            >
              {uploading
                ? <Loader2 className="w-3 h-3 animate-spin" />
                : status === 'PENDING'
                  ? <RotateCcw className="w-3 h-3" />
                  : <UploadCloud className="w-3 h-3" />
              }
              {uploading ? 'Uploading…' : status === 'PENDING' ? 'Re-upload' : 'Upload'}
            </button>
          )}
          <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,.webp,.pdf"
            className="hidden" onChange={e => handleFile(e.target.files?.[0])} />
        </div>
      </div>

      {/* Drag-drop zone — only shows when not verified */}
      {status !== 'VERIFIED' && (
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`mx-3 mb-3 border-2 border-dashed rounded-xl py-3 text-center text-[10px] font-bold transition-all cursor-pointer ${
            dragOver ? 'border-emerald-400 bg-emerald-50 text-emerald-600' : 'border-slate-200 text-slate-400'
          }`}
          onClick={() => inputRef.current?.click()}
        >
          <UploadCloud className="w-4 h-4 mx-auto mb-1 opacity-50" />
          Drag & drop file here or click to browse
          <span className="block text-[9px] font-normal opacity-60 mt-0.5">JPEG, PNG, WebP, PDF — Max 10MB</span>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user, logout, fetchUser } = useAuthStore();
  const navigate = useNavigate();
  const [editing,       setEditing]       = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [kycDocs,       setKycDocs]       = useState([]);

  const loadKycDocs = useCallback(async () => {
    try {
      const res = await authApi.getKycDocuments();
      setKycDocs(res?.items || []);
    } catch { /* silent */ }
  }, []);

  useEffect(() => { loadKycDocs(); }, [loadKycDocs]);

  const handleSave = () => { fetchUser(); setEditing(false); };
  const handleLogout = () => { logout(); navigate('/login'); };

  const verificationLevel = user?.is_verified ? 'Fully Verified' : 'Basic Verification';
  const verificationColor = user?.is_verified
    ? 'text-emerald-700 bg-emerald-100 border-emerald-200'
    : 'text-amber-700 bg-amber-100 border-amber-200';

  // Map uploaded docs by type key for quick lookup
  const uploadedByType = {};
  kycDocs.forEach(d => { uploadedByType[d.document_type] = d; });
  const verifiedCount = kycDocs.filter(d => d.verification_status?.toUpperCase() === 'VERIFIED').length;

  return (
    <div className="bg-slate-50 min-h-screen">

      {/* ── Header Banner ──────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-5">
            <Link to="/" className="hover:text-emerald-400 transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">My Profile</span>
          </div>

          <div className="flex items-center gap-5 flex-wrap">
            <ProfileAvatar user={user} />
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold">{user?.first_name} {user?.last_name}</h1>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                {user?.phone && (
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <Phone className="w-3 h-3" /> +91 {user.phone}
                  </span>
                )}
                {user?.district && (
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <MapPin className="w-3 h-3" /> {user.district}{user?.state ? `, ${user.state}` : ''}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${verificationColor}`}>
                  <BadgeCheck className="w-3 h-3" /> {verificationLevel}
                </span>
                {user?.role && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/10 text-slate-300 border border-white/10 uppercase tracking-wider">
                    <User className="w-3 h-3" /> {user.role}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/20">
                  <Zap className="w-3 h-3" /> Active Farmer
                </span>
              </div>
            </div>

            {!editing && (
              <button onClick={() => setEditing(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all backdrop-blur-sm">
                <Edit3 className="w-3.5 h-3.5" /> Edit Profile
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Content ────────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ══ LEFT ══════════════════════════════════════════════════ */}
          <div className="lg:col-span-2 space-y-5">

            {/* Personal Information */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <User className="w-4 h-4 text-emerald-600" /> Personal Information
                </h2>
                {!editing && (
                  <button onClick={() => setEditing(true)} className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors">
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                )}
              </div>
              <div className="px-6 py-2">
                {editing ? (
                  <div className="py-4">
                    <EditProfileForm user={user} onCancel={() => setEditing(false)} onSave={handleSave} />
                  </div>
                ) : (
                  <>
                    <InfoRow icon={User}   label="Full Name"      value={`${user?.first_name || ''} ${user?.last_name || ''}`.trim()} accent />
                    <InfoRow icon={Phone}  label="Mobile Number"  value={user?.phone ? `+91 ${user.phone}` : '—'} />
                    <InfoRow icon={Mail}   label="Email Address"  value={user?.email || 'Not provided'} />
                    <InfoRow icon={MapPin} label="Location"       value={[user?.district, user?.state].filter(Boolean).join(', ') || 'Not provided'} />
                    <InfoRow icon={Globe}  label="Language"       value="English / हिंदी" />
                  </>
                )}
              </div>
            </div>

            {/* KYC & Document Upload */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> KYC & Document Verification
                </h2>
                <span className="text-[10px] font-extrabold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                  {verifiedCount} / {KYC_DOCS.length} verified
                </span>
              </div>

              <div className="p-4 space-y-3">
                {/* Phone — always verified */}
                <div className="flex items-center gap-3 p-3.5 bg-emerald-50 rounded-xl border border-emerald-200">
                  <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-xl">📱</div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-800">Phone Number</p>
                    <p className="text-[10px] text-slate-400">OTP Verified</p>
                  </div>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full border text-emerald-700 bg-emerald-100 border-emerald-200">
                    Verified ✓
                  </span>
                </div>

                {/* Document rows */}
                {KYC_DOCS.map(doc => (
                  <KycDocumentRow
                    key={doc.key}
                    doc={doc}
                    uploadedDoc={uploadedByType[doc.key]}
                    onUpload={loadKycDocs}
                  />
                ))}

                {!user?.is_verified && (
                  <div className="mt-1 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 leading-relaxed">
                      Complete KYC to unlock equipment listing, escrow payments, and verified seller badge.
                      <strong> It only takes 5 minutes.</strong>
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Links */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-emerald-600" /> Quick Actions
                </h2>
              </div>
              <div className="p-4 grid grid-cols-2 gap-3">
                {[
                  { to: '/my-bookings', icon: Calendar,   label: 'My Bookings',     color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
                  { to: '/equipment',   icon: Tractor,    label: 'Browse Equipment', color: 'text-teal-600 bg-teal-50 border-teal-100' },
                  { to: '/my-orders',   icon: FileText,   label: 'My Orders',        color: 'text-violet-600 bg-violet-50 border-violet-100' },
                  { to: '/mandi',       icon: TrendingUp, label: 'Mandi Prices',     color: 'text-blue-600 bg-blue-50 border-blue-100' },
                ].map((item, i) => (
                  <Link key={i} to={item.to} className={`flex items-center gap-3 p-3.5 rounded-xl border ${item.color} hover:shadow-sm transition-all group`}>
                    <item.icon className="w-5 h-5 shrink-0" />
                    <span className="text-xs font-bold">{item.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* ══ RIGHT ════════════════════════════════════════════════ */}
          <div className="space-y-5">

            {/* Account Status Card */}
            <div className="bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl p-5 text-white shadow-lg shadow-emerald-600/20">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <Award className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-emerald-200 font-bold uppercase tracking-wider">Account Level</p>
                  <p className="text-base font-extrabold">{user?.is_verified ? 'Verified Farmer' : 'Basic Farmer'}</p>
                </div>
              </div>
              <div className="space-y-2">
                {[
                  { label: 'Equipment Booking',  done: true },
                  { label: 'Marketplace Access', done: true },
                  { label: 'Equipment Listing',  done: !!user?.is_verified },
                  { label: 'Escrow Payments',    done: !!user?.is_verified },
                ].map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center ${f.done ? 'bg-white' : 'bg-white/20'}`}>
                      {f.done ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <X className="w-2.5 h-2.5 text-white/50" />}
                    </div>
                    <span className={f.done ? 'text-white' : 'text-emerald-300'}>{f.label}</span>
                  </div>
                ))}
              </div>
              {!user?.is_verified && (
                <button
                  onClick={() => document.getElementById('kyc-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="w-full mt-4 py-2 bg-white text-emerald-700 text-xs font-extrabold rounded-xl hover:bg-emerald-50 transition-colors shadow"
                >
                  Complete KYC →
                </button>
              )}
            </div>

            {/* KYC Progress */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> KYC Progress
              </h3>
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-500 font-medium">Documents verified</span>
                  <span className="font-extrabold text-emerald-700">{verifiedCount + 1}/{KYC_DOCS.length + 1}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                    style={{ width: `${((verifiedCount + 1) / (KYC_DOCS.length + 1)) * 100}%` }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                {[{ label: 'Phone Number', status: 'VERIFIED' }, ...KYC_DOCS.map(d => ({
                  label: d.label,
                  status: uploadedByType[d.key]?.verification_status?.toUpperCase() || 'NOT_UPLOADED',
                }))].map((item, i) => {
                  const badge = VERIFY_BADGE[item.status] || { label: 'Not uploaded', color: 'text-slate-500 bg-slate-100 border-slate-200' };
                  return (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">{item.label}</span>
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${badge.color}`}>
                        {badge.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Settings Panel */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
                <h2 className="text-sm font-extrabold text-slate-900">Settings</h2>
              </div>
              <div className="px-5">
                <SettingsRow icon={Bell} label="Notifications" description="Booking updates & price alerts">
                  <button
                    onClick={() => setNotifications(n => !n)}
                    className={`relative w-11 h-6 rounded-full transition-colors ${notifications ? 'bg-emerald-500' : 'bg-slate-300'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${notifications ? 'left-[22px]' : 'left-0.5'}`} />
                  </button>
                </SettingsRow>
                <SettingsRow icon={Lock} label="Change Password" description="Update your login password">
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </SettingsRow>
                <SettingsRow icon={Phone} label="Change Phone" description="Update registered mobile number">
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </SettingsRow>
                <SettingsRow icon={LogOut} label="Log Out" description="Sign out of your account" danger>
                  <button id="profile-logout-btn" onClick={handleLogout}
                    className="text-xs font-bold px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl border border-red-100 transition-colors">
                    Log Out
                  </button>
                </SettingsRow>
              </div>
            </div>

            {/* Helpline */}
            <div className="bg-slate-900 rounded-2xl p-5 text-white">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                  <Phone className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-sm font-bold">Need Help?</p>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Call our Kisan Helpline — available 24/7 for booking support, KYC guidance and equipment queries.
              </p>
              <a href="tel:18003000-2434"
                className="flex items-center justify-center gap-2 mt-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold rounded-xl transition-colors">
                <Phone className="w-4 h-4" /> 1800-3000-2434
              </a>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
