import { useState, useEffect } from 'react';
import { api } from '@/utils/api';
import { API_ENDPOINTS } from '@/utils/endpoints';
import toast from 'react-hot-toast';
import { Printer, FileSpreadsheet, Loader2, Filter, Calendar } from 'lucide-react';
import dayjs from 'dayjs';

const Laporan = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  // Metadata for Filters
  const [asramas, setAsramas] = useState([]);
  const [admins, setAdmins] = useState([]);

  // Filters state
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [type, setType] = useState('');
  const [adminId, setAdminId] = useState('');
  const [asramaId, setAsramaId] = useState('');
  const [status, setStatus] = useState('');
  const [gender, setGender] = useState('');

  const statusWorkflow = [
    'DRAFT', 'DITERIMA_ADMIN', 'MENUNGGU_DICUCI', 
    'SEDANG_DICUCI', 'SUDAH_DICUCI', 'QUALITY_CHECK', 
    'SIAP_DIAMBIL', 'SUDAH_DIAMBIL', 'SELESAI'
  ];

  useEffect(() => {
    fetchFiltersMetadata();
    fetchReport();
  }, []);

  const fetchFiltersMetadata = async () => {
    try {
      const [asramaRes, adminRes] = await Promise.all([
        api.get(API_ENDPOINTS.MASTER.ASRAMA),
        api.get(API_ENDPOINTS.USERS.LIST, { params: { limit: 100 } })
      ]);
      if (asramaRes.data.success) setAsramas(asramaRes.data.data);
      if (adminRes.data.success) setAdmins(adminRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await api.get(API_ENDPOINTS.REPORTS, {
        params: {
          start_date: startDate,
          end_date: endDate,
          type,
          admin_id: adminId,
          asrama_id: asramaId,
          status,
          gender
        }
      });
      if (res.data.success) {
        setData(res.data.data);
      }
    } catch (err) {
      toast.error('Gagal memuat laporan.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = () => {
    if (data.length === 0) {
      return toast.error('Tidak ada data laporan untuk diekspor.');
    }

    // Define Excel CSV headers
    const headers = [
      'No Transaksi',
      'Tanggal Transaksi',
      'NIS Santri',
      'Nama Santri',
      'Gender',
      'Kelas',
      'Gedung Asrama',
      'Nama Kamar',
      'Nama Paket',
      'Tipe Laundry',
      'Berat (Kg)',
      'Jumlah Item (Pcs)',
      'Detail Item Pakaian',
      'Status Cucian',
      'Status Pembayaran',
      'Total Tagihan (Rp)',
      'Catatan Admin'
    ];

    // Map data rows
    const rows = data.map(item => [
      item.transaction_number,
      dayjs(item.created_at).format('DD/MM/YYYY HH:mm'),
      item.santri_nis,
      item.santri_name,
      item.santri_gender === 'L' ? 'Putra' : 'Putri',
      item.kelas || '-',
      item.asrama_name || '-',
      item.kamar_name || '-',
      item.package_name,
      item.transaction_type,
      item.total_weight || 0,
      item.total_items || 0,
      item.items_detail || '-',
      item.current_status,
      item.payment_status === 'PAID' ? 'LUNAS' : 'BELUM LUNAS',
      item.total_amount,
      item.admin_notes || '-'
    ]);

    // Build CSV content
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(value => {
        const strVal = String(value);
        // Escape double quotes and commas
        if (strVal.includes(',') || strVal.includes('"') || strVal.includes('\n')) {
          return `"${strVal.replace(/"/g, '""')}"`;
        }
        return strVal;
      }).join(','))
    ].join('\n');

    // Create blob with UTF-8 BOM so Excel decodes it properly in spreadsheet grid
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Laporan_Laundry_${dayjs().format('YYYYMMDD_HHmmss')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('Laporan Excel (CSV) berhasil diunduh!');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Laporan Operasional & Keuangan</h2>
          <p className="text-slate-500 font-medium">Filter, analisa, dan unduh laporan transaksi secara periodik.</p>
        </div>
        
        <div className="flex space-x-2">
          <button
            onClick={handleExportExcel}
            className="flex items-center justify-center space-x-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold px-4 py-2.5 rounded-xl shadow-sm transition-all"
          >
            <FileSpreadsheet size={18} className="text-emerald-600" />
            <span>Excel</span>
          </button>
          
          <button
            onClick={handlePrint}
            className="flex items-center justify-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-sm transition-all"
          >
            <Printer size={18} />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      {/* Filter Card */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4 print:hidden">
        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center">
          <Filter size={16} className="mr-2 text-primary-500" />
          Filter Parameter Laporan
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-semibold text-slate-600">
          <div>
            <label className="block mb-1.5">Tanggal Awal</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block mb-1.5">Tanggal Akhir</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block mb-1.5">Tipe Laundry</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            >
              <option value="">Semua Tipe</option>
              <option value="BULANAN">Bulanan</option>
              <option value="KILOAN">Kiloan</option>
            </select>
          </div>
          <div>
            <label className="block mb-1.5">Status Workflow</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            >
              <option value="">Semua Status</option>
              {statusWorkflow.map(s => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-semibold text-slate-600 pt-2">
          <div>
            <label className="block mb-1.5">Asrama Santri</label>
            <select
              value={asramaId}
              onChange={(e) => setAsramaId(e.target.value)}
              className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            >
              <option value="">Semua Asrama</option>
              {asramas.map(a => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block mb-1.5">Jenis Kelamin</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            >
              <option value="">Semua Gender</option>
              <option value="L">Putra (L)</option>
              <option value="P">Putri (P)</option>
            </select>
          </div>
          <div>
            <label className="block mb-1.5">Admin Penerima</label>
            <select
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            >
              <option value="">Semua Admin</option>
              {admins.map(u => (
                <option key={u.id} value={u.id}>{u.full_name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={fetchReport}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-2 rounded-xl"
            >
              Terapkan Filter
            </button>
          </div>
        </div>
      </div>

      {/* Printable Area Report Sheet */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden print:overflow-visible print:p-0 print:border-0 print:shadow-none p-6 md:p-8">
        
        {/* Document Header for Printing */}
        <div className="hidden print:block text-center border-b border-slate-200 pb-6 mb-6">
          <h1 className="text-2xl font-black text-slate-800">SIMLAUN LAUNDRY REPORT</h1>
          <p className="text-sm text-slate-700 font-semibold mt-1">Laporan Operasional Laundry Pesantren</p>
          <div className="flex justify-center space-x-6 text-xs text-slate-700 font-semibold mt-3">
            {startDate && <p>Tanggal Awal: {startDate}</p>}
            {endDate && <p>Tanggal Akhir: {endDate}</p>}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500 mr-3" />
            <span className="font-semibold">Menghitung data laporan...</span>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-800 font-bold text-xs uppercase tracking-wider">
                    <th className="px-6 py-4 whitespace-nowrap w-[180px]">No Transaksi</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[150px]">Tanggal</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[220px]">Nama Santri</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[90px]">Gender</th>
                    <th className="px-6 py-4 whitespace-nowrap w-[160px]">Asrama</th>
                    <th className="px-6 py-4 whitespace-nowrap">Paket</th>
                    <th className="px-6 py-4 text-center whitespace-nowrap">Jml Item</th>
                    <th className="px-6 py-4 whitespace-nowrap min-w-[200px]">Detail Item</th>
                    <th className="px-6 py-4 text-center whitespace-nowrap">Status</th>
                    <th className="px-6 py-4 text-right whitespace-nowrap">Tagihan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium text-xs align-middle">
                  {data.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="text-center py-12 text-slate-700 font-bold">Tidak ada data laporan yang cocok dengan filter.</td>
                    </tr>
                  ) : (
                    data.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-800 whitespace-nowrap font-mono">{item.transaction_number}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-slate-700">
                          <div className="flex items-center space-x-1">
                            <Calendar size={13} className="text-slate-400" />
                            <span>{dayjs(item.created_at).format('DD MMM YYYY, HH:mm')}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap w-[220px]">
                          <div className="space-y-0.5">
                            <p className="text-slate-800 font-bold">{item.santri_name}</p>
                            <p className="text-[10px] text-slate-600 font-bold">NIS: {item.santri_nis}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap w-[90px]">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                            item.santri_gender === 'L' 
                              ? 'bg-blue-50 text-blue-700 border-blue-100' 
                              : 'bg-pink-50 text-pink-700 border-pink-100'
                          }`}>
                            {item.santri_gender === 'L' ? 'Putra' : 'Putri'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap w-[160px] text-slate-700">{item.asrama_name || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-block border ${
                            item.transaction_type === 'BULANAN' 
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-100' 
                              : 'bg-amber-50 text-amber-700 border-amber-100'
                          }`}>
                            {item.package_name}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap font-bold">
                          <span className="px-2.5 py-1 rounded-lg text-xs bg-slate-100 text-slate-800 border border-slate-200">
                            {item.total_items || 0} pcs
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-600 max-w-xs">
                          {item.items && item.items.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {item.items.map((it, idx) => (
                                <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                                  {it.clothing_type_name}{it.clothing_color_name ? ` (${it.clothing_color_name})` : ''} <b className="ml-1 text-slate-900">x{it.quantity}</b>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">{item.items_detail || '-'}</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold bg-primary-50 text-primary-700 border border-primary-100 uppercase">
                            {item.current_status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-slate-900 whitespace-nowrap text-sm">
                          Rp {Number(item.total_amount).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Financial & Operational Summary */}
            {data.length > 0 && (
              <div className="flex justify-end pt-6 border-t border-slate-100">
                <div className="w-full md:w-96 space-y-2 text-right">
                  <p className="text-sm font-semibold text-slate-500">Total Transaksi: <span className="text-slate-800 font-bold">{data.length} transaksi</span></p>
                  <p className="text-sm font-semibold text-slate-500">Total Pakaian/Baju: <span className="text-slate-800 font-bold">{data.reduce((acc, curr) => acc + Number(curr.total_items || 0), 0)} Pcs</span></p>
                  <p className="text-lg font-bold text-slate-700">Total Pendapatan: <span className="text-primary-600 font-black">
                    Rp {data.reduce((acc, curr) => acc + Number(curr.total_amount), 0).toLocaleString('id-ID')}
                  </span></p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Laporan;
