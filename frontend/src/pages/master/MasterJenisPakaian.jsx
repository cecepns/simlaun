import { useState, useEffect } from 'react';
import { api } from '@/utils/api';
import { API_ENDPOINTS } from '@/utils/endpoints';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Loader2, Shirt, Palette } from 'lucide-react';

const MasterJenisPakaian = () => {
  const [activeTab, setActiveTab] = useState('types'); // 'types' | 'colors'
  const [types, setTypes] = useState([]);
  const [colors, setColors] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null); // null for create, item object for edit

  // Form Fields
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [hexCode, setHexCode] = useState('#000000');

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'types') {
        const res = await api.get(API_ENDPOINTS.MASTER.CLOTHING_TYPES);
        if (res.data.success) setTypes(res.data.data);
      } else {
        const res = await api.get(API_ENDPOINTS.MASTER.CLOTHING_COLORS);
        if (res.data.success) setColors(res.data.data);
      }
    } catch (err) {
      toast.error('Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditItem(null);
    setCode('');
    setName('');
    setHexCode('#000000');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditItem(item);
    if (activeTab === 'types') {
      setCode(item.code);
      setName(item.name);
    } else {
      setName(item.name);
      setHexCode(item.hex_code || '#000000');
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Nama wajib diisi.');
    if (activeTab === 'types' && !code.trim()) return toast.error('Kode wajib diisi.');

    setLoading(true);
    try {
      if (activeTab === 'types') {
        const payload = { code, name };
        if (editItem) {
          await api.put(`${API_ENDPOINTS.MASTER.CLOTHING_TYPES}/${editItem.id}`, payload);
          toast.success('Jenis pakaian berhasil diupdate.');
        } else {
          await api.post(API_ENDPOINTS.MASTER.CLOTHING_TYPES, payload);
          toast.success('Jenis pakaian berhasil ditambahkan.');
        }
      } else {
        const payload = { name, hex_code: hexCode };
        if (editItem) {
          await api.put(`${API_ENDPOINTS.MASTER.CLOTHING_COLORS}/${editItem.id}`, payload);
          toast.success('Warna berhasil diupdate.');
        } else {
          await api.post(API_ENDPOINTS.MASTER.CLOTHING_COLORS, payload);
          toast.success('Warna berhasil ditambahkan.');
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
      if (activeTab === 'types') {
        await api.delete(`${API_ENDPOINTS.MASTER.CLOTHING_TYPES}/${id}`);
      } else {
        await api.delete(`${API_ENDPOINTS.MASTER.CLOTHING_COLORS}/${id}`);
      }
      toast.success('Item berhasil dihapus.');
      fetchData();
    } catch (err) {
      toast.error('Gagal menghapus item.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tabs and Actions Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex bg-slate-100 p-1 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('types')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg font-semibold transition-all ${
              activeTab === 'types'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Shirt size={18} />
            <span>Jenis Pakaian</span>
          </button>
          <button
            onClick={() => setActiveTab('colors')}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg font-semibold transition-all ${
              activeTab === 'colors'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Palette size={18} />
            <span>Warna</span>
          </button>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-sm transition-all"
        >
          <Plus size={18} />
          <span>Tambah {activeTab === 'types' ? 'Jenis Pakaian' : 'Warna'}</span>
        </button>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {loading && (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500 mr-3" />
            <span className="font-medium">Memuat data...</span>
          </div>
        )}

        {!loading && (
          <div className="overflow-x-auto">
            {activeTab === 'types' ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-semibold text-sm">
                    <th className="px-6 py-4">Kode</th>
                    <th className="px-6 py-4">Nama Pakaian</th>
                    <th className="px-6 py-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {types.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-10 text-slate-400">Belum ada data. Silakan tambah data baru.</td>
                    </tr>
                  ) : (
                    types.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4"><span className="bg-slate-100 text-slate-800 px-2.5 py-1 rounded-lg text-xs font-bold">{item.code}</span></td>
                        <td className="px-6 py-4">{item.name}</td>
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
                    <th className="px-6 py-4">Warna</th>
                    <th className="px-6 py-4">Preview</th>
                    <th className="px-6 py-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {colors.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-10 text-slate-400">Belum ada data. Silakan tambah data baru.</td>
                    </tr>
                  ) : (
                    colors.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">{item.name}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <div className="w-6 h-6 rounded-full border border-slate-200 shadow-sm" style={{ backgroundColor: item.hex_code }}></div>
                            <span className="text-xs text-slate-700 font-mono">{item.hex_code}</span>
                          </div>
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
                {editItem ? 'Edit' : 'Tambah'} {activeTab === 'types' ? 'Jenis Pakaian' : 'Warna'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {activeTab === 'types' ? (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Kode</label>
                    <input
                      type="text"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="Contoh: BK, CDH"
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Pakaian</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Baju Kaos, Celana Hitam"
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Warna</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Hitam, Biru, Hijau"
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Warna Hex</label>
                    <div className="flex space-x-2">
                      <input
                        type="color"
                        value={hexCode}
                        onChange={(e) => setHexCode(e.target.value)}
                        className="w-12 h-10 border border-slate-200 rounded-xl cursor-pointer"
                      />
                      <input
                        type="text"
                        value={hexCode}
                        onChange={(e) => setHexCode(e.target.value)}
                        placeholder="#000000"
                        className="block flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                      />
                    </div>
                  </div>
                </>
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

export default MasterJenisPakaian;
