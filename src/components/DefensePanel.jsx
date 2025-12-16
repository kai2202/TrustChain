import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileText,
  Info,
  Link as LinkIcon,
  Lock,
  Scale,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';

const CASE_OVERVIEW = {
  id: 'CASE-2025-089',
  type: 'Tài liệu giả mạo',
  risk: 'High',
  status: 'Đang rà soát',
  docId: 'DOC-FAKE-001',
  docName: 'BangTotNghiep_2025.pdf',
  reporter: 'Đại học A (kiểm tra)',
  createdAt: '2025-12-11 08:00',
};

const INITIAL_EVIDENCE = [
  {
    name: 'Legal_Letter_OrgA.pdf',
    type: 'PDF',
    uploadedAt: '2025-12-12 09:10',
    hash: '0xABCD...22EF',
    ledgerStatus: 'Đã ghi nhận on-chain',
    tx: '0x71C7...9A23',
    classification: 'Giấy uỷ quyền',
  },
  {
    name: 'Original_Scan.zip',
    type: 'ZIP',
    uploadedAt: '2025-12-12 09:25',
    hash: '0x9911...44AA',
    ledgerStatus: 'Đang chờ xác nhận',
    tx: '0x3A2B...11CC',
    classification: 'Tệp nguồn gốc',
  },
];

const TIMELINE = [
  { time: '08:00', actor: 'Hệ thống', action: 'Tạo yêu cầu tranh chấp', channel: 'Off-chain' },
  { time: '08:05', actor: 'Tổ chức', action: 'Soạn bản bào chữa đầu tiên', channel: 'Off-chain' },
  { time: '08:10', actor: 'Hệ thống', action: 'Ghi hash lên chuỗi', channel: 'On-chain', tx: '0x71C7...9A23' },
  { time: '08:30', actor: 'Người khiếu nại', action: 'Nộp chứng cứ phản biện', channel: 'Off-chain' },
];

const TRUST_IMPACT = {
  documentStatus: 'Tạm đình chỉ',
  trustScore: '-12 điểm (tạm thời)',
  visibility: 'Hạn chế hiển thị',
};

const RISK_COLORS = {
  High: 'bg-red-50 text-red-700 border-red-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const STATUS_COLORS = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'Under Review': 'bg-orange-50 text-orange-700 border-orange-200',
  Escalated: 'bg-orange-50 text-orange-800 border-orange-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Đang rà soát': 'bg-orange-50 text-orange-700 border-orange-200',
  'Đã ghi quyết định': 'bg-blue-50 text-blue-700 border-blue-200',
};

const EvidenceBadge = ({ text, tone }) => (
  <span className={`px-2 py-1 rounded-full text-[11px] font-semibold border ${tone}`}>{text}</span>
);

const DefensePanel = ({ viewerRole = 'auditor', files = [], onResolveDispute, onDefenseSubmit }) => {
  const [caseOverview, setCaseOverview] = useState(null);
  const [trustImpact, setTrustImpact] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [defenseStatement, setDefenseStatement] = useState('');
  const [uploads, setUploads] = useState(INITIAL_EVIDENCE);
  const [defenseSubmitted, setDefenseSubmitted] = useState(false);
  const [decision, setDecision] = useState({ outcome: '', reason: '', escalate: false, requestMore: false });
  const [decisionSaved, setDecisionSaved] = useState(false);
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [waitingSelection, setWaitingSelection] = useState(false);

  const canReview = useMemo(() => ['auditor', 'admin', 'legal'].includes(viewerRole), [viewerRole]);

  const shorten = (hash) => (hash?.length > 12 ? `${hash.slice(0, 6)}...${hash.slice(-4)}` : hash || 'N/A');

  const orderedFiles = useMemo(() => {
    if (!files.length) return [];
    return files
      .slice()
      .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
  }, [files]);

  const targetFile = useMemo(() => {
    if (!orderedFiles.length) return null;
    if (selectedCaseId) {
      return orderedFiles.find((f) => String(f.id) === selectedCaseId) || null;
    }
    return null;
  }, [orderedFiles, selectedCaseId]);

  const hasDefenseLog = useMemo(() => (targetFile?.auditLog || []).some((log) => log.type === 'DEFENSE_SUBMITTED'), [targetFile]);
  const isDefenseLocked = defenseSubmitted || hasDefenseLog;

  const disputes = useMemo(
    () =>
      orderedFiles
        .filter((f) => ['FLAGGED', 'REVOKED', 'SUPERSEDED'].includes(f.status) || (f.auditLog || []).some((log) => log.type === 'COMPLAINT'))
        .map((f) => ({
          id: String(f.id),
          label: `${f.name} — ${f.status}`,
        })),
    [orderedFiles]
  );

  const derivedCase = useMemo(() => {
    if (!targetFile) return null;
    const createdAt = new Date(targetFile.timestamp || Date.now());
    const baseId = `CASE-${createdAt.getFullYear()}-${String(targetFile.id || '').slice(-3).padStart(3, '0')}`;

    const statusMap = {
      FLAGGED: 'Đang rà soát',
      REVOKED: 'Đã ghi quyết định',
      SUPERSEDED: 'Đang rà soát',
      ACTIVE: 'Đang rà soát',
    };

    const typeMap = {
      FLAGGED: 'Nội dung bị khiếu nại',
      REVOKED: 'Thu hồi truy cập',
      SUPERSEDED: 'Bản cũ cần rà soát',
      ACTIVE: 'Tra cứu hợp lệ',
    };

    const riskMap = {
      FLAGGED: 'Medium',
      REVOKED: 'High',
      SUPERSEDED: 'Medium',
      ACTIVE: 'Low',
    };

    const baseTimeline = [
      {
        date: createdAt.toISOString(),
        time: createdAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        actor: targetFile.owner || 'Tổ chức',
        action: 'Ký phát / ghi nhận tài liệu',
        channel: 'On-chain',
        tx: shorten(targetFile.currentHash || targetFile.originalHash || ''),
      },
    ];

    const auditEvents = (targetFile.auditLog || []).map((log) => {
      const time = log.timestamp ? new Date(log.timestamp) : createdAt;
      const base = {
        date: time.toISOString(),
        time: time.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      };
      if (log.type === 'COMPLAINT') return { ...base, actor: log.actor || 'Người khiếu nại', action: log.reason || 'Báo cáo tranh chấp', channel: 'Off-chain' };
      if (log.type === 'DEFENSE_SUBMITTED') return { ...base, actor: log.actor || 'Tổ chức', action: log.note || 'Đã nộp bản bào chữa', channel: 'Off-chain' };
      if (log.type === 'REVOKE') return { ...base, actor: log.author || targetFile.owner || 'Tổ chức', action: log.reason || 'Thu hồi tài liệu', channel: 'On-chain', tx: shorten(targetFile.currentHash || '') };
      if (log.type === 'SUPERSEDED') return { ...base, actor: log.actor || targetFile.owner || 'Tổ chức', action: 'Đã có phiên bản mới', channel: 'On-chain', tx: shorten(log.supersededBy || targetFile.supersededById || '') };
      if (log.type === 'PUBLISH') return { ...base, actor: log.actor || targetFile.owner || 'Tổ chức', action: log.reason || 'Phát hành phiên bản mới', channel: 'On-chain', tx: shorten(targetFile.currentHash || '') };
      return { ...base, actor: log.actor || 'Hệ thống', action: log.reason || 'Bản ghi kiểm toán', channel: 'Off-chain' };
    });

    const derivedTimeline = [...baseTimeline, ...auditEvents].sort((a, b) => new Date(a.date) - new Date(b.date));

    const uploadsList = [
      {
        name: targetFile.name,
        type: (targetFile.docType || 'FILE').toUpperCase(),
        uploadedAt: createdAt.toISOString().replace('T', ' ').slice(0, 16),
        hash: targetFile.currentHash || targetFile.originalHash || '0x...',
        ledgerStatus: ['FLAGGED', 'REVOKED'].includes(targetFile.status) ? 'Đang rà soát' : 'Đã ghi nhận on-chain',
        tx: shorten(targetFile.currentHash || targetFile.originalHash || '0x...'),
        classification: 'Bản gốc',
      },
    ];

    if (targetFile.previewHash) {
      uploadsList.push({
        name: `${targetFile.name} (Preview)`,
        type: 'PREVIEW',
        uploadedAt: createdAt.toISOString().replace('T', ' ').slice(0, 16),
        hash: targetFile.previewHash,
        ledgerStatus: 'Đã ghi nhận on-chain',
        tx: shorten(targetFile.previewHash),
        classification: 'Hiển thị công khai',
      });
    }

    const trustImpactMap = {
      REVOKED: { documentStatus: 'Thu hồi', trustScore: '-20 điểm', visibility: 'Ẩn công khai' },
      FLAGGED: { documentStatus: 'Tạm đình chỉ', trustScore: '-12 điểm (tạm thời)', visibility: 'Hạn chế hiển thị' },
      SUPERSEDED: { documentStatus: 'Bản cũ (ẩn)', trustScore: '-5 điểm', visibility: 'Chuyển hướng bản mới' },
      ACTIVE: { documentStatus: 'Hợp lệ', trustScore: '+10 điểm', visibility: 'Công khai' },
    };

    return {
      overview: {
        id: baseId,
        type: typeMap[targetFile.status] || typeMap.ACTIVE,
        risk: riskMap[targetFile.status] || riskMap.ACTIVE,
        status: statusMap[targetFile.status] || statusMap.ACTIVE,
        docId: targetFile.id || 'DOC',
        docName: targetFile.name,
        reporter: targetFile.issuer || targetFile.owner || 'Hệ thống',
        createdAt: createdAt.toISOString().replace('T', ' ').slice(0, 16),
      },
      timeline: derivedTimeline,
      uploads: uploadsList,
      trustImpact: trustImpactMap[targetFile.status] || trustImpactMap.ACTIVE,
      refreshKey: `${targetFile.id || 'x'}-${targetFile.status}-${(targetFile.auditLog || []).length}`,
    };
  }, [targetFile, shorten]);

  useEffect(() => {
    if (!derivedCase) return;
    setCaseOverview(derivedCase.overview);
    setTimeline(derivedCase.timeline);
    setUploads(derivedCase.uploads);
    setTrustImpact(derivedCase.trustImpact);
    setDefenseSubmitted(hasDefenseLog);
    setDefenseStatement('');
    setDecisionSaved(false);
    setDecision({ outcome: '', reason: '', escalate: false, requestMore: false });
    setWaitingSelection(false);
  }, [derivedCase?.refreshKey, hasDefenseLog]);

  const handleUpload = (event) => {
    if (!event.target.files?.length) return;
    const now = new Date();
    const newItems = Array.from(event.target.files).map((file) => ({
      name: file.name,
      type: file.name.split('.').pop()?.toUpperCase() || 'FILE',
      uploadedAt: now.toISOString().replace('T', ' ').slice(0, 16),
      hash: shorten(Math.random().toString(16).slice(2, 10)).replace('..', '...'),
      ledgerStatus: 'Pending',
      tx: '—',
      classification: 'Other',
    }));
    setUploads((prev) => [...prev, ...newItems]);
  };

  const handleClassification = (idx, value) => {
    setUploads((prev) => prev.map((item, i) => (i === idx ? { ...item, classification: value } : item)));
  };

  const submitDefense = () => {
    if (!defenseStatement.trim()) return;
    setDefenseSubmitted(true);
    const now = new Date();
    setCaseOverview((prev) => ({ ...prev, status: 'Đang rà soát' }));
    setTimeline((prev) => [
      ...prev,
      {
        time: now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        actor: 'Tổ chức',
        action: 'Đã nộp bản bào chữa',
        channel: 'Off-chain',
      },
    ]);

    if (onDefenseSubmit && targetFile?.id) {
      onDefenseSubmit(targetFile.id, defenseStatement.trim());
    }
  };

  const submitDecision = () => {
    if (!decision.outcome || !decision.reason.trim()) return;
    setDecisionSaved(true);
    const now = new Date();
    const txStub = shorten(Math.random().toString(16).slice(2, 10)).replace('..', '...');
    setCaseOverview((prev) => ({ ...prev, status: 'Đã ghi quyết định' }));
    setTrustImpact({ documentStatus: 'Khôi phục tạm', trustScore: '+5 điểm (tạm thời)', visibility: 'Công khai (có lưu vết)' });
    setUploads((prev) =>
      prev.map((item, idx) =>
        idx === 0
          ? { ...item, ledgerStatus: 'Đã ghi nhận on-chain', tx: txStub }
          : item
      )
    );
    setTimeline((prev) => [
      ...prev,
      {
        time: now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        actor: 'Auditor',
        action: `Quyết định: ${decision.outcome}`,
        channel: 'On-chain',
        tx: txStub,
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <ShieldCheck className="w-4 h-4 text-indigo-600" /> Chọn hồ sơ tranh chấp
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50">Chỉ xem</span>
            {waitingSelection && <span className="px-2 py-1 rounded-lg border border-amber-200 bg-amber-50 text-amber-700">Đang chờ chọn hồ sơ</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <select
            value={selectedCaseId}
            onChange={(e) => { setSelectedCaseId(e.target.value); setWaitingSelection(false); }}
            className="min-w-[260px] rounded-lg border border-slate-200 p-2 text-sm bg-white"
          >
            <option value="">-- Chọn hồ sơ tranh chấp --</option>
            {disputes.map((d) => (
              <option key={d.id} value={d.id}>{d.label}</option>
            ))}
          </select>
          {!disputes.length && <span className="text-xs text-slate-500">Không có tranh chấp nào trong dữ liệu hiện tại.</span>}
        </div>
      </div>

      {!caseOverview ? (
        <div className="bg-slate-50 border border-dashed border-slate-200 rounded-xl p-6 text-center text-sm text-slate-600">
          Chưa chọn hồ sơ. Vui lòng chọn một tranh chấp để xem tổng quan, dòng thời gian và bằng chứng.
        </div>
      ) : (
        <>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm min-w-[300px]">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase">Tổng quan tranh chấp</p>
                <p className="text-lg font-bold text-slate-900">{caseOverview.id}</p>
                <p className="text-sm text-slate-500">Blockchain lưu dấu vết; quyết định do con người phê duyệt.</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50">Chỉ xem</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-[11px] text-slate-500 font-semibold">Loại khiếu nại</p>
                <p className="font-semibold text-slate-900">{caseOverview.type}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-[11px] text-slate-500 font-semibold">Mức rủi ro</p>
                <EvidenceBadge text={caseOverview.risk === 'High' ? 'Cao' : caseOverview.risk === 'Medium' ? 'Trung bình' : 'Thấp'} tone={RISK_COLORS[caseOverview.risk]} />
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-[11px] text-slate-500 font-semibold">Trạng thái</p>
                <EvidenceBadge text={caseOverview.status} tone={STATUS_COLORS[caseOverview.status] || 'bg-slate-50 text-slate-700 border-slate-200'} />
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-[11px] text-slate-500 font-semibold">Tài liệu</p>
                <p className="font-semibold text-slate-900">{caseOverview.docId}</p>
                <p className="text-xs text-slate-500">{caseOverview.docName}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-[11px] text-slate-500 font-semibold">Bên báo cáo</p>
                <p className="font-semibold text-slate-900">{caseOverview.reporter}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-[11px] text-slate-500 font-semibold">Thời điểm tạo</p>
                <p className="font-semibold text-slate-900">{caseOverview.createdAt}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 min-w-[300px]">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">Nộp bản bào chữa</p>
                <p className="text-sm text-slate-500">Nội dung có thể được dùng cho kiểm toán pháp lý và tuân thủ.</p>
                <div className="flex flex-wrap items-center gap-2">
                  {isDefenseLocked && <EvidenceBadge text="Đã nộp bào chữa" tone="bg-emerald-50 text-emerald-700 border-emerald-200" />}
                  <EvidenceBadge text={isDefenseLocked ? 'Đã khoá sau khi nộp' : 'Bản nháp'} tone={isDefenseLocked ? 'bg-slate-800 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'} />
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">Bản bào chữa *</label>
              <textarea
                value={defenseStatement}
                onChange={(e) => setDefenseStatement(e.target.value)}
                disabled={isDefenseLocked}
                placeholder="Trình bày lập luận và căn cứ pháp lý cho tranh chấp này…"
                className="w-full min-h-[120px] rounded-lg border border-slate-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-50"
              />
              <p className="text-[11px] text-slate-500">Hỗ trợ bullet, liên kết; bắt buộc trước khi gửi.</p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-700">Tải lên chứng cứ</p>
                <p className="text-[11px] text-slate-500">PDF, DOCX, hình ảnh, ZIP</p>
              </div>
              <label className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center gap-2 text-sm cursor-pointer transition ${
                isDefenseLocked ? 'bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200' : 'border-slate-300 hover:border-indigo-400'
              }`}>
                <UploadCloud className="w-5 h-5 text-slate-400" />
                <span>{isDefenseLocked ? 'Bản nộp đã khoá. Muốn bổ sung, tạo bản ghi mới.' : 'Kéo thả hoặc chọn tệp để tải lên'}</span>
                <input type="file" className="hidden" multiple disabled={isDefenseLocked} onChange={handleUpload} />
              </label>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {uploads.map((file, idx) => (
                  <div key={`${file.name}-${idx}`} className="grid grid-cols-1 md:grid-cols-12 gap-3 px-3 py-3 items-center text-sm">
                    <div className="md:col-span-3">
                      <p className="font-semibold text-slate-900 flex items-center gap-2"><FileText className="w-4 h-4 text-slate-500" /> {file.name}</p>
                      <p className="text-[11px] text-slate-500">{file.type}</p>
                    </div>
                    <div className="md:col-span-2 text-slate-700">{file.uploadedAt}</div>
                    <div className="md:col-span-3 flex flex-col gap-1">
                      <p className="text-xs text-slate-500">Phân loại</p>
                      <select
                        value={file.classification}
                        onChange={(e) => handleClassification(idx, e.target.value)}
                        disabled={isDefenseLocked}
                        className="rounded-lg border border-slate-200 text-sm p-2 bg-white disabled:bg-slate-50"
                      >
                        <option>Bằng chứng sở hữu / hợp đồng</option>
                        <option>Giấy uỷ quyền</option>
                        <option>Tệp nguồn gốc</option>
                        <option>Tuyên bố pháp lý</option>
                        <option>Khác</option>
                      </select>
                    </div>
                    <div className="md:col-span-2 flex flex-col gap-1">
                      <p className="text-xs text-slate-500">Hash</p>
                      <span className="font-mono text-xs text-slate-800">{shorten(file.hash)}</span>
                    </div>
                    <div className="md:col-span-2 flex flex-col gap-1">
                      <p className="text-xs text-slate-500">Ledger</p>
                      <EvidenceBadge text={file.ledgerStatus} tone={/recorded|đã ghi/i.test(file.ledgerStatus) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'} />
                      <button
                        type="button"
                        className="text-[11px] text-indigo-600 font-semibold flex items-center gap-1"
                        onClick={() => window.open('https://etherscan.io/', '_blank', 'noopener')}
                      >
                        <LinkIcon className="w-3 h-3" /> {file.tx || 'Explorer'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500">Only cryptographic proofs are stored on-chain. Files remain off-chain. No wallet signing required (gas sponsored).</p>
              <button
                type="button"
                onClick={submitDefense}
                disabled={isDefenseLocked || !defenseStatement.trim()}
                className={`px-4 py-2 rounded-lg text-sm font-semibold shadow-sm ${
                  isDefenseLocked || !defenseStatement.trim()
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {isDefenseLocked ? 'Đã nộp' : 'Nộp bản bào chữa'}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm lg:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">Dòng thời gian — Chứng cứ & hành động</p>
                <EvidenceBadge text="Chỉ xem" tone="bg-slate-50 text-slate-700 border-slate-200" />
              </div>
              <div className="relative ml-3">
                <div className="absolute left-3 top-0 bottom-0 w-px bg-slate-200" aria-hidden />
                <div className="space-y-4">
                  {timeline.map((item, idx) => (
                    <div key={idx} className="pl-6 relative">
                      <span className="absolute left-0 top-1.5 w-3 h-3 rounded-full bg-indigo-500 shadow"></span>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Clock3 className="w-3 h-3" /> {item.time}
                        <EvidenceBadge text={item.channel} tone={item.channel === 'On-chain' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-700 border-slate-200'} />
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{item.action}</p>
                      <p className="text-xs text-slate-600">Tác nhân: {item.actor} {item.tx ? `• Tx: ${item.tx}` : ''}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 min-w-[280px]">
              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <Scale className="w-4 h-4 text-indigo-600" /> Quyết định của kiểm duyệt (hạn chế)
              </div>
              {!canReview && (
                <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-slate-400" /> Chỉ hiển thị cho auditor / legal / admin.
                </div>
              )}
              <fieldset className="space-y-2" disabled={!canReview || decisionSaved}>
                {['Bác tranh chấp', 'Chấp nhận một phần', 'Xác nhận tranh chấp'].map((option) => (
                  <label key={option} className="flex items-center gap-2 text-sm text-slate-800">
                    <input
                      type="radio"
                      name="decision"
                      value={option}
                      checked={decision.outcome === option}
                      onChange={(e) => setDecision((prev) => ({ ...prev, outcome: e.target.value }))}
                      className="accent-indigo-600"
                    />
                    {option}
                  </label>
                ))}
              </fieldset>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">Lý do quyết định *</label>
                <textarea
                  value={decision.reason}
                  onChange={(e) => setDecision((prev) => ({ ...prev, reason: e.target.value }))}
                  disabled={!canReview || decisionSaved}
                  className="w-full min-h-[90px] rounded-lg border border-slate-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-50"
                  placeholder="Giải thích ngắn gọn, ghi rõ cơ sở pháp lý và bằng chứng liên quan."
                />
                <div className="flex items-center gap-3 text-xs text-slate-700">
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={decision.escalate}
                      onChange={(e) => setDecision((prev) => ({ ...prev, escalate: e.target.checked }))}
                      disabled={!canReview || decisionSaved}
                      className="accent-indigo-600"
                    />
                    Chuyển lên pháp chế
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={decision.requestMore}
                      onChange={(e) => setDecision((prev) => ({ ...prev, requestMore: e.target.checked }))}
                      disabled={!canReview || decisionSaved}
                      className="accent-indigo-600"
                    />
                    Yêu cầu bổ sung chứng cứ
                  </label>
                </div>
              </div>
              <button
                type="button"
                onClick={submitDecision}
                disabled={!canReview || !decision.outcome || !decision.reason.trim() || decisionSaved}
                className={`w-full py-2 rounded-lg text-sm font-semibold shadow-sm ${
                  !canReview || !decision.outcome || !decision.reason.trim() || decisionSaved
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {decisionSaved ? 'Quyết định đã ghi' : 'Ghi nhận quyết định (không thể sửa)'}
              </button>
              <p className="text-[11px] text-slate-500 flex items-start gap-1">
                <Info className="w-3 h-3 mt-0.5" /> Quyết định sau khi nộp sẽ được băm và lưu dấu trên ledger, đồng bộ trạng thái toàn hệ thống.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm min-w-[260px]">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Chỉ báo bằng chứng blockchain</p>
              <div className="space-y-3 mt-3">
                {uploads.map((file, idx) => (
                  <div key={`proof-${idx}`} className="p-3 rounded-lg border border-slate-100 bg-slate-50">
                    <div className="flex items-center justify-between text-sm font-semibold text-slate-800">
                      <span>{file.name}</span>
                      <EvidenceBadge text={file.ledgerStatus} tone={/recorded|đã ghi/i.test(file.ledgerStatus) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Hash: {shorten(file.hash)}</p>
                    <div className="text-xs text-indigo-600 font-semibold flex items-center gap-1">
                      <LinkIcon className="w-3 h-3" />
                      <button type="button" onClick={() => window.open('https://etherscan.io/', '_blank', 'noopener')}>Tx: {file.tx}</button>
                    </div>
                    <p className="text-[11px] text-slate-500">Thời gian: {file.uploadedAt}</p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 mt-3">Chỉ băm mật mã được lưu on-chain; tệp nằm off-chain.</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm md:col-span-2 min-w-[300px]">
              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <ShieldCheck className="w-4 h-4 text-indigo-600" /> Trạng thái & tác động tin cậy
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 text-sm">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[11px] text-slate-500 font-semibold">Trạng thái tài liệu</p>
                  <p className="font-semibold text-slate-900">{trustImpact.documentStatus}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[11px] text-slate-500 font-semibold">Điểm tin cậy</p>
                  <p className="font-semibold text-slate-900">{trustImpact.trustScore}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-[11px] text-slate-500 font-semibold">Hiển thị</p>
                  <p className="font-semibold text-slate-900">{trustImpact.visibility}</p>
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-500 space-y-1">
                <p>Chứng cứ (sự thật) và quyết định (phán đoán con người) được tách bạch.</p>
                <p>Mọi thao tác đều đóng dấu thời gian; chỉnh sửa tạo bản ghi mới. Không cần ký ví.</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DefensePanel;
