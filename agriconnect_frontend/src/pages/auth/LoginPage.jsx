import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../context/useAuthStore';
import { authApi } from '../../api/authApi';
import { toast } from 'react-hot-toast';
import { Tractor, Phone, Lock, ArrowRight, MessageSquare, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import GoogleLoginButton from '../../components/auth/GoogleLoginButton';

const TABS = [
  { id: 'password', label: 'Password Login', icon: Lock },
  { id: 'otp', label: 'Login with OTP', icon: MessageSquare },
];

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState('password');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login, setToken, fetchUser } = useAuthStore();
  const navigate = useNavigate();

  // ── Password login ────────────────────────────────────────
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    const success = await login({ phone, password });
    if (success) navigate('/');
    setIsLoading(false);
  };

  // ── OTP: Send ────────────────────────────────────────────
  const handleSendOtp = async () => {
    if (!phone || phone.length < 10) { toast.error('Enter a valid 10-digit phone number'); return; }
    setIsSendingOtp(true);
    try {
      await authApi.sendOtp({ phone });
      setOtpSent(true);
      toast.success('OTP sent to your registered mobile number');
    } catch (err) {
      // handled by interceptor
    } finally {
      setIsSendingOtp(false);
    }
  };

  // ── OTP: Verify & Login ──────────────────────────────────
  const handleOtpLogin = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 6) { toast.error('Enter the 6-digit OTP'); return; }
    setIsLoading(true);
    try {
      const response = await authApi.loginWithOtp({ phone, otp });
      const token = response.access_token || response.token;
      if (token) {
        setToken(token);
        await fetchUser();
        toast.success('Logged in successfully! 🌾');
        navigate('/');
      }
    } catch (err) {
      // handled by interceptor
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-emerald-500/25">
            <Tractor className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">Welcome Back</h1>
          <p className="text-slate-500 text-sm mt-1">Log in to AgriConnect to continue</p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
          {/* Tab Switcher */}
          <div className="flex border-b border-slate-100">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); setOtpSent(false); setOtp(''); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-4 text-xs font-bold uppercase tracking-wider transition-all ${
                    activeTab === tab.id
                      ? 'text-emerald-700 border-b-2 border-emerald-600 bg-emerald-50/50'
                      : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-8">
            {/* ── PASSWORD LOGIN ── */}
            {activeTab === 'password' && (
              <form onSubmit={handlePasswordLogin} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Phone Number</label>
                  <div className="flex">
                    <span className="flex items-center px-3 bg-slate-100 border border-r-0 border-slate-200 rounded-l-xl text-sm text-slate-600 font-semibold">+91</span>
                    <div className="relative flex-1">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="tel" maxLength={10} required
                        placeholder="10-digit mobile number"
                        value={phone} onChange={(e) => setPhone(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-r-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Password</label>
                    <Link to="/forgot-password" className="text-xs text-emerald-600 font-semibold hover:underline">
                      Forgot Password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'} required
                      placeholder="••••••••"
                      value={password} onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit" disabled={isLoading}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/20 transition-all hover:scale-[1.01] flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isLoading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Signing in...</> : <><ArrowRight className="w-4 h-4" /> Sign In</>}
                </button>
              </form>
            )}

            {/* ── OTP LOGIN ── */}
            {activeTab === 'otp' && (
              <form onSubmit={handleOtpLogin} className="space-y-5">
                <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                  <p className="text-xs text-blue-700">Login securely without a password — we'll send a one-time code to your registered phone.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Phone Number</label>
                  <div className="flex gap-2">
                    <div className="flex flex-1">
                      <span className="flex items-center px-3 bg-slate-100 border border-r-0 border-slate-200 rounded-l-xl text-sm text-slate-600 font-semibold">+91</span>
                      <div className="relative flex-1">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="tel" maxLength={10}
                          placeholder="Registered phone"
                          value={phone} onChange={(e) => setPhone(e.target.value)}
                          disabled={otpSent}
                          className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-r-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition disabled:opacity-60"
                        />
                      </div>
                    </div>
                    <button
                      type="button" onClick={handleSendOtp} disabled={otpSent || isSendingOtp}
                      className="shrink-0 px-4 py-2.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold text-xs rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSendingOtp ? 'Sending...' : otpSent ? '✓ Sent' : 'Send OTP'}
                    </button>
                  </div>
                </div>

                {otpSent && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Enter OTP</label>
                    <div className="relative">
                      <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text" inputMode="numeric" maxLength={6} required
                        placeholder="6-digit OTP"
                        value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-emerald-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 tracking-widest font-mono text-lg transition"
                      />
                    </div>
                  </div>
                )}

                {otpSent && (
                  <button
                    type="submit" disabled={isLoading || otp.length < 6}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/20 transition-all hover:scale-[1.01] flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {isLoading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Verifying...</> : <><ShieldCheck className="w-4 h-4" /> Verify & Login</>}
                  </button>
                )}

                {!otpSent && (
                  <p className="text-xs text-slate-400 text-center">Enter your registered phone number and tap <strong>Send OTP</strong> to receive the code</p>
                )}
              </form>
            )}

            {/* ── GOOGLE SIGN-IN ── */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-slate-400 font-bold tracking-wider">Or continue with</span>
              </div>
            </div>

            <GoogleLoginButton text="signin_with" roleCode="FARMER" />

            {/* Bottom Links */}
            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-400 space-y-2">
              <p>
                Don't have an account?{' '}
                <Link to="/register" className="text-emerald-600 font-bold hover:underline">Register Free</Link>
              </p>
              {activeTab === 'password' && (
                <p>
                  <Link to="/forgot-password" className="text-slate-500 hover:text-emerald-600 transition-colors">
                    Having trouble logging in? Reset via OTP →
                  </Link>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
