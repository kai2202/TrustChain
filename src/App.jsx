import { useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar';
import AuthModal from './components/AuthModal';
import HomePage from './components/HomePage';
import PublishFlow from './components/PublishFlow';
import Explorer from './components/Explorer';
import WalletPage from './components/WalletPage';
import Analytics from './components/Analytics';
import HeaderDropdown from './components/HeaderDropdown';
import AuditLogs from './components/AuditLogs';
import DefensePanel from './components/DefensePanel';
import { INITIAL_FILES, SESSION_KEY } from './constants';
import { generateHash } from './utils/random';
import OrgVerify from './components/OrgVerify';

const App = () => {
  const [user, setUser] = useState(null);
  const [currentTab, setTab] = useState('home');
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [restrictedMessage, setRestrictedMessage] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [purchases, setPurchases] = useState([]);
  const [txHistory, setTxHistory] = useState([]);
  const [explorerSelection, setExplorerSelection] = useState(null);
  const [txDetail, setTxDetail] = useState(null);
  const toastTimerRef = useRef(null);
  const [files, setFiles] = useState(() =>
    INITIAL_FILES.map((file, idx) => ({
      currentHash: file.currentHash || file.originalHash || generateHash(),
      timestamp: file.timestamp || new Date(Date.now() - idx * 3600_000).toISOString(),
      owner: file.owner || file.minterInfo?.organization || file.issuer || 'TrustChain Org',
      version: file.version || 1,
      auditLog: file.auditLog || [],
      purchasedBy: file.purchasedBy || [],
      ...file,
    }))
  );

  useEffect(() => {
    const saved = localStorage.getItem(SESSION_KEY);
    if (saved) setUser(JSON.parse(saved));
  }, []);

  useEffect(() => {
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else localStorage.removeItem(SESSION_KEY);
  }, [user]);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    if (user?.role !== 'organization') return undefined;
    if (user?.orgStatus !== 'KYB_PENDING') return undefined;
    const timer = setTimeout(() => {
      setUser((prev) => (prev ? { ...prev, orgStatus: 'KYB_VERIFIED' } : prev));
    }, 3000);
    return () => clearTimeout(timer);
  }, [user?.orgStatus, user?.role]);

  const isOrg = user?.role === 'organization';

  const orgStatus = isOrg ? user?.orgStatus || 'CREATED' : null;
  const walletStatus = isOrg ? user?.walletStatus || 'NONE' : null;
  const hasBalance = (user?.credits || 0) > 0;

  const restrictedTabs = ['publish', 'analytics', 'audit', 'defense', 'biz-verify'];

  const handleNavigate = (nextTab) => {
    if (!user) {
      if (['publish', 'analytics', 'audit', 'defense', 'biz-verify'].includes(nextTab)) {
        setRestrictedMessage('This feature is available for verified organizations only.');
        setAuthModalOpen(true);
        setTab('home');
        return;
      }
      setRestrictedMessage('');
      setTab(nextTab);
      return;
    }

    if (!isOrg && restrictedTabs.includes(nextTab)) {
      setRestrictedMessage('This feature is available for verified organizations only.');
      setTab('home');
      return;
    }

    if (isOrg) {
      if (nextTab === 'wallet' && orgStatus !== 'KYB_VERIFIED') {
        setRestrictedMessage('Hoàn tất xác thực tổ chức để mở Ví & Dịch vụ.');
        setTab('biz-verify');
        return;
      }

      if (['publish', 'defense'].includes(nextTab)) {
        const canPublish = orgStatus === 'KYB_VERIFIED' && walletStatus === 'ACTIVE' && hasBalance;
        if (!canPublish) {
          setRestrictedMessage('Cần KYB verified, ví active và số dư > 0 để phát hành.');
          setTab(nextTab === 'defense' ? 'audit' : 'biz-verify');
          return;
        }
      }

      if (['analytics', 'audit'].includes(nextTab)) {
        if (orgStatus !== 'KYB_VERIFIED') {
          setRestrictedMessage('Cần hoàn tất KYB để xem báo cáo.');
          setTab('biz-verify');
          return;
        }
      }
    }

    setRestrictedMessage('');
    setTab(nextTab);
  };

  const handleLogout = () => {
    setUser(null);
    setTab('home');
    setPurchases([]);
    setTxHistory([]);
    setExplorerSelection(null);
    setTxDetail(null);
  };

  const handleResolveDispute = (fileId, note = '') => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === fileId
          ? {
              ...f,
              status: f.status === 'FLAGGED' ? 'ACTIVE' : f.status,
              auditLog: [
                ...(f.auditLog || []),
                { type: 'DISPUTE_RESOLVED', timestamp: new Date().toISOString(), note, actor: user?.name || 'Auditor' },
              ],
            }
          : f
      )
    );
  };

  const handleAddCredits = (amount) => {
    setUser((prev) => (prev ? { ...prev, credits: (prev.credits || 0) + amount } : prev));
  };

  const showToast = (message) => {
    if (!message) return;
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
      toastTimerRef.current = null;
    }, 3200);
  };

  const handleWalletUpdate = (updates = {}) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
  };

  const handleKybSubmit = () => {
    setUser((prev) => (prev ? { ...prev, orgStatus: 'KYB_PENDING' } : prev));
  };

  const handleSpendCredits = (amount) => {
    setUser((prev) => {
      if (!prev) return prev;
      const current = prev.credits || 0;
      if (amount > current) {
        showToast('Không đủ token. Vui lòng nạp thêm để mở nội dung.');
        return prev;
      }
      const next = Math.max(0, current - amount);
      return { ...prev, credits: next };
    });
  };

  const handleRecordPurchase = (file, tier, txHash, block) => {
    if (!file || !tier) return;
    if (user?.credits !== undefined && tier.price > (user?.credits || 0)) {
      showToast('Không đủ token để mở nội dung này. Vui lòng nạp thêm.');
      return;
    }
    const timestamp = new Date().toISOString();
    const purchaseKey = `${file.id}-${tier.id}`;
    setPurchases((prev) => {
      const exists = prev.some((p) => `${p.fileId}-${p.tierId}` === purchaseKey);
      if (exists) return prev;
      return [...prev, { fileId: file.id, fileName: file.name, tierId: tier.id, tierName: tier.name, price: tier.price, txHash, block, timestamp }];
    });
    setTxHistory((prev) => [
      {
        id: `TX-${Date.now()}`,
        fileId: file.id,
        fileName: file.name,
        tierId: tier.id,
        tierName: tier.name,
        amount: tier.price,
        txHash,
        block,
        timestamp,
        type: 'UNLOCK',
        status: 'Success',
      },
      ...prev,
    ]);
  };

  const handleOpenExplorer = (fileId) => {
    setExplorerSelection({ fileId });
    handleNavigate('explorer');
  };

  const handleDefenseSubmit = (fileId, note = '') => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === fileId
          ? {
              ...f,
              auditLog: [...(f.auditLog || []), { type: 'DEFENSE_SUBMITTED', timestamp: new Date().toISOString(), note, actor: user?.name || 'Auditor' }],
            }
          : f
      )
    );
  };

  const RestrictedNotice = ({ message }) => (
    <div className="p-6 text-center text-sm text-slate-600">
      <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-semibold">
        <span>Enterprise only</span>
        <span className="text-slate-500">{message || 'This feature is available for verified organizations only.'}</span>
      </div>
    </div>
  );

  const UserLibrary = () => (
    <div className="p-8 max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-slate-800 mb-3">Tài liệu đã mua</h2>
      <p className="text-sm text-slate-500 mb-4">Đồng bộ với giao dịch mở khóa và Explorer.</p>
      {purchases.length === 0 ? (
        <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-slate-500 text-sm">Chưa có tài liệu nào được mua trong phiên demo.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {purchases.map((p) => {
            const fileMeta = files.find((f) => f.id === p.fileId);
            const status = fileMeta?.status || 'ACTIVE';
            const statusLabel = status === 'REVOKED' ? 'Thu hồi' : status === 'FLAGGED' ? 'Đang rà soát' : 'Hoạt động';
            const statusTone =
              status === 'REVOKED'
                ? 'bg-red-50 text-red-700 border-red-200'
                : status === 'FLAGGED'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200';
            return (
              <div key={`${p.fileId}-${p.tierId}`} className="border border-slate-200 rounded-lg p-4 bg-white shadow-sm space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{p.fileName}</p>
                    <p className="text-xs text-slate-500">Tầng đã mua: {p.tierName}</p>
                  </div>
                  <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${statusTone}`}>{statusLabel}</span>
                </div>
                <p className="text-xs text-slate-500">Giá: {p.price} Token</p>
                <p className="text-[11px] text-slate-500">Tx: {p.txHash || '—'} • Block: {p.block || 'N/A'}</p>
                <p className="text-[11px] text-slate-400">{new Date(p.timestamp).toLocaleString('vi-VN')}</p>
                {status === 'REVOKED' && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                    Tài liệu này đã bị thu hồi. Vui lòng kiểm tra trạng thái xác thực.
                  </div>
                )}
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    className="px-3 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                    onClick={() => handleOpenExplorer(p.fileId)}
                  >
                    Xem nội dung
                  </button>
                  <button
                    type="button"
                    className="px-3 py-2 text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                    onClick={() => setTab('transactions')}
                  >
                    Xem giao dịch
                  </button>
                  {status === 'REVOKED' && (
                    <button
                      type="button"
                      className="px-3 py-2 text-sm font-semibold text-red-700 bg-red-50 border border-red-100 rounded-lg hover:bg-red-100"
                      onClick={() => handleOpenExplorer(p.fileId)}
                    >
                      Xem lý do trên Cổng tra cứu
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const UserTransactions = () => (
    <div className="p-8 max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-slate-800 mb-3">Lịch sử giao dịch</h2>
      <p className="text-sm text-slate-500 mb-4">Được ghi lại khi mở khóa từ Explorer hoặc nạp token.</p>
      {txHistory.length === 0 ? (
        <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-slate-500 text-sm">Chưa có giao dịch nào. Thử mua token để bắt đầu.</div>
      ) : (
        <div className="space-y-2">
          {txHistory.map((tx) => (
            <div key={tx.id} className="border border-slate-200 rounded-lg p-4 bg-white shadow-sm flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">{tx.type === 'UNLOCK' ? 'Mở tầng truy cập' : 'Giao dịch'}</p>
                <p className="text-xs text-slate-500">{tx.fileName} • {tx.tierName}</p>
                <p className="text-[11px] text-slate-500">Tx: {tx.txHash || '—'} • Block: {tx.block || 'N/A'}</p>
                <p className="text-[11px] text-slate-400">{new Date(tx.timestamp).toLocaleString('vi-VN')}</p>
              </div>
              <div className="text-right space-y-1">
                <p className="text-sm font-bold text-indigo-600">-{tx.amount} Token</p>
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">{tx.status || 'Success'}</span>
                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                    onClick={() => handleOpenExplorer(tx.fileId)}
                  >
                    Xem trên Cổng tra cứu
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-slate-600 hover:text-slate-800"
                    onClick={() => handleOpenExplorer(tx.fileId)}
                  >
                    Xem nội dung
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-slate-700 hover:text-slate-900"
                    onClick={() => setTxDetail(tx)}
                  >
                    Xem chi tiết
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const UserSettings = () => (
    <div className="p-8 max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-slate-800 mb-3">Cài đặt tài khoản</h2>
      <p className="text-sm text-slate-500 mb-4">Thông tin cá nhân và bảo mật dành cho Người dùng.</p>
      <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-slate-500 text-sm">Tính năng đang được tối giản cho bản demo.</div>
    </div>
  );

  const TxDetailModal = ({ tx }) => {
    if (!tx) return null;
    return (
      <div className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 relative">
          <button className="absolute top-4 right-4 text-slate-400 hover:text-slate-600" onClick={() => setTxDetail(null)}>×</button>
          <h3 className="text-lg font-bold text-slate-800 mb-1">Chi tiết giao dịch</h3>
          <p className="text-xs text-slate-500 mb-4">Ghi nhận vĩnh viễn trên hệ thống xác thực minh bạch.</p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Loại</span><span className="font-semibold">{tx.type === 'UNLOCK' ? 'Mở tầng truy cập' : 'Giao dịch'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Tài liệu</span><span className="font-semibold">{tx.fileName}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Tầng</span><span className="font-semibold">{tx.tierName}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Số token</span><span className="font-semibold text-indigo-600">-{tx.amount}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Trạng thái</span><span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">{tx.status || 'Success'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Tx nội bộ</span><span className="font-mono text-xs text-slate-700">{tx.id}</span></div>
            <div>
              <p className="text-[11px] uppercase text-slate-400 font-bold">Hash Blockchain</p>
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <span className="font-mono text-xs text-slate-700 truncate">{tx.txHash || 'Đang cập nhật'}</span>
                <button className="text-[11px] font-semibold text-indigo-600" onClick={() => navigator.clipboard?.writeText(tx.txHash || '')}>Sao chép</button>
              </div>
            </div>
            <div className="flex justify-between text-xs text-slate-500"><span>Block</span><span>{tx.block || 'N/A'}</span></div>
            <div className="flex justify-between text-xs text-slate-500"><span>Thời gian</span><span>{new Date(tx.timestamp).toLocaleString('vi-VN')}</span></div>
            <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-2">
              Phí blockchain đã được hệ thống xử lý. Người dùng không cần ví hay gas.
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 justify-end">
            <button
              type="button"
              className="px-3 py-2 text-xs font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg"
              onClick={() => handleOpenExplorer(tx.fileId)}
            >
              Xem trên Cổng tra cứu
            </button>
            <button
              type="button"
              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg"
              onClick={() => setTxDetail(null)}
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen text-slate-800">
      <Sidebar user={user} currentTab={currentTab} setTab={handleNavigate} onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="flex-1 ml-64 bg-slate-50/50 flex flex-col min-h-screen transition-all">
        <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
          <header className="h-16 flex items-center justify-between px-8 max-w-7xl mx-auto w-full">
            <div className="font-bold text-slate-700 capitalize text-lg">{currentTab}</div>
            {user ? (
              <HeaderDropdown user={user} onLogout={handleLogout} onNavigate={handleNavigate} />
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-md hover:bg-indigo-700"
              >
                Đăng nhập
              </button>
            )}
          </header>
        </div>

        <div className="flex-1 relative overflow-y-auto">
          {restrictedMessage && <RestrictedNotice message={restrictedMessage} />}

          {currentTab === 'home' && <HomePage user={user} onOpenAuth={() => setAuthModalOpen(true)} setTab={handleNavigate} />}

          {currentTab === 'library' && user && user.role === 'user' && <UserLibrary />}
          {currentTab === 'transactions' && user && user.role === 'user' && <UserTransactions />}
          {currentTab === 'settings' && user && user.role === 'user' && <UserSettings />}

          {currentTab === 'publish' && isOrg && <PublishFlow user={user} files={files} setFiles={setFiles} onSpendCredits={handleSpendCredits} />}
          {currentTab === 'analytics' && isOrg && <Analytics user={user} files={files} />}
          {currentTab === 'explorer' && (
            <Explorer
              user={user}
              files={files}
              onSpendCredits={handleSpendCredits}
              purchases={purchases}
              onRecordPurchase={handleRecordPurchase}
              onShowToast={showToast}
              selection={explorerSelection}
              onClearSelection={() => setExplorerSelection(null)}
              onNavigate={handleNavigate}
            />
          )}
          {currentTab === 'wallet' && <WalletPage user={user} onAddCredits={handleAddCredits} onWalletUpdate={handleWalletUpdate} />}
          {currentTab === 'audit' && isOrg && <AuditLogs files={files} />}
          {currentTab === 'defense' && isOrg && (
            <DefensePanel
              viewerRole="auditor"
              files={files}
              onResolveDispute={handleResolveDispute}
              onDefenseSubmit={handleDefenseSubmit}
            />
          )}
          {currentTab === 'biz-verify' && isOrg && <OrgVerify user={user} onSubmitKyb={handleKybSubmit} />}

          {!isOrg && ['publish', 'analytics', 'audit', 'defense', 'biz-verify'].includes(currentTab) && (
            <RestrictedNotice message="This feature is available for verified organizations only." />
          )}
        </div>
      </main>

      {toastMessage && (
        <div className="fixed top-20 right-5 z-[9999] pointer-events-none animate-in slide-in-from-right duration-200">
          <div className="pointer-events-auto bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-2xl shadow-amber-100/60 rounded-xl px-4 py-3 text-sm text-slate-800 flex items-center gap-2 min-w-[260px]">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-[0_0_0_4px_rgba(251,191,36,0.25)]"></span>
            <span className="font-semibold text-slate-900">Thông báo</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-700 leading-tight">{toastMessage}</span>
          </div>
        </div>
      )}

      {txDetail && <TxDetailModal tx={txDetail} />}

      <AuthModal isOpen={isAuthModalOpen} onClose={() => setAuthModalOpen(false)} onLoginSuccess={setUser} />
    </div>
  );
};

export default App;
