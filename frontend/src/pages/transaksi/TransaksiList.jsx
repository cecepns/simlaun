import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/utils/api';
import { API_ENDPOINTS } from '@/utils/endpoints';
import toast from 'react-hot-toast';
import { 
  Plus, Search, Loader2, ArrowLeft, ArrowRight, Edit2, Trash2, X, Calendar, 
  Eye, RefreshCw, Info, Shirt, Printer, PlusCircle, Trash 
} from 'lucide-react';
import dayjs from 'dayjs';

const TransaksiList = () => {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);

  // Metadata for Dropdowns
  const [clothingTypes, setClothingTypes] = useState([]);
  const [clothingColors, setClothingColors] = useState([]);

  // Pagination & Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Detail Modal State
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailTrx, setDetailTrx] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editTab, setEditTab] = useState('status'); // 'status' | 'items'
  const [selectedTrx, setSelectedTrx] = useState(null);

  // Edit Form Fields
  const [currentStatus, setCurrentStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('UNPAID');
  const [weight, setWeight] = useState('');
  const [discount, setDiscount] = useState('');
  const [additionalFee, setAdditionalFee] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [editItems, setEditItems] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);

  const statusWorkflow = [
    'DRAFT', 'DITERIMA_ADMIN', 'MENUNGGU_DICUCI', 
    'SEDANG_DICUCI', 'SUDAH_DICUCI', 'QUALITY_CHECK', 
    'SIAP_DIAMBIL', 'SUDAH_DIAMBIL', 'SELESAI'
  ];

  useEffect(() => {
    fetchTransactions();
    fetchMetadata();
  }, [search, status, type, page, limit]);

  // Recalculate total amount on edit fields change
  useEffect(() => {
    if (selectedTrx) {
      const basePrice = selectedTrx.transaction_type === 'KILOAN'
        ? (parseFloat(weight || 0) * Number(selectedTrx.price_per_kg || 0))
        : Number(selectedTrx.total_amount || 0);
      
      const total = basePrice - parseFloat(discount || 0) + parseFloat(additionalFee || 0);
      setTotalAmount(Math.max(0, total));
    }
  }, [weight, discount, additionalFee, selectedTrx]);

  const fetchMetadata = async () => {
    try {
      const [typesRes, colorsRes] = await Promise.all([
        api.get(API_ENDPOINTS.MASTER.CLOTHING_TYPES),
        api.get(API_ENDPOINTS.MASTER.CLOTHING_COLORS)
      ]);
      if (typesRes.data.success) setClothingTypes(typesRes.data.data);
      if (colorsRes.data.success) setClothingColors(colorsRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await api.get(API_ENDPOINTS.TRANSACTIONS.LIST, {
        params: { page, limit, search, status, type }
      });
      if (res.data.success) {
        setTransactions(res.data.data);
        setTotalPages(res.data.pagination.totalPages);
        setTotalItems(res.data.pagination.total);
      }
    } catch (err) {
      toast.error('Gagal mengambil data transaksi.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetailModal = async (id) => {
    setDetailLoading(true);
    setDetailModalOpen(true);
    try {
      const res = await api.get(API_ENDPOINTS.TRANSACTIONS.DETAIL(id));
      if (res.data.success) {
        setDetailTrx(res.data.data);
      }
    } catch (err) {
      toast.error('Gagal memuat detail transaksi.');
      setDetailModalOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handlePrintTransaction = async (trx) => {
    setLoading(true);
    const toastId = toast.loading('Membuat data struk...');
    try {
      const res = await api.get(API_ENDPOINTS.TRANSACTIONS.DETAIL(trx.id));
      if (res.data.success) {
        setDetailTrx(res.data.data);
        toast.success('Siap mencetak!', { id: toastId });
        setTimeout(() => {
          window.print();
        }, 300);
      }
    } catch (err) {
      toast.error('Gagal memuat struk untuk dicetak.', { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEditModal = async (trx) => {
    setSelectedTrx(trx);
    setCurrentStatus(trx.current_status);
    setPaymentStatus(trx.payment_status);
    setWeight(trx.total_weight || '');
    setDiscount(Number(trx.discount) || '0');
    setAdditionalFee(Number(trx.additional_fee) || '0');
    setAdminNotes(trx.admin_notes || '');
    setTotalAmount(Number(trx.total_amount));
    setEditTab('status');

    try {
      const res = await api.get(API_ENDPOINTS.TRANSACTIONS.DETAIL(trx.id));
      if (res.data.success) {
        setEditItems(res.data.data.items || []);
      }
    } catch (err) {
      setEditItems([]);
    }
    
    setEditModalOpen(true);
  };

  const handleAddEditItemRow = () => {
    setEditItems([...editItems, { clothing_type_id: '', clothing_color_id: '', quantity: 1 }]);
  };

  const handleRemoveEditItemRow = (index) => {
    const newItems = [...editItems];
    newItems.splice(index, 1);
    setEditItems(newItems);
  };

  const handleUpdateEditItemRow = (index, field, value) => {
    const newItems = [...editItems];
    newItems[index][field] = value;
    setEditItems(newItems);
  };

  const handleUpdateTransaction = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const filteredItems = editItems.filter(i => i.clothing_type_id);
      if (filteredItems.length === 0) {
        setLoading(false);
        return toast.error('Harap masukkan minimal 1 jenis pakaian cucian.');
      }

      await api.put(API_ENDPOINTS.TRANSACTIONS.UPDATE(selectedTrx.id), {
        current_status: currentStatus,
        payment_status: paymentStatus,
        total_weight: weight ? parseFloat(weight) : null,
        discount: parseFloat(discount) || 0,
        additional_fee: parseFloat(additionalFee) || 0,
        total_amount: totalAmount,
        admin_notes: adminNotes,
        items: filteredItems
      });
      toast.success('Transaksi berhasil diperbarui!');
      setEditModalOpen(false);
      fetchTransactions();
    } catch (err) {
      toast.error('Gagal memperbarui transaksi.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTransaction = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) return;
    setLoading(true);
    try {
      await api.delete(API_ENDPOINTS.TRANSACTIONS.DELETE(id));
      toast.success('Transaksi berhasil dihapus.');
      fetchTransactions();
    } catch (err) {
      toast.error('Gagal menghapus transaksi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Transaksi Laundry</h2>
          <p className="text-slate-500 font-medium text-sm">Pantau alur cuci, serahkan laundry, dan kelola pembayaran.</p>
        </div>
        <button
          onClick={() => navigate('/transaksi/baru')}
          className="flex items-center justify-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-sm transition-all"
        >
          <Plus size={18} />
          <span>Transaksi Baru</span>
        </button>
      </div>

      {/* Control Card with Filters */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center gap-4">
        <div className="relative w-full md:max-w-xs">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="No Transaksi, Nama Santri..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="block w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto md:justify-end">
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 font-bold text-slate-700 focus:outline-none text-xs"
          >
            <option value="">Semua Status</option>
            {statusWorkflow.map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>

          <select
            value={type}
            onChange={(e) => { setType(e.target.value); setPage(1); }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 font-bold text-slate-700 focus:outline-none text-xs"
          >
            <option value="">Semua Tipe</option>
            <option value="BULANAN">Bulanan</option>
            <option value="KILOAN">Kiloan</option>
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {loading && transactions.length === 0 ? (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500 mr-3" />
            <span className="font-medium text-sm">Memuat data transaksi...</span>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-bold text-xs uppercase tracking-wider">
                    <th className="px-6 py-4 whitespace-nowrap w-[200px]">No Transaksi</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[150px]">Tanggal</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[250px]">Santri</th>
                    <th className="px-6 py-4 whitespace-nowrap">Paket</th>
                    <th className="px-6 py-4 text-center">Status Cucian</th>
                    <th className="px-6 py-4 text-right">Total Tagihan</th>
                    <th className="px-6 py-4 text-center">Pembayaran</th>
                    <th className="px-6 py-4 text-center w-[180px]">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium text-xs align-middle">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-slate-700 font-bold">Tidak ada riwayat transaksi ditemukan.</td>
                    </tr>
                  ) : (
                    transactions.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-800 whitespace-nowrap font-mono">{item.transaction_number}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-slate-700">
                          <div className="flex items-center space-x-1">
                            <Calendar size={13} />
                            <span>{dayjs(item.created_at).format('DD MMM YYYY, HH:mm')}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap w-[250px]">
                          <div className="space-y-0.5">
                            <p className="text-slate-800 font-bold">{item.santri_name}</p>
                            <p className="text-[10px] text-slate-600 font-bold">NIS: {item.santri_nis}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-block border ${
                            item.transaction_type === 'BULANAN' 
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-100' 
                              : 'bg-amber-50 text-amber-700 border-amber-100'
                          }`}>
                            {item.package_name}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold bg-primary-50 text-primary-700 border border-primary-100 uppercase">
                            {item.current_status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-slate-900 whitespace-nowrap text-sm">
                          Rp {Number(item.total_amount).toLocaleString('id-ID')}
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                            item.payment_status === 'PAID' 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                              : 'bg-rose-50 text-rose-700 border-rose-100'
                          }`}>
                            {item.payment_status === 'PAID' ? 'Lunas' : 'Belum Lunas'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center space-x-1">
                            <button 
                              onClick={() => handleOpenDetailModal(item.id)}
                              className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition-colors"
                              title="Lihat Detail"
                            >
                              <Eye size={14} />
                            </button>
                            <button 
                              onClick={() => handlePrintTransaction(item)}
                              className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition-colors"
                              title="Cetak Struk"
                            >
                              <Printer size={14} />
                            </button>
                            <button 
                              onClick={() => handleOpenEditModal(item)}
                              className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition-colors"
                              title="Edit Transaksi"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button 
                              onClick={() => handleDeleteTransaction(item.id)}
                              className="p-2 hover:bg-red-50 text-red-500 hover:text-red-700 rounded-lg transition-colors"
                              title="Hapus Transaksi"
                            >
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
                <span className="text-xs font-semibold text-slate-400">
                  Menampilkan {transactions.length} dari {totalItems} data
                </span>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setPage(p => Math.max(p - 1, 1))}
                    disabled={page === 1}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-white transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    <ArrowLeft size={14} />
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                    disabled={page === totalPages}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-white transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail Transaction Modal */}
      {detailModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh] md:max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Header Sticky */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Detail Transaksi</h3>
                <p className="text-xs text-slate-500 font-bold font-mono mt-0.5">{detailTrx?.transaction_number}</p>
              </div>
              <button onClick={() => setDetailModalOpen(false)} className="text-slate-400 hover:text-slate-600 bg-white p-1.5 rounded-lg border border-slate-100 shadow-xs">
                <X size={20} />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex-1 flex items-center justify-center py-20 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500 mr-3" />
                <span className="font-semibold text-sm">Memuat detail transaksi...</span>
              </div>
            ) : (
              /* Content Scrollable */
              <div className="p-6 space-y-6 overflow-y-auto text-slate-700 font-semibold text-xs flex-1">
                
                {/* 2-Column Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Column: Santri & Package */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">Informasi Santri</h4>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1.5">
                        <p>Nama  : <span className="font-bold text-slate-800">{detailTrx?.santri_name}</span></p>
                        <p>NIS   : <span className="font-bold text-slate-800">{detailTrx?.santri_nis}</span></p>
                        <p>Kamar : <span className="font-bold text-slate-800">{detailTrx?.asrama_name} - {detailTrx?.kamar_name || ''}</span></p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">Layanan & Paket</h4>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1.5">
                        <p>Tipe Layanan  : <span className="font-bold text-slate-800">{detailTrx?.transaction_type}</span></p>
                        <p>Nama Paket     : <span className="font-bold text-slate-800">{detailTrx?.package_name}</span></p>
                        <p>Tarif/Harga   : <span className="font-bold text-slate-800">Rp {Number(detailTrx?.package_price).toLocaleString('id-ID')}</span></p>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Status & Calculation */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">Status & Pembayaran</h4>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1.5">
                        <p>Status Alur    : <span className="px-2 py-0.5 bg-primary-50 border border-primary-100 text-primary-700 rounded-md text-[10px] font-bold inline-block uppercase">{detailTrx?.current_status.replace('_', ' ')}</span></p>
                        <p>Status Bayar   : <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border inline-block ${
                          detailTrx?.payment_status === 'PAID' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'
                        }`}>{detailTrx?.payment_status === 'PAID' ? 'LUNAS' : 'BELUM LUNAS'}</span></p>
                        <p>Metode Bayar   : <span className="font-bold text-slate-800">{detailTrx?.payment_method || 'CASH'}</span></p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">Rincian Pembayaran</h4>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1.5">
                        {detailTrx?.transaction_type === 'KILOAN' && (
                          <>
                            <p>Berat (Kg)     : <span className="font-bold text-slate-800">{detailTrx?.total_weight} Kg</span></p>
                            <p>Tarif per Kg   : <span className="font-bold text-slate-800">Rp {Number(detailTrx?.price_per_kg).toLocaleString('id-ID')}</span></p>
                          </>
                        )}
                        <p>Potongan Diskon : <span className="font-bold text-slate-800">-Rp {Number(detailTrx?.discount).toLocaleString('id-ID')}</span></p>
                        <p>Biaya Tambahan  : <span className="font-bold text-slate-800">Rp {Number(detailTrx?.additional_fee).toLocaleString('id-ID')}</span></p>
                        <div className="border-t border-slate-200 my-1 pt-1.5 flex items-center justify-between font-bold">
                          <span>TOTAL TAGIHAN :</span>
                          <span className="text-sm font-black text-primary-600">Rp {Number(detailTrx?.total_amount).toLocaleString('id-ID')}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Clothing Items Detail Table */}
                <div>
                  <h4 className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">Daftar Pakaian Cucian</h4>
                  <div className="border border-slate-100 rounded-xl overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-800 font-bold border-b border-slate-100">
                          <th className="px-4 py-2.5">Jenis Pakaian</th>
                          <th className="px-4 py-2.5">Warna</th>
                          <th className="px-4 py-2.5 text-center w-24">Jumlah (Qty)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {detailTrx?.items?.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="px-4 py-2.5 font-bold">{item.clothing_type_name}</td>
                            <td className="px-4 py-2.5">
                              {item.clothing_color_name ? (
                                <div className="flex items-center space-x-1.5">
                                  <div className="w-4 h-4 rounded-full border border-slate-200" style={{ backgroundColor: item.clothing_color_hex }}></div>
                                  <span>{item.clothing_color_name}</span>
                                </div>
                              ) : '-'}
                            </td>
                            <td className="px-4 py-2.5 text-center font-bold text-slate-900">{item.quantity} pcs</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Notes */}
                {detailTrx?.admin_notes && (
                  <div>
                    <h4 className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1.5">Catatan Admin</h4>
                    <p className="bg-amber-50/50 text-amber-900 px-4 py-3 rounded-xl border border-amber-100 font-medium leading-relaxed">{detailTrx.admin_notes}</p>
                  </div>
                )}

                {/* Photos List */}
                {detailTrx?.photos_url && JSON.parse(detailTrx.photos_url).length > 0 && (
                  <div>
                    <h4 className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">Dokumentasi Foto Cucian</h4>
                    <div className="grid grid-cols-3 gap-3">
                      {JSON.parse(detailTrx.photos_url).map((path, idx) => (
                        <a 
                          key={idx} 
                          href={`${api.defaults.baseURL.replace('/api', '')}${path}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="block rounded-xl overflow-hidden border border-slate-200 hover:opacity-85 transition-opacity aspect-square bg-slate-100"
                        >
                          <img src={`${api.defaults.baseURL.replace('/api', '')}${path}`} alt={`cucian-${idx}`} className="w-full h-full object-cover" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}
            
            {/* Footer Sticky */}
            <div className="p-6 border-t border-slate-100 flex justify-end space-x-3 bg-slate-50 shrink-0">
              <button 
                onClick={() => setDetailModalOpen(false)}
                className="px-5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold hover:bg-slate-50 text-slate-700 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Transaction Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh] md:max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Header Sticky */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Edit Transaksi Laundry</h3>
                <p className="text-xs text-slate-500 font-bold font-mono mt-0.5">{selectedTrx?.transaction_number}</p>
              </div>
              <button onClick={() => setEditModalOpen(false)} className="text-slate-400 hover:text-slate-600 bg-white p-1.5 rounded-lg border border-slate-100 shadow-xs">
                <X size={20} />
              </button>
            </div>

            {/* Tab Switched Sticky */}
            <div className="flex border-b border-slate-100 bg-slate-50/50 px-6 shrink-0">
              <button
                onClick={() => setEditTab('status')}
                className={`py-3 px-4 font-bold text-xs border-b-2 transition-all flex items-center space-x-2 ${
                  editTab === 'status' 
                    ? 'border-primary-600 text-primary-700' 
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Info size={14} />
                <span>Informasi & Status</span>
              </button>
              <button
                onClick={() => setEditTab('items')}
                className={`py-3 px-4 font-bold text-xs border-b-2 transition-all flex items-center space-x-2 ${
                  editTab === 'items' 
                    ? 'border-primary-600 text-primary-700' 
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Shirt size={14} />
                <span>Daftar Cucian Pakaian</span>
              </button>
            </div>
            
            <form onSubmit={handleUpdateTransaction} className="flex-1 flex flex-col overflow-hidden">
              
              {/* Form Content Scrollable */}
              <div className="p-6 space-y-4 font-semibold text-slate-700 text-xs flex-1 overflow-y-auto">
                {editTab === 'status' ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs mb-1.5">Status Cucian</label>
                        <select
                          value={currentStatus}
                          onChange={(e) => setCurrentStatus(e.target.value)}
                          className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs font-bold focus:outline-none"
                        >
                          {statusWorkflow.map((s) => (
                            <option key={s} value={s}>{s.replace('_', ' ')}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs mb-1.5">Status Pembayaran</label>
                        <select
                          value={paymentStatus}
                          onChange={(e) => setPaymentStatus(e.target.value)}
                          className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs font-bold focus:outline-none"
                        >
                          <option value="UNPAID">Belum Lunas</option>
                          <option value="PAID">Lunas</option>
                        </select>
                      </div>
                    </div>

                    {selectedTrx?.transaction_type === 'KILOAN' && (
                      <div>
                        <label className="block text-xs mb-1.5">Berat Cucian (Kg)</label>
                        <input
                          type="number"
                          step={0.1}
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs font-bold focus:outline-none"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs mb-1.5">Diskon (Rp)</label>
                        <input
                          type="number"
                          value={discount}
                          onChange={(e) => setDiscount(e.target.value)}
                          className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs font-bold focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs mb-1.5">Biaya Tambahan (Rp)</label>
                        <input
                          type="number"
                          value={additionalFee}
                          onChange={(e) => setAdditionalFee(e.target.value)}
                          className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs font-bold focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs mb-1.5">Catatan Admin</label>
                      <textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder="Catatan cucian..."
                        rows={2}
                        className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-850 text-xs focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  /* TAB DAFTAR CUCIAN PAKAIAN (GRID INPUT EDIT ITEMS) */
                  <div className="space-y-4">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs text-slate-400 font-bold">Sesuaikan jenis pakaian dan kuantitas:</span>
                      <button
                        type="button"
                        onClick={handleAddEditItemRow}
                        className="flex items-center space-x-1.5 bg-primary-50 text-primary-700 px-3 py-1.5 rounded-lg text-[10px] font-bold hover:bg-primary-100 transition-colors"
                      >
                        <PlusCircle size={14} />
                        <span>Tambah Pakaian</span>
                      </button>
                    </div>

                    <div className="space-y-3 border border-slate-100 rounded-xl p-3 bg-slate-50/50">
                      {editItems.map((item, idx) => (
                        <div key={idx} className="flex items-center space-x-3 bg-white p-3 rounded-xl border border-slate-150 shadow-xs relative">
                          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1">Jenis Pakaian</label>
                              <select
                                required
                                value={item.clothing_type_id}
                                onChange={(e) => handleUpdateEditItemRow(idx, 'clothing_type_id', e.target.value)}
                                className="block w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-bold focus:outline-none"
                              >
                                <option value="">Pilih...</option>
                                {clothingTypes.map(t => (
                                  <option key={t.id} value={t.id}>{t.name}</option>
                                ))}
                              </select>
                            </div>
                            
                            <div>
                              <label className="block text-[10px] text-slate-400 mb-1">Warna</label>
                              <select
                                value={item.clothing_color_id || ''}
                                onChange={(e) => handleUpdateEditItemRow(idx, 'clothing_color_id', e.target.value)}
                                className="block w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-850 font-bold focus:outline-none"
                              >
                                <option value="">Tanpa Warna</option>
                                {clothingColors.map(c => (
                                  <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                              </select>
                            </div>

                            <div className="col-span-2 sm:col-span-1">
                              <label className="block text-[10px] text-slate-400 mb-1">Jumlah (Qty)</label>
                              <input
                                type="number"
                                min={1}
                                required
                                value={item.quantity}
                                onChange={(e) => handleUpdateEditItemRow(idx, 'quantity', parseInt(e.target.value) || 1)}
                                className="block w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold focus:outline-none text-center"
                              />
                            </div>
                          </div>

                          {editItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveEditItemRow(idx)}
                              className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg self-end"
                            >
                              <Trash size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Form Footer Sticky */}
              <div className="p-6 border-t border-slate-100 bg-slate-50 shrink-0 space-y-4">
                <div className="flex items-center justify-between border border-slate-100 bg-white p-4 rounded-xl shadow-xs">
                  <span className="text-xs text-slate-500 font-bold">Total Tagihan Baru:</span>
                  <span className="text-base font-black text-primary-600">Rp {totalAmount.toLocaleString('id-ID')}</span>
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-all"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold transition-all disabled:opacity-50"
                  >
                    {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hidden Thermal Receipt for Printing */}
      {detailTrx && (
        <div id="thermal-receipt" className="hidden print:block text-slate-900 font-mono text-[10px] leading-tight">
          <div className="text-center font-bold">
            <h3 className="text-xs uppercase font-bold">SIMLAUN LAUNDRY</h3>
            <p className="text-[8px] font-normal">Struk Penerimaan Laundry Pesantren</p>
            <p className="text-[8px] font-normal my-1">----------------------------------------</p>
          </div>
          <div className="space-y-0.5 my-2">
            <p>No Trx  : {detailTrx.transaction_number}</p>
            <p>Tanggal : {dayjs(detailTrx.created_at).format('DD/MM/YYYY HH:mm')}</p>
            <p>Santri  : {detailTrx.santri_name}</p>
            <p>NIS     : {detailTrx.santri_nis}</p>
            <p>Asrama  : {detailTrx.asrama_name} - {detailTrx.kamar_name || ''}</p>
            <p>Layanan : {detailTrx.transaction_type} ({detailTrx.package_name})</p>
          </div>
          <p className="text-[8px] font-normal my-1">----------------------------------------</p>
          
          <table className="w-full text-[10px] my-2 border-collapse">
            <thead>
              <tr className="border-b border-dashed border-slate-900 text-left font-bold">
                <th className="pb-1">Nama Pakaian</th>
                <th className="pb-1 text-center w-12">Qty</th>
              </tr>
            </thead>
            <tbody>
              {detailTrx.items?.map((item, idx) => (
                <tr key={idx} className="border-b border-dotted border-slate-200">
                  <td className="py-1">{item.clothing_type_name} {item.clothing_color_name && `(${item.clothing_color_name})`}</td>
                  <td className="py-1 text-center font-bold">{item.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
          
          <p className="text-[8px] font-normal my-1">----------------------------------------</p>
          <div className="text-right space-y-0.5 my-2">
            {detailTrx.transaction_type === 'KILOAN' && (
              <>
                <p>Berat    : {detailTrx.total_weight} Kg</p>
                <p>Tarif/Kg : Rp {Number(detailTrx.price_per_kg).toLocaleString('id-ID')}</p>
              </>
            )}
            {Number(detailTrx.discount) > 0 && <p>Diskon   : -Rp {Number(detailTrx.discount).toLocaleString('id-ID')}</p>}
            {Number(detailTrx.additional_fee) > 0 && <p>Tambahan : Rp {Number(detailTrx.additional_fee).toLocaleString('id-ID')}</p>}
            <p className="font-bold text-xs">TOTAL: Rp {Number(detailTrx.total_amount).toLocaleString('id-ID')}</p>
            <p className="font-bold">Status: {detailTrx.payment_status === 'PAID' ? 'LUNAS' : 'BELUM LUNAS'}</p>
          </div>
          
          <p className="text-[8px] font-normal my-1">----------------------------------------</p>
          <div className="text-center mt-3 space-y-0.5 text-[8px] font-normal">
            <p>Terima Kasih</p>
            <p>Harap simpan struk ini</p>
            <p>sebagai bukti pengambilan laundry.</p>
          </div>
        </div>
      )}

    </div>
  );
};

export default TransaksiList;
