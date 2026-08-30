import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { toast } from 'react-hot-toast';
import { Tractor, Phone, Lock, ShieldCheck, CheckCircle2, Eye, EyeOff, ArrowLeft, RefreshCw } from 'lucide-react';

const STEPS = ['Enter Phone', 'Verify OTP', 'New Password'];

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const inputRefs = useRef([]);
  const navigate = useNavigate();

  const startCountdown = () => {
    setCountdown(30);
    const iv = setInterval(() => setCountdown((c) => { if (c <= 1) { clearInterval(iv); return 0; } return c - 1; }), 1000);
  };

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    if (!phone || phone.length < 10) { toast.error('Enter a valid 10-digit phone number'); return; }
    setIsLoading(true);
    try {
      await authApi.forgotPassword({ phone });
      toast.success('OTP sent to your registered mobile number');
      setStep(2);
      startCountdown();
    } catch (err) { } finally { setIsLoading(false); }
  };

  const handleOtpChange = (idx, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp]; next[idx] = val.slice(-1); setOtp(next);
    if (val && idx < 5) inputRefs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) inputRefs.current[idx - 1]?.focus();
  };

  const handleOtpPaste = (e) => {
    const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (p.length === 6) { setOtp(p.split('')); inputRefs.current[5]?.focus(); }
    e.preventDefault();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otpStr = otp.join('');
    if (otpStr.length < 6) { toast.error('Enter the full 6-digit OTP'); return; }
    // OTP will be verified by the reset-password endpoint along with setting the new password.
    // We just advance to the password step here.
    toast.success('OTP entered! Now set your new password.');
    setStep(3);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match'); return; }
    setIsLoading(true);
    try {
      await authApi.resetPassword({ phone, otp: otp.join(''), new_password: newPassword });
      toast.success('Password reset successfully! Please log in with your new password.');
      navigate('/login');
    } catch (err) { } finally { setIsLoading(false); }
  };

  return (
    <div className="min-h-[85vh] bg-gradient-to-br from-slate-50 via-amber-50/20 to-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">

        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-gradient-to-tr from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-amber-500/25">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">Forgot Password?</h1>
          <p className="text-slate-500 text-sm mt-1">Verify your phone to reset your password securely</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((label, idx) => (
            <React.Fragment key={idx}>
              <div className="flex flex-col items-center gap-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  step > idx + 1 ? 'bg-emerald-600 text-white' :
                  step === idx + 1 ? 'bg-amber-500 text-white ring-4 ring-amber-100' :
                  'bg-slate-200 text-slate-400'
                }`}>
                  {step > idx + 1 ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                </div>
                <span className={`text-[10px] font-semibold hidden sm:block ${step === idx + 1 ? 'text-amber-600' : 'text-slate-400'}`}>{label}</span>
              </div>
              {idx < 2 && <div className={`h-px w-8 mb-4 ${step > idx + 1 ? 'bg-emerald-400' : 'bg-slate-200'}`} />}
            </React.Fragment>
          ))}
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
          {/* ── STEP 1: Phone ── */}
          {step === 1 && (
            <form onSubmit={handleSendOtp} className="p-8 space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 mb-1">Enter your registered phone number</h2>
                <p className="text-xs text-slate-500 mb-5">We'll send a one-time OTP to verify your identity.</p>
                <div className="flex">
                  <span className="flex items-center px-3 bg-slate-100 border border-r-0 border-slate-200 rounded-l-xl text-sm text-slate-600 font-semibold">+91</span>
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="tel" maxLength={10} required
                      placeholder="10-digit phone number"
                      value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-r-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                    />
                  </div>
                </div>
              </div>
              <button type="submit" disabled={isLoading}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm rounded-xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.01] flex items-center justify-center gap-2 disabled:opacity-60">
                {isLoading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending OTP...</> : <>Send OTP via SMS</>}
              </button>
            </form>
          )}

          {/* ── STEP 2: OTP ── */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="p-8 space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900 mb-1">Enter the OTP</h2>
                <p className="text-xs text-slate-500">Sent to <strong>+91 XXXXXX{phone.slice(-4)}</strong></p>
              </div>
              <div className="flex items-center justify-center gap-2.5" onPaste={handleOtpPaste}>
                {otp.map((digit, idx) => (
                  <input key={idx} ref={(el) => (inputRefs.current[idx] = el)}
                    type="text" inputMode="numeric" maxLength={1}
                    value={digit} onChange={(e) => handleOtpChange(idx, e.target.value)} onKeyDown={(e) => handleKeyDown(idx, e)}
                    className={`w-11 h-13 text-center text-xl font-extrabold border-2 rounded-xl transition-all focus:outline-none
                      ${digit ? 'border-amber-500 bg-amber-50 text-amber-800' : 'border-slate-200 bg-slate-50'}
                      focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10`}
                    style={{ height: '3.25rem' }}
                  />
                ))}
              </div>
              <button type="submit" disabled={isLoading || otp.join('').length < 6}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm rounded-xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.01] flex items-center justify-center gap-2 disabled:opacity-60">
                {isLoading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Verifying...</> : <><CheckCircle2 className="w-4 h-4" /> Verify OTP</>}
              </button>
              <div className="text-center text-xs">
                {countdown > 0
                  ? <span className="text-slate-400">Resend in <strong className="text-amber-600">{countdown}s</strong></span>
                  : <button type="button" onClick={handleSendOtp} className="flex items-center gap-1 mx-auto text-amber-600 font-semibold hover:underline">
                      <RefreshCw className="w-3.5 h-3.5" /> Resend OTP
                    </button>
                }
              </div>
            </form>
          )}

          {/* ── STEP 3: New Password ── */}
          {step === 3 && (
            <form onSubmit={handleResetPassword} className="p-8 space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 mb-1">Set New Password</h2>
                <p className="text-xs text-slate-500 mb-2">Choose a strong password for your AgriConnect account.</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input type={showPwd ? 'text' : 'password'} required minLength={6}
                    placeholder="Min 6 characters"
                    value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition" />
                  <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700">
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Confirm Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input type="password" required
                    placeholder="Re-enter password"
                    value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`w-full pl-9 pr-4 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-2 transition ${
                      confirmPassword && confirmPassword !== newPassword ? 'border-red-300 focus:ring-red-400' : 'border-slate-200 focus:ring-emerald-500'
                    }`} />
                </div>
                {confirmPassword && confirmPassword !== newPassword && (
                  <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
                )}
              </div>
              <button type="submit" disabled={isLoading || newPassword !== confirmPassword}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/20 transition-all hover:scale-[1.01] flex items-center justify-center gap-2 disabled:opacity-60">
                {isLoading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Resetting...</> : <><CheckCircle2 className="w-4 h-4" /> Reset Password</>}
              </button>
            </form>
          )}

          <div className="px-8 pb-6 text-center">
            <Link to="/login" className="flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-emerald-600 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
