// import { useState } from 'react';
// import { Mail, MapPin, PhoneCall, Send } from 'lucide-react';
// import { AlertBanner } from '../../components/common/AlertBanner';

// export function ContactPage() {
//   const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
//   const [submitted, setSubmitted] = useState(false);

//   const handleSubmit = (e) => {
//     e.preventDefault();
//     setSubmitted(true);
//     setForm({ name: '', email: '', subject: '', message: '' });
//   };

//   return (
//     <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
//       <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
//         <div className="md:col-span-5">
//           <span className="text-xs font-semibold uppercase tracking-wider text-[#C62828]">Support</span>
//           <h1 className="mt-1 text-2xl font-bold text-[#1F2937]">Contact VitalLink</h1>
//           <p className="mt-2 text-sm text-[#64748B]">
//             Questions regarding hospital onboarding, blood bank license verification, or technical support? Reach our coordination desk.
//           </p>

//           <div className="mt-6 space-y-4 text-sm">
//             <div className="card-surface flex items-start gap-3 p-4">
//               <PhoneCall className="mt-0.5 h-4 w-4 text-[#C62828]" />
//               <div>
//                 <p className="font-semibold text-[#1F2937]">Emergency Coordination Desk</p>
//                 <p className="text-xs text-[#64748B]">1800-11-4700 (24/7 Toll-Free)</p>
//               </div>
//             </div>
//             <div className="card-surface flex items-start gap-3 p-4">
//               <Mail className="mt-0.5 h-4 w-4 text-[#C62828]" />
//               <div>
//                 <p className="font-semibold text-[#1F2937]">Hospital Onboarding</p>
//                 <p className="text-xs text-[#64748B]">support@vitallink.org</p>
//               </div>
//             </div>
//             <div className="card-surface flex items-start gap-3 p-4">
//               <MapPin className="mt-0.5 h-4 w-4 text-[#C62828]" />
//               <div>
//                 <p className="font-semibold text-[#1F2937]">Central Operations</p>
//                 <p className="text-xs text-[#64748B]">Medical Tech Wing, New Delhi 110029</p>
//               </div>
//             </div>
//           </div>
//         </div>

//         <div className="md:col-span-7">
//           <div className="card-surface p-6 sm:p-8">
//             <h2 className="text-lg font-semibold text-[#1F2937]">Send a Message</h2>
//             {submitted && (
//               <div className="mt-4">
//                 <AlertBanner
//                   type="success"
//                   message="Your inquiry has been logged. Our support team will respond shortly."
//                   onClose={() => setSubmitted(false)}
//                 />
//               </div>
//             )}
//             <form onSubmit={handleSubmit} className="mt-5 space-y-4">
//               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">Full Name</label>
//                   <input
//                     required
//                     type="text"
//                     value={form.name}
//                     onChange={(e) => setForm({ ...form, name: e.target.value })}
//                     className="input-field"
//                     placeholder="Your name"
//                   />
//                 </div>
//                 <div>
//                   <label className="mb-1 block text-xs font-medium text-[#1F2937]">Email</label>
//                   <input
//                     required
//                     type="email"
//                     value={form.email}
//                     onChange={(e) => setForm({ ...form, email: e.target.value })}
//                     className="input-field"
//                     placeholder="you@example.com"
//                   />
//                 </div>
//               </div>
//               <div>
//                 <label className="mb-1 block text-xs font-medium text-[#1F2937]">Subject</label>
//                 <input
//                   required
//                   type="text"
//                   value={form.subject}
//                   onChange={(e) => setForm({ ...form, subject: e.target.value })}
//                   className="input-field"
//                   placeholder="Hospital verification / General inquiry"
//                 />
//               </div>
//               <div>
//                 <label className="mb-1 block text-xs font-medium text-[#1F2937]">Message</label>
//                 <textarea
//                   required
//                   rows={4}
//                   value={form.message}
//                   onChange={(e) => setForm({ ...form, message: e.target.value })}
//                   className="input-field"
//                   placeholder="Describe how we can help..."
//                 />
//               </div>
//               <button type="submit" className="btn-primary">
//                 <Send className="h-4 w-4" />
//                 Submit Inquiry
//               </button>
//             </form>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }


import { useState } from 'react';
import { Mail, MapPin, PhoneCall, Send } from 'lucide-react';
import { AlertBanner } from '../../components/common/AlertBanner';

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">

        <div className="md:col-span-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#B83245]">
            Support
          </span>

          <h1 className="mt-1 text-2xl font-bold text-[#202B38]">
            Contact VitalLink
          </h1>

          <p className="mt-2 text-sm text-[#64748B]">
            Questions regarding hospital onboarding, blood bank license verification, or technical support? Reach our coordination desk.
          </p>

          <div className="mt-6 space-y-4 text-sm">

            <div className="group flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#E8A5AD] hover:shadow-md">
              <PhoneCall className="mt-0.5 h-4 w-4 text-[#C13D50] transition-transform duration-300 group-hover:scale-110" />
              <div>
                <p className="font-semibold text-[#202B38]">
                  Emergency Coordination Desk
                </p>
                <p className="text-xs text-[#64748B]">
                  1800-11-4700 (24/7 Toll-Free)
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#E8A5AD] hover:shadow-md">
              <Mail className="mt-0.5 h-4 w-4 text-[#C13D50] transition-transform duration-300 group-hover:scale-110" />
              <div>
                <p className="font-semibold text-[#202B38]">
                  Hospital Onboarding
                </p>
                <p className="text-xs text-[#64748B]">
                  support@vitallink.org
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#E8A5AD] hover:shadow-md">
              <MapPin className="mt-0.5 h-4 w-4 text-[#C13D50] transition-transform duration-300 group-hover:scale-110" />
              <div>
                <p className="font-semibold text-[#202B38]">
                  Central Operations
                </p>
                <p className="text-xs text-[#64748B]">
                  Medical Tech Wing, New Delhi 110029
                </p>
              </div>
            </div>

          </div>
        </div>

        <div className="md:col-span-7">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-md sm:p-8">

            <h2 className="text-lg font-semibold text-[#202B38]">
              Send a Message
            </h2>

            {submitted && (
              <div className="mt-4">
                <AlertBanner
                  type="success"
                  message="Your inquiry has been logged. Our support team will respond shortly."
                  onClose={() => setSubmitted(false)}
                />
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#202B38]">
                    Full Name
                  </label>

                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-field transition-all duration-200 focus:border-[#C13D50] focus:ring-2 focus:ring-[#C13D50]/10"
                    placeholder="Your name"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#202B38]">
                    Email
                  </label>

                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="input-field transition-all duration-200 focus:border-[#C13D50] focus:ring-2 focus:ring-[#C13D50]/10"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#202B38]">
                  Subject
                </label>

                <input
                  required
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="input-field transition-all duration-200 focus:border-[#C13D50] focus:ring-2 focus:ring-[#C13D50]/10"
                  placeholder="Hospital verification / General inquiry"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#202B38]">
                  Message
                </label>

                <textarea
                  required
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="input-field transition-all duration-200 focus:border-[#C13D50] focus:ring-2 focus:ring-[#C13D50]/10"
                  placeholder="Describe how we can help..."
                />
              </div>

              <button
                type="submit"
                className="btn-primary inline-flex items-center gap-2 bg-gradient-to-r from-[#B83245] to-[#8F293A] transition-all duration-300 hover:-translate-y-0.5 hover:from-[#962B3D] hover:to-[#702030] hover:shadow-lg hover:shadow-[#B83245]/20"
              >
                <Send className="h-4 w-4" />
                Submit Inquiry
              </button>

            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
