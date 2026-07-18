import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from '@/context/AuthContext';

// Layouts & Pages
import AdminLayout from '@/layouts/AdminLayout';
import Login from '@/pages/Login';
import DashboardHome from '@/pages/Dashboard';

// Master Data Pages
import MasterSantri from '@/pages/master/MasterSantri';
import MasterJenisPakaian from '@/pages/master/MasterJenisPakaian';
import MasterPaketLaundry from '@/pages/master/MasterPaketLaundry';
import MasterUsers from '@/pages/master/MasterUsers';
import MasterAsramaKamar from '@/pages/master/MasterAsramaKamar';

// Other Pages
import TransaksiList from '@/pages/transaksi/TransaksiList';
import TransaksiBaru from '@/pages/transaksi/TransaksiBaru';
import Laporan from '@/pages/laporan/Laporan';
import Setting from '@/pages/setting/Setting';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>;
  if (user) return <Navigate to="/" replace />;
  return children;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ className: 'font-medium' }} />
        <Routes>
          <Route 
            path="/login" 
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            } 
          />
          
          {/* Admin Routes with Layout */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            } 
          >
            <Route index element={<DashboardHome />} />
            
            {/* Master Data */}
            <Route path="master/santri" element={<MasterSantri />} />
            <Route path="master/jenis-pakaian" element={<MasterJenisPakaian />} />
            <Route path="master/paket-laundry" element={<MasterPaketLaundry />} />
            <Route path="master/asrama-kamar" element={<MasterAsramaKamar />} />
            <Route path="master/users" element={<MasterUsers />} />

            {/* Transaksi & Laporan */}
            <Route path="transaksi" element={<TransaksiList />} />
            <Route path="transaksi/baru" element={<TransaksiBaru />} />
            <Route path="laporan" element={<Laporan />} />
            
            {/* Setting */}
            <Route path="setting" element={<Setting />} />
          </Route>
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
