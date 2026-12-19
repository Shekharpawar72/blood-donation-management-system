// import { useState } from 'react';
// import { Link, useNavigate } from 'react-router-dom';
// import {
//   Bell,
//   Droplets,
//   LogOut,
//   Menu,
//   Wifi,
//   WifiOff,
//   X,
//   Home,
// } from 'lucide-react';
// import { useAuth } from '../hooks/useAuth';
// import { useSocket } from '../hooks/useSocket';
// import { NotificationPanel } from '../components/common/NotificationPanel';

// export function DashboardLayout({ title, subtitle, navItems = [], activeTab, onTabChange, children }) {
//   const { user, logout } = useAuth();
//   const { connected, unreadCount, latestToast, dismissToast } = useSocket();
//   const [sidebarOpen, setSidebarOpen] = useState(false);
//   const [notifOpen, setNotifOpen] = useState(false);
//   const navigate = useNavigate();

//   const handleLogout = async () => {
//     await logout();
//     navigate('/login');
//   };

//   return (
//     <div className="flex min-h-screen bg-[#F8FAFC]">
//       {/* Mobile Sidebar Backdrop */}
//       {sidebarOpen && (
//         <div
//           className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
//           onClick={() => setSidebarOpen(false)}
//         />
//       )}

//       {/* Sidebar */}
//       <aside
//         className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#E5E7EB] bg-white transition-transform lg:static lg:translate-x-0 ${
//           sidebarOpen ? 'translate-x-0' : '-translate-x-full'
//         }`}
//       >
//         <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-5">
//           <Link to="/" className="flex items-center gap-2.5">
//             <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#C62828] text-white">
//               <Droplets className="h-4 w-4" />
//             </div>
//             <div>
//               <p className="text-sm font-bold text-[#1F2937]">VitalLink</p>
//               <p className="text-[11px] capitalize text-[#64748B]">{user?.role} Portal</p>
//             </div>
//           </Link>
//           <button
//             type="button"
//             onClick={() => setSidebarOpen(false)}
//             className="rounded p-1 text-slate-400 lg:hidden"
//           >
//             <X className="h-5 w-5" />
//           </button>
//         </div>

//         <nav className="flex-1 space-y-1 p-3">
//           {navItems.map((item) => {
//             const Icon = item.icon;
//             const isActive = activeTab === item.key;
//             return (
//               <button
//                 key={item.key}
//                 type="button"
//                 onClick={() => {
//                   onTabChange(item.key);
//                   setSidebarOpen(false);
//                 }}
//                 className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
//                   isActive
//                     ? 'bg-[#FEF2F2] text-[#C62828]'
//                     : 'text-[#64748B] hover:bg-slate-50 hover:text-[#1F2937]'
//                 }`}
//               >
//                 <span className="flex items-center gap-2.5">
//                   {Icon && <Icon className="h-4 w-4" />}
//                   {item.label}
//                 </span>
//                 {item.badge > 0 && (
//                   <span className="rounded-full bg-[#C62828] px-2 py-0.5 text-[11px] font-semibold text-white">
//                     {item.badge}
//                   </span>
//                 )}
//               </button>
//             );
//           })}
//         </nav>

//         <div className="border-t border-[#E5E7EB] p-3">
//           <Link
//             to="/"
//             className="mb-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#64748B] hover:bg-slate-50 hover:text-[#1F2937]"
//           >
//             <Home className="h-4 w-4" />
//             Public Home
//           </Link>
//           <button
//             type="button"
//             onClick={handleLogout}
//             className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
//           >
//             <LogOut className="h-4 w-4" />
//             Sign Out
//           </button>
//         </div>
//       </aside>

//       {/* Main Content */}
//       <div className="flex flex-1 flex-col min-w-0">
//         <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 sm:px-6">
//           <div className="flex items-center gap-3">
//             <button
//               type="button"
//               onClick={() => setSidebarOpen(true)}
//               className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
//               aria-label="Open navigation"
//             >
//               <Menu className="h-5 w-5" />
//             </button>
//             <div>
//               <h1 className="text-base font-semibold text-[#1F2937] sm:text-lg">{title}</h1>
//               {subtitle && <p className="hidden text-xs text-[#64748B] sm:block">{subtitle}</p>}
//             </div>
//           </div>

//           <div className="relative flex items-center gap-3">
//             <span
//               className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex ${
//                 connected
//                   ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
//                   : 'border-slate-200 bg-slate-50 text-slate-500'
//               }`}
//             >
//               {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
//               {connected ? 'Live Alerts On' : 'Reconnecting'}
//             </span>

//             <button
//               type="button"
//               onClick={() => setNotifOpen(!notifOpen)}
//               className="relative rounded-lg border border-[#E5E7EB] bg-white p-2 text-slate-600 hover:bg-slate-50"
//               aria-label="Notifications"
//             >
//               <Bell className="h-4 w-4" />
//               {unreadCount > 0 && (
//                 <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C62828] px-1 text-[10px] font-bold text-white">
//                   {unreadCount}
//                 </span>
//               )}
//             </button>

//             <div className="hidden border-l border-[#E5E7EB] pl-3 text-right sm:block">
//               <p className="text-xs font-semibold text-[#1F2937]">{user?.name}</p>
//               <p className="text-[11px] capitalize text-[#64748B]">{user?.role}</p>
//             </div>

//             <NotificationPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
//           </div>
//         </header>

//         {/* Live Socket Toast */}
//         {latestToast && (
//           <div className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-lg border border-[#C62828]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#1F2937] sm:mx-6">
//             <div>
//               <p className="font-semibold text-[#C62828]">{latestToast.title}</p>
//               <p className="text-xs text-slate-600">{latestToast.message}</p>
//             </div>
//             <button
//               type="button"
//               onClick={dismissToast}
//               className="text-xs font-medium text-slate-500 hover:text-slate-800"
//             >
//               Dismiss
//             </button>
//           </div>
//         )}

//         <main className="flex-1 p-4 sm:p-6">{children}</main>
//       </div>
//     </div>
//   );
// }



import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  Droplets,
  LogOut,
  Menu,
  Wifi,
  WifiOff,
  X,
  Home,
  ChevronRight,
  HeartPulse,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import { useSocket } from "../hooks/useSocket";
import { NotificationPanel } from "../components/common/NotificationPanel";

export function DashboardLayout({
  title,
  subtitle,
  navItems = [],
  activeTab,
  onTabChange,
  children,
}) {
  const { user, logout } = useAuth();

  const {
    connected,
    unreadCount,
    latestToast,
    dismissToast,
  } = useSocket();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleNavigation = (key) => {
    onTabChange(key);
    setSidebarOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#1F2937]">

      <style>{`
        @keyframes sidebarFade {
          from {
            opacity: 0;
            transform: translateX(-12px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes toastFade {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .sidebar-content {
          animation: sidebarFade 0.4s ease-out;
        }

        .live-toast {
          animation: toastFade 0.3s ease-out;
        }

        .dashboard-brand {
          background: linear-gradient(
            120deg,
            #20252f,
            #39252f,
            #a52b3c
          );
        }

        .dashboard-gradient {
          background: linear-gradient(
            110deg,
            #B52D46,
            #92253D
          );
        }

        .dashboard-gradient:hover {
          background: linear-gradient(
            110deg,
            #A5263E,
            #7F1D35
          );
        }

        .dashboard-nav-active {
          background: linear-gradient(
            110deg,
            #FEF2F2,
            #FFF5F5
          );
          color: #B52D46;
          border-left: 3px solid #C62828;
        }

        .dashboard-scrollbar::-webkit-scrollbar {
          width: 5px;
        }

        .dashboard-scrollbar::-webkit-scrollbar-thumb {
          background: #E5BFC4;
          border-radius: 20px;
        }
      `}</style>

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#111827]/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-[#E5E7EB] bg-white shadow-xl transition-transform duration-300 lg:static lg:translate-x-0 lg:shadow-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >

        <div className="sidebar-content flex h-full flex-col">

          {/* Brand */}
          <div className="border-b border-[#F1F1F1] p-5">
            <div className="flex items-center justify-between">

              <Link to="/" className="flex items-center gap-3">
                <div className="dashboard-brand flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md shadow-red-900/15">
                  <Droplets size={23} strokeWidth={2.2} />
                </div>

                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-[#1F2937]">
                    Vital<span className="text-[#C62828]">Link</span>
                  </h2>

                  <p className="text-[11px] font-medium capitalize tracking-wide text-[#94A3B8]">
                    {user?.role || "User"} Portal
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-2 text-[#64748B] transition hover:bg-[#FEF2F2] hover:text-[#C62828] lg:hidden"
                aria-label="Close navigation"
              >
                <X size={19} />
              </button>

            </div>
          </div>

          {/* User Profile */}
          {/* <div className="mx-4 mt-5 rounded-2xl border border-[#F1DADA] bg-gradient-to-r from-[#FFF8F8] to-white p-3">
            <div className="flex items-center gap-3">

              <div className="dashboard-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-sm">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#1F2937]">
                  {user?.name || "Welcome"}
                </p>

                <p className="mt-0.5 text-xs capitalize text-[#94A3B8]">
                  {user?.role || "Member"}
                </p>
              </div>

            </div>
          </div> */}

          {/* Navigation */}
          <div className="dashboard-scrollbar flex-1 overflow-y-auto px-4 py-6">

            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#94A3B8]">
              Main Menu
            </p>

            <nav className="space-y-1.5">

              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.key;

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNavigation(item.key)}
                    className={`group flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "dashboard-nav-active shadow-sm"
                        : "border-l-[3px] border-transparent text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#B52D46]"
                    }`}
                  >
                    <span className="flex items-center gap-3">

                      {Icon && (
                        <Icon
                          size={18}
                          strokeWidth={isActive ? 2.3 : 1.9}
                          className={
                            isActive
                              ? "text-[#B52D46]"
                              : "text-[#94A3B8] transition group-hover:text-[#C62828]"
                          }
                        />
                      )}

                      {item.label}
                    </span>

                    <span className="flex items-center gap-2">

                      {item.badge > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C62828] px-1.5 text-[10px] font-bold text-white shadow-sm">
                          {item.badge}
                        </span>
                      )}

                      {isActive && (
                        <ChevronRight
                          size={15}
                          className="text-[#C62828]"
                        />
                      )}

                    </span>
                  </button>
                );
              })}

            </nav>
          </div>

          {/* Sidebar Bottom */}
          <div className="border-t border-[#E5E7EB] p-4">

            <Link
              to="/"
              className="mb-2 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#1F2937]"
            >
              <Home size={18} />
              Public Home
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-[#B52D46] transition hover:bg-[#FEF2F2]"
            >
              <LogOut size={18} />
              Sign Out
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 border-t border-[#F1F1F1] pt-4">
              <HeartPulse size={14} className="text-[#C62828]" />
              <p className="text-[11px] text-[#94A3B8]">
                Your health, our priority.
              </p>
            </div>

          </div>
        </div>
      </aside>

      {/* Main Dashboard */}
      <div className="flex min-w-0 flex-1 flex-col">

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#E5E7EB] bg-white/95 px-4 shadow-[0_2px_12px_rgba(31,41,55,0.03)] backdrop-blur-md sm:px-6 lg:px-8">

          {/* Left Header */}
          <div className="flex min-w-0 items-center gap-3">

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-[#E5E7EB] p-2 text-[#64748B] transition hover:border-[#F1DADA] hover:bg-[#FEF2F2] hover:text-[#C62828] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-[#1F2937] sm:text-xl">
                {title}
              </h1>

              {subtitle && (
                <p className="mt-0.5 hidden truncate text-xs text-[#94A3B8] sm:block">
                  {subtitle}
                </p>
              )}
            </div>

          </div>

          {/* Right Header */}
          <div className="relative flex shrink-0 items-center gap-2.5 sm:gap-4">

            {/* Connection Status */}
            <span
              className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold sm:inline-flex ${
                connected
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              {connected ? (
                <Wifi size={13} />
              ) : (
                <WifiOff size={13} />
              )}

              {connected ? "Live Alerts On" : "Reconnecting"}
            </span>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              className={`relative rounded-xl border p-2.5 transition ${
                notifOpen
                  ? "border-[#F1DADA] bg-[#FEF2F2] text-[#C62828]"
                  : "border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#F1DADA] hover:bg-[#FEF2F2] hover:text-[#C62828]"
              }`}
              aria-label="Notifications"
            >
              <Bell size={19} />

              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full border-2 border-white bg-[#C62828] px-1 text-[9px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {/* User Details */}
            <div className="hidden items-center gap-3 border-l border-[#E5E7EB] pl-4 sm:flex">

              <div className="dashboard-gradient flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div className="max-w-[130px]">
                <p className="truncate text-xs font-bold text-[#1F2937]">
                  {user?.name}
                </p>

                <p className="mt-0.5 text-[10px] capitalize text-[#94A3B8]">
                  {user?.role}
                </p>
              </div>

            </div>

            <NotificationPanel
              open={notifOpen}
              onClose={() => setNotifOpen(false)}
            />

          </div>
        </header>

        {/* Mobile Connection Status */}
        <div className="border-b border-[#E5E7EB] bg-white px-4 py-2 sm:hidden">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
              connected ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
            {connected ? "Live Alerts On" : "Reconnecting"}
          </span>
        </div>

        {/* Live Socket Toast */}
        {latestToast && (
          <div className="live-toast mx-4 mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#EBC3C8] bg-gradient-to-r from-[#FFF5F5] to-white px-4 py-3 shadow-sm sm:mx-6 lg:mx-8">

            <div className="flex min-w-0 items-start gap-3">

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#C62828]">
                <Bell size={17} />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold text-[#B52D46]">
                  {latestToast.title}
                </p>

                <p className="mt-0.5 text-xs text-[#64748B]">
                  {latestToast.message}
                </p>
              </div>

            </div>

            <button
              type="button"
              onClick={dismissToast}
              className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-[#94A3B8] transition hover:bg-[#FEF2F2] hover:text-[#C62828]"
            >
              Dismiss
            </button>

          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>

      </div>
    </div>
  );
}
