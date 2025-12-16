import { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  CreditCard,
  ExternalLink,
  Copy,
  Plus,
  Lock,
  History,
  CheckCircle2,
  Shield,
  Building2,
  Loader2,
  MoreHorizontal,
  Download,
  FileText,
  ChevronRight,
} from 'lucide-react';
import { generateHash } from '../utils/random';
import Icon from './Icon';

const WalletPage = ({ user, onAddCredits, onWalletUpdate }) => {
  const isOrg = user?.role === 'organization';
  const orgStatus = user?.orgStatus || 'CREATED';
  const [walletStatus, setWalletStatus] = useState(user?.walletStatus || 'NONE');
  const [walletAddress, setWalletAddress] = useState(user?.walletAddress || '');
  const [addSuccess, setAddSuccess] = useState(false);
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);

  const recentTx = useMemo(
    () => [
      { title: 'Phát hành Batch #2024-A', sub: 'Cấp bằng tốt nghiệp ĐH Khoa học...', type: 'issue', time: '10:30 AM, Hôm nay', hash: '0x82...12b', amount: -50, status: 'success' },
      { title: 'Ghi nhận truy cập', sub: 'Yêu cầu từ: Công ty FPT Software', type: 'access', time: '09:15 AM, Hôm nay', hash: '0x1a...9c4', amount: -2, status: 'success' },
      { title: 'Mua gói Service Token', sub: 'Nạp qua cổng thanh toán VNPay', type: 'deposit', time: '08:00 AM, Hôm qua', hash: '0x7f...3e1', amount: 1000, status: 'success' },
      { title: 'Phát hành chứng chỉ lẻ', sub: 'Chứng chỉ Tiếng Anh B1', type: 'issue', time: '14:20 PM, 15/10', hash: '0x99...a12', amount: -5, status: 'failed' },
    ],
    []
  );

  useEffect(() => {
    setWalletStatus(user?.walletStatus || 'NONE');
    setWalletAddress(user?.walletAddress || '');
  }, [user?.walletStatus, user?.walletAddress]);

  const handleCreateWallet = () => {
    setWalletStatus('CREATING');
    const addr = `0x${generateHash().slice(0, 40)}`;
    setTimeout(() => {
      setWalletStatus('ACTIVE');
      setWalletAddress(addr);
      onWalletUpdate?.({ walletStatus: 'ACTIVE', walletAddress: addr, wallet: addr });
    }, 1400);
  };

  const handleQuickTopUp = () => {
    onAddCredits?.(500);
    setAddSuccess(true);
    setTimeout(() => setAddSuccess(false), 1800);
  };

  const handlePay = () => {
    if (!selectedPkg) return;
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setSuccess(true);
      onAddCredits?.(selectedPkg.value);
      setTimeout(() => {
        setSuccess(false);
        setSelectedPkg(null);
      }, 1400);
    }, 900);
  };

  if (!isOrg) {
    return (
      <div className="max-w-5xl mx-auto p-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Ví & Token</h2>
            <p className="text-sm text-slate-500">Token dùng để mở quyền truy cập tài liệu đã xác thực.</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Số token hiện có</p>
            <p className="text-4xl font-bold text-slate-900 mt-1">{user.credits.toLocaleString()}</p>
            <p className="text-xs text-slate-500 mt-2">Token bị trừ khi bạn mở tài liệu hoặc tầng nội dung.</p>
          </div>
          <div className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-600 max-w-xs">
            <p className="font-semibold text-slate-800 mb-1">Ví dịch vụ TrustChain</p>
            <p className="text-xs text-slate-500">Không cần địa chỉ ví, gas hay mạng. Token chỉ dùng trong hệ thống.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <UsageCard label="Token đã dùng 30 ngày" value="180" desc="Tính trên các lượt mở tài liệu" />
          <UsageCard label="Token còn lại" value={user.credits.toLocaleString()} desc="Sẵn sàng mở thêm tài liệu" />
          <UsageCard label="Tài liệu đã mở" value="5 tài liệu" desc="8 tầng nội dung đã xem" />
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-900">Lịch sử giao dịch</p>
              <p className="text-xs text-slate-500">Mua token và mở quyền truy cập</p>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <button className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 bg-slate-50">7 ngày</button>
              <button className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600">30 ngày</button>
              <button className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600">Tất cả</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3">Ngày</th>
                  <th className="px-5 py-3">Loại</th>
                  <th className="px-5 py-3">Tài liệu</th>
                  <th className="px-5 py-3 text-right">Token</th>
                  <th className="px-5 py-3 text-center">Trạng thái</th>
                  <th className="px-5 py-3 text-center">&nbsp;</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { date: 'Hôm nay', type: 'Mua token', doc: '-', amount: '+500', status: 'Thành công' },
                  { date: 'Hôm nay', type: 'Mở quyền truy cập', doc: 'Hợp đồng NDA.pdf', amount: '-5', status: 'Thành công' },
                  { date: 'Hôm qua', type: 'Mở quyền truy cập', doc: 'Báo cáo Kiểm toán Q3.pdf', amount: '-8', status: 'Thành công' },
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-slate-700">{row.date}</td>
                    <td className="px-5 py-3 text-slate-700">{row.type}</td>
                    <td className="px-5 py-3 text-slate-600">{row.doc}</td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-900">{row.amount}</td>
                    <td className="px-5 py-3 text-center">
                      <span className="inline-flex px-2 py-1 text-[11px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">{row.status}</span>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <button className="text-xs font-semibold text-indigo-600">Xem chi tiết</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-900">Mua token</p>
              <p className="text-xs text-slate-500">Chọn gói phù hợp để mở tài liệu.</p>
            </div>
            <p className="text-[11px] text-slate-500">Token chỉ dùng trong TrustChain, không phải tiền điện tử giao dịch.</p>
          </div>

          {!selectedPkg && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { id: 1, name: 'Gói nhỏ', tokens: 100, price: '100.000đ' },
                { id: 2, name: 'Gói tiêu chuẩn', tokens: 300, price: '280.000đ' },
                { id: 3, name: 'Gói nâng cao', tokens: 800, price: '700.000đ' },
              ].map((pkg) => (
                <button
                  key={pkg.id}
                  onClick={() => setSelectedPkg({ ...pkg, value: pkg.tokens })}
                  className="p-4 border border-slate-200 rounded-xl text-left hover:border-indigo-500 hover:shadow-sm transition-all"
                >
                  <p className="text-sm font-bold text-slate-900">{pkg.name}</p>
                  <p className="text-lg font-bold text-indigo-700 mt-1">{pkg.tokens} Token</p>
                  <p className="text-sm text-slate-500">{pkg.price}</p>
                </button>
              ))}
            </div>
          )}

          {selectedPkg && !success && (
            <div className="border border-slate-200 rounded-xl p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Gói đã chọn</p>
                <p className="text-lg font-bold text-slate-900">{selectedPkg.tokens} Token</p>
                <p className="text-sm text-slate-600">{selectedPkg.price}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setSelectedPkg(null)} className="px-3 py-2 text-sm border border-slate-200 rounded-lg text-slate-600">
                  Chọn lại
                </button>
                <button
                  onClick={handlePay}
                  disabled={processing}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-60"
                >
                  {processing ? 'Đang xử lý...' : 'Mua token'}
                </button>
              </div>
            </div>
          )}

          {success && (
            <div className="text-center text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              Đã cộng {selectedPkg?.tokens} Token vào tài khoản.
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
              <Wallet className="text-blue-600" size={28} />
              Ví & Dịch vụ
            </h1>
            <p className="text-sm text-slate-500 mt-1">Quản lý tài sản số & phí dịch vụ Blockchain</p>
          </div>
          {orgStatus === 'KYB_VERIFIED' ? (
            <div className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full text-xs font-bold uppercase tracking-wide">
              <CheckCircle2 size={14} /> Verified Org
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-xs font-bold uppercase tracking-wide">
              <Shield size={14} /> Chưa xác thực KYB
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {orgStatus !== 'KYB_VERIFIED' && (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl shadow-sm border border-slate-200 text-center">
            <div className="w-20 h-20 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-6">
              <Lock size={40} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-3">Tính năng bị khóa</h2>
            <p className="text-slate-500 max-w-md mx-auto mb-8 leading-relaxed">
              Ví Blockchain chỉ được cấp cho các tổ chức đã vượt qua quy trình xác thực danh tính (KYB). Vui lòng hoàn tất hồ sơ pháp lý để mở khóa.
            </p>
            <button className="bg-slate-900 text-white px-6 py-3 rounded-lg font-semibold hover:bg-slate-800 transition-colors flex items-center gap-2">
              <Shield size={18} /> Đi đến Xác thực Tổ chức
            </button>
          </div>
        )}

        {orgStatus === 'KYB_VERIFIED' && walletStatus !== 'ACTIVE' && (
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-block p-3 bg-blue-50 text-blue-600 rounded-xl mb-6">
                <Building2 size={32} />
              </div>
              <h2 className="text-3xl font-bold text-slate-900 mb-4 leading-tight">
                Thiết lập định danh số <br />
                cho Tổ chức của bạn
              </h2>
              <p className="text-slate-500 mb-8 text-lg leading-relaxed">
                Tạo ví Blockchain doanh nghiệp để bắt đầu phát hành tài liệu, quản lý quyền truy cập và thanh toán phí dịch vụ tự động.
              </p>
              <div className="space-y-4 mb-8">
                <FeatureItem icon={<CheckCircle2 />} title="Định danh On-chain" desc="Gắn liền với pháp nhân doanh nghiệp đã xác thực." />
                <FeatureItem icon={<Shield />} title="Bảo mật Enterprise" desc="Quản lý khóa tập trung, an toàn." />
                <FeatureItem icon={<History />} title="Minh bạch giao dịch" desc="Mọi thao tác đều được ghi lại trên sổ cái." />
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-100">
              <div className="text-center mb-8">
                <div className="mx-auto w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center mb-4 shadow-lg shadow-blue-200">
                  <Wallet size={32} />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Khởi tạo Ví Blockchain</h3>
                <p className="text-sm text-slate-500 mt-2">TrustChain Mainnet Node</p>
              </div>

              {walletStatus === 'CREATING' ? (
                <div className="py-8 flex flex-col items-center">
                  <Loader2 size={48} className="text-blue-600 animate-spin mb-4" />
                  <p className="text-slate-600 font-medium">Đang khởi tạo Smart Wallet...</p>
                  <p className="text-xs text-slate-400 mt-2">Vui lòng không tắt trình duyệt</p>
                </div>
              ) : (
                <>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-6 text-sm text-slate-600">
                    <ul className="space-y-2">
                      <li className="flex gap-2">
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full mt-2"></span> Không phí khởi tạo
                      </li>
                      <li className="flex gap-2">
                        <span className="w-1.5 h-1.5 bg-slate-400 rounded-full mt-2"></span> Tặng ngay <strong>50 Service Token</strong> trải nghiệm
                      </li>
                    </ul>
                  </div>
                  <button
                    onClick={handleCreateWallet}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-100 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus size={20} /> Kết nối ví on-chain
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {orgStatus === 'KYB_VERIFIED' && walletStatus === 'ACTIVE' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-slate-900 text-white rounded-2xl p-8 shadow-2xl relative overflow-hidden group">
                <div className="absolute right-0 top-0 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-blue-600/30 transition-all duration-700"></div>
                <div className="relative z-10 flex flex-col h-full justify-between">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm">
                        <Wallet size={24} className="text-blue-400" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg">Ví Doanh nghiệp</h3>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> Active • Mainnet
                        </div>
                      </div>
                    </div>
                    <button className="p-2 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white" aria-label="more">
                      <MoreHorizontal size={20} />
                    </button>
                  </div>

                  <div className="my-8">
                    <label className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2 block">Địa chỉ ví (Public Address)</label>
                    <div className="flex items-center gap-3 bg-white/5 p-3 rounded-xl border border-white/10 backdrop-blur-md group-hover:border-white/20 transition-colors">
                      <code className="flex-1 font-mono text-blue-100 truncate">{walletAddress}</code>
                      <button className="text-slate-400 hover:text-white transition-colors" title="Sao chép">
                        <Copy size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400 bg-black/20 w-fit px-3 py-1.5 rounded-full border border-white/5">
                    <Shield size={12} className="text-blue-400" /> Custodial Wallet (Managed by TrustChain)
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="text-slate-500 text-sm font-medium mb-3 flex items-center gap-2">
                    <CreditCard size={18} className="text-blue-600" /> Số dư Service Token
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-slate-900 tracking-tight">{user?.credits?.toLocaleString() || 0}</span>
                    <span className="text-sm font-semibold text-slate-400">TKN</span>
                  </div>
                  <div className={`mt-4 text-xs ${addSuccess ? 'text-green-600 bg-green-50' : 'text-slate-500 bg-slate-50'} px-2 py-1 rounded inline-block font-medium`}>
                    {addSuccess ? '+500 TKN vừa nạp' : '+1,000 TKN tháng này'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-8">
                  <button
                    onClick={handleQuickTopUp}
                    className="flex flex-col items-center justify-center p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100"
                  >
                    <Plus size={20} className="mb-1" />
                    <span className="text-xs font-bold">Nạp Token</span>
                  </button>
                  <button className="flex flex-col items-center justify-center p-3 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors">
                    <History size={20} className="mb-1" />
                    <span className="text-xs font-medium">Lịch sử</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-lg text-slate-800">Lịch sử giao dịch</h3>
                <div className="flex gap-2">
                  <button className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-50 rounded-lg hover:bg-slate-100 border border-slate-200 flex items-center gap-2">
                    <Download size={16} /> Xuất báo cáo
                  </button>
                  <button className="px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg flex items-center gap-1 transition-colors">
                    Xem tất cả <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                    <tr>
                      <th className="px-8 py-4">Giao dịch</th>
                      <th className="px-8 py-4">Thời gian</th>
                      <th className="px-8 py-4">Hash (TxID)</th>
                      <th className="px-8 py-4 text-right">Giá trị (TKN)</th>
                      <th className="px-8 py-4 text-center">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentTx.map((tx, idx) => (
                      <TransactionRow key={idx} {...tx} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <PricingCard title="Phí phát hành" price="50 TKN" unit="/ tài liệu" desc="Bao gồm phí lưu trữ vĩnh viễn và phí gas." />
              <PricingCard title="Phí xác thực" price="Miễn phí" unit="/ lượt" desc="Người dùng tra cứu tài liệu miễn phí." />
              <PricingCard title="Phí truy xuất" price="2 TKN" unit="/ lượt" desc="Áp dụng cho bên thứ 3 yêu cầu truy cập hồ sơ kín." />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const UsageCard = ({ label, value, desc }) => (
  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
    <p className="text-xs text-slate-500 font-semibold">{label}</p>
    <p className="text-xl font-bold text-slate-900 mt-1">{value}</p>
    <p className="text-xs text-slate-500 mt-1">{desc}</p>
  </div>
);

const FeatureItem = ({ icon, title, desc }) => (
  <div className="flex gap-4 items-start">
    <div className="p-2 bg-white text-slate-600 rounded-lg shadow-sm border border-slate-200 shrink-0">{icon}</div>
    <div>
      <h4 className="font-semibold text-slate-800">{title}</h4>
      <p className="text-sm text-slate-500 mt-1">{desc}</p>
    </div>
  </div>
);

const TransactionRow = ({ title, sub, type, time, hash, amount, status }) => {
  const isDeposit = amount > 0;
  const isFailed = status === 'failed';

  return (
    <tr className="hover:bg-slate-50 transition-colors group cursor-default">
      <td className="px-8 py-4">
        <div className="flex items-center gap-3">
          <div
            className={`p-2 rounded-lg ${isDeposit ? 'bg-green-100 text-green-600' : type === 'issue' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'}`}
          >
            {isDeposit ? <Plus size={18} /> : type === 'issue' ? <FileText size={18} /> : <ExternalLink size={18} />}
          </div>
          <div>
            <div className="font-semibold text-slate-900">{title}</div>
            <div className="text-xs text-slate-500">{sub}</div>
          </div>
        </div>
      </td>
      <td className="px-8 py-4 text-slate-500">{time}</td>
      <td className="px-8 py-4">
        <div className="flex items-center gap-2 text-slate-500 bg-slate-100 w-fit px-2 py-1 rounded text-xs font-mono group-hover:bg-white group-hover:border group-hover:border-slate-300 transition-all">
          {hash} <ExternalLink size={10} className="opacity-50" />
        </div>
      </td>
      <td className={`px-8 py-4 text-right font-bold ${isFailed ? 'text-slate-400 line-through' : isDeposit ? 'text-green-600' : 'text-slate-900'}`}>
        {amount > 0 ? '+' : ''}
        {amount}
      </td>
      <td className="px-8 py-4 text-center">
        {isFailed ? (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-100">Failed</span>
        ) : (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-100">Success</span>
        )}
      </td>
    </tr>
  );
};

const PricingCard = ({ title, price, unit, desc }) => (
  <div className="bg-slate-50 rounded-xl p-6 border border-slate-200">
    <h4 className="text-slate-500 font-medium text-sm mb-2">{title}</h4>
    <div className="flex items-baseline gap-1 mb-2">
      <span className="text-2xl font-bold text-slate-900">{price}</span>
      <span className="text-sm text-slate-500">{unit}</span>
    </div>
    <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
  </div>
);

export default WalletPage;
