// import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
// import { AuthProvider } from './context/AuthContext';
// import { SocketProvider } from './context/SocketContext';
// import { PublicLayout } from './layouts/PublicLayout';
// import { ProtectedRoute } from './routes/ProtectedRoute';

// import { HomePage } from './pages/public/HomePage';

// import { AboutPage } from './pages/public/AboutPage';
// import { HowItWorksPage } from './pages/public/HowItWorksPage';
// import { SearchBloodPage } from './pages/public/SearchBloodPage';
// import { BloodBanksPage } from './pages/public/BloodBanksPage';
// import { ContactPage } from './pages/public/ContactPage';
// import { LoginPage } from './pages/public/LoginPage';
// import { RegisterPage } from './pages/public/RegisterPage';
// import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';

// import { DonorDashboard } from './pages/donor/DonorDashboard';
// import { PatientDashboard } from './pages/patient/PatientDashboard';
// import { HospitalDashboard } from './pages/hospital/HospitalDashboard';
// import { AdminDashboard } from './pages/admin/AdminDashboard';

// export function App() {
//   return (
//     <AuthProvider>
//       <SocketProvider>
//         <BrowserRouter>
//           <Routes>
//             {/* Public Pages */}
//             <Route element={<PublicLayout />}>
//               <Route path="/" element={<HomePage />} />
//               <Route path="/about" element={<AboutPage />} />
//               <Route path="/how-it-works" element={<HowItWorksPage />} />
//               <Route path="/search-blood" element={<SearchBloodPage />} />
//               <Route path="/blood-banks" element={<BloodBanksPage />} />
//               <Route path="/contact" element={<ContactPage />} />
//               <Route path="/login" element={<LoginPage />} />
//               <Route path="/register" element={<RegisterPage />} />
//               <Route path="/forgot-password" element={<ForgotPasswordPage />} />
//             </Route>

//             {/* Role-Protected Dashboards */}
//             <Route element={<ProtectedRoute allowedRoles={['donor']} />}>
//               <Route path="/dashboard/donor" element={<DonorDashboard />} />
//             </Route>

//             <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
//               <Route path="/dashboard/patient" element={<PatientDashboard />} />
//             </Route>

//             <Route element={<ProtectedRoute allowedRoles={['hospital']} />}>
//               <Route path="/dashboard/hospital" element={<HospitalDashboard />} />
//             </Route>

//             <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
//               <Route path="/dashboard/admin" element={<AdminDashboard />} />
//             </Route>

//             <Route path="*" element={<Navigate to="/" replace />} />
//           </Routes>
//         </BrowserRouter>
//       </SocketProvider>
//     </AuthProvider>
//   );
// }

// export default App;




import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { PublicLayout } from './layouts/PublicLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';

import { HomePage } from './pages/public/HomePage';
import { Footer } from './components/common/Footer';

import { AboutPage } from './pages/public/AboutPage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { SearchBloodPage } from './pages/public/SearchBloodPage';
import { BloodBanksPage } from './pages/public/BloodBanksPage';
import { ContactPage } from './pages/public/ContactPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';

import { DonorDashboard } from './pages/donor/DonorDashboard';
import { PatientDashboard } from './pages/patient/PatientDashboard';
import { HospitalDashboard } from './pages/hospital/HospitalDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';

export function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Pages */}
            <Route element={<PublicLayout />}>
              <Route
                path="/"
                element={
                  <>
                    <HomePage />
                    <Footer />
                  </>
                }
              />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/search-blood" element={<SearchBloodPage />} />
              <Route path="/blood-banks" element={<BloodBanksPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Role-Protected Dashboards */}
            <Route element={<ProtectedRoute allowedRoles={['donor']} />}>
              <Route path="/dashboard/donor" element={<DonorDashboard />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
              <Route path="/dashboard/patient" element={<PatientDashboard />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['hospital']} />}>
              <Route path="/dashboard/hospital" element={<HospitalDashboard />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/dashboard/admin" element={<AdminDashboard />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
