// import { useState } from 'react';
// import { Link, NavLink, useNavigate } from 'react-router-dom';
// import { Droplets, Menu, X, LayoutDashboard, LogOut } from 'lucide-react';
// import { useAuth } from '../../hooks/useAuth';

// export function Navbar() {
//   const { user, isAuthenticated, logout } = useAuth();
//   const [mobileOpen, setMobileOpen] = useState(false);
//   const navigate = useNavigate();

//   const navLinks = [
//     { to: '/', label: 'Home' },
//     { to: '/search-blood', label: 'Search Blood' },
//     { to: '/blood-banks', label: 'Blood Banks' },
//     { to: '/how-it-works', label: 'How It Works' },
//     { to: '/about', label: 'About Us' },
//     { to: '/contact', label: 'Contact' },
//   ];

//   const dashboardPath = user ? `/dashboard/${user.role}` : '/login';

//   const handleLogout = async () => {
//     await logout();
//     navigate('/login');
//   };

//   return (
//     <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-sm">
//       <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
//         <Link to="/" className="flex items-center gap-2.5">
//           <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#C62828] text-white">
//             <Droplets className="h-5 w-5" />
//           </div>
//           <div>
//             <span className="text-base font-bold tracking-tight text-[#1F2937]">VitalLink</span>
//             <span className="hidden text-[11px] font-medium text-[#64748B] sm:block">
//               Blood Donation Network
//             </span>
//           </div>
//         </Link>

//         <nav className="hidden items-center gap-1 lg:flex">
//           {navLinks.map((item) => (
//             <NavLink
//               key={item.to}
//               to={item.to}
//               className={({ isActive }) =>
//                 `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
//                   isActive
//                     ? 'bg-[#FEF2F2] text-[#C62828]'
//                     : 'text-[#64748B] hover:bg-slate-50 hover:text-[#1F2937]'
//                 }`
//               }
//             >
//               {item.label}
//             </NavLink>
//           ))}
//         </nav>

//         <div className="hidden items-center gap-2.5 lg:flex">
//           {isAuthenticated ? (
//             <>
//               <Link to={dashboardPath} className="btn-primary">
//                 <LayoutDashboard className="h-4 w-4" />
//                 Dashboard
//               </Link>
//               <button type="button" onClick={handleLogout} className="btn-secondary">
//                 <LogOut className="h-4 w-4" />
//                 Logout
//               </button>
//             </>
//           ) : (
//             <>
//               <Link to="/login" className="btn-secondary">
//                 Sign In
//               </Link>
//               <Link to="/register" className="btn-primary">
//                 Register
//               </Link>
//             </>
//           )}
//         </div>

//         <button
//           type="button"
//           onClick={() => setMobileOpen(!mobileOpen)}
//           className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
//           aria-label="Toggle menu"
//         >
//           {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
//         </button>
//       </div>

//       {mobileOpen && (
//         <div className="border-t border-[#E5E7EB] bg-white px-4 py-4 lg:hidden">
//           <div className="flex flex-col space-y-1">
//             {navLinks.map((item) => (
//               <NavLink
//                 key={item.to}
//                 to={item.to}
//                 onClick={() => setMobileOpen(false)}
//                 className={({ isActive }) =>
//                   `rounded-lg px-3 py-2 text-sm font-medium ${
//                     isActive ? 'bg-[#FEF2F2] text-[#C62828]' : 'text-[#1F2937] hover:bg-slate-50'
//                   }`
//                 }
//               >
//                 {item.label}
//               </NavLink>
//             ))}
//           </div>
//           <div className="mt-4 flex flex-col gap-2 border-t border-[#E5E7EB] pt-4">
//             {isAuthenticated ? (
//               <>
//                 <Link
//                   to={dashboardPath}
//                   onClick={() => setMobileOpen(false)}
//                   className="btn-primary w-full"
//                 >
//                   Open Dashboard
//                 </Link>
//                 <button type="button" onClick={handleLogout} className="btn-secondary w-full">
//                   Logout
//                 </button>
//               </>
//             ) : (
//               <>
//                 <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
//                   Sign In
//                 </Link>
//                 <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
//                   Register
//                 </Link>
//               </>
//             )}
//           </div>
//         </div>
//       )}
//     </header>
//   );
// }






import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Droplets,
  Menu,
  X,
  LayoutDashboard,
  LogOut,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/search-blood', label: 'Search Blood' },
    { to: '/blood-banks', label: 'Blood Banks' },
    { to: '/how-it-works', label: 'How It Works' },
    { to: '/about', label: 'About Us' },
    { to: '/contact', label: 'Contact' },
  ];

  const dashboardPath = user
    ? `/dashboard/${user.role}`
    : '/login';

  const closeMenu = () => setMobileOpen(false);

  const handleLogout = async () => {
    closeMenu();
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#F1DCDC] bg-white/95 shadow-[0_4px_20px_rgba(198,40,40,0.06)] backdrop-blur-xl">

      <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* BRAND */}
        <Link
          to="/"
          onClick={closeMenu}
          className="group flex shrink-0 items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#D93636] to-[#B71C1C] text-white shadow-md shadow-red-200/60 transition-all duration-300 group-hover:scale-105">
            <Droplets className="h-6 w-6" strokeWidth={2.3} />
          </div>

          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#1F2937]">
              Vital<span className="text-[#C62828]">Link</span>
            </h1>
            <p className="text-[11px] font-medium tracking-wide text-[#64748B]">
              Blood Donation Network
            </p>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-300 ${
                  isActive
                    ? 'bg-[#FEF2F2] text-[#C62828]'
                    : 'text-[#64748B] hover:bg-[#FFF7F7] hover:text-[#C62828]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  <span
                    className={`absolute bottom-0 left-1/2 h-[3px] -translate-x-1/2 rounded-full bg-[#C62828] transition-all duration-300 ${
                      isActive ? 'w-5' : 'w-0'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* DESKTOP BUTTONS */}
        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated ? (
            <>
              <Link
                to={dashboardPath}
                className="flex items-center gap-2 rounded-xl bg-[#C62828] px-5 py-3 text-sm font-bold text-white shadow-md shadow-red-200/50 transition-all hover:-translate-y-0.5 hover:bg-[#A91F1F] hover:shadow-lg"
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold text-[#475569] transition-all hover:border-red-200 hover:bg-[#FEF2F2] hover:text-[#C62828]"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-semibold text-[#1F2937] transition-all hover:border-[#C62828] hover:bg-[#FEF2F2] hover:text-[#C62828]"
              >
                Sign In
              </Link>

              <Link
                to="/register"
                className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#C62828] to-[#B71C1C] px-5 py-3 text-sm font-bold text-white shadow-md shadow-red-200/50 transition-all hover:-translate-y-0.5 hover:shadow-lg"
              >
                Register
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </>
          )}
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F1DCDC] bg-[#FFF7F7] text-[#C62828] transition-all hover:bg-[#FEF2F2] lg:hidden"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen
            ? <X className="h-5 w-5" />
            : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* MOBILE MENU */}
      <div
        className={`grid overflow-hidden transition-all duration-300 lg:hidden ${
          mobileOpen
            ? 'grid-rows-[1fr] opacity-100'
            : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-[#F1DCDC] bg-white px-4 pb-5 pt-4">

            <nav className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-4 py-3.5 text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-[#FEF2F2] text-[#C62828]'
                        : 'text-[#475569] hover:bg-[#FFF7F7] hover:text-[#C62828]'
                    }`
                  }
                >
                  {item.label}
                  <ArrowRight className="h-4 w-4 opacity-60" />
                </NavLink>
              ))}
            </nav>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#F1DCDC] pt-4">
              {isAuthenticated ? (
                <>
                  <Link
                    to={dashboardPath}
                    onClick={closeMenu}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#C62828] px-3 py-3 text-sm font-bold text-white"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] px-3 py-3 text-sm font-semibold text-[#475569] hover:bg-[#FEF2F2] hover:text-[#C62828]"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className="rounded-xl border border-[#E5E7EB] px-3 py-3 text-center text-sm font-semibold text-[#1F2937] hover:bg-[#FEF2F2] hover:text-[#C62828]"
                  >
                    Sign In
                  </Link>

                  <Link
                    to="/register"
                    onClick={closeMenu}
                    className="rounded-xl bg-[#C62828] px-3 py-3 text-center text-sm font-bold text-white hover:bg-[#A91F1F]"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>

            <p className="mt-4 text-center text-[11px] font-medium text-[#94A3B8]">
              VitalLink · Connecting Lives Through Blood Donation
            </p>
          </div>
        </div>
      </div>

    </header>
  );
}
