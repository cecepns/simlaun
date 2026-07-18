import { useState, useEffect } from 'react';
import { api } from '@/utils/api';
import { API_ENDPOINTS } from '@/utils/endpoints';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Search, Loader2, ArrowLeft, ArrowRight, UserPlus, UserCheck, X } from 'lucide-react';
import { compressImage } from '@/utils/compressor';

const MasterSantri = () => {
  const [santri, setSantri] = useState([]);
  const [asramas, setAsramas] = useState([]);
  const [kamars, setKamars] = useState([]);
  const [loading, setLoading] = useState(false);

  // Pagination & Search States
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);

  // Form Fields
  const [nis, setNis] = useState('');
  const [cardNo, setCardNo] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState('L');
  const [asramaId, setAsramaId] = useState('');
  const [kamarId, setKamarId] = useState('');
  const [kelas, setKelas] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  // Search Debounce
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchSantri();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [search, page, limit]);

  useEffect(() => {
    fetchMetadata();
  }, []);

  // Fetch Kamar dynamically when Asrama changes
  useEffect(() => {
    if (asramaId) {
      fetchKamars(asramaId);
    } else {
      setKamars([]);
    }
  }, [asramaId]);

  const fetchSantri = async () => {
    setLoading(true);
    try {
      const res = await api.get(API_ENDPOINTS.SANTRI.LIST, {
        params: { page, limit, search }
      });
      if (res.data.success) {
        setSantri(res.data.data);
        setTotalPages(res.data.pagination.totalPages);
        setTotalItems(res.data.pagination.total);
      }
    } catch (err) {
      toast.error('Gagal mengambil data santri.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const asramaRes = await api.get(API_ENDPOINTS.MASTER.ASRAMA);
      if (asramaRes.data.success) setAsramas(asramaRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchKamars = async (asramaId) => {
    try {
      const res = await api.get(API_ENDPOINTS.MASTER.KAMAR, { params: { asrama_id: asramaId } });
      if (res.data.success) setKamars(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const openCreateModal = () => {
    setEditItem(null);
    setNis('');
    setCardNo('');
    setQrCode('');
    setFullName('');
    setGender('L');
    setAsramaId('');
    setKamarId('');
    setKelas('');
    setIsActive(true);
    setPhoto(null);
    setPhotoPreview(null);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditItem(item);
    setNis(item.nis || '');
    setCardNo(item.laundry_card_number || '');
    setQrCode(item.qr_code || '');
    setFullName(item.full_name || '');
    setGender(item.gender || 'L');
    setAsramaId(item.asrama_id || '');
    setKamarId(item.kamar_id || '');
    setKelas(item.kelas || '');
    setIsActive(item.is_active === 1);
    setPhoto(null);
    setPhotoPreview(item.photo_url ? `${api.defaults.baseURL.replace('/api', '')}${item.photo_url}` : null);
    setModalOpen(true);
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setLoading(true);
      const toastId = toast.loading('Mengompresi foto profil...');
      try {
        const compressed = await compressImage(file, 500);
        setPhoto(compressed);
        setPhotoPreview(URL.createObjectURL(compressed));
        toast.success('Foto berhasil dikompresi!', { id: toastId });
      } catch (err) {
        toast.error('Gagal mengompresi foto.', { id: toastId });
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) return toast.error('Nama lengkap wajib diisi.');
    if (!nis.trim()) return toast.error('NIS wajib diisi.');

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('nis', nis);
      formData.append('laundry_card_number', cardNo);
      formData.append('qr_code', qrCode);
      formData.append('full_name', fullName);
      formData.append('gender', gender);
      formData.append('asrama_id', asramaId);
      formData.append('kamar_id', kamarId);
      formData.append('kelas', kelas);
      formData.append('is_active', isActive);
      if (photo) {
        formData.append('photo', photo);
      }

      if (editItem) {
        await api.put(API_ENDPOINTS.SANTRI.UPDATE(editItem.id), formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Data santri berhasil diupdate.');
      } else {
        await api.post(API_ENDPOINTS.SANTRI.CREATE, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Santri baru berhasil didaftarkan.');
      }

      setModalOpen(false);
      fetchSantri();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menonaktifkan/menghapus santri ini?')) return;
    setLoading(true);
    try {
      await api.delete(API_ENDPOINTS.SANTRI.DELETE(id));
      toast.success('Santri berhasil dihapus.');
      fetchSantri();
    } catch (err) {
      toast.error('Gagal menghapus data santri.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Master Santri</h2>
          <p className="text-slate-500 font-medium">Kelola data santri, kartu laundry, dan asrama.</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center justify-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-sm transition-all"
        >
          <UserPlus size={18} />
          <span>Tambah Santri</span>
        </button>
      </div>

      {/* Control Card */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-xs">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Cari nama, NIS, nomor kartu..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="block w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
          <span className="text-sm font-semibold text-slate-500">Tampilkan</span>
          <select
            value={limit}
            onChange={(e) => { setLimit(parseInt(e.target.value)); setPage(1); }}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold text-slate-700 focus:outline-none"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500 mr-3" />
            <span className="font-medium">Memuat data...</span>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-bold text-xs uppercase tracking-wider">
                    <th className="px-6 py-4 whitespace-nowrap w-[120px]">NIS</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[250px]">Nama Lengkap</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[100px]">Gender</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[200px]">Asrama / Kamar</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[100px]">Kelas</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[180px]">Kartu / QR</th>
                    <th className="px-6 py-4 text-center whitespace-nowrap w-[100px]">Status</th>
                    <th className="px-6 py-4 text-center whitespace-nowrap w-[120px]">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium text-xs align-middle">
                  {santri.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-slate-700 font-bold">Belum ada data santri ditemukan.</td>
                    </tr>
                  ) : (
                    santri.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-800 whitespace-nowrap w-[120px] font-mono">{item.nis}</td>
                        <td className="px-6 py-4 whitespace-nowrap w-[250px]">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                              {item.photo_url ? (
                                <img src={`${api.defaults.baseURL.replace('/api', '')}${item.photo_url}`} alt={item.full_name} className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-[10px] text-slate-700 font-bold">{item.full_name.charAt(0).toUpperCase()}</span>
                              )}
                            </div>
                            <span className="font-bold text-slate-800">{item.full_name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap w-[100px]">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                            item.gender === 'L' 
                              ? 'bg-blue-50 text-blue-700 border-blue-100' 
                              : 'bg-pink-50 text-pink-700 border-pink-100'
                          }`}>
                            {item.gender === 'L' ? 'Putra' : 'Putri'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap w-[200px] text-slate-700">
                          {item.asrama_name ? `${item.asrama_name} - ${item.kamar_name || ''}` : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap w-[100px] text-slate-700 font-bold">{item.kelas || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap w-[180px]">
                          <div className="space-y-0.5">
                            <p className="font-bold text-slate-800">Card: {item.laundry_card_number || '-'}</p>
                            <p className="text-slate-500 font-medium text-[10px]">QR: {item.qr_code || '-'}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap w-[100px]">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                            item.is_active === 1 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}>
                            {item.is_active === 1 ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap w-[120px]">
                          <div className="flex items-center justify-center space-x-1.5">
                            <button onClick={() => openEditModal(item)} className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition-colors" title="Edit Santri">
                              <Edit2 size={14} />
                            </button>
                            <button onClick={() => handleDelete(item.id)} className="p-2 hover:bg-red-50 text-red-500 hover:text-red-700 rounded-lg transition-colors" title="Hapus Santri">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500">
                  Menampilkan {santri.length} dari {totalItems} data
                </span>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setPage(p => Math.max(p - 1, 1))}
                    disabled={page === 1}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-white transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                    disabled={page === totalPages}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-white transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal Add/Edit */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
              <h3 className="text-lg font-bold text-slate-800">
                {editItem ? 'Edit Data Santri' : 'Tambah Santri Baru'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">NIS *</label>
                  <input
                    type="text"
                    required
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    placeholder="Contoh: 12001"
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama Lengkap"
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Jenis Kelamin</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
                  >
                    <option value="L">Putra (L)</option>
                    <option value="P">Putri (P)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Kelas</label>
                  <input
                    type="text"
                    value={kelas}
                    onChange={(e) => setKelas(e.target.value)}
                    placeholder="Contoh: 10-A"
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Asrama</label>
                  <select
                    value={asramaId}
                    onChange={(e) => { setAsramaId(e.target.value); setKamarId(''); }}
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                  >
                    <option value="">Pilih Asrama</option>
                    {asramas.map((a) => (
                      <option key={a.id} value={a.id}>{a.name} ({a.gender === 'L' ? 'L' : 'P'})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Kamar</label>
                  <select
                    value={kamarId}
                    onChange={(e) => setKamarId(e.target.value)}
                    disabled={!asramaId}
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all disabled:opacity-50"
                  >
                    <option value="">Pilih Kamar</option>
                    {kamars.map((k) => (
                      <option key={k.id} value={k.id}>{k.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">No Kartu Laundry</label>
                  <input
                    type="text"
                    value={cardNo}
                    onChange={(e) => setCardNo(e.target.value)}
                    placeholder="CARD-XXXX"
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">QR Code</label>
                  <input
                    type="text"
                    value={qrCode}
                    onChange={(e) => setQrCode(e.target.value)}
                    placeholder="QR-XXXX"
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Foto Profil (Opsional)</label>
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-slate-400">No Photo</span>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 cursor-pointer"
                  />
                </div>
              </div>

              {editItem && (
                <div className="flex items-center space-x-2 pt-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4.5 w-4.5 text-primary-600 focus:ring-primary-500 border-slate-300 rounded"
                  />
                  <label htmlFor="isActive" className="text-sm font-semibold text-slate-700 cursor-pointer">
                    Santri Aktif
                  </label>
                </div>
              )}

              </div>

              <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end space-x-3 shrink-0">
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

export default MasterSantri;
