// import { useState } from 'react';
// import { Link, useNavigate } from 'react-router-dom';
// import { KeyRound } from 'lucide-react';
// import api, { extractErrorMessage } from '../../services/api';
// import { AlertBanner } from '../../components/common/AlertBanner';

// export function ForgotPasswordPage() {
//   const navigate = useNavigate();
//   const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Password
//   const [email, setEmail] = useState('');
//   const [otp, setOtp] = useState('');
//   const [resetToken, setResetToken] = useState('');
//   const [newPassword, setNewPassword] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const [info, setInfo] = useState('');

//   const handleRequestOtp = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setError('');
//     try {
//       const res = await api.post('/auth/forgot-password', { email });
//       setInfo(res.data.message);
//       setStep(2);
//     } catch (err) {
//       setError(extractErrorMessage(err));
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleVerifyOtp = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setError('');
//     try {
//       const res = await api.post('/auth/verify-otp', { email, otp });
//       setResetToken(res.data.data.resetToken);
//       setInfo(res.data.message);
//       setStep(3);
//     } catch (err) {
//       setError(extractErrorMessage(err));
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleResetPassword = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setError('');
//     try {
//       await api.post('/auth/reset-password', { resetToken, newPassword });
//       navigate('/login');
//     } catch (err) {
//       setError(extractErrorMessage(err));
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
//       <div className="card-surface p-7 sm:p-8">
//         <div className="flex items-center gap-2 text-[#C62828]">
//           <KeyRound className="h-5 w-5" />
//           <span className="text-xs font-semibold uppercase tracking-wider">Redis-Backed OTP</span>
//         </div>
//         <h1 className="mt-2 text-xl font-bold text-[#1F2937]">Reset Password</h1>
//         <p className="mt-1 text-sm text-[#64748B]">
//           Step {step} of 3 &mdash;{' '}
//           {step === 1
//             ? 'Enter your account email'
//             : step === 2
//             ? 'Enter the 6-digit OTP'
//             : 'Choose a new password'}
//         </p>

//         {error && (
//           <div className="mt-4">
//             <AlertBanner type="error" message={error} onClose={() => setError('')} />
//           </div>
//         )}
//         {info && (
//           <div className="mt-4">
//             <AlertBanner type="info" message={info} />
//           </div>
//         )}

//         {step === 1 && (
//           <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
//             <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">Email Address</label>
//               <input
//                 required
//                 type="email"
//                 value={email}
//                 onChange={(e) => setEmail(e.target.value)}
//                 className="input-field"
//                 placeholder="you@example.com"
//               />
//             </div>
//             <button type="submit" disabled={loading} className="btn-primary w-full">
//               {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
//             </button>
//           </form>
//         )}

//         {step === 2 && (
//           <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
//             <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">6-Digit OTP</label>
//               <input
//                 required
//                 maxLength={6}
//                 minLength={6}
//                 type="text"
//                 value={otp}
//                 onChange={(e) => setOtp(e.target.value)}
//                 className="input-field tracking-widest"
//                 placeholder="123456"
//               />
//             </div>
//             <button type="submit" disabled={loading} className="btn-primary w-full">
//               {loading ? 'Verifying...' : 'Verify OTP'}
//             </button>
//             <button
//               type="button"
//               disabled={loading}
//               onClick={handleRequestOtp}
//               className="btn-secondary w-full text-xs"
//             >
//               Resend OTP
//             </button>
//           </form>
//         )}

//         {step === 3 && (
//           <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
//             <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">New Password</label>
//               <input
//                 required
//                 minLength={6}
//                 type="password"
//                 value={newPassword}
//                 onChange={(e) => setNewPassword(e.target.value)}
//                 className="input-field"
//                 placeholder="Minimum 6 characters"
//               />
//             </div>
//             <button type="submit" disabled={loading} className="btn-primary w-full">
//               {loading ? 'Updating Password...' : 'Update Password'}
//             </button>
//           </form>
//         )}

//         <p className="mt-5 text-center text-xs text-[#64748B]">
//           Remembered your password?{' '}
//           <Link to="/login" className="font-semibold text-[#C62828] hover:underline">
//             Back to Sign In
//           </Link>
//         </p>
//       </div>
//     </div>
//   );
// }




import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Droplets,
  Mail,
  KeyRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  HeartPulse,
  CheckCircle2,
} from 'lucide-react';

import api, { extractErrorMessage } from '../../services/api';
import { AlertBanner } from '../../components/common/AlertBanner';

export function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(120);

  // Two-minute countdown
  useEffect(() => {
    if (step !== 2 || secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [step, secondsLeft]);

  // Format countdown
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(
      remainingSeconds
    ).padStart(2, '0')}`;
  };

  // Step 1: Request OTP
  const handleRequestOtp = async (e) => {
    e?.preventDefault();

    setLoading(true);
    setError('');
    setInfo('');

    try {
      const res = await api.post('/auth/forgot-password', { email });

      setInfo(res.data.message);
      setOtp('');
      setSecondsLeft(120);
      setStep(2);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError('');
    setInfo('');

    try {
      const res = await api.post('/auth/verify-otp', {
        email,
        otp,
      });

      setResetToken(res.data.data.resetToken);
      setInfo(res.data.message);
      setStep(3);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError('');
    setInfo('');

    try {
      await api.post('/auth/reset-password', {
        resetToken,
        newPassword,
      });

      navigate('/login');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const stepContent = [
    'Enter your registered email address',
    'Enter the 6-digit verification code',
    'Create a strong new password',
  ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-6 sm:px-6">

      <div className="w-full max-w-[500px] overflow-hidden rounded-[22px] border border-gray-200 bg-white shadow-[0_15px_50px_rgba(15,23,42,0.09)]">

        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#252936] via-[#522C3C] to-[#A12640] px-6 py-5 text-center sm:py-6">

          <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-red-400/10" />
          <div className="absolute -bottom-20 -left-10 h-32 w-32 rounded-full bg-red-300/10" />

          <div className="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-[17px] border border-white/20 bg-white/10 shadow-lg backdrop-blur-sm">
            <Droplets className="h-7 w-7 text-white" />
          </div>

          <h1 className="relative z-10 mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
            {step === 1
              ? 'Forgot Password?'
              : step === 2
              ? 'Verify Your Email'
              : 'Create New Password'}
          </h1>

          <p className="relative z-10 mt-1 text-sm text-white/75 sm:text-base">
            {step === 1
              ? 'Recover your VitalLink account securely'
              : step === 2
              ? 'Verify your email to continue'
              : 'Choose a new password for your account'}
          </p>
        </div>

        {/* Main Content */}
        <div className="px-6 py-7 sm:px-9 sm:py-8">

          {/* Step Indicator */}
          <div className="mb-6 flex items-center justify-center gap-3">

            {[1, 2, 3].map((number) => (
              <div key={number} className="flex items-center gap-3">

                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-all ${
                    step >= number
                      ? 'bg-[#C62828] text-white shadow-md shadow-red-200'
                      : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {step > number ? (
                    <CheckCircle2 size={19} />
                  ) : (
                    number
                  )}
                </div>

                {number !== 3 && (
                  <div
                    className={`h-[3px] w-10 rounded-full ${
                      step > number
                        ? 'bg-[#C62828]'
                        : 'bg-gray-200'
                    }`}
                  />
                )}

              </div>
            ))}

          </div>

          <p className="mb-5 text-center text-sm text-[#64748B]">
            Step {step} of 3 — {stepContent[step - 1]}
          </p>

          {/* Error Message */}
          {error && (
            <div className="mb-4">
              <AlertBanner
                type="error"
                message={error}
                onClose={() => setError('')}
              />
            </div>
          )}

          {/* Success / Info Message */}
          {info && (
            <div className="mb-4">
              <AlertBanner type="info" message={info} />
            </div>
          )}

          {/* STEP 1: EMAIL */}
          {step === 1 && (
            <form onSubmit={handleRequestOtp} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#303640]">
                  Email Address
                </label>

                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />

                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-2xl border border-gray-200 bg-[#F8FAFC] py-3.5 pl-12 pr-4 text-sm text-[#1F2937] outline-none transition placeholder:text-gray-400 focus:border-[#C62828] focus:bg-white focus:ring-4 focus:ring-red-100"
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#C62845] to-[#92243D] py-3.5 font-bold text-white shadow-md shadow-red-200 transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Sending OTP...' : 'Send Verification OTP'}

                {!loading && <ArrowRight size={19} />}
              </button>

            </form>
          )}

          {/* STEP 2: OTP */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#303640]">
                  6-Digit OTP
                </label>

                <div className="relative">
                  <KeyRound className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />

                  <input
                    required
                    maxLength={6}
                    minLength={6}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    value={otp}
                    onChange={(e) =>
                      setOtp(
                        e.target.value.replace(/\D/g, '').slice(0, 6)
                      )
                    }
                    className="w-full rounded-2xl border border-gray-200 bg-[#F8FAFC] py-3.5 pl-12 pr-4 text-center text-lg font-bold tracking-[0.5em] text-[#1F2937] outline-none transition placeholder:text-gray-400 focus:border-[#C62828] focus:bg-white focus:ring-4 focus:ring-red-100"
                    placeholder="000000"
                  />
                </div>

                <p className="mt-2 text-xs text-[#64748B]">
                  Verification code sent to {email}
                </p>
              </div>

              {/* Countdown - Hidden when expired */}
              {secondsLeft > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50/70 px-4 py-3">

                  <span className="text-sm text-[#64748B]">
                    You can resend OTP in
                  </span>

                  <span className="font-bold tabular-nums text-[#C62828]">
                    {formatTime(secondsLeft)}
                  </span>

                </div>
              )}

              {/* Verify Button */}
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#C62845] to-[#92243D] py-3.5 font-bold text-white shadow-md shadow-red-200 transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Verifying OTP...' : 'Verify OTP'}

                {!loading && <ArrowRight size={19} />}
              </button>

              {/* Resend OTP - Only visible after 2 minutes */}
              {secondsLeft === 0 && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleRequestOtp}
                  className="w-full rounded-xl border border-[#C62828]/20 py-3 text-sm font-semibold text-[#C62828] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? 'Sending OTP...' : 'Resend OTP'}
                </button>
              )}

            </form>
          )}

          {/* STEP 3: NEW PASSWORD */}
          {step === 3 && (
            <form onSubmit={handleResetPassword} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#303640]">
                  New Password
                </label>

                <div className="relative">
                  <LockKeyhole className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />

                  <input
                    required
                    minLength={6}
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-2xl border border-gray-200 bg-[#F8FAFC] py-3.5 pl-12 pr-12 text-sm text-[#1F2937] outline-none transition placeholder:text-gray-400 focus:border-[#C62828] focus:bg-white focus:ring-4 focus:ring-red-100"
                    placeholder="Enter your new password"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#C62828]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                <p className="mt-2 text-xs text-[#64748B]">
                  Minimum 6 characters.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#C62845] to-[#92243D] py-3.5 font-bold text-white shadow-md shadow-red-200 transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Updating Password...' : 'Update Password'}

                {!loading && <ArrowRight size={19} />}
              </button>

            </form>
          )}

          {/* Footer */}
          <div className="mt-6 border-t border-gray-200 pt-5">

            <p className="text-center text-sm text-[#64748B]">
              Remembered your password?{' '}

              <Link
                to="/login"
                className="font-bold text-[#B52D49] transition hover:text-[#92243D] hover:underline"
              >
                Back to Sign In
              </Link>
            </p>

          </div>

          {/* Bottom Branding */}
          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-400">
            <HeartPulse className="h-4 w-4 text-[#B52D49]" />
            <span>Your health, our priority.</span>
          </div>

        </div>
      </div>
    </div>
  );
}
