// import { useState } from 'react';
// import { Link, useNavigate } from 'react-router-dom';
// import { LogIn } from 'lucide-react';
// import api, { extractErrorMessage } from '../../services/api';
// import { useAuth } from '../../hooks/useAuth';
// import { AlertBanner } from '../../components/common/AlertBanner';

// export function LoginPage() {
//   const { loginSuccess } = useAuth();
//   const navigate = useNavigate();
//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setError('');
//     try {
//       const res = await api.post('/auth/login', { email, password });
//       const { token, user, profile } = res.data.data;
//       loginSuccess({ token, user, profile });
//       navigate(`/dashboard/${user.role}`);
//     } catch (err) {
//       setError(extractErrorMessage(err, 'Invalid credentials.'));
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fillDemo = (demoEmail) => {
//     setEmail(demoEmail);
//     setPassword('Password123!');
//   };

//   return (
//     <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
//       <div className="card-surface p-7 sm:p-8">
//         <h1 className="text-xl font-bold text-[#1F2937]">Sign In to VitalLink</h1>
//         <p className="mt-1 text-sm text-[#64748B]">
//           Access your Donor, Patient, Hospital, or Admin dashboard.
//         </p>

//         {error && (
//           <div className="mt-4">
//             <AlertBanner type="error" message={error} onClose={() => setError('')} />
//           </div>
//         )}

//         <form onSubmit={handleSubmit} className="mt-5 space-y-4">
//           <div>
//             <label className="mb-1 block text-xs font-medium text-[#1F2937]">Email Address</label>
//             <input
//               required
//               type="email"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               placeholder="name@example.com"
//               className="input-field"
//             />
//           </div>

//           <div>
//             <div className="mb-1 flex items-center justify-between">
//               <label className="text-xs font-medium text-[#1F2937]">Password</label>
//               <Link to="/forgot-password" className="text-xs font-medium text-[#C62828] hover:underline">
//                 Forgot password?
//               </Link>
//             </div>
//             <input
//               required
//               type="password"
//               value={password}
//               onChange={(e) => setPassword(e.target.value)}
//               placeholder="Enter your password"
//               className="input-field"
//             />
//           </div>

//           <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
//             <LogIn className="h-4 w-4" />
//             {loading ? 'Signing in...' : 'Sign In'}
//           </button>
//         </form>

//         {/* <div className="mt-6 border-t border-[#E5E7EB] pt-5">
//           <p className="text-xs font-medium text-[#64748B]">Seeded Demo Accounts (after running seed script):</p>
//           <div className="mt-2 grid grid-cols-2 gap-2">
//             {[
//               { label: 'Donor', email: 'donor@vitallink.org' },
//               { label: 'Patient', email: 'patient@vitallink.org' },
//               { label: 'Hospital', email: 'hospital@vitallink.org' },
//               { label: 'Admin', email: 'admin@vitallink.org' },
//             ].map((demo) => (
//               <button
//                 key={demo.label}
//                 type="button"
//                 onClick={() => fillDemo(demo.email)}
//                 className="rounded-lg border border-[#E5E7EB] bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-[#1F2937] hover:bg-slate-100"
//               >
//                 Use {demo.label}
//               </button>
//             ))}
//           </div>
//         </div> */}

//         <p className="mt-5 text-center text-xs text-[#64748B]">
//           New to VitalLink?{' '}
//           <Link to="/register" className="font-semibold text-[#C62828] hover:underline">
//             Create an account
//           </Link>
//         </p>
//       </div>
//     </div>
//   );
// }




import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LogIn,
  Eye,
  EyeOff,
  ShieldCheck,
  Droplets,
  HeartPulse,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { AlertBanner } from '../../components/common/AlertBanner';

export function LoginPage() {
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user, profile } = res.data.data;

      loginSuccess({ token, user, profile });
      navigate(`/dashboard/${user.role}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page mx-auto flex min-h-[calc(100vh-80px)] max-w-md items-center px-4 py-10 sm:px-6">

      <style>{`
        @keyframes loginAppear {
          from {
            opacity: 0;
            transform: translateY(22px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes loginFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-5px);
          }
        }

        .login-card {
          animation: loginAppear 0.65s ease-out both;
        }

        .login-logo {
          animation: loginFloat 3s ease-in-out infinite;
        }

        .login-input {
          transition: border-color 0.25s ease, box-shadow 0.25s ease,
          background-color 0.25s ease;
        }

        .login-input:focus {
          border-color: #B83245;
          background-color: #FFFFFF;
          box-shadow: 0 0 0 4px rgba(184, 50, 69, 0.10);
          outline: none;
        }

        .login-button {
          transition: transform 0.25s ease, box-shadow 0.25s ease,
          filter 0.25s ease;
        }

        .login-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 9px 20px rgba(184, 50, 69, 0.25);
          filter: brightness(1.08);
        }

        .login-button:active:not(:disabled) {
          transform: translateY(0);
        }

        @media (prefers-reduced-motion: reduce) {
          .login-card, .login-logo {
            animation: none;
          }
          .login-input, .login-button {
            transition: none;
          }
        }
      `}</style>

      <div className="login-card w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_12px_40px_rgba(31,41,55,0.08)]">

        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#202B38] via-[#512B3A] to-[#9B303B] px-7 py-7 text-center">

          <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/5" />
          <div className="absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-[#E45B64]/15" />

          <div className="relative">
            <div className="login-logo mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-lg backdrop-blur-sm">
              <Droplets className="h-7 w-7 text-white" />
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
              Welcome Back
            </h1>

            <p className="mt-1.5 text-sm text-white/80">
              Sign in to continue to VitalLink
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="p-7 sm:p-8">

          {/* <div className="mb-5 flex items-center gap-2 rounded-lg bg-[#FEF2F2] px-3 py-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#B83245]" />
            <p className="text-xs font-medium text-[#7F2937]">
              Secure access to your healthcare account
            </p>
          </div> */}

          {error && (
            <div className="mb-4">
              <AlertBanner
                type="error"
                message={error}
                onClose={() => setError('')}
              />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Email */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#202B38]">
                Email Address
              </label>

              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="login-input w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#202B38] placeholder:text-[#94A3B8]"
              />
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#202B38]">
                  Password
                </label>

                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[#B83245] transition-colors hover:text-[#7F2937] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="relative">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="login-input w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 pr-12 text-sm text-[#202B38] placeholder:text-[#94A3B8]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] transition-colors hover:text-[#B83245]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="login-button flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B83245] to-[#8F293A] py-3 text-sm font-bold text-white shadow-md shadow-[#B83245]/15 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Sign In to VitalLink
                </>
              )}
            </button>
          </form>

          {/* Register */}
          <div className="mt-6 border-t border-[#E5E7EB] pt-5">
            <p className="text-center text-xs text-[#64748B]">
              New to VitalLink?{' '}
              <Link
                to="/register"
                className="font-bold text-[#B83245] transition-colors hover:text-[#7F2937] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>

          {/* Security Footer */}
          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[#94A3B8]">
            <HeartPulse className="h-3.5 w-3.5 text-[#B83245]" />
            Your health, our priority.
          </div>

        </div>
      </div>
    </div>
  );
}