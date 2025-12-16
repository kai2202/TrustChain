import { useState } from 'react';
import Icon from './Icon';

const WalletPage = ({ user, onAddCredits }) => {
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [method, setMethod] = useState('card');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);

  const packages = [
    { id: 1, tokens: 100, price: '100.000đ', value: 100 },
    { id: 2, tokens: 500, price: '450.000đ', value: 500, tag: 'Best Value' },
    { id: 3, tokens: 1000, price: '850.000đ', value: 1000 },
    { id: 4, tokens: 5000, price: '4.000.000đ', value: 5000 },
  ];

  const handlePay = (e) => {
    e.preventDefault();
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setSuccess(true);
      onAddCredits(selectedPkg.value);
      setTimeout(() => {
        setSuccess(false);
        setSelectedPkg(null);
      }, 2500);
    }, 1500);
  };

  return (
    <div className="max-w-4xl mx-auto p-8 fade-in">
      <h2 className="text-2xl font-bold text-slate-800 mb-6">Ví & Dịch vụ</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-6">
          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
            <p className="text-indigo-100 text-sm font-medium mb-1">Số dư hiện tại</p>
            <div className="text-3xl font-bold flex items-center gap-2">
              {user.credits.toLocaleString()} <Icon name="coins" size={24} className="text-yellow-300" />
            </div>
            <p className="text-xs text-indigo-200 mt-4 opacity-80">Sử dụng để phát hành hoặc mở khóa tài liệu.</p>
          </div>

          {user.role === 'organization' && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-slate-700 font-bold text-sm">
                <Icon name="wallet" size={16} /> Thông tin Ví Blockchain
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <p className="text-[10px] text-slate-400 uppercase mb-1">Address</p>
                <code className="text-xs font-mono text-indigo-600 break-all block">{user.wallet || '0x...'}</code>
              </div>
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            {!selectedPkg ? (
              <>
                <h3 className="text-lg font-bold text-slate-800 mb-4">Chọn gói nạp</h3>
                <div className="grid grid-cols-2 gap-4">
                  {packages.map((pkg) => (
                    <div
                      key={pkg.id}
                      onClick={() => setSelectedPkg(pkg)}
                      className="border border-slate-200 rounded-xl p-4 cursor-pointer hover:border-indigo-500 hover:shadow-md transition-all relative group"
                    >
                      {pkg.tag && (
                        <span className="absolute -top-2 -right-2 bg-pink-500 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-sm">
                          {pkg.tag}
                        </span>
                      )}
                      <div className="flex justify-between items-start mb-2">
                        <div className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded text-xs font-bold">{pkg.value / 100}x</div>
                        <Icon name="arrow-right" size={16} className="text-slate-300 group-hover:text-indigo-500 transition-colors" />
                      </div>
                      <div className="font-bold text-slate-800 text-lg mb-1">{pkg.tokens} Token</div>
                      <div className="text-sm text-slate-500 font-medium">{pkg.price}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : success ? (
              <div className="text-center py-10 animate-in zoom-in">
                <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Icon name="check" size={40} />
                </div>
                <h3 className="text-2xl font-bold text-slate-800 mb-2">Thanh toán thành công!</h3>
                <p className="text-slate-500">
                  Đã cộng <strong>{selectedPkg.tokens} Token</strong> vào tài khoản.
                </p>
              </div>
            ) : (
              <div className="animate-in fade-in">
                <button
                  onClick={() => setSelectedPkg(null)}
                  className="text-sm text-slate-500 hover:text-indigo-600 flex items-center gap-1 mb-6"
                >
                  <Icon name="arrow-left" size={16} /> Chọn gói khác
                </button>

                <div className="flex justify-between items-end mb-6 pb-6 border-b border-slate-100">
                  <div>
                    <p className="text-sm text-slate-500">Gói đang chọn</p>
                    <h3 className="text-xl font-bold text-indigo-700">{selectedPkg.tokens} Token</h3>
                  </div>
                  <div className="text-xl font-bold text-slate-800">{selectedPkg.price}</div>
                </div>

                <h4 className="font-bold text-slate-800 mb-3 text-sm">Phương thức thanh toán</h4>
                <div className="grid grid-cols-3 gap-3 mb-6">
                  {['card', 'bank', 'wallet'].map((m) => (
                    <button
                      key={m}
                      onClick={() => setMethod(m)}
                      type="button"
                      className={`p-3 rounded-lg border text-sm font-medium flex flex-col items-center gap-2 transition-all ${
                        method === m ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Icon name={m === 'card' ? 'credit-card' : m === 'bank' ? 'landmark' : 'smartphone'} size={20} />
                      {m === 'card' ? 'Thẻ QT' : m === 'bank' ? 'Chuyển khoản' : 'Ví điện tử'}
                    </button>
                  ))}
                </div>

                <form onSubmit={handlePay}>
                  <div className="space-y-4 mb-6">
                    {method === 'card' && (
                      <>
                        <div>
                          <label className="text-xs font-bold text-slate-500 mb-1 block">Số thẻ</label>
                          <input
                            type="text"
                            placeholder="0000 0000 0000 0000"
                            className="w-full p-3 border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-500"
                            defaultValue="4242 4242 4242 4242"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs font-bold text-slate-500 mb-1 block">Ngày hết hạn</label>
                            <input
                              type="text"
                              placeholder="MM/YY"
                              className="w-full p-3 border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-500"
                              defaultValue="12/25"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-bold text-slate-500 mb-1 block">CVC</label>
                            <input
                              type="text"
                              placeholder="123"
                              className="w-full p-3 border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-500"
                              defaultValue="123"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-500 mb-1 block">Tên chủ thẻ</label>
                          <input
                            type="text"
                            placeholder="Tên in trên thẻ"
                            className="w-full p-3 border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-500"
                            defaultValue={user.name.toUpperCase()}
                          />
                        </div>
                      </>
                    )}
                    {method === 'bank' && (
                      <div className="bg-slate-50 p-6 rounded-lg text-center border border-slate-200">
                        <div className="w-32 h-32 bg-white border border-slate-200 mx-auto mb-3 flex items-center justify-center text-slate-300 rounded-lg">
                          <Icon name="qr-code" size={64} />
                        </div>
                        <p className="text-xs text-slate-500 font-medium">Quét mã QR để thanh toán (Mock)</p>
                      </div>
                    )}
                    {method === 'wallet' && (
                      <div className="bg-slate-50 p-6 rounded-lg text-center border border-slate-200">
                        <div className="flex justify-center gap-4 mb-4">
                          <div className="w-12 h-12 bg-pink-100 rounded-lg flex items-center justify-center text-pink-600 font-bold text-xs">Momo</div>
                          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 font-bold text-xs">ZaloPay</div>
                        </div>
                        <p className="text-sm font-bold text-slate-700">Liên kết ví điện tử</p>
                        <p className="text-xs text-slate-500 mt-1">Hệ thống sẽ chuyển hướng sang ứng dụng ví để xác nhận.</p>
                      </div>
                    )}
                  </div>

                  <button
                    disabled={processing}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    {processing ? <Icon name="loader-2" className="animate-spin" /> : `Thanh toán ${selectedPkg.price}`}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WalletPage;
