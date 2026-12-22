// import { Link } from 'react-router-dom';
// import { Droplets, ShieldCheck, PhoneCall } from 'lucide-react';

// export function Footer() {
//   return (
//     <footer className="border-t border-[#E5E7EB] bg-white">
//       <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
//         <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
//           <div className="md:col-span-2">
//             <div className="flex items-center gap-2.5">
//               <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#C62828] text-white">
//                 <Droplets className="h-4 w-4" />
//               </div>
//               <span className="text-base font-bold text-[#1F2937]">VitalLink</span>
//             </div>
//             <p className="mt-3 max-w-md text-sm leading-relaxed text-[#64748B]">
//               Centralized clinical blood donation and inventory coordination platform connecting
//               voluntary donors, patients, verified hospitals, and blood banks in real time.
//             </p>
//             <div className="mt-4 flex items-center gap-2 text-xs text-[#64748B]">
//               <ShieldCheck className="h-4 w-4 text-[#C62828]" />
//               <span>All transfusion compatibility must be clinically confirmed by qualified medical staff.</span>
//             </div>
//           </div>

//           <div>
//             <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1F2937]">Platform</h4>
//             <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
//               <li><Link to="/search-blood" className="hover:text-[#C62828]">Search Blood</Link></li>
//               <li><Link to="/blood-banks" className="hover:text-[#C62828]">Available Blood Banks</Link></li>
//               <li><Link to="/how-it-works" className="hover:text-[#C62828]">How It Works</Link></li>
//               <li><Link to="/about" className="hover:text-[#C62828]">About Us</Link></li>
//             </ul>
//           </div>

//           <div>
//             <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1F2937]">Support & Access</h4>
//             <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
//               <li><Link to="/register" className="hover:text-[#C62828]">Become a Donor</Link></li>
//               <li><Link to="/login" className="hover:text-[#C62828]">Portal Login</Link></li>
//               <li><Link to="/contact" className="hover:text-[#C62828]">Contact Us</Link></li>
//               <li className="flex items-center gap-1.5 pt-1 text-[#1F2937]">
//                 <PhoneCall className="h-3.5 w-3.5 text-[#C62828]" />
//                 <span>24/7 Helpline: 1800-11-4700</span>
//               </li>
//             </ul>
//           </div>
//         </div>

//         <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#E5E7EB] pt-6 text-xs text-[#64748B] sm:flex-row">
//           <p>&copy; {new Date().getFullYear()} VitalLink Blood Donation Management System.</p>
//           <p>Built for healthcare reliability, donor privacy, and emergency response.</p>
//         </div>
//       </div>
//     </footer>
//   );
// }





import { Link } from 'react-router-dom';
import { Droplets, ShieldCheck, PhoneCall } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-gradient-to-r from-[#202B38] via-[#512B3A] to-[#9B303B] text-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">

          {/* Brand Section */}
          <div className="lg:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#E45B64] to-[#A52A3A] shadow-md">
                <Droplets className="h-5 w-5 text-white" />
              </div>

              <span className="text-xl font-extrabold tracking-tight text-white">
                VitalLink
              </span>
            </Link>

            <p className="mt-3 max-w-md text-sm leading-6 text-white/85">
              Connecting voluntary donors, patients, hospitals, and blood banks
              through a reliable blood donation network.
            </p>

            <div className="mt-3 flex items-start gap-2 text-xs leading-5 text-white/80">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FDA4AF]" />
              <span>
                Transfusion compatibility must be clinically confirmed by
                qualified medical staff.
              </span>
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-sm font-bold tracking-wide text-white">
              PLATFORM
            </h4>

            <div className="mb-3 mt-2 h-0.5 w-9 rounded-full bg-gradient-to-r from-[#F87171] to-[#FDA4AF]" />

            <ul className="space-y-2.5 text-sm text-white/85">
              <li>
                <Link to="/search-blood" className="transition-colors hover:text-[#FDA4AF]">
                  Search Blood
                </Link>
              </li>
              <li>
                <Link to="/blood-banks" className="transition-colors hover:text-[#FDA4AF]">
                  Available Blood Banks
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="transition-colors hover:text-[#FDA4AF]">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition-colors hover:text-[#FDA4AF]">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Support Links */}
          <div>
            <h4 className="text-sm font-bold tracking-wide text-white">
              SUPPORT & ACCESS
            </h4>

            <div className="mb-3 mt-2 h-0.5 w-9 rounded-full bg-gradient-to-r from-[#F87171] to-[#FDA4AF]" />

            <ul className="space-y-2.5 text-sm text-white/85">
              <li>
                <Link to="/register" className="transition-colors hover:text-[#FDA4AF]">
                  Become a Donor
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition-colors hover:text-[#FDA4AF]">
                  Portal Login
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-[#FDA4AF]">
                  Contact Us
                </Link>
              </li>
              <li className="flex items-center gap-2 pt-1 font-semibold text-white">
                <PhoneCall className="h-4 w-4 text-[#FDA4AF]" />
                1800-11-4700
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Section */}
        <div className="mt-7 flex flex-col items-center justify-between gap-2 border-t border-white/20 pt-5 text-center text-xs text-white/80 sm:flex-row">
          <p>
            © {new Date().getFullYear()} VitalLink Blood Donation Management System.
          </p>
             
                <p className="font-medium text-white">
    Made & Crafted with ❤️ by <span className="font-bold text-[#FDA4AF]">Aryan Vyas</span>
  </p>

          <p>
            Built for healthcare reliability and donor privacy.
          </p>
        </div>

      </div>
    </footer>
  );
}
