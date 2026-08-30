import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { useAuthStore } from '../../context/useAuthStore';
import { toast } from 'react-hot-toast';
import { Tractor, Phone, RefreshCw, CheckCircle2, ArrowLeft } from 'lucide-react';

export default function VerifyPhonePage() {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef([]);
  const navigate = useNavigate();
  const location = useLocation();
  const { setToken, fetchUser } = useAuthStore();

  // Get phone from navigation state (passed from RegisterPage or LoginPage)
  const phone = location.state?.phone || '';

  // Countdown timer for resend OTP
  useEffect(() => {
    if (countdown <= 0) { setCanResend(true); return; }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  // Handle single OTP digit input
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return; // numbers only
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1); // max 1 digit per cell
    setOtp(newOtp);
    // Auto-advance to next input
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  // Handle backspace
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Handle paste (paste full 6-digit OTP at once)
  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      inputRefs.current[5]?.focus();
    }
    e.preventDefault();
  };

  const handleVerify = async () => {
    const otpString = otp.join('');
    if (otpString.length < 6) { toast.error('Please enter the full 6-digit OTP'); return; }
    setIsVerifying(true);
    try {
      const response = await authApi.verifyOtp({ phone, otp: otpString });
      const token = response.access_token || response.token;
      if (token) {
        setToken(token);
        await fetchUser();
        toast.success('Phone verified successfully! Welcome to AgriConnect 🌾');
        navigate('/');
      } else {
        toast.success('Phone verified! Please log in.');
        navigate('/login');
      }
    } catch (err) {
      // handled by interceptor
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;
    setIsResending(true);
    try {
      await authApi.sendOtp({ phone });
      toast.success('OTP resent successfully!');
      setCountdown(30);
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      // handled by interceptor
    } finally {
      setIsResending(false);
    }
  };

  const maskedPhone = phone ? `+91 XXXXXX${phone.slice(-4)}` : '+91 XXXXXXXXXX';

  return (
    <div className="min-h-[85vh] bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">

        {/* Card */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
          {/* Top Banner */}
          <div className="bg-gradient-to-r from-emerald-700 to-teal-600 px-6 py-6 text-white text-center">
            <div className="w-14 h-14 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Phone className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-xl font-extrabold">Verify Your Phone</h1>
            <p className="text-emerald-100 text-xs mt-1">
              We sent a 6-digit OTP to <strong>{maskedPhone}</strong>
            </p>
          </div>

          <div className="px-8 py-8">
            <p className="text-center text-sm text-slate-500 mb-6">
              Enter the 6-digit code sent via SMS
            </p>

            {/* 6-digit OTP Input Boxes */}
            <div className="flex items-center justify-center gap-2.5 mb-6" onPaste={handlePaste}>
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (inputRefs.current[idx] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className={`w-12 h-14 text-center text-xl font-extrabold border-2 rounded-xl transition-all focus:outline-none
                    ${digit ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-slate-50 text-slate-800'}
                    focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10`}
                />
              ))}
            </div>

            {/* Verify Button */}
            <button
              onClick={handleVerify}
              disabled={isVerifying || otp.join('').length < 6}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/20 transition-all hover:scale-[1.01] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100 mb-4"
            >
              {isVerifying ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Verifying...</>
              ) : (
                <><CheckCircle2 className="w-4 h-4" /> Verify & Continue</>
              )}
            </button>

            {/* Resend OTP */}
            <div className="text-center">
              {canResend ? (
                <button
                  onClick={handleResend}
                  disabled={isResending}
                  className="flex items-center justify-center gap-1.5 mx-auto text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
                  {isResending ? 'Resending...' : 'Resend OTP'}
                </button>
              ) : (
                <p className="text-xs text-slate-400">
                  Resend OTP in <span className="font-bold text-emerald-600">{countdown}s</span>
                </p>
              )}
            </div>

            {/* Divider */}
            <div className="border-t border-slate-100 mt-6 pt-5 space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span>
                OTP is valid for <strong>10 minutes</strong> only
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="w-2 h-2 rounded-full bg-amber-400 inline-block"></span>
                Check SMS inbox for the OTP code
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="w-2 h-2 rounded-full bg-blue-400 inline-block"></span>
                Never share OTP with anyone
              </div>
            </div>

            {/* Back Link */}
            <Link
              to="/register"
              className="flex items-center justify-center gap-1.5 mt-5 text-xs text-slate-500 hover:text-emerald-600 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Registration
            </Link>
          </div>
        </div>

        {/* Help Text */}
        <p className="text-center text-xs text-slate-400 mt-4">
          Need help?{' '}
          <a href="tel:18003000-2434" className="text-emerald-600 font-semibold hover:underline">
            Call 1800-3000-2434
          </a>
        </p>
      </div>
    </div>
  );
}
