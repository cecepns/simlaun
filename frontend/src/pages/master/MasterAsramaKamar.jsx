import { useState, useEffect } from 'react';
import { api } from '@/utils/api';
import { API_ENDPOINTS } from '@/utils/endpoints';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Loader2, Home, DoorOpen } from 'lucide-react';

const MasterAsramaKamar = () => {
  const [activeTab, setActiveTab] = useState('asrama'); // 'asrama' | 'kamar'
  const [asramas, setAsramas] = useState([]);
  const [kamars, setKamars] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);

  // Form Fields
  const [name, setName] = useState('');
  const [gender, setGender] = useState('L'); // L or P (for Asrama)
  const [asramaId, setAsramaId] = useState(''); // for Kamar

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'asrama') {
        const res = await api.get(API_ENDPOINTS.MASTER.ASRAMA);
        if (res.data.success) setAsramas(res.data.data);
      } else {
        const [kamarRes, asramaRes] = await Promise.all([
          api.get(API_ENDPOINTS.MASTER.KAMAR),
          api.get(API_ENDPOINTS.MASTER.ASRAMA)
        ]);
        if (kamarRes.data.success) setKamars(kamarRes.data.data);
        if (asramaRes.data.success) setAsramas(asramaRes.data.data);
      }
    } catch (err) {
      toast.error('Gagal mengambil data.');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditItem(null);
    setName('');
    setGender('L');
    setAsramaId('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditItem(item);
    setName(item.name);
    if (activeTab === 'asrama') {
      setGender(item.gender);
    } else {
      setAsramaId(item.asrama_id);
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Nama wajib diisi.');
    if (activeTab === 'kamar' && !asramaId) return toast.error('Harap pilih asrama.');

    setLoading(true);
    try {
      if (activeTab === 'asrama') {
        const payload = { name, gender };
        if (editItem) {
          await api.put(`${API_ENDPOINTS.MASTER.ASRAMA}/${editItem.id}`, payload);
          toast.success('Asrama berhasil diperbarui.');
        } else {
          await api.post(API_ENDPOINTS.MASTER.ASRAMA, payload);
          toast.success('Asrama baru berhasil ditambahkan.');
        }
      } else {
        const payload = { asrama_id: parseInt(asramaId), name };
        if (editItem) {
          await api.put(`${API_ENDPOINTS.MASTER.KAMAR}/${editItem.id}`, payload);
          toast.success('Kamar berhasil diperbarui.');
        } else {
          await api.post(API_ENDPOINTS.MASTER.KAMAR, payload);
          toast.success('Kamar baru berhasil ditambahkan.');
        }
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus item ini?')) return;
    setLoading(true);
    try {
      if (activeTab === 'asrama') {
        await api.delete(`${API_ENDPOINTS.MASTER.ASRAMA}/${id}`);
      } else {
        await api.delete(`${API_ENDPOINTS.MASTER.KAMAR}/${id}`);
      }
      toast.success('Item berhasil dihapus.');
      fetchData();
    } catch (err) {
      toast.error('Gagal menghapus data.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Manajemen Asrama & Kamar</h2>
          <p className="text-slate-500 font-medium">Kelola data gedung asrama pesantren beserta daftar kamarnya.</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center justify-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-sm transition-all"
        >
          <Plus size={18} />
          <span>Tambah {activeTab === 'asrama' ? 'Asrama' : 'Kamar'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('asrama')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg font-semibold transition-all ${
            activeTab === 'asrama'
              ? 'bg-white text-slate-800 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Home size={18} />
          <span>Asrama</span>
        </button>
        <button
          onClick={() => setActiveTab('kamar')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg font-semibold transition-all ${
            activeTab === 'kamar'
              ? 'bg-white text-slate-800 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <DoorOpen size={18} />
          <span>Kamar</span>
        </button>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {loading && (asramas.length === 0 && kamars.length === 0) ? (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500 mr-3" />
            <span className="font-medium">Memuat data...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {activeTab === 'asrama' ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-semibold text-sm">
                    <th className="px-6 py-4">Nama Asrama</th>
                    <th className="px-6 py-4">Tipe Gender</th>
                    <th className="px-6 py-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {asramas.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-12 text-slate-400">Belum ada data asrama.</td>
                    </tr>
                  ) : (
                    asramas.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-800">{item.name}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-md text-xs font-bold ${
                            item.gender === 'L' ? 'bg-blue-50 text-blue-700' : 'bg-pink-50 text-pink-700'
                          }`}>
                            {item.gender === 'L' ? 'Putra (L)' : 'Putri (P)'}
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
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-semibold text-sm">
                    <th className="px-6 py-4">Nama Kamar</th>
                    <th className="px-6 py-4">Nama Asrama</th>
                    <th className="px-6 py-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {kamars.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-12 text-slate-400">Belum ada data kamar.</td>
                    </tr>
                  ) : (
                    kamars.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-800">{item.name}</td>
                        <td className="px-6 py-4 text-slate-800 font-semibold">{item.asrama_name}</td>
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
            )}
          </div>
        )}
      </div>

      {/* Modal Add/Edit */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">
                {editItem ? 'Edit' : 'Tambah'} {activeTab === 'asrama' ? 'Asrama' : 'Kamar'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Nama {activeTab === 'asrama' ? 'Asrama' : 'Kamar'} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={`Nama ${activeTab === 'asrama' ? 'Asrama' : 'Kamar'}`}
                  className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none"
                />
              </div>

              {activeTab === 'asrama' ? (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Tipe Gender Asrama</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none font-semibold"
                  >
                    <option value="L">Putra (L)</option>
                    <option value="P">Putri (P)</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Hubungkan ke Asrama *</label>
                  <select
                    value={asramaId}
                    onChange={(e) => setAsramaId(e.target.value)}
                    required
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none font-semibold"
                  >
                    <option value="">Pilih Asrama</option>
                    {asramas.map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.gender === 'L' ? 'L' : 'P'})</option>
                    ))}
                  </select>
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

export default MasterAsramaKamar;
