import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { toast } from 'react-hot-toast';
import {
  Tractor, User, Phone, Mail, Lock, ChevronRight, ChevronLeft,
  Sprout, ShoppingBag, ShieldCheck, Eye, EyeOff, CheckCircle2
} from 'lucide-react';
import GoogleLoginButton from '../../components/auth/GoogleLoginButton';

const ROLES = [
  {
    code: 'FARMER',
    label: 'Farmer / Renter',
    icon: Sprout,
    color: 'emerald',
    desc: 'Rent farm machinery, buy agri-inputs, and access market prices.',
  },
  {
    code: 'EQUIPMENT_OWNER',
    label: 'Equipment Owner',
    icon: Tractor,
    color: 'amber',
    desc: 'List your tractors & implements and earn income from rentals.',
  },
  {
    code: 'SELLER',
    label: 'Agri Seller',
    icon: ShoppingBag,
    color: 'blue',
    desc: 'Sell certified seeds, fertilizers, and crop protection products.',
  },
];

const colorMap = {
  emerald: {
    ring: 'ring-emerald-500',
    bg: 'bg-emerald-50',
    icon: 'bg-emerald-500',
    text: 'text-emerald-700',
    border: 'border-emerald-500',
    badge: 'bg-emerald-600',
  },
  amber: {
    ring: 'ring-amber-500',
    bg: 'bg-amber-50',
    icon: 'bg-amber-500',
    text: 'text-amber-700',
    border: 'border-amber-500',
    badge: 'bg-amber-600',
  },
  blue: {
    ring: 'ring-blue-500',
    bg: 'bg-blue-50',
    icon: 'bg-blue-500',
    text: 'text-blue-700',
    border: 'border-blue-500',
    badge: 'bg-blue-600',
  },
};

export default function RegisterPage({ defaultRole }) {
  const [step, setStep] = useState(() => {
    if (defaultRole) return 2;
    return 1;
  });
  const [selectedRole, setSelectedRole] = useState(() => {
    if (defaultRole) {
      return ROLES.find(r => r.code === defaultRole || (defaultRole === 'PRODUCT_SELLER' && r.code === 'SELLER')) || null;
    }
    return null;
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [form, setForm] = useState({
    first_name: '', last_name: '', phone: '', email: '', password: '', gender: 'MALE', website: '',
  });
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRole) return;

    if (!agreeToTerms) {
      toast.error('Please accept the Terms & Conditions and Privacy Policy to continue.');
      return;
    }

    const cleanPhone = form.phone.trim().replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast.error('Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.');
      return;
    }

    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters long.');
      return;
    }

    setIsLoading(true);
    try {
      await authApi.register({ ...form, phone: cleanPhone, role_code: selectedRole.code });
      // Send OTP after registration
      await authApi.sendOtp({ phone: cleanPhone });
      toast.success('Account created! Please verify your phone number.');
      navigate('/verify-phone', { state: { phone: cleanPhone } });
    } catch (err) {
      // error handled by axiosClient interceptor
    } finally {
      setIsLoading(false);
    }
  };

  const role = selectedRole;
  const colors = role ? colorMap[role.color] : null;

  return (
    <div className="min-h-[85vh] bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-emerald-500/25">
            <Tractor className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">Join AgriConnect</h1>
          <p className="text-slate-500 text-sm mt-1">India's smartest agri equipment & marketplace platform</p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-3 mb-8">
          {['Choose Your Role', 'Create Account'].map((label, idx) => (
            <React.Fragment key={idx}>
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  step > idx + 1 ? 'bg-emerald-600 text-white' :
                  step === idx + 1 ? 'bg-emerald-600 text-white ring-4 ring-emerald-100' :
                  'bg-slate-200 text-slate-400'
                }`}>
                  {step > idx + 1 ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                </div>
                <span className={`text-xs font-semibold hidden sm:block ${step === idx + 1 ? 'text-emerald-700' : 'text-slate-400'}`}>
                  {label}
                </span>
              </div>
              {idx < 1 && <div className={`h-px w-12 ${step > 1 ? 'bg-emerald-500' : 'bg-slate-200'}`} />}
            </React.Fragment>
          ))}
        </div>

        {/* ── STEP 1: Role Selection ── */}
        {step === 1 && (
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xl p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-1">What best describes you?</h2>
            <p className="text-xs text-slate-500 mb-6">Choose your role — you can always update it later from settings.</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {ROLES.map((r) => {
                const Icon = r.icon;
                const c = colorMap[r.color];
                return (
                  <button
                    key={r.code}
                    onClick={() => handleRoleSelect(r)}
                    className={`group relative flex flex-col items-center text-center p-6 rounded-2xl border-2 transition-all duration-200 hover:scale-[1.02] hover:shadow-lg cursor-pointer
                      border-slate-200 hover:${c.border} hover:${c.bg}`}
                  >
                    <div className={`w-14 h-14 rounded-2xl ${c.icon} text-white flex items-center justify-center mb-4 shadow-md group-hover:scale-110 transition-transform`}>
                      <Icon className="w-7 h-7" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm mb-1">{r.label}</h3>
                    <p className={`text-xs ${c.text} leading-relaxed`}>{r.desc}</p>
                    <ChevronRight className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 group-hover:text-slate-600" />
                  </button>
                );
              })}
            </div>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-slate-400 font-bold tracking-wider">Or quick sign up</span>
              </div>
            </div>

            <GoogleLoginButton text="signup_with" roleCode="FARMER" />

            <p className="text-center text-xs text-slate-400 mt-6">
              Already have an account?{' '}
              <Link to="/login" className="text-emerald-600 font-semibold hover:underline">Log In</Link>
            </p>
          </div>
        )}

        {/* ── STEP 2: Details Form ── */}
        {step === 2 && role && (
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
            {/* Role Badge Banner */}
            <div className={`${colors.badge} text-white px-6 py-4 flex items-center justify-between`}>
              <div className="flex items-center gap-3">
                <role.icon className="w-5 h-5" />
                <span className="font-bold text-sm">Registering as: {role.label}</span>
              </div>
              <button
                onClick={() => setStep(1)}
                className="flex items-center gap-1 text-xs text-white/80 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Change
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-5">
              {/* Name Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">First Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      name="first_name" required
                      placeholder="e.g. Rajesh"
                      value={form.first_name} onChange={handleChange}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Last Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      name="last_name" required
                      placeholder="e.g. Kumar"
                      value={form.last_name} onChange={handleChange}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Phone Number</label>
                <div className="flex">
                  <span className="flex items-center px-3 bg-slate-100 border border-r-0 border-slate-200 rounded-l-xl text-sm text-slate-600 font-semibold">+91</span>
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      name="phone" required type="tel" maxLength={10}
                      placeholder="10-digit mobile number"
                      value={form.phone} onChange={handleChange}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-r-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">📲 An OTP will be sent to this number for verification</p>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    name="email" type="email" required
                    placeholder="you@example.com"
                    value={form.email} onChange={handleChange}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>
              </div>

              {/* Password + Gender row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      name="password" type={showPassword ? 'text' : 'password'} required minLength={6}
                      placeholder="Min 6 characters"
                      value={form.password} onChange={handleChange}
                      className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Gender</label>
                  <select
                    name="gender" value={form.gender} onChange={handleChange}
                    className="w-full py-2.5 px-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              {/* Honeypot field for bot/spam protection — invisible to human users */}
              <div style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }} aria-hidden="true">
                <label htmlFor="reg-website">Leave this field blank</label>
                <input
                  id="reg-website"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={handleChange}
                />
              </div>

              {/* Terms & Privacy Agreement */}
              <div className="flex items-start gap-2.5 pt-1">
                <input
                  type="checkbox"
                  id="agree-terms"
                  checked={agreeToTerms}
                  onChange={(e) => setAgreeToTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-emerald-600 border-slate-300 focus:ring-emerald-500 cursor-pointer"
                />
                <label htmlFor="agree-terms" className="text-xs text-slate-600 cursor-pointer leading-relaxed">
                  I agree to AgriConnect's{' '}
                  <Link to="/terms-and-conditions" target="_blank" rel="noopener noreferrer" className="text-emerald-700 font-bold hover:underline">
                    Terms & Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-emerald-700 font-bold hover:underline">
                    Privacy Policy
                  </Link>.
                </label>
              </div>

              {/* Trust Note */}
              <div className="flex items-start gap-2.5 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
                <ShieldCheck className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <p className="text-xs text-emerald-700 leading-relaxed">
                  Your data is protected with 256-bit encryption. We never share personal information with third parties.
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/20 transition-all hover:scale-[1.01] flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isLoading ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating Account...</>
                ) : (
                  <>Create Account & Verify Phone <ChevronRight className="w-4 h-4" /></>
                )}
              </button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-3 text-slate-400 font-bold tracking-wider">Or sign up with</span>
                </div>
              </div>

              <GoogleLoginButton text="signup_with" roleCode={selectedRole?.code || 'FARMER'} />

              <p className="text-center text-xs text-slate-400">
                Already registered?{' '}
                <Link to="/login" className="text-emerald-600 font-semibold hover:underline">Log In</Link>
              </p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
