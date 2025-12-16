import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon';

const statusColor = (status) => {
  if (status === 'ACTIVE') return 'bg-green-100 text-green-700';
  if (status === 'FLAGGED') return 'bg-orange-100 text-orange-700';
  if (status === 'REVOKED') return 'bg-red-100 text-red-700';
  if (status === 'SUPERSEDED') return 'bg-yellow-100 text-yellow-700';
  return 'bg-slate-100 text-slate-600';
};

const Explorer = ({ user, files, onSpendCredits, purchases = [], onRecordPurchase, onShowToast, selection, onClearSelection, onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null); // null | 'NOT_FOUND' | file
  const [selectedFile, setSelectedFile] = useState(null);
  const [unlockedTiers, setUnlockedTiers] = useState([]);
  const [unlockLog, setUnlockLog] = useState([]);
  const [showUnlockedContent, setShowUnlockedContent] = useState(false);
  const [processingTier, setProcessingTier] = useState(null);
  const [txStatus, setTxStatus] = useState({ state: 'idle', tierName: '' });
  const [paymentModal, setPaymentModal] = useState({ open: false, step: 'confirm', tier: null, txHash: '', block: '' });
  const [paymentError, setPaymentError] = useState('');
  const [unlockedModalOpen, setUnlockedModalOpen] = useState(false);
  const [explorerModalOpen, setExplorerModalOpen] = useState(false);
  const currentBalance = user?.credits || 0;

  const recentFiles = useMemo(
    () => files.slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)),
    [files]
  );

  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setTimeout(() => {
      const query = searchQuery.trim().toLowerCase();
      const found = files.find((f) => {
        const matchesId = f.id?.toString() === query;
        const matchesName = f.name?.toLowerCase().includes(query);
        const matchesHash = [f.originalHash, f.currentHash, f.previewHash].some((h) => h && h.toLowerCase().includes(query));
        return matchesId || matchesName || matchesHash;
      });
      setSearchResult(found || 'NOT_FOUND');
      if (found) {
        setSelectedFile(found);
        bootFreeTiers(found);
      }
      setIsSearching(false);
    }, 500);
  };

  const detailFile = selectedFile;

  useEffect(() => {
    if (detailFile) {
      bootFreeTiers(detailFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchases, detailFile]);

  useEffect(() => {
    if (selection?.fileId) {
      const found = files.find((f) => f.id === selection.fileId);
      if (found) {
        setSelectedFile(found);
        setSearchResult(found);
        bootFreeTiers(found);
      }
      if (onClearSelection) onClearSelection();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection?.fileId]);

  const recordUnlock = (file, tier, method = 'manual') => {
    setUnlockLog((prev) => {
      const exists = prev.some((entry) => entry.fileId === file.id && entry.tierId === tier.id);
      if (exists) return prev;
      const entry = {
        fileId: file.id,
        fileName: file.name,
        tierId: tier.id,
        tierName: tier.name,
        price: tier.price,
        method,
        timestamp: new Date().toISOString(),
      };
      return [...prev, entry].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    });
  };

  const bootFreeTiers = (file) => {
    const freeTiers = (file.tiers || []).filter((t) => t.price === 0);
    const freeIds = freeTiers.map((t) => t.id);
    const purchasedIds = purchases.filter((p) => p.fileId === file.id).map((p) => p.tierId);
    const mergedIds = Array.from(new Set([...freeIds, ...purchasedIds]));
    setUnlockedTiers(mergedIds);
    freeTiers.forEach((tier) => recordUnlock(file, tier, 'auto'));
    purchases
      .filter((p) => p.fileId === file.id)
      .forEach((p) => recordUnlock(file, { id: p.tierId, name: p.tierName, price: p.price }, 'purchase'));
    setShowUnlockedContent(mergedIds.length > 0);
  };

  const timeline = (file) => {
    const base = [{ status: 'Issued', date: file.timestamp, icon: 'check-circle', color: 'text-green-600' }];
    const audit = (file.auditLog || []).map((log) => {
      if (log.type === 'COMPLAINT') return { status: 'Flagged', date: log.timestamp, icon: 'alert-triangle', color: 'text-orange-600' };
      if (log.type === 'DISPUTE_RESOLVED') return { status: 'Dispute Resolved', date: log.timestamp, icon: 'check-circle', color: 'text-emerald-600' };
      if (log.type === 'REVOKE') return { status: 'Revoked', date: log.timestamp, icon: 'ban', color: 'text-red-600' };
      if (log.type === 'SUPERSEDED') return { status: 'Superseded', date: log.timestamp, icon: 'refresh-cw', color: 'text-yellow-600' };
      if (log.type === 'PUBLISH') return { status: 'Published', date: log.timestamp, icon: 'upload-cloud', color: 'text-emerald-600' };
      return { status: 'Audit', date: log.timestamp, icon: 'message-square', color: 'text-blue-600' };
    });
    const endStates = [];
    if (file.status === 'REVOKED') endStates.push({ status: 'Revoked', date: file.timestamp, icon: 'ban', color: 'text-red-600' });
    if (file.status === 'SUPERSEDED') endStates.push({ status: 'Superseded', date: file.timestamp, icon: 'refresh-cw', color: 'text-yellow-600' });
    return [...base, ...audit, ...endStates].sort((a, b) => new Date(a.date) - new Date(b.date));
  };

  const showUnlockedCTA = unlockedTiers.length > 0;
  const unlockedSections = detailFile ? (detailFile.tiers || []).filter((t) => unlockedTiers.includes(t.id)) : [];
  const fileUnlockLog = useMemo(
    () => (detailFile ? unlockLog.filter((entry) => entry.fileId === detailFile.id) : []),
    [detailFile, unlockLog]
  );
  const latestUnlock = fileUnlockLog[0];
  const isLockedMainContent = !unlockedTiers.includes(2) && !unlockedTiers.includes(3);
  const explorerUser = user?.name ? `${user.name}${user.id ? ` (${user.id})` : ''}` : user?.id || 'U-19283';
  const explorerStatusMeta = useMemo(() => {
    const status = detailFile?.status || 'ACTIVE';
    if (status === 'REVOKED') {
      return {
        label: 'Revoked',
        badge: 'bg-red-100 text-red-700 border border-red-200',
        text: 'text-red-700',
        dot: 'bg-red-500',
        action: 'Access Revoked',
        actionColor: 'bg-red-100 text-red-700 border border-red-200',
        accessType: 'REVOKED',
        accessTypeColor: 'text-red-600',
      };
    }
    if (status === 'FLAGGED') {
      return {
        label: 'Flagged',
        badge: 'bg-orange-100 text-orange-700 border border-orange-200',
        text: 'text-orange-700',
        dot: 'bg-orange-500',
        action: 'Access Under Review',
        actionColor: 'bg-orange-100 text-orange-700 border border-orange-200',
        accessType: 'PENDING REVIEW',
        accessTypeColor: 'text-orange-600',
      };
    }
    if (status === 'SUPERSEDED') {
      return {
        label: 'Superseded',
        badge: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
        text: 'text-yellow-700',
        dot: 'bg-yellow-500',
        action: 'Superseded Version',
        actionColor: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
        accessType: 'SUPERSEDED',
        accessTypeColor: 'text-yellow-600',
      };
    }
    return {
      label: 'Success',
      badge: 'bg-green-100 text-green-700 border border-green-200',
      text: 'text-green-700',
      dot: 'bg-green-500',
      action: 'Access Granted',
      actionColor: 'bg-green-100 text-green-800 border border-green-200',
      accessType: 'PERMANENT',
      accessTypeColor: 'text-green-600',
    };
  }, [detailFile]);
  const explorerTx = {
    hash: paymentModal.txHash || detailFile?.currentHash || '0x28aabd5fdd0a3e8b9c0d1e2f3a4b5c6d7e8f9a0b',
    block: paymentModal.block || '#124605',
    timestamp: detailFile ? new Date(detailFile.timestamp).toLocaleString('vi-VN') : 'Đang cập nhật',
    network: 'TrustChain Testnet',
    status: explorerStatusMeta.label,
    executor: 'TrustChain Relayer (Gas Sponsored)',
    contract: detailFile?.minterInfo?.contractAddress || '0xAccessControl_v2',
    user: explorerUser,
    gasFee: '0 Token (Sponsored)',
    functionName: 'unlockTier(uint256 fileId, uint8 tierId)',
    params: {
      fileId: detailFile?.id || 'N/A',
      tierId: latestUnlock ? `${latestUnlock.tierId} (${latestUnlock.tierName})` : 'N/A',
    },
    doc: {
      name: detailFile?.name || 'Tài liệu đã chọn',
      hash: detailFile?.originalHash || detailFile?.currentHash || 'N/A',
      issuer: detailFile?.owner || 'TrustChain',
      domain: detailFile?.minterInfo?.domain || 'trustchain.io',
      wallet: detailFile?.minterInfo?.ownerWallet || '0x92f...aa12',
      version: detailFile?.version ? `v${detailFile.version}` : 'v1',
      status: detailFile?.status || 'ACTIVE',
    },
    event:
      detailFile?.status === 'REVOKED'
        ? {
            event: 'DocumentRevoked',
            data: {
              fileId: detailFile?.id || 'N/A',
              timestamp: Date.now(),
              reason: detailFile?.revokeReason || 'Revoked by issuer',
            },
          }
        : latestUnlock
        ? {
            event: 'TierUnlocked',
            data: {
              userId: explorerUser,
              fileId: detailFile?.id || 'N/A',
              tierId: latestUnlock.tierId,
              timestamp: Date.now(),
              accessType: explorerStatusMeta.accessType,
            },
          }
        : {
            event: 'DocumentQueried',
            data: {
              fileId: detailFile?.id || 'N/A',
              timestamp: Date.now(),
            },
          },
  };

  const openExplorerOverlay = () => {
    if (!detailFile) return;
    setExplorerModalOpen(true);
  };

  const handleViewFile = (file) => {
    setSelectedFile(file);
    setSearchResult(file);
    bootFreeTiers(file);
  };

  const executeUnlock = (tier) => {
    if (unlockedTiers.includes(tier.id)) return;
    if (detailFile?.status === 'REVOKED') {
      setPaymentError('Tài liệu đã bị thu hồi. Không thể mở thêm nội dung.');
      return;
    }
    if (tier.price > currentBalance) {
      setPaymentError('Không đủ token. Vui lòng nạp thêm trong Ví & Dịch vụ.');
      setPaymentModal((prev) => ({ ...prev, step: 'confirm' }));
      if (onShowToast) onShowToast('Không đủ token để mở nội dung này. Vui lòng nạp thêm.');
      return;
    }
    const baseHash = detailFile?.currentHash || detailFile?.originalHash || '0x28aabd5fdd0a3e8b9c0d1e2f3a4b5c6d7e8f9a0b';
    const computedHash = `${baseHash}${tier.id}`.slice(0, 22);
    const computedBlock = detailFile?.block || '#124605';
    setProcessingTier(tier.id);
    setTxStatus({ state: 'pending', tierName: tier.name });
    setPaymentModal((prev) => ({ ...prev, step: 'processing' }));
    if (onSpendCredits) onSpendCredits(tier.price);
    setTimeout(() => {
      setUnlockedTiers((prev) => [...prev, tier.id]);
      if (detailFile) {
        recordUnlock(detailFile, tier, 'manual');
        if (onRecordPurchase) onRecordPurchase(detailFile, tier, computedHash, computedBlock);
      }
      setShowUnlockedContent(true);
      setProcessingTier(null);
      setTxStatus({ state: 'success', tierName: tier.name });
      setPaymentModal({ open: true, step: 'success', tier, txHash: computedHash, block: computedBlock });
      setTimeout(() => setTxStatus({ state: 'idle', tierName: '' }), 1500);
    }, 1200);
  };

  const openPaymentModal = (tier) => {
    if (unlockedTiers.includes(tier.id)) return;
    setPaymentError('');
    setPaymentModal({ open: true, step: 'confirm', tier, txHash: '', block: '' });
    setTxStatus({ state: 'idle', tierName: '' });
  };

  const closePaymentModal = () => {
    setPaymentModal({ open: false, step: 'confirm', tier: null, txHash: '', block: '' });
    setPaymentError('');
    setProcessingTier(null);
    setTxStatus({ state: 'idle', tierName: '' });
  };

  const closeUnlockedModal = () => {
    setUnlockedModalOpen(false);
  };

  return (
    <div className="max-w-6xl mx-auto p-8 fade-in">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-slate-800 mb-2">Cổng Tra cứu Blockchain</h2>
        <p className="text-slate-500 max-w-xl mx-auto">Tra cứu tính hợp lệ, nguồn gốc và lịch sử bằng TxHash, ID tài liệu hoặc tên file.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[['Tổng tài liệu', '8,241', 'file-text', 'bg-blue-100 text-blue-600'], ['Đã xác thực', '7,890', 'check-circle', 'bg-green-100 text-green-600'], ['Đã thu hồi', '124', 'x-circle', 'bg-red-100 text-red-600'], ['Block Height', '#124,532', 'server', 'bg-slate-100 text-slate-600']].map(
          ([title, value, icon, cls]) => (
            <div key={title} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className={`p-3 rounded-lg ${cls}`}>
                <Icon name={icon} className="w-5 h-5" />
              </div>
              <div>
                <p className="text-slate-500 text-xs font-semibold uppercase">{title}</p>
                <p className="text-xl font-bold text-slate-800">{value}</p>
              </div>
            </div>
          )
        )}
      </div>

      <div className="max-w-2xl mx-auto mb-10">
        <div className="flex shadow-lg rounded-xl overflow-hidden border border-slate-200 focus-within:ring-2 focus-within:ring-indigo-500 transition-all">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Nhập TxHash, ID tài liệu hoặc Tên file..."
            className="flex-1 p-4 outline-none text-slate-700"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearch();
            }}
          />
          <button
            onClick={handleSearch}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 font-bold transition-colors flex items-center gap-2"
          >
            {isSearching ? <Icon name="loader" className="w-5 h-5 animate-spin" /> : <Icon name="search" className="w-5 h-5" />} Tra cứu
          </button>
        </div>
        <p className="text-center text-xs text-slate-400 mt-2">Ví dụ: hash_8x9d... hoặc ID file</p>
      </div>

      {searchResult ? (
        searchResult === 'NOT_FOUND' ? (
          <div className="text-center py-10 bg-white rounded-xl border border-slate-200">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
              <Icon name="search-x" className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-700">Không tìm thấy dữ liệu</h3>
            <p className="text-slate-500">Vui lòng kiểm tra lại mã Hash hoặc ID tài liệu.</p>
            <button onClick={() => { setSearchResult(null); setSelectedFile(null); setUnlockedTiers([]); setShowUnlockedContent(false); }} className="mt-4 text-indigo-600 hover:underline">
              Quay lại danh sách
            </button>
          </div>
        ) : detailFile ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex justify-between items-start">
              <div className="flex gap-4 items-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${detailFile.status === 'ACTIVE' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
                  <Icon name={detailFile.status === 'ACTIVE' ? 'check-circle' : 'alert-triangle'} className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">{detailFile.name}</h2>
                  <div className="flex gap-2 flex-wrap text-xs text-slate-500">
                    <span className={`px-2 py-0.5 rounded-full font-bold ${statusColor(detailFile.status)}`}>{detailFile.status}</span>
                    <span className="flex items-center gap-1">
                      <Icon name="clock" className="w-3 h-3" /> {new Date(detailFile.timestamp).toLocaleString('vi-VN')}
                    </span>
                    {purchases.some((p) => p.fileId === detailFile.id) && (
                      <span className="flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                        <Icon name="shield-check" className="w-3 h-3" /> Quyền truy cập đã được xác nhận trên Blockchain
                      </span>
                    )}
                    {detailFile.status === 'REVOKED' && (
                      <span className="flex items-center gap-1 text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full font-semibold">
                        <Icon name="alert-triangle" className="w-3 h-3" /> Tài liệu này đã bị thu hồi
                      </span>
                    )}
                  </div>
                </div>
              </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={openExplorerOverlay}
                    className="text-xs font-bold px-3 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center gap-1"
                  >
                    <Icon name="external-link" className="w-4 h-4" /> Xem trên Explorer
                  </button>
                  <button onClick={() => { setSearchResult(null); setSelectedFile(null); setUnlockedTiers([]); setShowUnlockedContent(false); }} className="text-slate-400 hover:text-slate-600">
                    <Icon name="x" className="w-5 h-5" />
                  </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-4">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                  <h3 className="text-sm font-bold text-slate-500 uppercase mb-3 flex items-center gap-2">
                    <Icon name="building-2" className="w-4 h-4" /> Chủ thể phát hành
                  </h3>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center font-bold">
                      {detailFile.owner?.substring(0, 1) || 'O'}
                    </div>
                    <div>
                      <div className="font-bold text-slate-700">{detailFile.owner}</div>
                      <div className="text-xs text-green-600 flex items-center gap-1">
                        <Icon name="badge-check" className="w-3 h-3" /> Verified Identity
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Email (Immutable)</span>
                      <span className="text-slate-700">{detailFile.minterInfo?.email || detailFile.issuer || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Wallet</span>
                      <span className="font-mono text-xs text-slate-500 bg-slate-50 px-2 py-1 rounded block truncate">
                        {detailFile.minterInfo?.ownerWallet || '0x...'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                  <h3 className="text-sm font-bold text-slate-500 uppercase mb-3 flex items-center gap-2">
                    <Icon name="file-text" className="w-4 h-4" /> Thông tin tài liệu
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Loại tài liệu</span>
                      <span className="font-semibold text-indigo-600 bg-indigo-50 px-2 rounded text-xs">{detailFile.docType || detailFile.minterInfo?.docType || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Phiên bản</span>
                      <span className="font-bold text-slate-800">v{detailFile.version || 1}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Original Hash</span>
                      <span className="font-mono text-xs text-slate-600 break-all bg-slate-50 p-2 rounded block">{detailFile.originalHash || detailFile.currentHash}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-2 space-y-4">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                  <h3 className="text-sm font-bold text-slate-500 uppercase mb-3 flex items-center gap-2">
                    <Icon name="git-commit" className="w-4 h-4" /> Vòng đời Tài liệu
                  </h3>
                  <div className="relative pl-4 border-l-2 border-slate-100 space-y-5">
                    {timeline(detailFile).map((event, idx) => (
                      <div key={idx} className="relative">
                        <div className={`absolute -left-[21px] bg-white border-2 rounded-full p-1 ${event.color.replace('text', 'border')}`}>
                          <Icon name={event.icon} className={`w-3 h-3 ${event.color}`} />
                        </div>
                        <p className={`text-sm font-bold ${event.color}`}>{event.status}</p>
                        <p className="text-xs text-slate-400">{new Date(event.date).toLocaleString('vi-VN')}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-sm font-bold text-slate-500 uppercase flex items-center gap-2">
                      <Icon name="layers" className="w-4 h-4" /> Phân tầng truy cập
                    </h3>
                    {showUnlockedCTA && (
                      <button
                        onClick={() => { setShowUnlockedContent(true); setUnlockedModalOpen(true); }}
                        className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg shadow-sm"
                      >
                        <Icon name="eye" className="w-4 h-4" /> Xem nội dung đã mở
                      </button>
                    )}
                  </div>
                  {txStatus.state !== 'idle' && (
                    <div className={`mb-3 text-xs font-semibold px-3 py-2 rounded-lg border flex items-center gap-2 ${txStatus.state === 'pending' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
                      <Icon name={txStatus.state === 'pending' ? 'loader' : 'check-circle'} className={`w-4 h-4 ${txStatus.state === 'pending' ? 'animate-spin' : ''}`} />
                      {txStatus.state === 'pending' ? 'Đang xử lý giao dịch mở khóa' : 'Đã mở khóa thành công'} {txStatus.tierName && `(${txStatus.tierName})`}
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-3">
                    {detailFile.tiers?.map((tier) => {
                      const isUnlocked = unlockedTiers.includes(tier.id);
                      const isProcessing = processingTier === tier.id;
                      return (
                        <div key={tier.id} className={`flex items-center justify-between p-3 rounded-lg border ${isUnlocked ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-100'}`}>
                          <div className="flex items-center gap-3">
                            <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${tier.id === detailFile.tiers.length ? 'bg-red-100 text-red-600' : 'bg-indigo-50 text-indigo-700'}`}>
                              {tier.id}
                            </span>
                            <div>
                              <p className="font-bold text-slate-800 text-sm">{tier.name}</p>
                              <p className="text-xs text-slate-500">{tier.desc}</p>
                            </div>
                          </div>
                          <div className="text-right text-sm flex flex-col items-end gap-1">
                            <p className="text-slate-600">Trang: {tier.pages || 'N/A'}</p>
                            <p className="font-bold text-indigo-600 text-xs">{tier.price} token</p>
                            {isUnlocked ? (
                              <span className="px-3 py-1 text-xs font-bold rounded-lg bg-green-100 text-green-700 border border-green-200 flex items-center gap-1">
                                <Icon name="check" className="w-3 h-3" /> Đã mở
                              </span>
                            ) : (
                              <button
                                className={`px-3 py-1 text-xs font-bold rounded-lg border border-indigo-200 text-indigo-700 bg-white hover:bg-indigo-50 transition-colors ${isProcessing ? 'opacity-70 cursor-not-allowed' : ''}`}
                                onClick={() => !isProcessing && openPaymentModal(tier)}
                                disabled={isProcessing}
                              >
                                {isProcessing ? 'Đang mở khóa...' : tier.price === 0 ? 'Mở miễn phí' : `Mở khóa (${tier.price} token)`}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {purchases.some((p) => p.fileId === detailFile.id) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg"
                        onClick={() => onNavigate && onNavigate('library')}
                      >
                        Về Tài liệu đã mua
                      </button>
                      <button
                        type="button"
                        className="px-3 py-1.5 text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200 rounded-lg"
                        onClick={() => onNavigate && onNavigate('transactions')}
                      >
                        Xem Lịch sử giao dịch
                      </button>
                    </div>
                  )}
                </div>

                {showUnlockedContent && unlockedSections.length > 0 && (
                  <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200" id="unlocked-content">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold text-slate-500 uppercase flex items-center gap-2">
                        <Icon name="eye" className="w-4 h-4" /> Nội dung đã mở
                      </h3>
                      <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Live preview</span>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {unlockedSections.map((tier) => (
                        <div key={tier.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                          <div className="flex justify-between items-center mb-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700">Tầng {tier.id}</span>
                              <span className="text-sm font-semibold text-slate-800">{tier.name}</span>
                            </div>
                            <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Đã mở</span>
                          </div>
                          <p className="text-sm text-slate-600 mb-2">{tier.desc}</p>
                          <div className="text-xs text-slate-500 bg-white border border-slate-200 rounded p-3">
                            <div className="flex items-center gap-2 mb-1">
                              <Icon name="file-text" className="w-4 h-4 text-indigo-600" />
                              <span className="font-semibold text-slate-800">{detailFile.name}</span>
                            </div>
                            <p className="leading-relaxed">Preview nội dung tầng {tier.id}: {tier.pages ? `Trang ${tier.pages}` : 'trích yếu'} - xác nhận chữ ký số và tem thời gian đã hợp lệ.</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                  <h3 className="text-sm font-bold text-slate-500 uppercase mb-3 flex items-center gap-2">
                    <Icon name="activity" className="w-4 h-4" /> Lịch sử mở khóa
                  </h3>
                  {fileUnlockLog.length === 0 ? (
                    <p className="text-sm text-slate-500">Chưa có giao dịch mở khóa.</p>
                  ) : (
                    <div className="space-y-3">
                      {fileUnlockLog.map((entry, idx) => (
                        <div key={`${entry.fileId}-${entry.tierId}-${idx}`} className="flex items-start justify-between p-3 rounded-lg border border-slate-100 bg-slate-50">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">{entry.tierId}</div>
                            <div>
                              <p className="text-sm font-semibold text-slate-800">{entry.tierName}</p>
                              <p className="text-xs text-slate-500">{entry.method === 'auto' ? 'Mở miễn phí' : 'Mua thủ công'} • {entry.price} token</p>
                              <p className="text-[11px] text-slate-400">{new Date(entry.timestamp).toLocaleString('vi-VN')}</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">Unlock</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null
      ) : (
        <div className="space-y-6">
          <h3 className="text-lg font-bold text-slate-800 mb-2 flex items-center gap-2">
            <Icon name="clock" className="w-5 h-5" /> Giao dịch gần đây
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentFiles.map((file) => (
              <div
                key={file.id}
                className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                      <Icon name="file-text" className="w-5 h-5" />
                    </div>
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${statusColor(file.status)}`}>{file.status}</span>
                  </div>
                  <h3 className="font-bold text-slate-800 text-lg mb-1 line-clamp-1">{file.name}</h3>
                  <p className="text-sm text-slate-500 mb-2">Phát hành bởi: <span className="font-semibold text-slate-700">{file.owner}</span></p>
                  <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs font-mono">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-slate-500 font-sans font-bold flex items-center gap-1">
                        <Icon name="hash" className="w-3 h-3" /> PROOF
                      </span>
                      <span className="text-blue-600 bg-blue-50 px-2 py-0.5 rounded text-[10px] font-bold uppercase">Testnet</span>
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-slate-400">Tx:</span>
                      <span className="text-blue-600 truncate">{file.currentHash}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">Issued:</span>
                      <span className="font-semibold text-slate-700">{new Date(file.timestamp).toLocaleDateString('vi-VN')}</span>
                    </div>
                  </div>
                </div>
                <div className="flex justify-between items-center mt-4">
                  <button
                    onClick={() => handleViewFile(file)}
                    className="text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 font-medium shadow-sm flex items-center gap-1"
                  >
                    <Icon name="play" className="w-4 h-4" /> Xem ngay
                  </button>
                  <span className="text-xs text-slate-500">{file.tiers?.[1]?.price ? `${file.tiers[1].price} token` : '0 token'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {paymentModal.open && (
        <div className="fixed inset-0 z-[120] bg-black/40 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full relative overflow-hidden">
            <div className="p-6">
              {paymentModal.step === 'confirm' && paymentModal.tier && (
                <>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">Xác nhận mở khóa nội dung</h3>
                    </div>
                    <button onClick={closePaymentModal} className="text-slate-400 hover:text-slate-600">
                      <Icon name="x" className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="space-y-3 text-sm text-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Nội dung</span>
                      <span className="font-bold">{paymentModal.tier.name}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Phí dịch vụ</span>
                      <span className="text-indigo-600 font-bold text-lg">{paymentModal.tier.price} Token</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Smart Contract</span>
                      <span className="px-2 py-1 bg-slate-100 rounded font-mono text-xs text-slate-600">unlockTier(...)</span>
                    </div>
                    <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold flex gap-2">
                      <Icon name="zap" className="w-4 h-4" />
                      PHÍ BLOCKCHAIN (GAS FREE) • Được tài trợ bởi TrustChain Platform.
                    </div>
                    <div className="p-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 text-xs font-semibold flex gap-2">
                      <Icon name="shield" className="w-4 h-4" />
                      Quyền truy cập của bạn sẽ được ghi nhận vĩnh viễn trên Blockchain và không thể hoàn tác.
                    </div>
                  </div>
                  <div className="mt-5 flex justify-between gap-3">
                    <button onClick={closePaymentModal} className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50">Hủy bỏ</button>
                    <button
                      onClick={() => executeUnlock(paymentModal.tier)}
                      className="flex-1 px-4 py-2.5 rounded-lg bg-indigo-600 text-white font-bold shadow-md hover:bg-indigo-700"
                    >
                      Xác nhận & Mở khóa
                    </button>
                  </div>
                </>
              )}

              {paymentModal.step === 'processing' && (
                <div className="text-center py-6">
                  <div className="w-12 h-12 rounded-full border-4 border-indigo-200 border-t-indigo-600 mx-auto animate-spin mb-4"></div>
                  <h3 className="text-lg font-bold text-slate-800 mb-2">Đang xử lý giao dịch...</h3>
                  <p className="text-slate-600 text-sm">TrustChain đang ghi nhận quyền truy cập của bạn lên Blockchain.</p>
                  <p className="text-slate-500 text-xs mt-2">Broadcasting transaction...</p>
                </div>
              )}

              {paymentModal.step === 'success' && paymentModal.tier && (
                <div className="text-center py-4 space-y-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <Icon name="check" className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">Giao dịch hoàn tất!</h3>
                    <p className="text-slate-600 text-sm">Quyền truy cập đã được kích hoạt.</p>
                  </div>

                  <div className="text-left border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Trạng thái</span>
                      <span className="px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1">
                        <Icon name="badge-check" className="w-4 h-4" /> Recorded On-chain
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      <p>Số dư hiện tại: <span className="font-semibold text-slate-800">{currentBalance.toLocaleString()} Token</span></p>
                      {paymentError && <p className="text-red-600 font-semibold mt-1">{paymentError}</p>}
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">TrustChain Platform</span>
                      <span className="text-[11px] px-2 py-1 rounded bg-slate-100">Gas Sponsored</span>
                    </div>
                    <div className="border border-slate-200 rounded-lg bg-white p-3 font-mono text-xs text-slate-600 space-y-1">
                      <div className="flex justify-between"><span className="text-slate-400">TxHash:</span> <span className="text-indigo-600 font-semibold">{paymentModal.txHash}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Block:</span> <span className="text-slate-700">{paymentModal.block}</span></div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <button
                      onClick={() => { setShowUnlockedContent(true); setUnlockedModalOpen(true); closePaymentModal(); }}
                      className="w-full bg-indigo-600 text-white font-bold rounded-lg py-3 shadow-md hover:bg-indigo-700"
                    >
                      Xem nội dung đã mở
                    </button>
                    <button
                      onClick={() => { closePaymentModal(); openExplorerOverlay(); }}
                      className="w-full text-slate-500 text-sm hover:text-slate-700"
                    >
                      Xem chi tiết trên Explorer ↗
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {unlockedModalOpen && detailFile && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-900 rounded-lg text-white font-bold">TC</div>
                <div>
                  <p className="text-xs text-slate-500">TrustChain Explorer</p>
                  <p className="font-bold text-slate-800">{detailFile.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${statusColor(detailFile.status)}`}>{detailFile.status}</span>
                <button onClick={closeUnlockedModal} className="text-slate-400 hover:text-slate-600">
                  <Icon name="x" className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
              <aside className="lg:col-span-3 space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <Icon name="file-text" className="text-slate-400 w-6 h-6" />
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${statusColor(detailFile.status)}`}>{detailFile.status}</span>
                  </div>
                  <h2 className="font-bold text-slate-800 leading-snug">{detailFile.name}</h2>
                  <p className="text-xs text-slate-500 mt-1">{detailFile.version ? `v${detailFile.version}` : 'v1'} • {detailFile.minterInfo?.docType || detailFile.docType || 'Doc'}</p>
                  <div className="space-y-3 pt-4 border-t border-slate-100 text-sm">
                    <div>
                      <p className="text-[10px] uppercase text-slate-400 font-bold mb-1">Issued By</p>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-blue-100 text-blue-600 rounded flex items-center justify-center font-bold text-xs">{detailFile.owner?.[0] || 'O'}</div>
                        <span className="text-sm font-medium text-slate-700 truncate">{detailFile.owner}</span>
                        <Icon name="badge-check" className="w-4 h-4 text-blue-500" />
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-400 font-bold mb-1">Contract</p>
                      <div className="flex items-center justify-between bg-slate-50 p-1.5 rounded text-xs font-mono text-slate-600 border border-slate-200">
                        <span className="truncate">unlockTier(...)</span>
                        <Icon name="copy" className="w-3 h-3 text-slate-400" />
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 leading-relaxed bg-slate-50 border border-slate-200 p-3 rounded-lg">
                      <strong>Disclaimer:</strong> TrustChain cung cấp hạ tầng xác thực. Nội dung thuộc trách nhiệm {detailFile.owner}.
                    </div>
                  </div>
                </div>
              </aside>

              <main className="lg:col-span-6 flex flex-col relative">
                <div className="bg-slate-900 rounded-t-xl p-3 flex items-center justify-between text-slate-300 text-xs border-b border-slate-800">
                  <span className="flex items-center gap-2">
                    <Icon name="eye" className="w-4 h-4" /> {unlockedTiers.includes(3) ? 'Original View' : unlockedTiers.includes(2) ? 'Standard View' : 'Preview Mode'}
                  </span>
                  {unlockedTiers.includes(2) && !unlockedTiers.includes(3) && (
                    <span className="flex items-center gap-1 text-amber-400">
                      <Icon name="fingerprint" className="w-4 h-4" /> Watermarked
                    </span>
                  )}
                </div>
                {isLockedMainContent && (
                  <div className="absolute inset-0 z-10 pointer-events-none backdrop-blur-[3px] bg-white/40"></div>
                )}
                <div className={`flex-1 bg-white border-x border-b border-slate-200 min-h-[420px] relative flex items-center justify-center overflow-hidden shadow-sm ${isLockedMainContent ? 'pointer-events-none' : ''}`}>
                  {unlockedTiers.includes(3) ? (
                    <div className="text-center">
                      <Icon name="file-check" className="text-green-500 w-14 h-14 mx-auto mb-4" />
                      <p className="text-lg font-bold text-slate-800">Tài liệu gốc đã sẵn sàng</p>
                      <p className="text-slate-500 mb-6">Độ phân giải đầy đủ • Không Watermark</p>
                      <button className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 mx-auto hover:bg-blue-700">
                        <Icon name="download" className="w-5 h-5" /> Tải xuống (.pdf)
                      </button>
                    </div>
                  ) : unlockedTiers.includes(2) ? (
                    <div className="text-center p-10 w-full">
                      <div className="w-full h-64 bg-slate-100 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center mb-4">
                        High-Res content hiển thị tại đây
                      </div>
                      <p className="text-sm text-slate-500">Bạn đang xem ở chế độ chất lượng cao.</p>
                    </div>
                  ) : (
                    <div className="text-center relative w-full h-full p-8 flex flex-col items-center justify-center">
                      <div className="w-3/4 h-64 bg-slate-200 mb-4 rounded"></div>
                      <div className="w-full h-4 bg-slate-200 mb-2 rounded"></div>
                      <div className="w-5/6 h-4 bg-slate-200 mb-2 rounded"></div>
                      <div className="absolute inset-0 flex items-center justify-center z-20 backdrop-blur-sm bg-white/30">
                        <div className="bg-white p-4 rounded-xl shadow-lg border border-slate-200 text-center">
                          <Icon name="lock" className="mx-auto text-slate-400 mb-2" />
                          <p className="font-bold text-slate-800">Nội dung bị giới hạn</p>
                          <p className="text-xs text-slate-500">Vui lòng mở khóa để xem chi tiết.</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className={`mt-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3 ${isLockedMainContent ? 'backdrop-blur-[2px] bg-white/80 pointer-events-none' : ''}`}>
                  <div className="flex border-b border-slate-200 text-sm font-bold">
                    <button className="px-3 py-2 border-b-2 border-blue-600 text-blue-600">Quyền truy cập</button>
                    <button className="px-3 py-2 text-slate-500">Lịch sử (Audit Trail)</button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-700">Trạng thái hiện tại:</p>
                      <p className="text-green-600 font-bold flex items-center gap-1 text-lg">
                        <Icon name="check-circle" className="w-5 h-5" /> {unlockedTiers.includes(3) ? 'Full Ownership' : unlockedTiers.includes(2) ? 'Standard Access' : 'Preview Only'}
                      </p>
                    </div>
                    {unlockedTiers.includes(2) && (
                      <div className="text-right">
                        <p className="text-xs text-slate-500">Registered to:</p>
                        <p className="text-sm font-mono font-bold text-slate-800">UID-8892-VN</p>
                      </div>
                    )}
                  </div>
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs font-bold text-slate-600 mb-2">Hoạt động gần đây</p>
                    {fileUnlockLog.length === 0 ? (
                      <p className="text-xs text-slate-500">Chưa có giao dịch.</p>
                    ) : (
                      <div className="space-y-2">
                        {fileUnlockLog.slice(0, 4).map((entry, idx) => (
                          <div key={`${entry.fileId}-${entry.tierId}-${idx}`} className="flex items-center justify-between text-xs p-2 bg-slate-50 rounded border border-slate-200">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-green-500"></span>
                              <span className="font-medium text-slate-700">Unlock {entry.tierName}</span>
                            </div>
                            <span className="text-slate-500">{new Date(entry.timestamp).toLocaleTimeString('vi-VN')}</span>
                            <span className="text-green-600 font-bold">Recorded</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </main>

              <aside className="lg:col-span-3 space-y-4">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-4 bg-slate-50 border-b border-slate-200">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                      <Icon name="database" className="w-4 h-4 text-blue-600" /> Access Tiers
                    </h3>
                  </div>
                  <div className="p-4 space-y-4">
                    {detailFile.tiers?.map((tier) => {
                      const isUnlocked = unlockedTiers.includes(tier.id);
                      const isNext = !isUnlocked && unlockedTiers.includes(tier.id - 1);
                      return (
                        <div key={tier.id} className={`p-3 rounded-lg border transition-all ${isUnlocked ? 'bg-green-50 border-green-200' : 'bg-white border-slate-200 hover:border-blue-300'}`}>
                          <div className="flex justify-between items-start mb-1">
                            <span className={`text-sm font-bold ${isUnlocked ? 'text-green-800' : 'text-slate-700'}`}>{tier.name}</span>
                            {isUnlocked && <Icon name="check-circle" className="w-4 h-4 text-green-600" />}
                          </div>
                          <p className="text-xs text-slate-500 mb-3 leading-relaxed">{tier.desc}</p>
                          {isUnlocked ? (
                            <div className="text-[10px] font-bold text-green-700 uppercase tracking-wide flex items-center gap-1">
                              <Icon name="shield" className="w-3 h-3" /> Owned
                            </div>
                          ) : (
                            <button
                              disabled={!isNext}
                              onClick={() => {
                                if (!isNext) return;
                                openPaymentModal(tier);
                              }}
                              className={`w-full py-2 rounded text-xs font-bold flex items-center justify-center gap-2 transition-colors ${isNext ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                            >
                              {tier.price === 0 ? 'Default' : `Unlock (${tier.price} Token)`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="p-4 border-t border-slate-100 bg-slate-50">
                    <button onClick={() => setUnlockedModalOpen(false)} className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-200 flex items-center justify-center gap-2">
                      <Icon name="arrow-down" className="w-4 h-4" /> Đóng
                    </button>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </div>
      )}

      {explorerModalOpen && detailFile && (
        <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-slate-50 rounded-2xl shadow-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto border border-slate-200">
            <div className="sticky top-0 z-10 bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 p-1.5 rounded">
                  <Icon name="database" className="text-white w-5 h-5" />
                </div>
                <div>
                  <p className="text-white font-bold text-lg leading-none">TrustChain <span className="text-blue-300 font-normal">Explorer</span></p>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest">Verification Node</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-green-900/40 border border-green-800 rounded text-xs font-bold text-green-300">
                  <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                  TESTNET LIVE
                </div>
                <button onClick={() => setExplorerModalOpen(false)} className="text-slate-400 hover:text-white">
                  <Icon name="x" className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-2xl font-bold text-slate-900">Transaction Details</h2>
                  <span className={`${explorerStatusMeta.badge} px-3 py-0.5 rounded-full text-xs font-bold flex items-center gap-1`}> 
                    <span className={`w-2 h-2 rounded-full ${explorerStatusMeta.dot}`}></span> {explorerTx.status}
                  </span>
                </div>
                <p className="text-slate-500 text-sm">Immutable on-chain record for document access verification.</p>
              </div>

              <div className="rounded-xl border border-slate-200 shadow-sm bg-white overflow-hidden max-w-5xl mx-auto">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <Icon name="hash" className="w-4 h-4 text-slate-500" /> Transaction Overview
                  </h3>
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded-full">{explorerTx.network}</span>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-12">
                    <div className="col-span-full md:col-span-1">
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Transaction Hash</p>
                      <div className="text-sm text-blue-700 font-mono break-all flex items-center gap-2">
                        {explorerTx.hash}
                        <Icon name="copy" className="w-4 h-4 text-slate-400" />
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Status</p>
                      <span className={`text-sm font-semibold flex items-center gap-2 ${explorerStatusMeta.text}`}>
                        <span className={`w-2 h-2 rounded-full ${explorerStatusMeta.dot}`}></span> {explorerTx.status}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Block Number</p>
                      <span className="text-sm text-slate-700 font-mono flex items-center gap-1">
                        <Icon name="box" className="w-4 h-4 text-slate-400" /> {explorerTx.block}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Timestamp</p>
                      <span className="text-sm text-slate-700 flex items-center gap-1">
                        <Icon name="clock" className="w-4 h-4 text-slate-400" /> {explorerTx.timestamp}
                      </span>
                    </div>
                  </div>
                  <div className="mt-6 pt-6 border-t border-slate-100">
                    <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-blue-100 text-blue-600 rounded-full mt-0.5">
                          <Icon name="zap" className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-500 uppercase mb-1">Executed By (Meta-Transaction)</p>
                          <p className="text-sm font-semibold text-slate-800">{explorerTx.executor}</p>
                          <p className="text-xs text-slate-500 mt-1">TrustChain tài trợ gas, không cần ký ví.</p>
                        </div>
                      </div>
                      <div className="text-left md:text-right border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-6">
                        <p className="text-xs font-bold text-slate-500 uppercase mb-1">Transaction Value</p>
                        <p className="text-sm font-semibold text-slate-800">0 Token</p>
                        <span className="text-[10px] text-green-600 font-bold bg-green-50 px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                          <span className="w-2 h-2 bg-green-500 rounded-full"></span> Gas Sponsored
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-blue-100 shadow-sm bg-blue-50/30 overflow-hidden max-w-5xl mx-auto">
                <div className="px-6 py-4 border-b border-blue-100 bg-blue-50/60 flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <Icon name="shield" className="w-4 h-4 text-blue-600" /> Access Record (Verification Proof)
                  </h3>
                  <span className="bg-blue-100 text-blue-700 text-[10px] px-2 py-0.5 rounded font-bold uppercase">Core Proof</span>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Beneficiary User</p>
                      <p className="text-sm text-blue-700 font-mono">{explorerTx.user}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Smart Contract</p>
                      <p className="text-sm text-slate-700 font-mono flex items-center gap-1">
                        {explorerTx.contract}
                        <Icon name="external-link" className="w-3 h-3 text-slate-400" />
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Action</p>
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${explorerStatusMeta.actionColor}`}>
                        <Icon name="check-circle" className="w-3 h-3" /> {explorerStatusMeta.action}
                      </span>
                    </div>
                    <div className="md:col-span-3 bg-white border border-blue-100 rounded-lg p-4 mt-2">
                      <div className="flex items-center gap-2 mb-3">
                        <Icon name="database" className="w-4 h-4 text-blue-500" />
                        <span className="text-xs font-bold text-blue-800 uppercase">Recorded On-chain Data</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-slate-800">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase">Document ID</p>
                          <p className="font-mono font-bold">{explorerTx.params.fileId}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase">Unlocked Tier</p>
                          <p className="font-bold">{explorerTx.params.tierId}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase">Access Type</p>
                          <p className={`font-bold ${explorerStatusMeta.accessTypeColor}`}>{explorerStatusMeta.accessType}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase">Revocable</p>
                          <p className="font-bold">{detailFile?.status === 'REVOKED' ? 'ALREADY REVOKED' : 'NO (Immutable)'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl mx-auto">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                    <Icon name="file-text" className="w-4 h-4 text-slate-500" />
                    <h3 className="font-bold text-slate-800">Verified Document Metadata</h3>
                  </div>
                  <div className="p-6 space-y-4 text-sm text-slate-800">
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Document Name</p>
                      <p className="font-semibold">{explorerTx.doc.name}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Document Hash (SHA-256)</p>
                      <p className="font-mono text-xs break-all text-slate-600">{explorerTx.doc.hash}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase mb-1">Issuer</p>
                        <p className="font-semibold">{explorerTx.doc.issuer}</p>
                        <span className="text-xs text-blue-600">{explorerTx.doc.domain}</span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase mb-1">Issuer Wallet</p>
                        <p className="font-mono text-xs text-slate-700">{explorerTx.doc.wallet}</p>
                      </div>
                    </div>
                    <div className="pt-2 flex items-center justify-between border-t border-slate-100 mt-2">
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase mb-1">Version</p>
                        <p className="font-semibold">{explorerTx.doc.version}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-slate-500 uppercase mb-1">Current Status</p>
                        <span className="text-green-600 font-bold text-sm">● {explorerTx.doc.status}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                  <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                    <Icon name="code" className="w-4 h-4 text-slate-500" />
                    <h3 className="font-bold text-slate-800">Smart Contract Interaction</h3>
                  </div>
                  <div className="p-6 flex-1 flex flex-col gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-500 uppercase mb-1">Function</p>
                      <span className="bg-slate-100 text-slate-800 px-2 py-1 rounded text-sm font-mono inline-block">{explorerTx.functionName}</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-bold text-slate-500 uppercase mb-2">Input Data (Decoded)</p>
                      <div className="bg-slate-900 rounded-lg p-4 font-mono text-xs text-green-400 overflow-x-auto border border-slate-800 space-y-1">
                        <p><span className="text-purple-400">Function:</span> unlockTier</p>
                        <p><span className="text-purple-400">MethodID:</span> 0x8a29b1</p>
                        <p className="mt-2 text-slate-500">[0]: fileId</p>
                        <p className="pl-4">{explorerTx.params.fileId}</p>
                        <p className="mt-1 text-slate-500">[1]: tierId</p>
                        <p className="pl-4">{latestUnlock ? String(latestUnlock.tierId).padStart(32, '0') : '00000000000000000000000000000000'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 shadow-sm bg-white overflow-hidden max-w-5xl mx-auto">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                  <Icon name="server" className="w-4 h-4 text-slate-500" />
                  <h3 className="font-bold text-slate-800">Event Logs</h3>
                </div>
                <div className="p-6 text-sm">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-2">Emitted Event: {explorerTx.event.event}</p>
                  <pre className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs font-mono text-slate-600 overflow-x-auto">
{JSON.stringify(explorerTx.event.data, null, 2)}
                  </pre>
                  <div className="mt-2 text-[10px] text-slate-400 flex items-center gap-1">
                    <Icon name="shield" className="w-3 h-3" /> Verified by TrustChain Consensus Nodes
                  </div>
                </div>
              </div>

              <div className="text-center mt-6 mb-2 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-center gap-2 mb-2 text-slate-500">
                  <Icon name="shield" className="w-4 h-4" />
                  <span className="font-bold text-sm text-slate-600">TrustChain Verification Explorer</span>
                </div>
                <p className="text-xs text-slate-400 max-w-2xl mx-auto leading-relaxed">
                  Explorer tập trung vào xác thực quyền truy cập và tính toàn vẹn tài liệu, dữ liệu đọc trực tiếp từ TrustChain Testnet.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Explorer;
