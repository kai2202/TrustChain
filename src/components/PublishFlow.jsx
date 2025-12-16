import { useMemo, useState } from 'react';
import Icon from './Icon';
import { PUBLISH_COST } from '../constants';
import { generateHash, generateTxHash } from '../utils/random';

const statusBadge = (status) => {
  if (status === 'ACTIVE') return 'bg-green-100 text-green-700';
  if (status === 'FLAGGED') return 'bg-orange-100 text-orange-700';
  if (status === 'REVOKED') return 'bg-red-100 text-red-700';
  if (status === 'SUPERSEDED') return 'bg-yellow-100 text-yellow-700';
  return 'bg-slate-100 text-slate-700';
};

const tierPreset = (docType) => {
  if (docType === 'CERTIFICATE') {
    return [
      { id: 1, name: 'Tầng 1 (Tổng quan)', price: 0, desc: 'Tên chứng chỉ & tổ chức cấp', pages: 'Header', status: 'Đề xuất' },
      { id: 2, name: 'Tầng 2 (Chi tiết)', price: 50, desc: 'Tên người sở hữu & xếp loại', pages: 'Body', status: 'Đề xuất' },
      { id: 3, name: 'Tầng 3 (Xác thực)', price: 100, desc: 'Số hiệu, chữ ký & con dấu', pages: 'Footer', status: 'Đề xuất' },
    ];
  }
  if (docType === 'IMAGE') {
    return [
      { id: 1, name: 'Tầng 1 (Tổng thể)', price: 0, desc: 'Hình ảnh bị làm mờ nhẹ', pages: 'Blur 50%', status: 'Đề xuất' },
      { id: 2, name: 'Tầng 2 (Chi tiết chính)', price: 50, desc: 'Mở khóa vùng trung tâm', pages: 'Center', status: 'Đề xuất' },
      { id: 3, name: 'Tầng 3 (Ảnh gốc)', price: 100, desc: 'Hiển thị đầy đủ', pages: 'Full', status: 'Đề xuất' },
    ];
  }
  return [
    { id: 1, name: 'Tầng 1 (Free Preview)', price: 0, desc: 'Tổng quan & mục lục', pages: '1-2', status: 'Đề xuất' },
    { id: 2, name: 'Tầng 2 (Nội dung chính)', price: 50, desc: 'Điều khoản chính', pages: '3-45', status: 'Đề xuất' },
    { id: 3, name: 'Tầng 3 (Nhạy cảm)', price: 100, desc: 'Phụ lục & chữ ký', pages: '46-50', status: 'Đề xuất' },
  ];
};

const docTypeLabel = (docType) => {
  if (docType === 'CERTIFICATE') return 'Chứng chỉ (Certificate)';
  if (docType === 'IMAGE') return 'Hình ảnh (Image)';
  if (docType === 'DOCUMENT') return 'Văn bản (PDF)';
  return 'Tài liệu';
};

const defaultUpload = {
  docType: '',
  originalFile: null,
  previewFile: null,
  tiers: [],
  originalHash: '',
  previewHash: '',
};

const PublishFlow = ({ user, files, setFiles, onSpendCredits }) => {
  const [viewMode, setViewMode] = useState('dashboard');
  const [step, setStep] = useState(1);
  const [uploadData, setUploadData] = useState(defaultUpload);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isEditingTiers, setIsEditingTiers] = useState(false);
  const [isMetadataConfirmed, setIsMetadataConfirmed] = useState(false);
  const [parentFile, setParentFile] = useState(null);
  const [txResult, setTxResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showBlurPreview, setShowBlurPreview] = useState(false);
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [fileToRevoke, setFileToRevoke] = useState(null);
  const [revokeReason, setRevokeReason] = useState('Nội dung không còn hiệu lực');
  const [showExplorerModal, setShowExplorerModal] = useState(false);
  const [creditError, setCreditError] = useState('');

  if (!user || user.role !== 'organization') return <div className="p-10 text-center">Bạn không có quyền truy cập.</div>;

  const business = {
    name: user.name,
    email: user.email,
    domain: user.domain || 'company.com',
    wallet: user.wallet || '0xWALLET_ORG',
  };

  const docLabel = docTypeLabel(uploadData.docType);

  const explorerPreview = useMemo(() => {
    if (!txResult) return null;
    return {
      hash: txResult.txHash,
      status: 'Success',
      block: `#${String(txResult.fileId).slice(0, 6)}`,
      timestamp: new Date(txResult.timestamp).toLocaleString('vi-VN'),
      fileId: txResult.fileId,
      version: txResult.version,
      docName: uploadData.originalFile?.name || 'Tài liệu',
      issuer: business.name,
      email: business.email,
      domain: business.domain,
      docType: docLabel,
      state: 'Valid / Active',
    };
  }, [txResult, uploadData.originalFile?.name, business.name, business.email, business.domain, docLabel]);

  const ownedFiles = useMemo(() => {
    const primary = files.filter((f) => f.owner === business.name);
    if (primary.length) return primary;
    return files.filter((f) => f.owner === 'Tổ chức mẫu');
  }, [files, business.name]);

  const flaggedFiles = ownedFiles.filter((f) => f.status === 'FLAGGED');

  const startWizard = (sourceFile = null) => {
    setParentFile(sourceFile);
    setUploadData(defaultUpload);
    setStep(1);
    setTxResult(null);
    setIsMetadataConfirmed(false);
    setIsEditingTiers(false);
    setViewMode('wizard');
  };

  const selectDocType = (docType) => {
    setUploadData((prev) => ({ ...prev, docType }));
    setStep(2);
  };

  const handleOriginalPick = () => {
    setUploadData((prev) => ({
      ...prev,
      originalFile: { name: 'Hop_Dong.pdf', size: '2.4 MB' },
      originalHash: prev.originalHash || generateHash(),
    }));
  };

  const handlePreviewPick = () => {
    setUploadData((prev) => ({
      ...prev,
      previewFile: { name: 'Preview_File.pdf', size: '1.2 MB' },
      previewHash: prev.previewHash || generateHash(),
    }));
  };

  const runAIAnalysis = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setUploadData((prev) => ({ ...prev, tiers: tierPreset(prev.docType) }));
      setIsAnalyzing(false);
      setStep(5);
    }, 1200);
  };

  const updateTier = (tierId, field, value) => {
    setUploadData((prev) => ({
      ...prev,
      tiers: prev.tiers.map((t) => (t.id === tierId ? { ...t, [field]: value } : t)),
    }));
  };

  const handleFinishWizard = () => {
    if (!uploadData.originalFile || !uploadData.previewFile || !uploadData.tiers.length) return;
    const balance = user?.credits || 0;
    if (balance < PUBLISH_COST) {
      setCreditError(`Không đủ token để ký phát (cần ${PUBLISH_COST}, hiện có ${balance}). Vui lòng nạp thêm tại Ví & Dịch vụ.`);
      return;
    }
    setCreditError('');
    setLoading(true);
    setTimeout(() => {
      const now = new Date().toISOString();
      const fileId = Date.now();
      const originalHash = uploadData.originalHash || generateHash();
      const previewHash = uploadData.previewHash || generateHash();
      const newVersion = parentFile ? (parentFile.version || 1) + 1 : 1;
      const newFile = {
        id: fileId,
        name: uploadData.originalFile.name,
        originalHash,
        currentHash: originalHash,
        previewHash,
        owner: business.name,
        minterInfo: { organization: business.name, email: business.email, domain: business.domain },
        tiers: uploadData.tiers,
        timestamp: now,
        status: 'ACTIVE',
        version: newVersion,
        supersedesId: parentFile?.id,
        auditLog: [
          { type: 'PUBLISH', timestamp: now, reason: 'Ký phát tài liệu mới', actor: business.name },
        ],
        docType: uploadData.docType,
      };

      setFiles((prev) => {
        const updated = parentFile
          ? prev.map((f) =>
              f.id === parentFile.id
                ? {
                    ...f,
                    status: 'SUPERSEDED',
                    supersededById: fileId,
                    auditLog: [
                      ...(f.auditLog || []),
                      { type: 'SUPERSEDED', timestamp: now, reason: 'Đã có phiên bản mới', actor: business.name, supersededBy: fileId },
                    ],
                  }
                : f
            )
          : prev;
        return [...updated, newFile];
      });

      if (onSpendCredits) onSpendCredits(PUBLISH_COST);

      setTxResult({ txHash: generateTxHash(), timestamp: now, fileId, version: newVersion });
      setLoading(false);
      setStep(8);
    }, 1200);
  };

  const initiateRevoke = (target) => {
    setFileToRevoke(target);
    setRevokeReason('Nội dung không còn hiệu lực');
    setShowRevokeModal(true);
  };

  const confirmRevoke = () => {
    if (!fileToRevoke) return;
    const reason = revokeReason || 'Revoked by issuer';
    setFiles((prev) =>
      prev.map((f) =>
        f.id === fileToRevoke.id
          ? {
              ...f,
              status: 'REVOKED',
              auditLog: [...(f.auditLog || []), { type: 'REVOKE', reason, timestamp: new Date().toISOString(), author: business.name }],
            }
          : f
      )
    );
    setShowRevokeModal(false);
    setFileToRevoke(null);
    setRevokeReason('');
  };

  const wizardSteps = ['LOẠI', 'XÁC THỰC', 'GỐC', 'PREVIEW', 'CẤU HÌNH', 'METADATA', 'REVIEW'];

  if (viewMode === 'wizard') {
    const metadataHash = uploadData.originalHash || 'hash_pending...';
    const shortOriginalHash = uploadData.originalHash ? `${uploadData.originalHash.slice(0, 10)}...` : 'hash_8x9d...';
    const shortPreviewHash = uploadData.previewHash ? `${uploadData.previewHash.slice(0, 10)}...` : 'hash_1z2a...';
    return (
      <div className="max-w-4xl mx-auto p-8 fade-in">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => setViewMode('dashboard')} className="text-slate-500 hover:text-indigo-600">
            <Icon name="arrow-left" size={20} />
          </button>
          <h2 className="text-xl font-bold text-slate-800">{parentFile ? 'Cập nhật phiên bản' : 'Ký phát tài liệu'}</h2>
        </div>

        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden relative">
          {(isAnalyzing || loading) && (
            <div className="absolute inset-0 bg-white/90 z-20 flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
              <p className="text-indigo-800 font-semibold">{isAnalyzing ? 'Đang phân tích AI...' : 'Đang ký phát & ghi nhận...'}</p>
            </div>
          )}

          {step > 1 && step < 8 && (
            <div className="bg-slate-50 border-b border-slate-100 px-4 py-3 flex gap-4 text-[10px] font-bold uppercase tracking-wider overflow-x-auto">
              {wizardSteps.map((label, idx) => (
                <span key={label} className={step >= idx + 1 ? 'text-indigo-600' : 'text-slate-400'}>
                  {idx + 1}. {label}
                </span>
              ))}
            </div>
          )}

          <div className="p-8 space-y-6">
            {step === 1 && (
              <div className="fade-in">
                <h3 className="text-lg font-bold text-slate-800 mb-2 text-center">Bước 1: Chọn chế độ xử lý</h3>
                <p className="text-sm text-slate-500 mb-6 text-center">Chọn loại tài liệu để áp dụng cấu hình phân tầng phù hợp.</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { id: 'CERTIFICATE', title: 'Chứng chỉ', icon: 'award', desc: 'Bằng cấp, chứng nhận 1 trang.' },
                    { id: 'IMAGE', title: 'Hình ảnh', icon: 'image', desc: 'Ảnh chụp, bản scan.' },
                    { id: 'DOCUMENT', title: 'Văn bản (PDF)', icon: 'file-text', desc: 'Tài liệu nhiều trang.' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => selectDocType(opt.id)}
                      className="border-2 border-slate-200 rounded-xl p-6 text-left hover:border-indigo-500 hover:bg-indigo-50 transition-all"
                    >
                      <div className="w-12 h-12 bg-slate-100 text-indigo-600 rounded-full flex items-center justify-center mb-3">
                        <Icon name={opt.icon} size={22} />
                      </div>
                      <h4 className="font-bold text-slate-800 mb-1">{opt.title}</h4>
                      <p className="text-xs text-slate-500">{opt.desc}</p>
                    </button>
                  ))}
                </div>
                {parentFile && <p className="mt-4 text-center text-xs text-indigo-600 font-semibold">Đang cập nhật phiên bản cho: {parentFile.name}</p>}
              </div>
            )}

            {step === 2 && (
              <div className="fade-in space-y-6">
                <h3 className="text-lg font-bold text-slate-800">Bước 2: Xác thực trạng thái ví</h3>
                <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-lg flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-200 text-indigo-700 rounded-full flex items-center justify-center">
                    <Icon name="wallet" size={18} />
                  </div>
                  <div>
                    <p className="text-xs text-indigo-500 uppercase font-bold">Ví đang hoạt động</p>
                    <p className="font-mono text-sm font-bold text-indigo-900">{business.wallet}</p>
                  </div>
                </div>
                <div className="flex justify-between">
                  <button onClick={() => setStep(1)} className="text-slate-500 hover:text-slate-700 font-medium">
                    Quay lại
                  </button>
                  <button onClick={() => setStep(3)} className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold">Tiếp tục</button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="fade-in space-y-4">
                <h3 className="text-lg font-bold text-slate-800">Bước 3: Upload File Gốc (bảo mật)</h3>
                <div
                  className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                    uploadData.originalFile ? 'border-red-200 bg-red-50' : 'border-slate-300 hover:bg-slate-50'
                  }`}
                  onClick={handleOriginalPick}
                >
                  {!uploadData.originalFile ? (
                    <div className="text-slate-400">
                      <Icon name="lock" size={36} className="mx-auto mb-2" />
                      <p>Nhấn để chọn File Gốc ({uploadData.docType || '...'})</p>
                    </div>
                  ) : (
                    <div className="text-red-700 font-bold flex items-center justify-center gap-2">
                      <Icon name="file-check" size={18} /> {uploadData.originalFile.name}
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-400 italic">File gốc được mã hóa riêng và chỉ mở khi người dùng đáp ứng điều kiện.</p>
                <div className="flex justify-between">
                  <button onClick={() => setStep(2)} className="text-slate-500 hover:text-slate-700 font-medium">
                    Quay lại
                  </button>
                  <button
                    onClick={() => setStep(4)}
                    disabled={!uploadData.originalFile}
                    className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold disabled:opacity-50"
                  >
                    Tiếp tục
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="fade-in space-y-4">
                <h3 className="text-lg font-bold text-slate-800">Bước 4: Upload File Hiển thị (preview)</h3>
                <div
                  className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                    uploadData.previewFile ? 'border-blue-200 bg-blue-50' : 'border-slate-300 hover:bg-slate-50'
                  }`}
                  onClick={handlePreviewPick}
                >
                  {!uploadData.previewFile ? (
                    <div className="text-slate-400">
                      <Icon name="eye" size={36} className="mx-auto mb-2" />
                      <p>Nhấn để chọn file mờ/che</p>
                    </div>
                  ) : (
                    <div className="text-blue-700 font-bold flex items-center justify-center gap-2">
                      <Icon name="file" size={18} /> {uploadData.previewFile.name}
                    </div>
                  )}
                </div>
                <div className="flex justify-between items-center">
                  <button onClick={() => setStep(3)} className="text-slate-500 hover:text-slate-700 font-medium">
                    Quay lại
                  </button>
                  <button
                    onClick={runAIAnalysis}
                    disabled={!uploadData.previewFile}
                    className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold disabled:opacity-50 flex items-center gap-2"
                  >
                    <Icon name="sparkles" size={16} /> AI phân tích & tiếp tục
                  </button>
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="fade-in space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
                  <h3 className="text-lg font-bold text-slate-800">Bước 5: Cấu hình phân tầng</h3>
                  <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">Auto-detected ({uploadData.docType})</span>
                </div>
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg text-sm text-blue-700">Đề xuất tự động dựa trên loại tài liệu.</div>

                <div className="space-y-3">
                  {uploadData.tiers.map((tier) => (
                    <div key={tier.id} className="bg-white p-4 rounded border border-slate-200 shadow-sm flex gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${tier.id === 3 ? 'bg-red-100 text-red-600' : 'bg-indigo-100 text-indigo-600'}`}>
                        {tier.id}
                      </div>
                      <div className="flex-1">
                        {isEditingTiers ? (
                          <div className="space-y-2">
                            <input
                              value={tier.name}
                              onChange={(e) => updateTier(tier.id, 'name', e.target.value)}
                              className="w-full text-sm font-bold text-slate-700 border-b border-indigo-200 focus:outline-none"
                            />
                            <div className="grid grid-cols-2 gap-3">
                              <input
                                value={tier.pages}
                                onChange={(e) => updateTier(tier.id, 'pages', e.target.value)}
                                className="text-xs font-mono text-slate-600 border-b border-indigo-200 focus:outline-none"
                              />
                              <input
                                type="number"
                                value={tier.price}
                                onChange={(e) => updateTier(tier.id, 'price', parseInt(e.target.value, 10) || 0)}
                                className="text-xs font-mono text-slate-600 border-b border-indigo-200 focus:outline-none"
                              />
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between mb-1 font-bold text-slate-800">
                              <span>{tier.name}</span>
                              <span className="bg-slate-100 px-2 py-0.5 rounded text-xs font-mono border border-slate-200">{tier.pages}</span>
                            </div>
                            <p className="text-xs text-slate-500">{tier.desc}</p>
                            <p className="text-xs font-bold text-indigo-600 mt-1">{tier.price} pts</p>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3">
                  <button onClick={() => setStep(4)} className="text-slate-500 hover:text-slate-700 font-medium">
                    Quay lại
                  </button>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={() => setShowBlurPreview(true)} className="flex items-center gap-2 border border-slate-300 text-slate-600 px-3 py-2 rounded-lg text-sm">
                      <Icon name="eye-off" size={14} /> Xem trước blur
                    </button>
                    <button
                      onClick={() => setIsEditingTiers((v) => !v)}
                      className={`flex items-center gap-2 border px-3 py-2 rounded-lg text-sm ${
                        isEditingTiers ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-300 text-slate-600'
                      }`}
                    >
                      <Icon name={isEditingTiers ? 'save' : 'edit-2'} size={14} /> {isEditingTiers ? 'Lưu thay đổi' : 'Chỉnh sửa'}
                    </button>
                    <button
                      onClick={() => setStep(6)}
                      disabled={isEditingTiers}
                      className="bg-indigo-600 text-white px-5 py-2 rounded-lg font-bold disabled:opacity-50"
                    >
                      Chấp nhận
                    </button>
                  </div>
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="fade-in space-y-5">
                <h3 className="text-xl font-bold text-slate-800">Thông tin sẽ được ghi nhận vĩnh viễn</h3>
                <p className="text-sm text-slate-500 mb-6 leading-relaxed">
								Các thông tin dưới đây sẽ được ghi nhận lên blockchain và <span className="font-semibold text-slate-700">không thể chỉnh sửa</span> sau khi ký phát. Việc hiển thị nhằm đảm bảo tính minh bạch và truy vết trách nhiệm.
							</p>
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-sm">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Email định danh</p>
                      <div className="font-medium text-slate-800 flex items-center gap-2">
                        <Icon name="mail" size={14} className="text-indigo-500" /> {business.email}
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Ví tổ chức</p>
                      <div className="font-mono text-xs bg-slate-50 px-2 py-1 rounded border border-slate-200">{business.wallet}</div>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">File hash</p>
                      <div className="font-mono text-xs text-slate-600">SHA-256: {metadataHash}</div>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Thời điểm</p>
                      <div className="text-sm text-slate-800">{new Date().toLocaleDateString('vi-VN')}</div>
                    </div>
                  </div>
                </div>

                <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-4">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMetadataConfirmed}
                      onChange={(e) => setIsMetadataConfirmed(e.target.checked)}
                      className="mt-1 w-4 h-4 text-indigo-600 rounded border-gray-300"
                    />
                    <span className="text-sm text-indigo-900 font-medium">Tôi xác nhận thông tin trên sẽ được ghi nhận vĩnh viễn và không thể hoàn tác.</span>
                  </label>
                </div>

                <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3">
                  <button onClick={() => setStep(5)} className="text-slate-500 hover:text-slate-700 font-medium">
                    Quay lại
                  </button>
                  <button
                    onClick={() => setStep(7)}
                    disabled={!isMetadataConfirmed}
                    className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-bold disabled:opacity-50"
                  >
                    Tiếp tục
                  </button>
                </div>
              </div>
            )}

            {step === 7 && (
              <div className="fade-in space-y-4">
                <div className="flex items-center gap-2 text-indigo-700 font-semibold text-sm">
                  <Icon name="file-search" size={18} /> Bước 7: Xem lại trước khi Ký phát
                </div>

                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="bg-slate-50 px-4 py-3 flex items-center justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    <span>Quy trình Ký phát Tài liệu</span>
                    <span className="text-indigo-600">Review</span>
                  </div>

                  <div className="p-4 space-y-4">
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-4 py-3 flex items-center justify-between bg-white">
                        <div className="text-sm font-bold text-slate-800">Hồ sơ phát hành (v{parentFile ? (parentFile.version || 1) + 1 : 1})</div>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-1 rounded-full font-bold uppercase">Snapshot Data</span>
                      </div>
                      <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Tổ chức phát hành</p>
                          <p className="font-bold text-slate-800">{business.name}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Email định danh</p>
                          <p className="font-mono text-indigo-600 text-xs">{business.email}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Phiên bản</p>
                          <p className="font-bold text-blue-600">v{parentFile ? (parentFile.version || 1) + 1 : 1}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Domain</p>
                          <p className="text-slate-700">{business.domain}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Trạng thái</p>
                          <p className="font-bold text-green-600">Valid / Active</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Loại tài liệu</p>
                          <p className="text-slate-800 font-semibold">{docLabel}</p>
                        </div>
                      </div>
                      <div className="px-4 pb-4">
                        <p className="text-[11px] text-slate-400 italic">* Thông tin này được trích xuất trực tiếp từ ví tổ chức và sẽ được dùng để hiển thị cho bên tra cứu.</p>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600 space-y-2">
                      <div className="flex items-center gap-2">
                        <Icon name="lock" size={12} className="text-red-500" /> {uploadData.originalFile?.name || 'File gốc'}
                        <span className="font-mono text-[10px] text-slate-500 ml-auto">{shortOriginalHash}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Icon name="eye" size={12} className="text-blue-500" /> {uploadData.previewFile?.name || 'File hiển thị'}
                        <span className="font-mono text-[10px] text-slate-500 ml-auto">{shortPreviewHash}</span>
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <div className="bg-slate-50 px-3 py-2 text-[11px] font-bold uppercase text-slate-500">Bản đồ Liên kết Truy cập (Access Mapping)</div>
                      <div className="text-[11px] uppercase font-semibold text-slate-400 px-3 py-2 border-b border-slate-100 grid grid-cols-12">
                        <span className="col-span-3">Tầng (Tier)</span>
                        <span className="col-span-5">Nội dung</span>
                        <span className="col-span-2 text-center">Phạm vi trang</span>
                        <span className="col-span-2 text-right">Giá</span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {uploadData.tiers.map((tier) => (
                          <div key={tier.id} className="px-3 py-3 grid grid-cols-12 items-center text-sm">
                            <div className="col-span-3 flex items-center gap-2 font-semibold text-slate-800">
                              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${tier.id === 3 ? 'bg-red-100 text-red-600' : 'bg-indigo-50 text-indigo-700'}`}>{tier.id}</span>
                              <span>{tier.name}</span>
                            </div>
                            <div className="col-span-5 text-slate-600 text-sm">{tier.desc}</div>
                            <div className="col-span-2 text-center text-slate-600 text-sm">{tier.pages}</div>
                            <div className="col-span-2 text-right font-bold text-indigo-600 text-sm">{tier.price} pts</div>
                          </div>
                        ))}
                        <div className="px-3 py-3 grid grid-cols-12 items-center text-sm bg-green-50 text-green-700 font-semibold">
                          <div className="col-span-3 flex items-center gap-2">
                            <Icon name="badge-check" size={14} /> Full Access
                          </div>
                          <div className="col-span-5">Mở khóa File Gốc (Original)</div>
                          <div className="col-span-2 text-center">Toàn bộ</div>
                          <div className="col-span-2 text-right">-</div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-red-50 border border-red-100 rounded-lg p-3 text-xs text-red-700 space-y-1">
                      <p className="font-bold flex items-center gap-2">
                        <Icon name="alert-triangle" size={12} /> Cảnh báo quan trọng:
                      </p>
                      <p>Sau khi ký phát, dữ liệu này không thể chỉnh sửa trên Blockchain.</p>
                      <p>Tổ chức chịu hoàn toàn trách nhiệm pháp lý đối với nội dung đã ký phát.</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3 pt-1">
                  <button onClick={() => setStep(6)} className="text-slate-500 hover:text-slate-700 font-medium">
                    Quay lại
                  </button>
                  <div className="flex flex-col items-end gap-2">
                    {creditError && <p className="text-xs text-red-600 font-semibold text-right max-w-xs">{creditError}</p>}
                    <button
                      onClick={handleFinishWizard}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 shadow-md"
                    >
                      <Icon name="pen-tool" size={16} /> Ký số & Ghi nhận
                    </button>
                  </div>
                </div>
              </div>
            )}

            {step === 8 && (
              <div className="fade-in text-center space-y-6">
                <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                  <Icon name="check" size={40} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-800 mb-1">Ghi nhận Thành công!</h3>
                  <p className="text-slate-500">Tài liệu đã được ký số và đưa lên mạng lưới Blockchain.</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm max-w-md mx-auto text-left overflow-hidden">
                  <div className="px-5 pt-5 pb-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Transaction Hash</span>
                      <span className="text-[10px] bg-green-100 text-green-700 px-2 py-1 rounded-full font-bold">ISSUED</span>
                    </div>
                    <p className="font-mono text-indigo-600 text-xs break-all">{txResult?.txHash}</p>
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="text-xs text-slate-500 uppercase font-bold">Thời gian</span>
                      <span className="text-sm font-medium">{txResult && new Date(txResult.timestamp).toLocaleString('vi-VN')}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="text-xs text-slate-500 uppercase font-bold">File ID</span>
                      <span className="text-sm font-medium">#{txResult?.fileId}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="text-xs text-slate-500 uppercase font-bold">Version</span>
                      <span className="text-sm font-bold text-indigo-700">v{txResult?.version}</span>
                    </div>
                  </div>

                  <div className="border-t border-slate-100">
                    <div className="px-5 py-4 flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
                      <span>Hồ sơ phát hành (v{txResult?.version})</span>
                      <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full">Snapshot Data</span>
                    </div>
                    <div className="px-5 pb-5 space-y-2 text-sm">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">Tổ chức phát hành</p>
                          <p className="font-bold text-slate-800">{business.name}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">Email định danh</p>
                          <p className="font-mono text-indigo-600 text-xs">{business.email}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">Phiên bản</p>
                          <p className="font-bold text-blue-600">v{txResult?.version}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">Domain</p>
                          <p className="text-slate-700">{business.domain}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">Trạng thái</p>
                          <p className="font-bold text-green-600">Valid / Active</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase">Loại tài liệu</p>
                          <p className="text-slate-800 font-semibold">{docLabel}</p>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-400 italic">
                        * Thông tin này được trích xuất trực tiếp từ ví tổ chức và sẽ được dùng để hiển thị cho bên tra cứu.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 justify-center pt-2">
                  <button onClick={() => setViewMode('dashboard')} className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-bold shadow-md">
                    Về Dashboard
                  </button>
                  <button
                    onClick={() => explorerPreview && setShowExplorerModal(true)}
                    disabled={!explorerPreview}
                    className="px-6 py-3 border border-slate-300 text-slate-600 rounded-lg font-bold disabled:opacity-50"
                  >
                    Xem trên Explorer
                  </button>
                </div>
              </div>
            )}
          </div>

          {showBlurPreview && (
            <div className="fixed inset-0 bg-black/60 z-30 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-lg font-bold text-slate-800">Mô phỏng hiển thị bị khóa</h3>
                  <button onClick={() => setShowBlurPreview(false)} className="text-slate-400 hover:text-slate-600">
                    <Icon name="x" size={16} />
                  </button>
                </div>
                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 min-h-[200px] flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex flex-col items-center justify-center">
                    <Icon name="lock" className="w-8 h-8 text-slate-400 mb-2" />
                    <p className="text-sm font-bold text-slate-500">Nội dung bị che mờ</p>
                  </div>
                  <div className="text-center opacity-50 blur-sm">
                    <Icon name="file-text" className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs text-slate-400">Người dùng chưa mua sẽ thấy dạng mờ.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {showExplorerModal && explorerPreview && (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-slate-200">
                <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-600 p-2 rounded-lg">
                      <Icon name="database" className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm uppercase tracking-widest text-slate-300">TrustChain Explorer</p>
                      <p className="font-bold text-lg leading-tight">Transaction Details</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="bg-green-900/30 text-green-200 text-[10px] px-2 py-1 rounded-full font-bold flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-green-400"></span> Testnet Live
                    </span>
                    <button onClick={() => setShowExplorerModal(false)} className="text-slate-300 hover:text-white">
                      <Icon name="x" className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-2xl font-bold text-slate-900">Transaction Details</h3>
                    <span className="bg-green-100 text-green-700 border border-green-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-green-500"></span> {explorerPreview.status}
                    </span>
                  </div>
                  <p className="text-slate-500 text-sm">Immutable on-chain record for document access verification.</p>

                  <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                      <h4 className="font-bold text-slate-800 flex items-center gap-2">
                        <Icon name="hash" className="w-4 h-4 text-slate-500" /> Transaction Overview
                      </h4>
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded-full">TrustChain Testnet</span>
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="col-span-full">
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Transaction Hash</p>
                        <p className="font-mono text-blue-700 text-sm break-all flex items-center gap-2">
                          {explorerPreview.hash}
                          <Icon name="copy" className="w-4 h-4 text-slate-400" />
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Status</p>
                        <p className="text-sm font-semibold text-green-600 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-green-500"></span> Confirmed
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Block Number</p>
                        <p className="font-mono text-sm text-slate-700 flex items-center gap-1">
                          <Icon name="box" className="w-4 h-4 text-slate-400" /> {explorerPreview.block}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Timestamp</p>
                        <p className="text-sm text-slate-700 flex items-center gap-1">
                          <Icon name="clock" className="w-4 h-4 text-slate-400" /> {explorerPreview.timestamp}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                      <Icon name="shield" className="w-4 h-4 text-blue-600" />
                      <h4 className="font-bold text-slate-800">Access Record (Verification Proof)</h4>
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-800">
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Beneficiary User</p>
                        <p className="font-mono text-blue-700">{business.name}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Smart Contract</p>
                        <p className="font-mono text-slate-700 flex items-center gap-1">0xAccessControl_v2</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Action</p>
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-green-100 text-green-800 text-xs font-bold border border-green-200">
                          <Icon name="check-circle" className="w-3 h-3" /> Access Granted
                        </span>
                      </div>
                      <div className="md:col-span-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Icon name="database" className="w-4 h-4 text-blue-500" />
                          <span className="text-xs font-bold text-blue-800 uppercase">Recorded On-chain Data</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase">Document ID</p>
                            <p className="font-mono font-bold">{explorerPreview.fileId}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase">Unlocked Tier</p>
                            <p className="font-bold">Snapshot</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase">Access Type</p>
                            <p className="font-bold text-green-600">PERMANENT</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase">Revocable</p>
                            <p className="font-bold">NO (Immutable)</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                      <Icon name="file-text" className="w-4 h-4 text-slate-500" />
                      <h4 className="font-bold text-slate-800">Document Snapshot</h4>
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-800">
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Document Name</p>
                        <p className="font-semibold">{explorerPreview.docName}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Version</p>
                        <p className="font-semibold text-blue-600">v{explorerPreview.version}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Issuer</p>
                        <p className="font-semibold">{explorerPreview.issuer}</p>
                        <p className="text-xs text-blue-600">{explorerPreview.domain}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Email</p>
                        <p className="font-mono text-xs text-indigo-600">{explorerPreview.email}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Trạng thái</p>
                        <p className="font-bold text-green-600">{explorerPreview.state}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-slate-500 font-bold mb-1">Loại tài liệu</p>
                        <p className="font-semibold">{explorerPreview.docType}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-8 fade-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Quản lý & Phát hành</h2>
          <p className="text-sm text-slate-500">Ký phát tài liệu, theo dõi trạng thái và xử lý thu hồi.</p>
        </div>
        <div className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg font-bold text-sm">Phí phát hành: {PUBLISH_COST} Token/file</div>
      </div>

      {flaggedFiles.length > 0 && (
        <div className="mb-6 bg-orange-50 border border-orange-200 rounded-lg p-4 flex items-start gap-3">
          <div className="bg-orange-100 p-2 rounded-full">
            <Icon name="alert-triangle" className="w-4 h-4 text-orange-600" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-orange-800">Có {flaggedFiles.length} tài liệu đang bị khiếu nại</p>
            <p className="text-sm text-orange-700">Xử lý sớm để đảm bảo uy tín tổ chức.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-slate-700 uppercase mb-3 flex items-center gap-2">
            <Icon name="fingerprint" size={14} /> Định danh tổ chức
          </h3>
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-[10px] uppercase text-slate-400 font-bold">Email (DID)</p>
              <p className="font-medium text-slate-800">{business.email}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-slate-400 font-bold">Domain</p>
              <p className="font-medium text-slate-800">{business.domain}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-slate-400 font-bold">Wallet</p>
              <p className="font-mono text-xs text-indigo-700 break-all bg-slate-50 px-2 py-1 rounded border border-slate-200">{business.wallet}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Phát hành tài liệu mới</h3>
            <p className="text-sm text-slate-500">Ký số, băm nội dung và ghi nhận blockchain.</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <button onClick={() => startWizard()} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-bold shadow-md flex items-center gap-2">
              <Icon name="pen-tool" size={16} /> Ký phát & ghi nhận
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-500 uppercase">Kho tài liệu & trạng thái</h3>
          <span className="text-[10px] text-slate-400">{ownedFiles.length} tài liệu</span>
        </div>
        {ownedFiles.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">Chưa có tài liệu nào được phát hành.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {ownedFiles
              .slice()
              .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
              .map((file) => (
                <div key={file.id} className="px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 hover:bg-slate-50">
                  <div>
                    <div className="font-medium text-slate-800 flex items-center gap-2">
                      {file.name}
                      <span className="bg-slate-200 text-slate-600 text-[9px] px-1.5 py-0.5 rounded font-bold">v{file.version || 1}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2">
                      <span>{new Date(file.timestamp).toLocaleString('vi-VN')}</span>
                      {file.supersedesId && <span className="text-indigo-500">Thay thế #{file.supersedesId}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 text-[10px] rounded-full font-bold uppercase tracking-wide ${statusBadge(file.status)}`}>
                      {file.status}
                    </span>
                    {(file.status === 'ACTIVE' || file.status === 'FLAGGED') && (
                      <>
                        <button onClick={() => startWizard(file)} className="p-1.5 hover:bg-blue-100 text-blue-600 rounded" title="Cập nhật phiên bản">
                          <Icon name="refresh-cw" size={14} />
                        </button>
                        <button onClick={() => initiateRevoke(file)} className="p-1.5 hover:bg-red-100 text-red-600 rounded" title="Thu hồi">
                          <Icon name="trash-2" size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {showRevokeModal && (
        <div className="fixed inset-0 bg-black/60 z-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">Thu hồi tài liệu</h3>
              <button onClick={() => setShowRevokeModal(false)} className="text-slate-400 hover:text-slate-600">
                <Icon name="x" size={16} />
              </button>
            </div>
            <p className="text-sm text-slate-500">Nhập lý do thu hồi cho tài liệu "{fileToRevoke?.name}".</p>
            <textarea
              rows={3}
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              className="w-full p-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowRevokeModal(false)} className="text-slate-500 hover:text-slate-700">Hủy</button>
              <button onClick={confirmRevoke} className="bg-red-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-red-700">Thu hồi</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublishFlow;
