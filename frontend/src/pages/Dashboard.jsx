import { useState, useEffect } from 'react';
import { api } from '@/utils/api';
import { API_ENDPOINTS } from '@/utils/endpoints';
import toast from 'react-hot-toast';
import { WashingMachine, Users, RefreshCw, TrendingUp, Calendar, AlertCircle } from 'lucide-react';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await api.get(API_ENDPOINTS.DASHBOARD.STATS);
      if (res.data.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      toast.error('Gagal memuat data statistik.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin text-primary-500 mr-3" />
        <span className="font-semibold">Memuat statistik real-time...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Ringkasan Operasional</h2>
          <p className="text-slate-500 font-medium">Informasi dan statistik aktivitas laundry real-time.</p>
        </div>
        <button
          onClick={fetchStats}
          className="flex items-center justify-center space-x-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm self-start sm:self-auto"
        >
          <RefreshCw size={16} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Main Grid Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        
        {/* Laundry Masuk Hari Ini */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Masuk Hari Ini</h3>
            <p className="text-3xl font-black text-slate-800">{stats?.laundry_masuk_hari_ini || 0}</p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Calendar size={24} />
          </div>
        </div>

        {/* Sedang Dicuci */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Sedang Dicuci</h3>
            <p className="text-3xl font-black text-primary-600">{stats?.laundry_sedang_dicuci || 0}</p>
          </div>
          <div className="p-3 bg-primary-50 text-primary-600 rounded-xl">
            <WashingMachine size={24} className="animate-spin" style={{ animationDuration: '6s' }} />
          </div>
        </div>

        {/* Siap Diambil */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Siap Diambil</h3>
            <p className="text-3xl font-black text-emerald-600">{stats?.laundry_siap_diambil || 0}</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <TrendingUp size={24} />
          </div>
        </div>

        {/* Sudah Diambil */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Sudah Diambil</h3>
            <p className="text-3xl font-black text-slate-600">{stats?.laundry_sudah_diambil || 0}</p>
          </div>
          <div className="p-3 bg-slate-50 text-slate-600 rounded-xl">
            <Users size={24} />
          </div>
        </div>

        {/* Belum Diambil */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Belum Diambil</h3>
            <p className="text-3xl font-black text-amber-600">{stats?.laundry_belum_diambil || 0}</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <AlertCircle size={24} />
          </div>
        </div>

      </div>

      {/* Finance and Extra Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        
        {/* Pendapatan Hari Ini */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Pendapatan Hari Ini</h3>
          <p className="text-2xl font-bold text-slate-800">Rp {(stats?.total_pendapatan_hari_ini || 0).toLocaleString('id-ID')}</p>
        </div>

        {/* Pendapatan Bulanan */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Pendapatan Bulanan</h3>
          <p className="text-2xl font-bold text-primary-600">Rp {(stats?.pendapatan_bulanan || 0).toLocaleString('id-ID')}</p>
        </div>

        {/* Total Santri Aktif */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Santri Aktif</h3>
          <p className="text-2xl font-bold text-slate-800">{stats?.total_santri_aktif || 0} Santri</p>
        </div>

        {/* Laundry Kiloan Hari Ini */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Laundry Kiloan Hari Ini</h3>
          <p className="text-2xl font-bold text-slate-800">{stats?.total_laundry_kiloan_hari_ini || 0} Trx</p>
        </div>

      </div>

      {/* Visual Chart / Cards Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Putra vs Putri Summary */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">Distribusi Laundry: Putra vs Putri</h3>
          <div className="space-y-4 pt-2">
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                <span>PUTRA (L)</span>
                <span>{stats?.gender_stats?.L || 0} Cucian</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 transition-all duration-500" 
                  style={{ width: `${(stats?.gender_stats?.L / ((stats?.gender_stats?.L + stats?.gender_stats?.P) || 1)) * 100}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                <span>PUTRI (P)</span>
                <span>{stats?.gender_stats?.P || 0} Cucian</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-pink-500 transition-all duration-500" 
                  style={{ width: `${(stats?.gender_stats?.P / ((stats?.gender_stats?.L + stats?.gender_stats?.P) || 1)) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Bulanan vs Kiloan */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">Aktivitas Laundry Bulanan Hari Ini</h3>
          <div className="p-6 bg-slate-50 rounded-xl text-center space-y-1">
            <p className="text-slate-400 font-bold text-xs uppercase">Rasio Laundry Bulanan Aktif</p>
            <p className="text-4xl font-black text-primary-600">{stats?.total_laundry_bulanan_aktif || 0}</p>
            <p className="text-xs text-slate-400 font-semibold">Transaksi bulanan terproses hari ini.</p>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Dashboard;
