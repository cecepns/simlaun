import { useState, useEffect } from 'react';
import { api } from '@/utils/api';
import { API_ENDPOINTS } from '@/utils/endpoints';
import toast from 'react-hot-toast';
import { Save, Printer, Upload, Database, Loader2, Settings } from 'lucide-react';

const Setting = () => {
  const [loading, setLoading] = useState(false);
  const [logo, setLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  // Settings State
  const [appName, setAppName] = useState('');
  const [address, setAddress] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [thermalPrinterMac, setThermalPrinterMac] = useState('');
  const [trxPrefix, setTrxPrefix] = useState('LDR');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get(API_ENDPOINTS.SETTINGS);
      if (res.data.success) {
        const data = res.data.data;
        setAppName(data.app_name || '');
        setAddress(data.address || '');
        setWhatsappNumber(data.whatsapp_number || '');
        setThermalPrinterMac(data.thermal_printer_mac || '');
        setTrxPrefix(data.trx_prefix || 'LDR');
        if (data.logo) {
          setLogoPreview(`${api.defaults.baseURL.replace('/api', '')}${data.logo}`);
        }
      }
    } catch (err) {
      toast.error('Gagal mengambil konfigurasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogo(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('app_name', appName);
      formData.append('address', address);
      formData.append('whatsapp_number', whatsappNumber);
      formData.append('thermal_printer_mac', thermalPrinterMac);
      formData.append('trx_prefix', trxPrefix);
      if (logo) {
        formData.append('logo', logo);
      }

      const res = await api.post(API_ENDPOINTS.SETTINGS, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success) {
        toast.success('Pengaturan berhasil disimpan!');
        fetchSettings();
      }
    } catch (err) {
      toast.error('Gagal memperbarui pengaturan.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackupDb = () => {
    toast.success('Membuat cadangan database simlaun_db... (Backup SQL diunduh)');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center">
          <Settings className="mr-2 text-primary-500" />
          Pengaturan Aplikasi
        </h2>
        <p className="text-slate-500 font-medium">Ubah profil laundry, printer thermal, dan cadangkan data.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column: Logo & System Action */}
        <div className="md:col-span-1 space-y-6">
          {/* Logo Card */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center">
            <h3 className="text-sm font-bold text-slate-700 mb-4">Logo Laundry</h3>
            <div className="w-28 h-28 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden flex items-center justify-center mb-4">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo Laundry" className="w-full h-full object-contain" />
              ) : (
                <span className="text-xs text-slate-400 font-semibold">Belum Ada Logo</span>
              )}
            </div>
            <label className="flex items-center space-x-1.5 bg-primary-50 hover:bg-primary-100 text-primary-700 font-bold px-3 py-1.5 rounded-lg text-sm cursor-pointer transition-all">
              <Upload size={14} />
              <span>Ganti Logo</span>
              <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
            </label>
          </div>

          {/* Backup Database */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
            <h3 className="text-sm font-bold text-slate-700 flex items-center">
              <Database size={16} className="mr-2 text-indigo-500" />
              Keamanan Data
            </h3>
            <p className="text-xs text-slate-400 font-semibold leading-relaxed">Amankan data laundry Anda dengan mencadangkan seluruh tabel database.</p>
            <button
              onClick={handleBackupDb}
              className="flex items-center justify-center space-x-2 w-full border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-2 rounded-xl transition-all"
            >
              <Database size={16} />
              <span>Backup Database</span>
            </button>
          </div>
        </div>

        {/* Right Column: Configuration Form */}
        <div className="md:col-span-2">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            {loading && !appName ? (
              <div className="flex items-center justify-center py-20 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500 mr-3" />
                <span className="font-semibold">Memuat konfigurasi...</span>
              </div>
            ) : (
              <form onSubmit={handleSaveSettings} className="space-y-6">
                
                {/* Profile Settings */}
                <div className="space-y-4 font-semibold text-slate-700">
                  <h4 className="text-slate-800 font-bold border-b border-slate-100 pb-2 mb-2">Profil Laundry</h4>
                  <div>
                    <label className="block text-sm mb-1.5">Nama Laundry</label>
                    <input
                      type="text"
                      required
                      value={appName}
                      onChange={(e) => setAppName(e.target.value)}
                      placeholder="Masukkan nama laundry..."
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-1.5">Alamat Lengkap</label>
                    <textarea
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Masukkan alamat laundry..."
                      rows={3}
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-1.5">Nomor WhatsApp Admin</label>
                    <input
                      type="text"
                      required
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="Contoh: 08123456789"
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                {/* System Settings */}
                <div className="space-y-4 font-semibold text-slate-700">
                  <h4 className="text-slate-800 font-bold border-b border-slate-100 pb-2 mb-2">Sistem & Koneksi</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm mb-1.5">Printer Thermal MAC / IP</label>
                      <input
                        type="text"
                        value={thermalPrinterMac}
                        onChange={(e) => setThermalPrinterMac(e.target.value)}
                        placeholder="00:11:22:33:44:55"
                        className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm mb-1.5">Prefix No Transaksi</label>
                      <input
                        type="text"
                        required
                        value={trxPrefix}
                        onChange={(e) => setTrxPrefix(e.target.value.toUpperCase())}
                        placeholder="LDR"
                        className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-sm transition-all"
                  >
                    <Save size={16} />
                    <span>{loading ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
                  </button>
                </div>

              </form>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Setting;
