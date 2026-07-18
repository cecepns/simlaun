import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/utils/api';
import { API_ENDPOINTS } from '@/utils/endpoints';
import AsyncSelect from 'react-select/async';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, Save, Printer, Plus, Trash2, Camera, User, FileText } from 'lucide-react';
import dayjs from 'dayjs';
import { compressImage } from '@/utils/compressor';

const TransaksiBaru = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Metadata from Master
  const [clothingTypes, setClothingTypes] = useState([]);
  const [clothingColors, setClothingColors] = useState([]);
  const [packages, setPackages] = useState([]);

  // ==========================================
  // TRANSACTION STATE
  // ==========================================
  const [selectedSantri, setSelectedSantri] = useState(null);
  const [laundryType, setLaundryType] = useState('BULANAN'); // BULANAN | KILOAN
  const [selectedPackage, setSelectedPackage] = useState(null);

  // Clothing Items Table
  const [items, setItems] = useState([
    { clothing_type_id: '', clothing_color_id: '', quantity: 1 }
  ]);

  // Kiloan calculation fields
  const [weight, setWeight] = useState(1.0);
  const [pricePerKg, setPricePerKg] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [additionalFee, setAdditionalFee] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);

  // Photos & Notes
  const [photos, setPhotos] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);
  const [notes, setNotes] = useState('');

  // Payment Status
  const [paymentStatus, setPaymentStatus] = useState('UNPAID'); // PAID | UNPAID
  const [paymentMethod, setPaymentMethod] = useState('CASH'); // CASH | TRANSFER | QRIS

  // Finished Transaction Info
  const [createdTrx, setCreatedTrx] = useState(null);

  useEffect(() => {
    fetchMetadata();
  }, []);

  // Recalculate kiloan total automatically
  useEffect(() => {
    if (laundryType === 'KILOAN' && selectedPackage) {
      const w = weight === "" ? 0 : parseFloat(weight) || 0;
      const d = discount === "" ? 0 : parseFloat(discount) || 0;
      const a = additionalFee === "" ? 0 : parseFloat(additionalFee) || 0;
      const base = w * pricePerKg;
      const total = base - d + a;
      setTotalAmount(Math.max(0, total));
    } else if (laundryType === 'BULANAN' && selectedPackage) {
      setTotalAmount(Number(selectedPackage.price));
    }
  }, [weight, pricePerKg, discount, additionalFee, laundryType, selectedPackage]);

  const fetchMetadata = async () => {
    try {
      const [typesRes, colorsRes, pkgRes] = await Promise.all([
        api.get(API_ENDPOINTS.MASTER.CLOTHING_TYPES),
        api.get(API_ENDPOINTS.MASTER.CLOTHING_COLORS),
        api.get(API_ENDPOINTS.MASTER.PACKAGES)
      ]);
      
      if (typesRes.data.success) setClothingTypes(typesRes.data.data);
      if (colorsRes.data.success) setClothingColors(colorsRes.data.data);
      if (pkgRes.data.success) setPackages(res => pkgRes.data.data);
    } catch (err) {
      console.error(err);
      toast.error('Gagal memuat data master.');
    }
  };

  // React Select Async Search Santri
  const loadSantriOptions = (inputValue, callback) => {
    if (!inputValue) {
      return callback([]);
    }
    // Debounce is simulated via setTimeout internally or handled here
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(API_ENDPOINTS.SANTRI.SEARCH, { params: { q: inputValue } });
        if (res.data.success) {
          const options = res.data.data.map(s => ({
            value: s.id,
            label: `${s.full_name} (${s.nis}) - ${s.asrama_name || ''}`,
            raw: s
          }));
          callback(options);
        }
      } catch (err) {
        callback([]);
      }
    }, 1000); // 1000ms debounce
    return () => clearTimeout(timer);
  };

  // Dynamic Row Items Table Helpers
  const addItemRow = () => {
    setItems([...items, { clothing_type_id: '', clothing_color_id: '', quantity: 1 }]);
  };

  const removeItemRow = (index) => {
    if (items.length === 1) return;
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
  };

  const updateItemRow = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  // Photos Handling
  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setLoading(true);
    const toastId = toast.loading('Sedang mengompresi gambar cucian...');
    try {
      const compressedFiles = await Promise.all(
        files.map(file => compressImage(file, 500))
      );
      
      setPhotos([...photos, ...compressedFiles]);
      const previews = compressedFiles.map(file => URL.createObjectURL(file));
      setPhotoPreviews([...photoPreviews, ...previews]);
      toast.success('Gambar cucian berhasil dikompresi!', { id: toastId });
    } catch (err) {
      toast.error('Gagal mengompresi gambar cucian.', { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  // Submit Transaction API
  const handleSaveTransaction = async () => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('santri_id', selectedSantri.id);
      formData.append('laundry_package_id', selectedPackage.id);
      formData.append('transaction_type', laundryType);
      formData.append('total_weight', weight);
      formData.append('price_per_kg', pricePerKg);
      formData.append('discount', discount);
      formData.append('additional_fee', additionalFee);
      formData.append('total_amount', totalAmount);
      formData.append('payment_status', paymentStatus);
      formData.append('payment_method', paymentMethod);
      formData.append('admin_notes', notes);
      
      // Filter out empty rows
      const validItems = items.filter(item => item.clothing_type_id);
      formData.append('items', JSON.stringify(validItems));

      photos.forEach(photo => {
        formData.append('photos', photo);
      });

      const res = await api.post(API_ENDPOINTS.TRANSACTIONS.CREATE, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success) {
        toast.success('Transaksi berhasil dibuat!');
        setCreatedTrx(res.data.data);
        setStep(8); // Move to success / print receipt step
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan transaksi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Header */}
      <div className="flex items-center space-x-3">
        <button onClick={() => navigate('/transaksi')} className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 className="text-xl font-bold text-slate-800">Pendaftaran Laundry Baru</h2>
          <p className="text-slate-500 text-sm font-medium">Buat transaksi laundry santri step-by-step.</p>
        </div>
      </div>

      {/* Stepper Status Bar */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between overflow-x-auto gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
          <div key={s} className="flex items-center space-x-2 shrink-0">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
              step === s 
                ? 'bg-primary-600 text-white ring-4 ring-primary-100'
                : step > s
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-100 text-slate-400'
            }`}>
              {s}
            </div>
            <span className={`text-xs font-semibold hidden md:inline ${step === s ? 'text-primary-700' : 'text-slate-400'}`}>
              {s === 1 && "Pilih Santri"}
              {s === 2 && "Tipe Laundry"}
              {s === 3 && "Input Pakaian"}
              {s === 4 && "Perhitungan"}
              {s === 5 && "Upload Foto (Opsional)"}
              {s === 6 && "Catatan"}
              {s === 7 && "Konfirmasi"}
              {s === 8 && "Cetak Bukti"}
            </span>
            {s < 8 && <div className="h-0.5 w-4 bg-slate-200 hidden md:block"></div>}
          </div>
        ))}
      </div>

      {/* Steps Content Cards */}
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 min-h-[300px] flex flex-col justify-between">
        
        {/* STEP 1: SELECT SANTRI */}
        {step === 1 && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center"><User className="mr-2 text-primary-500" /> Langkah 1: Cari & Pilih Santri</h3>
            <div className="space-y-4">
              <label className="block text-sm font-semibold text-slate-700">Cari menggunakan NIS / Nama / Nomor Kartu</label>
              <AsyncSelect
                cacheOptions
                defaultOptions
                loadOptions={loadSantriOptions}
                onChange={(opt) => setSelectedSantri(opt ? opt.raw : null)}
                placeholder="Ketik minimal 3 karakter untuk mulai mencari..."
                className="text-slate-800"
              />

              {selectedSantri && (
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4 animate-in fade-in slide-in-from-top-4 duration-200">
                  <h4 className="font-bold text-slate-800 border-b border-slate-200 pb-2">Informasi Santri Terpilih</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm font-semibold text-slate-600">
                    <p>Nama Lengkap: <span className="text-slate-800 font-bold">{selectedSantri.full_name}</span></p>
                    <p>NIS: <span className="text-slate-800 font-bold">{selectedSantri.nis}</span></p>
                    <p>Asrama: <span className="text-slate-800 font-bold">{selectedSantri.asrama_name || '-'}</span></p>
                    <p>Kamar: <span className="text-slate-800 font-bold">{selectedSantri.kamar_name || '-'}</span></p>
                    <p>Jenis Kelamin: <span className="text-slate-800 font-bold">{selectedSantri.gender === 'L' ? 'Putra (L)' : 'Putri (P)'}</span></p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: CHOOSE LAUNDRY TYPE */}
        {step === 2 && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-800">Langkah 2: Pilih Jenis Laundry & Paket</h3>
            <div className="grid grid-cols-2 gap-6">
              <button
                onClick={() => { setLaundryType('BULANAN'); setSelectedPackage(null); }}
                className={`p-6 rounded-2xl border text-left flex flex-col justify-between transition-all h-40 ${
                  laundryType === 'BULANAN' ? 'border-primary-500 bg-primary-50/50 shadow-md ring-2 ring-primary-100' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="text-xl font-bold text-slate-800">Bulanan / Langganan</span>
                <span className="text-sm font-semibold text-slate-500">Gunakan kuota langganan rutin bulanan santri.</span>
              </button>

              <button
                onClick={() => { setLaundryType('KILOAN'); setSelectedPackage(null); }}
                className={`p-6 rounded-2xl border text-left flex flex-col justify-between transition-all h-40 ${
                  laundryType === 'KILOAN' ? 'border-primary-500 bg-primary-50/50 shadow-md ring-2 ring-primary-100' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="text-xl font-bold text-slate-800">Kiloan / Harian</span>
                <span className="text-sm font-semibold text-slate-500">Kalkulasi tarif laundry per-kg secara instan.</span>
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-700">Pilih Paket Terdaftar</label>
              <select
                value={selectedPackage ? selectedPackage.id : ''}
                onChange={(e) => {
                  const pkg = packages.find(p => p.id === parseInt(e.target.value));
                  setSelectedPackage(pkg);
                  if (pkg && laundryType === 'KILOAN') {
                    setPricePerKg(Number(pkg.price));
                  }
                }}
                className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700"
              >
                <option value="">-- Pilih Paket Laundry --</option>
                {packages
                  .filter(p => p.type === laundryType)
                  .map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} - Rp {Number(p.price).toLocaleString('id-ID')} {laundryType === 'KILOAN' ? '/Kg' : ''}
                    </option>
                  ))
                }
              </select>
            </div>
          </div>
        )}

        {/* STEP 3: INPUT CLOTHING ITEMS */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">Langkah 3: Masukkan Daftar Pakaian</h3>
              <button
                onClick={addItemRow}
                className="flex items-center space-x-1.5 bg-primary-50 text-primary-700 font-bold px-3 py-1.5 rounded-lg text-sm hover:bg-primary-100"
              >
                <Plus size={16} />
                <span>Tambah Item</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold text-xs">
                    <th className="px-4 py-3">Jenis Pakaian</th>
                    <th className="px-4 py-3">Warna</th>
                    <th className="px-4 py-3 w-28">Jumlah</th>
                    <th className="px-4 py-3 w-16 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2">
                        <select
                          value={item.clothing_type_id}
                          onChange={(e) => updateItemRow(idx, 'clothing_type_id', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm font-semibold"
                        >
                          <option value="">Pilih Jenis</option>
                          {clothingTypes.map(t => (
                            <option key={t.id} value={t.id}>[{t.code}] {t.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <select
                          value={item.clothing_color_id}
                          onChange={(e) => updateItemRow(idx, 'clothing_color_id', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm font-semibold"
                        >
                          <option value="">Pilih Warna</option>
                          {clothingColors.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => updateItemRow(idx, 'quantity', parseInt(e.target.value) || 1)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-sm text-center font-bold"
                        />
                      </td>
                      <td className="px-4 py-2 text-center">
                        <button
                          onClick={() => removeItemRow(idx)}
                          disabled={items.length === 1}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-40"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* STEP 4: KILOAN CALCULATIONS */}
        {step === 4 && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-800">Langkah 4: Perhitungan Tarif & Tagihan</h3>
            {laundryType === 'KILOAN' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 font-semibold text-slate-700">
                  <div>
                    <label className="block text-sm mb-1.5">Berat Laundry (Kg)</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.1}
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-1.5">Tarif per Kg</label>
                    <input
                      type="number"
                      disabled
                      value={pricePerKg}
                      className="block w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 font-semibold text-slate-700">
                  <div>
                    <label className="block text-sm mb-1.5">Potongan Diskon (Rp)</label>
                    <input
                      type="number"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-1.5">Biaya Tambahan (Rp)</label>
                    <input
                      type="number"
                      value={additionalFee}
                      onChange={(e) => setAdditionalFee(e.target.value)}
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-primary-50 p-6 rounded-2xl border border-primary-100">
                <p className="font-bold text-primary-800 text-lg">Laundry Paket Bulanan</p>
                <p className="text-primary-600 text-sm font-medium mt-1">Kuota akan dipotong dari saldo paket bulanan santri setelah transaksi ini disubmit.</p>
              </div>
            )}

            <div className="border-t border-slate-150 pt-4 flex items-center justify-between">
              <span className="text-lg font-bold text-slate-700">Total Tagihan:</span>
              <span className="text-2xl font-black text-primary-600">Rp {totalAmount.toLocaleString('id-ID')}</span>
            </div>
          </div>
        )}

        {/* STEP 5: PHOTOS UPLOAD */}
        {step === 5 && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center"><Camera className="mr-2 text-primary-500" /> Langkah 5: Dokumentasi Foto Pakaian <span className="text-sm font-normal text-slate-500 ml-2">(Opsional)</span></h3>
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center space-y-4">
              <div className="p-4 bg-primary-50 text-primary-600 rounded-full">
                <Camera size={32} />
              </div>
              <div>
                <p className="font-bold text-slate-700">Upload Foto Kondisi Pakaian (Opsional)</p>
                <p className="text-xs text-slate-400 font-semibold mt-1">Gunakan kamera atau file image (maksimal 5 foto).</p>
              </div>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handlePhotoUpload}
                className="block text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 cursor-pointer"
              />
            </div>

            {photoPreviews.length > 0 && (
              <div className="grid grid-cols-5 gap-4">
                {photoPreviews.map((src, idx) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 aspect-square">
                    <img src={src} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 6: NOTES */}
        {step === 6 && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center"><FileText className="mr-2 text-primary-500" /> Langkah 6: Catatan Tambahan</h3>
            <div className="space-y-3 font-semibold text-slate-700">
              <label className="block text-sm">Catatan Petugas (Noda, Resleting Rusak, Kancing Lepas, dll)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Masukkan catatan jika ada kondisi pakaian khusus..."
                rows={4}
                className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
        )}

        {/* STEP 7: CONFIRMATION & PAYMENT */}
        {step === 7 && (
          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-800">Langkah 7: Konfirmasi Akhir</h3>
            
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4">
              <div className="flex justify-between font-bold border-b border-slate-200 pb-2 text-slate-800">
                <span>Ringkasan Transaksi</span>
                <span className="text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-lg">{laundryType}</span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm font-semibold text-slate-600">
                <p>Santri: <span className="text-slate-800 font-bold">{selectedSantri?.full_name}</span></p>
                <p>Paket: <span className="text-slate-800 font-bold">{selectedPackage?.name}</span></p>
                {laundryType === 'KILOAN' && <p>Berat: <span className="text-slate-800 font-bold">{weight} Kg</span></p>}
                <p>Total Item: <span className="text-slate-800 font-bold">{items.filter(i => i.clothing_type_id).length} Jenis</span></p>
                <p className="col-span-2 text-lg text-primary-600 font-black">Total Tagihan: Rp {totalAmount.toLocaleString('id-ID')}</p>
              </div>
            </div>

            {/* Payment Options */}
            <div className="space-y-4 font-semibold text-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-2">Status Pembayaran</label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold"
                  >
                    <option value="UNPAID">Belum Lunas</option>
                    <option value="PAID">Lunas / Sudah Bayar</option>
                  </select>
                </div>
                {paymentStatus === 'PAID' && (
                  <div>
                    <label className="block text-sm mb-2">Metode Pembayaran</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold"
                    >
                      <option value="CASH">Tunai / Cash</option>
                      <option value="TRANSFER">Transfer Bank</option>
                      <option value="QRIS">QRIS</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 8: RECEIPT & SUCCESS */}
        {step === 8 && (
          <>
            <div className="space-y-6 text-center py-8 print:hidden">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Printer size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-800">Transaksi Berhasil Didaftarkan!</h3>
              <p className="text-slate-500 font-semibold max-w-sm mx-auto">
                Nomor transaksi Anda adalah <span className="font-bold text-slate-800">{createdTrx?.transaction_number}</span>. Silakan cetak struk penerimaan.
              </p>

              <div className="flex justify-center space-x-3 pt-6">
                <button
                  onClick={() => window.print()}
                  className="flex items-center space-x-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold px-5 py-2.5 rounded-xl transition-all"
                >
                  <Printer size={18} />
                  <span>Cetak Struk (Thermal)</span>
                </button>
                <button
                  onClick={() => navigate('/transaksi')}
                  className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-sm"
                >
                  <span>Selesai</span>
                </button>
              </div>
            </div>

            {/* Hidden Thermal Receipt for Printing */}
            <div id="thermal-receipt" className="hidden print:block text-slate-900 font-mono text-[10px] leading-tight">
              <div className="text-center font-bold">
                <h3 className="text-xs uppercase">SIMLAUN LAUNDRY</h3>
                <p className="text-[8px] font-normal">Struk Penerimaan Laundry Pesantren</p>
                <p className="text-[8px] font-normal my-1">----------------------------------------</p>
              </div>
              <div className="space-y-0.5 my-2">
                <p>No Trx  : {createdTrx?.transaction_number}</p>
                <p>Tanggal : {dayjs().format('DD/MM/YYYY HH:mm')}</p>
                <p>Santri  : {selectedSantri?.full_name}</p>
                <p>NIS     : {selectedSantri?.nis}</p>
                <p>Asrama  : {selectedSantri?.asrama_name} - {selectedSantri?.kamar_name}</p>
                <p>Layanan : {laundryType} ({selectedPackage?.name})</p>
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
                  {items.filter(i => i.clothing_type_id).map((item, idx) => {
                    const typeName = clothingTypes.find(t => t.id === parseInt(item.clothing_type_id))?.name || 'Pakaian';
                    const colorName = clothingColors.find(c => c.id === parseInt(item.clothing_color_id))?.name || '';
                    return (
                      <tr key={idx} className="border-b border-dotted border-slate-200">
                        <td className="py-1">{typeName} {colorName && `(${colorName})`}</td>
                        <td className="py-1 text-center font-bold">{item.quantity}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              <p className="text-[8px] font-normal my-1">----------------------------------------</p>
              <div className="text-right space-y-0.5 my-2">
                {laundryType === 'KILOAN' && (
                  <>
                    <p>Berat    : {weight} Kg</p>
                    <p>Tarif/Kg : Rp {pricePerKg?.toLocaleString('id-ID')}</p>
                  </>
                )}
                {Number(discount) > 0 && <p>Diskon   : -Rp {Number(discount)?.toLocaleString('id-ID')}</p>}
                {Number(additionalFee) > 0 && <p>Tambahan : Rp {Number(additionalFee)?.toLocaleString('id-ID')}</p>}
                <p className="font-bold text-xs">TOTAL: Rp {totalAmount?.toLocaleString('id-ID')}</p>
                <p className="font-bold">Status: {paymentStatus === 'PAID' ? 'LUNAS' : 'BELUM LUNAS'}</p>
              </div>
              
              <p className="text-[8px] font-normal my-1">----------------------------------------</p>
              <div className="text-center mt-3 space-y-0.5 text-[8px] font-normal">
                <p>Terima Kasih</p>
                <p>Harap simpan struk ini</p>
                <p>sebagai bukti pengambilan laundry.</p>
              </div>
            </div>
          </>
        )}

        {/* Stepper Navigation Buttons */}
        {step < 8 && (
          <div className="flex justify-between pt-8 border-t border-slate-100 mt-8">
            <button
              onClick={() => setStep(step - 1)}
              disabled={step === 1}
              className="flex items-center justify-center space-x-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold px-4 py-2.5 rounded-xl transition-all disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <ArrowLeft size={16} />
              <span>Sebelumnya</span>
            </button>

            {step === 7 ? (
              <button
                onClick={handleSaveTransaction}
                disabled={loading || !selectedSantri || !selectedPackage}
                className="flex items-center justify-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-sm disabled:opacity-50"
              >
                <Save size={16} />
                <span>{loading ? 'Memproses...' : 'Simpan Transaksi'}</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  // Step validation
                  if (step === 1 && !selectedSantri) {
                    return toast.error('Harap pilih santri terlebih dahulu.');
                  }
                  if (step === 2 && !selectedPackage) {
                    return toast.error('Harap pilih paket laundry terlebih dahulu.');
                  }
                  if (step === 3 && items.filter(i => i.clothing_type_id).length === 0) {
                    return toast.error('Harap masukkan minimal 1 jenis pakaian.');
                  }
                  setStep(step + 1);
                }}
                className="flex items-center justify-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-sm"
              >
                <span>Selanjutnya</span>
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default TransaksiBaru;
