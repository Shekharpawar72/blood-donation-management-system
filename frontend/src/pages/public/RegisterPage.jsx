// import { useState } from "react";
// import { Link, useNavigate, useSearchParams } from "react-router-dom";
// import { UserPlus } from "lucide-react";
// import api, { extractErrorMessage } from "../../services/api";
// import { useAuth } from "../../hooks/useAuth";
// import { BLOOD_GROUPS } from "../../utils/constants";
// import { AlertBanner } from "../../components/common/AlertBanner";

// export function RegisterPage() {
//   const [searchParams] = useSearchParams();
//   const initialRole = ["donor", "patient", "hospital"].includes(
//     searchParams.get("role"),
//   )
//     ? searchParams.get("role")
//     : "donor";

//   const { loginSuccess } = useAuth();
//   const navigate = useNavigate();

//   const [role, setRole] = useState(initialRole);
//   const [form, setForm] = useState({
//     name: "",
//     email: "",
//     password: "",
//     phone: "",
//     city: "New Delhi",
//     state: "Delhi",
//     address: "",
//     bloodGroup: "O+",
//     age: "25",
//     gender: "Male",
//     weightKg: "65",
//     hemoglobinLevel: "14.0",
//     lat: "28.6139",
//     lng: "77.2090",
//     hospitalName: "",
//     registrationNumber: "",
//     licenseNumber: "",
//     bedCount: "100",
//   });
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");
//   const [successMsg, setSuccessMsg] = useState("");

//   const handleChange = (field, value) =>
//     setForm((prev) => ({ ...prev, [field]: value }));

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setError("");
//     setSuccessMsg("");

//     try {
//       const payload = {
//         ...form,
//         role,
//         age: Number(form.age),
//         weightKg: Number(form.weightKg),
//         hemoglobinLevel: Number(form.hemoglobinLevel),
//         bedCount: Number(form.bedCount),
//         lat: Number(form.lat),
//         lng: Number(form.lng),
//       };

//       const res = await api.post("/auth/register", payload);
//       const data = res.data.data;

//       if (data.requiresAdminApproval) {
//         // setSuccessMsg(
//         //   'Hospital registered successfully. An administrator must verify your license before you can sign in.'
//         // );
//         setSuccessMsg(
//           "🎉 Hospital registered successfully! Please upload all required documents, including your government-issued hospital license. Visit the designated Government Verification Centre in Delhi for document verification. Once your documents and license are verified and approved by the administrator, you will be able to sign in.",
//         );
//       } else {
//         loginSuccess({
//           token: data.token,
//           user: data.user,
//           profile: data.profile,
//         });
//         navigate(`/dashboard/${data.user.role}`);
//       }
//     } catch (err) {
//       setError(
//         extractErrorMessage(
//           err,
//           "Registration failed. Please check your inputs.",
//         ),
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
//       <div className="card-surface p-7 sm:p-8">
//         <h1 className="text-xl font-bold text-[#1F2937]">
//           Create a VitalLink Account
//         </h1>
//         <p className="mt-1 text-sm text-[#64748B]">
//           Select your role to complete registration.
//         </p>

//         {/* Role Selector */}
//         <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-[#E5E7EB] bg-slate-50 p-1">
//           {[
//             { id: "donor", label: "Donor" },
//             { id: "patient", label: "Patient / Seeker" },
//             { id: "hospital", label: "Hospital / Bank" },
//           ].map((r) => (
//             <button
//               key={r.id}
//               type="button"
//               onClick={() => setRole(r.id)}
//               className={`rounded-lg py-2 text-xs font-semibold transition-colors sm:text-sm ${
//                 role === r.id
//                   ? "bg-[#C62828] text-white shadow-sm"
//                   : "text-[#64748B] hover:text-[#1F2937]"
//               }`}
//             >
//               {r.label}
//             </button>
//           ))}
//         </div>

//         {error && (
//           <div className="mt-4">
//             <AlertBanner
//               type="error"
//               message={error}
//               onClose={() => setError("")}
//             />
//           </div>
//         )}
//         {successMsg && (
//           <div className="mt-4">
//             <AlertBanner type="success" message={successMsg} />
//           </div>
//         )}

//         <form onSubmit={handleSubmit} className="mt-6 space-y-4">
//           <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//             <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                 {role === "hospital"
//                   ? "Contact / Representative Name"
//                   : "Full Name"}
//               </label>
//               <input
//                 required
//                 type="text"
//                 value={form.name}
//                 onChange={(e) => handleChange("name", e.target.value)}
//                 className="input-field"
//                 placeholder="Full name"
//               />
//             </div>
//             {/* <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">Email Address</label>
//               <input
//                 required
//                 type="email"
//                 value={form.email}
//                 onChange={(e) => handleChange('email', e.target.value)}
//                 className="input-field"
//                 placeholder="email@example.com"
//               />
//             </div> */}
//             <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                 Email Address
//               </label>
//               <input
//                 required
//                 type="email"
//                 value={form.email}
//                 onChange={(e) => {
//                   const value = e.target.value;
//                   if (!value || !value.includes(" ")) {
//                     handleChange("email", value);
//                   }
//                 }}
//                 pattern="[a-zA-Z0-9._%+-]+@gmail\.com"
//                 title="Please enter a valid Gmail address ending with @gmail.com"
//                 className="input-field"
//                 placeholder="example@gmail.com"
//               />
//             </div>
//           </div>

//           <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//             <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                 Password
//               </label>
//               <input
//                 required
//                 minLength={6}
//                 type="password"
//                 value={form.password}
//                 onChange={(e) => handleChange("password", e.target.value)}
//                 className="input-field"
//                 placeholder="Minimum 6 characters"
//               />
//             </div>
//             {/* <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">Phone Number</label>
//               <input
//                 required
//                 type="text"
//                 value={form.phone}
//                 onChange={(e) => handleChange('phone', e.target.value)}
//                 className="input-field"
//                 placeholder="10-digit phone"
//               />
//             </div> */}

//             <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                 Phone Number
//               </label>
//               <input
//                 required
//                 type="tel"
//                 value={form.phone}
//                 onChange={(e) => {
//                   const value = e.target.value.replace(/\D/g, "").slice(0, 10);
//                   handleChange("phone", value);
//                 }}
//                 maxLength={10}
//                 minLength={10}
//                 pattern="[0-9]{10}"
//                 title="Phone number must contain exactly 10 digits"
//                 className="input-field"
//                 placeholder="Enter 10-digit phone number"
//               />
//             </div>
//           </div>

//           <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//             <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                 City
//               </label>
//               <input
//                 required
//                 type="text"
//                 value={form.city}
//                 onChange={(e) => handleChange("city", e.target.value)}
//                 className="input-field"
//               />
//             </div>
//             <div>
//               <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                 State
//               </label>
//               <input
//                 required={role === "hospital"}
//                 type="text"
//                 value={form.state}
//                 onChange={(e) => handleChange("state", e.target.value)}
//                 className="input-field"
//               />
//             </div>
//           </div>

//           {role === "donor" && (
//             <div className="space-y-4 rounded-xl border border-[#E5E7EB] bg-slate-50 p-4">
//               <h2 className="text-xs font-semibold uppercase tracking-wider text-[#C62828]">
//                 Donor Medical Eligibility Profile
//               </h2>
//               <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Blood Group
//                   </label>
//                   <select
//                     value={form.bloodGroup}
//                     onChange={(e) => handleChange("bloodGroup", e.target.value)}
//                     className="input-field"
//                   >
//                     {BLOOD_GROUPS.map((bg) => (
//                       <option key={bg} value={bg}>
//                         {bg}
//                       </option>
//                     ))}
//                   </select>
//                 </div>
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Age (18-65)
//                   </label>
//                   <input
//                     required
//                     type="number"
//                     min={18}
//                     max={65}
//                     value={form.age}
//                     onChange={(e) => handleChange("age", e.target.value)}
//                     className="input-field"
//                   />
//                 </div>
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Weight (kg)
//                   </label>
//                   <input
//                     required
//                     type="number"
//                     min={45}
//                     value={form.weightKg}
//                     onChange={(e) => handleChange("weightKg", e.target.value)}
//                     className="input-field"
//                   />
//                 </div>
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Gender
//                   </label>
//                   <select
//                     value={form.gender}
//                     onChange={(e) => handleChange("gender", e.target.value)}
//                     className="input-field"
//                   >
//                     <option value="Male">Male</option>
//                     <option value="Female">Female</option>
//                     <option value="Other">Other</option>
//                   </select>
//                 </div>
//               </div>
//               <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Hemoglobin (g/dL)
//                   </label>
//                   <input
//                     type="number"
//                     step="0.1"
//                     value={form.hemoglobinLevel}
//                     onChange={(e) =>
//                       handleChange("hemoglobinLevel", e.target.value)
//                     }
//                     className="input-field"
//                   />
//                 </div>
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Latitude
//                   </label>
//                   <input
//                     type="number"
//                     step="any"
//                     value={form.lat}
//                     onChange={(e) => handleChange("lat", e.target.value)}
//                     className="input-field"
//                   />
//                 </div>
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Longitude
//                   </label>
//                   <input
//                     type="number"
//                     step="any"
//                     value={form.lng}
//                     onChange={(e) => handleChange("lng", e.target.value)}
//                     className="input-field"
//                   />
//                 </div>
//               </div>
//             </div>
//           )}

//           {role === "hospital" && (
//             <div className="space-y-4 rounded-xl border border-[#E5E7EB] bg-slate-50 p-4">
//               <h2 className="text-xs font-semibold uppercase tracking-wider text-[#C62828]">
//                 Hospital & Blood Bank Licensing
//               </h2>
//               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Hospital / Blood Bank Name
//                   </label>
//                   <input
//                     required
//                     type="text"
//                     value={form.hospitalName}
//                     onChange={(e) =>
//                       handleChange("hospitalName", e.target.value)
//                     }
//                     className="input-field"
//                     placeholder="City General Blood Bank"
//                   />
//                 </div>
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Street Address
//                   </label>
//                   <input
//                     required
//                     type="text"
//                     value={form.address}
//                     onChange={(e) => handleChange("address", e.target.value)}
//                     className="input-field"
//                   />
//                 </div>
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Registration Number
//                   </label>
//                   <input
//                     required
//                     type="text"
//                     value={form.registrationNumber}
//                     onChange={(e) =>
//                       handleChange("registrationNumber", e.target.value)
//                     }
//                     className="input-field"
//                   />
//                 </div>
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">
//                     Blood Bank License #
//                   </label>
//                   <input
//                     required
//                     type="text"
//                     value={form.licenseNumber}
//                     onChange={(e) =>
//                       handleChange("licenseNumber", e.target.value)
//                     }
//                     className="input-field"
//                   />
//                 </div>
//               </div>
//             </div>
//           )}

//           <button
//             type="submit"
//             disabled={loading}
//             className="btn-primary w-full py-2.5"
//           >
//             <UserPlus className="h-4 w-4" />
//             {loading ? "Creating Account..." : "Complete Registration"}
//           </button>
//         </form>

//         <p className="mt-5 text-center text-xs text-[#64748B]">
//           Already registered?{" "}
//           <Link
//             to="/login"
//             className="font-semibold text-[#C62828] hover:underline"
//           >
//             Sign In
//           </Link>
//         </p>
//       </div>
//     </div>
//   );
// }






import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  UserPlus,
  Droplets,
  Eye,
  EyeOff,
  HeartPulse,
} from "lucide-react";

import api, { extractErrorMessage } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { BLOOD_GROUPS } from "../../utils/constants";
import { AlertBanner } from "../../components/common/AlertBanner";

export function RegisterPage() {
  const [searchParams] = useSearchParams();

  const initialRole = ["donor", "patient", "hospital"].includes(
    searchParams.get("role"),
  )
    ? searchParams.get("role")
    : "donor";

  const { loginSuccess } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    city: "New Delhi",
    state: "Delhi",
    address: "",
    bloodGroup: "O+",
    age: "25",
    gender: "Male",
    weightKg: "65",
    hemoglobinLevel: "14.0",
    lat: "28.6139",
    lng: "77.2090",
    hospitalName: "",
    registrationNumber: "",
    licenseNumber: "",
    bedCount: "100",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccessMsg("");

    try {
      const payload = {
        ...form,
        role,
        age: Number(form.age),
        weightKg: Number(form.weightKg),
        hemoglobinLevel: Number(form.hemoglobinLevel),
        bedCount: Number(form.bedCount),
        lat: Number(form.lat),
        lng: Number(form.lng),
      };

      const res = await api.post("/auth/register", payload);
      const data = res.data.data;

      if (data.requiresAdminApproval) {
        setSuccessMsg(
          "🎉 Hospital registered successfully! Please upload all required documents, including your government-issued hospital license. Visit the designated Government Verification Centre in Delhi for document verification. Once your documents and license are verified and approved by the administrator, you will be able to sign in.",
        );
      } else {
        loginSuccess({
          token: data.token,
          user: data.user,
          profile: data.profile,
        });

        navigate(`/dashboard/${data.user.role}`);
      }
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          "Registration failed. Please check your inputs.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-sm text-[#1F2937] outline-none transition-all placeholder:text-[#9CA3AF] focus:border-[#C62828] focus:bg-white focus:ring-4 focus:ring-[#C62828]/10";

  const labelClass =
    "mb-2 block text-sm font-semibold text-[#374151]";

  const sectionClass =
    "space-y-4 rounded-2xl border border-[#F1DADA] bg-[#FFF8F8] p-4 sm:p-5";

  return (
    <div className="register-page min-h-screen bg-[#F8FAFC] px-4 py-8 sm:px-6 sm:py-12">
      <style>{`
        @keyframes registerFade {
          from {
            opacity: 0;
            transform: translateY(15px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .register-card {
          animation: registerFade 0.6s ease-out both;
        }

        .register-header {
          background: linear-gradient(
            115deg,
            #20252f 0%,
            #39252f 48%,
            #a52b3c 100%
          );
          position: relative;
          overflow: hidden;
        }

        .register-header::before,
        .register-header::after {
          content: "";
          position: absolute;
          border-radius: 50%;
          background: rgba(255,255,255,0.045);
          pointer-events: none;
        }

        .register-header::before {
          width: 190px;
          height: 190px;
          top: -105px;
          right: -35px;
        }

        .register-header::after {
          width: 150px;
          height: 150px;
          bottom: -105px;
          left: -30px;
        }

        .register-button {
          background: linear-gradient(110deg, #B52D46, #92253D);
          transition: all 0.25s ease;
        }

        .register-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 9px 22px rgba(153, 35, 60, 0.22);
        }

        .register-button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
      `}</style>

      {/* Main Card */}
      <div className="register-card mx-auto max-w-3xl overflow-hidden rounded-[22px] border border-[#E5E7EB] bg-white shadow-[0_8px_30px_rgba(31,41,55,0.12)]">

        {/* Compact Header */}
        <div className="register-header relative overflow-hidden px-6 py-6 text-center text-white sm:py-7">
          <div className="relative z-10 mx-auto mb-3 flex h-4 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-lg backdrop-blur-sm">
            <Droplets size={28} strokeWidth={2.2} />
          </div>

          <h1 className="relative z-2 text-xl font-bold tracking-tight sm:text-2xl">
            Create Account
          </h1>

          <p className="relative z-10 mt-1.5 text-xs text-white/75 sm:text-sm">
            Join VitalLink and become a part of saving lives.
          </p>
        </div>

        {/* Form Content */}
        <div className="p-5 sm:p-8 lg:p-10">

          <div className="mb-6">
            <h2 className="text-lg font-bold text-[#1F2937]">
              Registration Details
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Select your account type and enter your details.
            </p>
          </div>

          {/* Role Selector */}
          <div className="mb-6 grid grid-cols-3 gap-2 rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-1.5">
            {[
              { id: "donor", label: "Donor" },
              { id: "patient", label: "Patient" },
              { id: "hospital", label: "Hospital" },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRole(r.id)}
                className={`rounded-xl px-2 py-3 text-xs font-semibold transition-all sm:text-sm ${
                  role === r.id
                    ? "bg-gradient-to-r from-[#B52D46] to-[#92253D] text-white shadow-md"
                    : "text-[#64748B] hover:bg-white hover:text-[#C62828]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* Alerts */}
          {error && (
            <div className="mb-5">
              <AlertBanner
                type="error"
                message={error}
                onClose={() => setError("")}
              />
            </div>
          )}

          {successMsg && (
            <div className="mb-5">
              <AlertBanner type="success" message={successMsg} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Basic Information */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

              <div>
                <label className={labelClass}>
                  {role === "hospital"
                    ? "Contact / Representative Name"
                    : "Full Name"}
                </label>

                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    handleChange("name", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Enter your full name"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Email Address
                </label>

                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => {
                    const value = e.target.value;

                    if (!value || !value.includes(" ")) {
                      handleChange("email", value);
                    }
                  }}
                  pattern="[a-zA-Z0-9._%+-]+@gmail\.com"
                  title="Please enter a valid Gmail address ending with @gmail.com"
                  className={inputClass}
                  placeholder="example@gmail.com"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Password
                </label>

                <div className="relative">
                  <input
                    required
                    minLength={6}
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) =>
                      handleChange("password", e.target.value)
                    }
                    className={`${inputClass} pr-12`}
                    placeholder="Minimum 6 characters"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A3B8] transition hover:text-[#C62828]"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  Phone Number
                </label>

                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => {
                    const value = e.target.value
                      .replace(/\D/g, "")
                      .slice(0, 10);

                    handleChange("phone", value);
                  }}
                  maxLength={10}
                  minLength={10}
                  pattern="[0-9]{10}"
                  title="Phone number must contain exactly 10 digits"
                  className={inputClass}
                  placeholder="10-digit phone number"
                />
              </div>

              <div>
                <label className={labelClass}>
                  City
                </label>

                <input
                  required
                  type="text"
                  value={form.city}
                  onChange={(e) =>
                    handleChange("city", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Enter your city"
                />
              </div>

              <div>
                <label className={labelClass}>
                  State
                </label>

                <input
                  required={role === "hospital"}
                  type="text"
                  value={form.state}
                  onChange={(e) =>
                    handleChange("state", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Enter your state"
                />
              </div>
            </div>

            {/* Donor Details */}
            {role === "donor" && (
              <div className={sectionClass}>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#B52D46]">
                  Donor Medical Eligibility Profile
                </h2>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">

                  <div>
                    <label className={labelClass}>
                      Blood Group
                    </label>

                    <select
                      value={form.bloodGroup}
                      onChange={(e) =>
                        handleChange("bloodGroup", e.target.value)
                      }
                      className={inputClass}
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Age (18-65)
                    </label>

                    <input
                      required
                      type="number"
                      min={18}
                      max={65}
                      value={form.age}
                      onChange={(e) =>
                        handleChange("age", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Weight (kg)
                    </label>

                    <input
                      required
                      type="number"
                      min={45}
                      value={form.weightKg}
                      onChange={(e) =>
                        handleChange("weightKg", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Gender
                    </label>

                    <select
                      value={form.gender}
                      onChange={(e) =>
                        handleChange("gender", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                  <div>
                    <label className={labelClass}>
                      Hemoglobin (g/dL)
                    </label>

                    <input
                      type="number"
                      step="0.1"
                      value={form.hemoglobinLevel}
                      onChange={(e) =>
                        handleChange("hemoglobinLevel", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Latitude
                    </label>

                    <input
                      type="number"
                      step="any"
                      value={form.lat}
                      onChange={(e) =>
                        handleChange("lat", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Longitude
                    </label>

                    <input
                      type="number"
                      step="any"
                      value={form.lng}
                      onChange={(e) =>
                        handleChange("lng", e.target.value)
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Hospital Details */}
            {role === "hospital" && (
              <div className={sectionClass}>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#B52D46]">
                  Hospital & Blood Bank Licensing
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  <div>
                    <label className={labelClass}>
                      Hospital / Blood Bank Name
                    </label>

                    <input
                      required
                      type="text"
                      value={form.hospitalName}
                      onChange={(e) =>
                        handleChange("hospitalName", e.target.value)
                      }
                      className={inputClass}
                      placeholder="City General Blood Bank"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Street Address
                    </label>

                    <input
                      required
                      type="text"
                      value={form.address}
                      onChange={(e) =>
                        handleChange("address", e.target.value)
                      }
                      className={inputClass}
                      placeholder="Enter street address"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Registration Number
                    </label>

                    <input
                      required
                      type="text"
                      value={form.registrationNumber}
                      onChange={(e) =>
                        handleChange("registrationNumber", e.target.value)
                      }
                      className={inputClass}
                      placeholder="Registration number"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Blood Bank License #
                    </label>

                    <input
                      required
                      type="text"
                      value={form.licenseNumber}
                      onChange={(e) =>
                        handleChange("licenseNumber", e.target.value)
                      }
                      className={inputClass}
                      placeholder="License number"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="register-button flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold text-white shadow-md"
            >
              <UserPlus size={19} />

              {loading
                ? "Creating Account..."
                : "Complete Registration"}
            </button>
          </form>

          {/* Footer */}
          <div className="mt-7 border-t border-[#E5E7EB] pt-6 text-center">

            <p className="text-sm text-[#64748B]">
              Already registered?{" "}
              <Link
                to="/login"
                className="font-bold text-[#B52D46] transition hover:text-[#92253D]"
              >
                Sign In
              </Link>
            </p>

          </div>

        </div>
      </div>
    </div>
  );
}
