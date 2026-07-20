import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { NavLink, Outlet } from 'react-router-dom';
import { 
  WashingMachine, Users, ListCollapse, LogOut, 
  Settings, FileText, Shirt, Package, ShieldCheck, Home, Menu, X
} from 'lucide-react';

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const getNavLinkClass = ({ isActive }) =>
    `flex items-center space-x-3 px-4 py-3 rounded-xl font-medium transition-all ${
      isActive 
        ? "bg-primary-50 text-primary-700 shadow-sm" 
        : "text-slate-600 hover:bg-slate-50"
    }`;

  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="min-h-screen bg-slate-50 flex relative">
      
      {/* Mobile Sidebar Overlay Backdrop */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-30 md:hidden transition-opacity duration-300"
          onClick={closeSidebar}
        ></div>
      )}

      {/* Sidebar */}
      <aside 
        className={`w-64 bg-white border-r border-slate-200 flex flex-col fixed md:sticky top-0 left-0 h-screen z-40 overflow-y-auto transition-transform duration-300 ease-in-out md:translate-x-0 print:hidden ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center space-x-3">
            <img src="/logo.png" alt="Logo" className="w-10 h-10 object-contain rounded-xl" />
            <span className="text-xl font-bold text-slate-800">SIMLAUN</span>
          </div>
          
          {/* Close Sidebar Button on Mobile */}
          <button 
            onClick={closeSidebar} 
            className="p-2 -mr-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl md:hidden transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          <p className="px-4 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 mt-2">Menu Utama</p>
          <NavLink to="/" end onClick={closeSidebar} className={getNavLinkClass}>
            <WashingMachine size={20} />
            <span>Dashboard</span>
          </NavLink>
          
          <NavLink to="/transaksi" onClick={closeSidebar} className={getNavLinkClass}>
            <ListCollapse size={20} />
            <span>Transaksi Laundry</span>
          </NavLink>

          <p className="px-4 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 mt-6">Master Data</p>
          <NavLink to="/master/santri" onClick={closeSidebar} className={getNavLinkClass}>
            <Users size={20} />
            <span>Data Santri</span>
          </NavLink>
          
          <NavLink to="/master/jenis-pakaian" onClick={closeSidebar} className={getNavLinkClass}>
            <Shirt size={20} />
            <span>Jenis Pakaian</span>
          </NavLink>

          <NavLink to="/master/paket-laundry" onClick={closeSidebar} className={getNavLinkClass}>
            <Package size={20} />
            <span>Paket Laundry</span>
          </NavLink>

          <NavLink to="/master/asrama-kamar" onClick={closeSidebar} className={getNavLinkClass}>
            <Home size={20} />
            <span>Asrama & Kamar</span>
          </NavLink>
          
          <NavLink to="/master/users" onClick={closeSidebar} className={getNavLinkClass}>
            <ShieldCheck size={20} />
            <span>Data Admin</span>
          </NavLink>

          <p className="px-4 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 mt-6">Lainnya</p>
          <NavLink to="/laporan" onClick={closeSidebar} className={getNavLinkClass}>
            <FileText size={20} />
            <span>Laporan</span>
          </NavLink>

          <NavLink to="/setting" onClick={closeSidebar} className={getNavLinkClass}>
            <Settings size={20} />
            <span>Pengaturan</span>
          </NavLink>
        </nav>

        <div className="p-4 border-t border-slate-100 bg-white sticky bottom-0">
          <button 
            onClick={() => { closeSidebar(); logout(); }}
            className="flex items-center justify-center space-x-3 w-full px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl font-medium transition-colors"
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 print:hidden">
          {/* Mobile Menu Hamburger & Logo Button */}
          <div className="flex items-center space-x-3 md:hidden">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 text-slate-600 hover:text-slate-800 hover:bg-slate-50 rounded-xl transition-colors"
            >
              <Menu size={24} />
            </button>
            <img src="/logo.png" alt="Logo" className="h-8 w-auto object-contain rounded-lg" />
            <span className="text-sm font-bold text-slate-800">SIMLAUN</span>
          </div>

          <div className="flex items-center space-x-4 ml-auto">
            <div className="text-right">
              <p className="text-sm font-bold text-slate-800">{user?.full_name || 'Admin Name'}</p>
              <p className="text-xs text-slate-500 font-medium text-right uppercase tracking-wider">{user?.role || 'Role'}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-black border border-primary-200 shadow-sm text-sm">
              {user?.full_name?.charAt(0).toUpperCase() || 'A'}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 p-6 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
