import { useState, useEffect } from 'react';
import { api } from '@/utils/api';
import { API_ENDPOINTS } from '@/utils/endpoints';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Loader2, Package, Tag } from 'lucide-react';

const MasterPaketLaundry = () => {
  const [activeTab, setActiveTab] = useState('BULANAN'); // 'BULANAN' | 'KILOAN'
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);

  // Form Fields
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [activeDays, setActiveDays] = useState('');
  const [minWeight, setMinWeight] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    setLoading(true);
    try {
      const res = await api.get(API_ENDPOINTS.MASTER.PACKAGES);
      if (res.data.success) {
        setPackages(res.data.data);
      }
    } catch (err) {
      toast.error('Gagal mengambil data paket laundry.');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditItem(null);
    setName('');
    setPrice('');
    setActiveDays('');
    setMinWeight('');
    setEstimatedHours('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditItem(item);
    setName(item.name);
    setPrice(Number(item.price));
    setActiveDays(item.active_days || '');
    setMinWeight(item.min_weight || '');
    setEstimatedHours(item.estimated_hours || '');
    setIsActive(item.is_active === 1);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !price) {
      return toast.error('Harap isi nama dan harga.');
    }

    setLoading(true);
    try {
      const payload = {
        type: activeTab,
        name,
        price: parseFloat(price),
        active_days: activeTab === 'BULANAN' ? parseInt(activeDays) || null : null,
        min_weight: activeTab === 'KILOAN' ? parseFloat(minWeight) || null : null,
        estimated_hours: activeTab === 'KILOAN' ? parseInt(estimatedHours) || null : null,
        is_active: isActive ? 1 : 0
      };

      if (editItem) {
        await api.put(`${API_ENDPOINTS.MASTER.PACKAGES}/${editItem.id}`, payload);
        toast.success('Paket laundry berhasil diperbarui.');
      } else {
        await api.post(API_ENDPOINTS.MASTER.PACKAGES, payload);
        toast.success('Paket laundry baru berhasil ditambahkan.');
      }

      setModalOpen(false);
      fetchPackages();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan paket laundry.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menonaktifkan/menghapus paket ini?')) return;
    setLoading(true);
    try {
      await api.delete(`${API_ENDPOINTS.MASTER.PACKAGES}/${id}`);
      toast.success('Paket laundry berhasil dihapus.');
      fetchPackages();
    } catch (err) {
      toast.error('Gagal menghapus paket laundry.');
    } finally {
      setLoading(false);
    }
  };

  const filteredPackages = packages.filter(p => p.type === activeTab);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Master Paket Laundry</h2>
          <p className="text-slate-500 font-medium">Kelola tarif, kuota bulanan, dan estimasi waktu paket laundry.</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center justify-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-sm transition-all animate-fade-in"
        >
          <Plus size={18} />
          <span>Tambah Paket {activeTab === 'BULANAN' ? 'Bulanan' : 'Kiloan'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('BULANAN')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg font-semibold transition-all ${
            activeTab === 'BULANAN'
              ? 'bg-white text-slate-800 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Package size={18} />
          <span>Paket Bulanan</span>
        </button>
        <button
          onClick={() => setActiveTab('KILOAN')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg font-semibold transition-all ${
            activeTab === 'KILOAN'
              ? 'bg-white text-slate-800 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Tag size={18} />
          <span>Layanan Kiloan</span>
        </button>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {loading && packages.length === 0 ? (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500 mr-3" />
            <span className="font-medium">Memuat data paket...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-semibold text-sm">
                  <th className="px-6 py-4">Nama Paket</th>
                  <th className="px-6 py-4">Harga</th>
                  {activeTab === 'BULANAN' ? (
                    <th className="px-6 py-4">Masa Aktif</th>
                  ) : (
                    <>
                      <th className="px-6 py-4">Minimal Berat</th>
                      <th className="px-6 py-4">Estimasi Selesai</th>
                    </>
                  )}
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                {filteredPackages.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400">Belum ada paket terdaftar untuk jenis ini.</td>
                  </tr>
                ) : (
                  filteredPackages.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-800">{item.name}</td>
                      <td className="px-6 py-4">
                        Rp {Number(item.price).toLocaleString('id-ID')}
                        {activeTab === 'KILOAN' && ' /Kg'}
                      </td>
                      {activeTab === 'BULANAN' ? (
                        <td className="px-6 py-4">{item.active_days} Hari</td>
                      ) : (
                        <>
                          <td className="px-6 py-4">{item.min_weight || 1} Kg</td>
                          <td className="px-6 py-4">{item.estimated_hours || 48} Jam</td>
                        </>
                      )}
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          item.is_active === 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {item.is_active === 1 ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right flex justify-end space-x-2">
                        <button onClick={() => openEditModal(item)} className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition-colors">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDelete(item.id)} className="p-2 hover:bg-red-50 text-red-500 hover:text-red-700 rounded-lg transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Add/Edit */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">
                {editItem ? 'Edit Paket Laundry' : 'Tambah Paket Laundry'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Paket *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama Paket"
                  className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Harga (Rp) *</label>
                <input
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Harga"
                  className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none"
                />
              </div>

              {activeTab === 'BULANAN' ? (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Masa Aktif (Hari)</label>
                  <input
                    type="number"
                    value={activeDays}
                    onChange={(e) => setActiveDays(e.target.value)}
                    placeholder="30"
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Min Berat (Kg)</label>
                    <input
                      type="number"
                      step={0.1}
                      value={minWeight}
                      onChange={(e) => setMinWeight(e.target.value)}
                      placeholder="1"
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Estimasi Jam</label>
                    <input
                      type="number"
                      value={estimatedHours}
                      onChange={(e) => setEstimatedHours(e.target.value)}
                      placeholder="48"
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {editItem && (
                <div className="flex items-center space-x-2 pt-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-slate-300 rounded"
                  />
                  <label htmlFor="isActive" className="text-sm font-semibold text-slate-700 cursor-pointer">
                    Paket Aktif
                  </label>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold transition-all disabled:opacity-50"
                >
                  {loading ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MasterPaketLaundry;
