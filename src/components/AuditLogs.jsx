import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Box,
  Clock3,
  Database,
  FileCheck2,
  FileText,
  Filter,
  Link as LinkIcon,
  ListFilter,
  Lock,
  Search,
  ShieldCheck,
  ShieldHalf,
  ShieldX,
  TerminalSquare,
  TimerReset,
  Upload,
  User,
  Workflow,
} from 'lucide-react';
import DefensePanel from './DefensePanel';

const FALLBACK_SUMMARY = [
  { label: 'Tổng hành động', value: 0, sub: '30 ngày gần nhất', icon: Activity, tone: 'blue' },
  { label: 'Ghi nhận on-chain', value: '0%', sub: 'Đồng bộ ledger', icon: LinkIcon, tone: 'purple' },
  { label: 'Dispute mở', value: 0, sub: 'Cần xử lý', icon: AlertTriangle, tone: 'orange' },
  { label: 'Thời gian xử lý', value: '-', sub: 'Avg. block time', icon: Clock3, tone: 'teal' },
];

const toneClass = {
  blue: 'bg-blue-50 border-blue-100 text-blue-700',
  purple: 'bg-purple-50 border-purple-100 text-purple-700',
  orange: 'bg-orange-50 border-orange-100 text-orange-700',
  teal: 'bg-teal-50 border-teal-100 text-teal-700',
};

const statusBadge = {
  Success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Failed: 'bg-red-50 text-red-700 border-red-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'Under Review': 'bg-orange-50 text-orange-700 border-orange-200',
  Resolved: 'bg-blue-50 text-blue-700 border-blue-200',
};

const statusLabel = {
  Success: 'Thành công',
  Confirmed: 'Đã xác nhận',
  Failed: 'Thất bại',
  Pending: 'Đang chờ',
  'Under Review': 'Đang rà soát',
  Resolved: 'Đã xử lý',
};

const severityLabel = {
  High: 'Cao',
  Medium: 'Trung bình',
  Low: 'Thấp',
};

const decisionLabel = {
  Resolved: 'Đã xử lý',
  'Under Review': 'Đang rà soát',
  Pending: 'Đang chờ',
};

const createSeededRandom = (seed) => {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

const Tag = ({ text, tone }) => (
  <span className={`px-2 py-1 rounded-full text-[11px] font-semibold border ${toneClass[tone] || 'bg-slate-50 border-slate-200 text-slate-600'}`}>
    {text}
  </span>
);

const Status = ({ text }) => (
  <span className={`px-2 py-1 rounded-full text-[11px] font-semibold border ${statusBadge[text] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>
    {statusLabel[text] || text}
  </span>
);

const AuditLogs = ({ files = [] }) => {
  const [activeTab, setActiveTab] = useState('summary');
  const [query, setQuery] = useState('');
  const [selectedCase, setSelectedCase] = useState(null);
  const [disputeState, setDisputeState] = useState([]);

  const dailySeed = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return parseInt(today, 10) || Date.now();
  }, []);

  const trafficSeries = useMemo(() => {
    const rand = createSeededRandom(dailySeed);
    const points = [];
    let current = 55 + Math.floor(rand() * 25); // start between 55-79
    for (let i = 0; i < 7; i += 1) {
      current += Math.round((rand() - 0.5) * 18); // vary up/down
      current = clamp(current, 35, 95);
      points.push(current);
    }
    return points;
  }, [dailySeed]);

  const trafficStats = useMemo(() => {
    if (!trafficSeries.length) {
      return { peak: 0, trough: 0, avg: 0, total: 0, trend: 0 };
    }
    const peak = Math.max(...trafficSeries);
    const trough = Math.min(...trafficSeries);
    const total = trafficSeries.reduce((acc, n) => acc + n, 0);
    const avg = Math.round(total / trafficSeries.length);
    const trend = trafficSeries[trafficSeries.length - 1] - trafficSeries[0];
    return { peak, trough, avg, total, trend };
  }, [trafficSeries]);

  const trafficShapes = useMemo(() => {
    if (!trafficSeries.length) return { points: '', area: '' };
    const max = Math.max(...trafficSeries, 100);
    const step = 100 / Math.max(trafficSeries.length - 1, 1);
    const points = trafficSeries
      .map((v, idx) => {
        const x = idx * step;
        const y = 100 - (v / max) * 100;
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');
    let area = 'M 0 100 ';
    trafficSeries.forEach((v, idx) => {
      const x = idx * step;
      const y = 100 - (v / max) * 100;
      area += `L ${x.toFixed(2)} ${y.toFixed(2)} `;
    });
    area += 'L 100 100 Z';
    return { points, area };
  }, [trafficSeries]);

  const sampleFiles = useMemo(() => {
    if (!files.length) return [];
    return files
      .slice()
      .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
  }, [files]);

  const summaryStats = useMemo(() => {
    if (!sampleFiles.length) return FALLBACK_SUMMARY;
    const total = sampleFiles.length;
    const disputes = sampleFiles.filter((f) => (f.auditLog || []).some((l) => l.type === 'COMPLAINT')).length;
    const onchain = Math.min(100, Math.round((sampleFiles.filter((f) => f.status === 'ACTIVE').length / total) * 100));
    return [
      { label: 'Tổng tài liệu', value: total, sub: 'Kho tài liệu & trạng thái', icon: Activity, tone: 'blue' },
      { label: 'Ghi nhận on-chain', value: `${onchain}%`, sub: 'Đồng bộ ledger', icon: LinkIcon, tone: 'purple' },
      { label: 'Dispute mở', value: disputes, sub: 'Cần xử lý', icon: AlertTriangle, tone: 'orange' },
      { label: 'Thời gian xử lý', value: '—', sub: 'Avg. block time', icon: Clock3, tone: 'teal' },
    ];
  }, [sampleFiles]);

  const activityLogs = useMemo(() => {
    if (!sampleFiles.length) return [];
    return sampleFiles.map((f, idx) => ({
      id: `LOG-${idx + 1}`.padStart(7, '0'),
      time: new Date(f.timestamp).toLocaleString('vi-VN'),
      actor: f.owner || 'Organization',
      role: 'Tổ chức',
      action: 'Tải lên tài liệu',
      target: f.name,
      result: f.status === 'REVOKED' ? 'Failed' : 'Success',
      source: 'Cổng web',
    }));
  }, [sampleFiles]);

  const ledgerRecords = useMemo(() => {
    if (!sampleFiles.length) return [];
    return sampleFiles.map((f, idx) => ({
      id: `BC-${idx + 1}`.padStart(6, '0'),
      time: new Date(f.timestamp).toLocaleString('vi-VN'),
      txHash: f.currentHash || f.originalHash || '0x...',
      block: 18230000 + idx * 11,
      type: f.status === 'REVOKED' ? 'Tài liệu bị thu hồi' : f.status === 'SUPERSEDED' ? 'Phiên bản thay thế' : 'Tài liệu phát hành',
      docId: f.id,
      status: f.status === 'REVOKED' ? 'Failed' : 'Confirmed',
    }));
  }, [sampleFiles]);

  const disputesData = useMemo(() => {
    if (!sampleFiles.length) return [];
    const flagged = sampleFiles.filter((f) => ['FLAGGED', 'REVOKED', 'SUPERSEDED'].includes(f.status));
    const complained = sampleFiles.filter((f) => (f.auditLog || []).some((l) => l.type === 'COMPLAINT'));
    const merged = [...flagged, ...complained].filter(Boolean);

    return merged.slice(0, 12).map((f, idx) => {
      const hasDefense = (f.auditLog || []).some((l) => l.type === 'DEFENSE_SUBMITTED');
      const resolved = (f.auditLog || []).some((l) => l.type === 'DISPUTE_RESOLVED');
      const status = resolved ? 'Resolved' : hasDefense ? 'Pending' : idx === 0 ? 'Under Review' : idx === 1 ? 'Pending' : 'Resolved';
      const severity = resolved ? 'Low' : hasDefense ? 'Medium' : idx === 0 ? 'High' : idx === 1 ? 'Medium' : 'Low';
      return {
        id: `CASE-${new Date().getFullYear()}-${90 + idx}-${f.id}`,
        type:
          f.status === 'FLAGGED'
            ? 'Content Dispute'
            : f.status === 'REVOKED'
            ? 'Revocation Review'
            : f.status === 'SUPERSEDED'
            ? 'Version Conflict'
            : 'Content Dispute',
        reporter: f.issuer || f.owner || 'System',
        docId: f.name,
        status,
        severity,
        date: new Date(f.timestamp).toLocaleDateString('vi-VN'),
        decisions: resolved
          ? [{ time: new Date().toLocaleString('vi-VN'), by: 'Kiểm toán', outcome: 'Resolved', note: 'Đã đánh dấu xử lý từ bào chữa.' }]
          : hasDefense
          ? [{ time: new Date().toLocaleString('vi-VN'), by: 'Tổ chức', outcome: 'Pending', note: 'Đã nộp bản bào chữa, chờ kiểm duyệt.' }]
          : idx === 2
          ? [{ time: new Date(f.timestamp).toLocaleString('vi-VN'), by: 'Compliance', outcome: 'Resolved', note: 'Snapshot archived and signer notified.' }]
          : [],
        timeline: [
          { time: '08:00', event: 'Tải lên', source: 'Off-chain', icon: Upload },
          { time: '08:05', event: 'Hash ghi lên ledger', source: 'Ledger', icon: LinkIcon },
          { time: '09:00', event: 'Báo cáo sai lệch nội dung', source: 'Off-chain', icon: AlertTriangle },
        ],
      };
    });
  }, [sampleFiles]);

  useEffect(() => {
    // Merge to keep decisions/status if already set in state
    setDisputeState((prev) => {
      const next = disputesData.map((item) => {
        const existing = prev.find((p) => p.docId === item.docId || p.id === item.id);
        if (!existing) return item;
        // Prefer resolved from item (derived) to ensure sync with defense updates
        const mergedStatus = item.status === 'Resolved' ? 'Resolved' : existing.status || item.status;
        const mergedDecisions = item.decisions?.length ? item.decisions : existing.decisions || [];
        return { ...item, status: mergedStatus, decisions: mergedDecisions };
      });
      return next;
    });
  }, [disputesData]);

  useEffect(() => {
    if (!disputeState.length) {
      setSelectedCase(null);
      return;
    }
    const currentExists = disputeState.find((d) => d.id === selectedCase?.id);
    if (currentExists && currentExists !== selectedCase) {
      setSelectedCase(currentExists);
    }
    if (!currentExists) {
      setSelectedCase(disputeState[0]);
    }
  }, [disputeState, selectedCase]);

  const pendingDispute = useMemo(
    () => disputeState.find((d) => d.status === 'Under Review' || d.status === 'Pending'),
    [disputeState]
  );

  const handleFocusDispute = () => {
    if (pendingDispute) {
      setSelectedCase(pendingDispute);
    }
    setActiveTab('disputes');
  };

  const handleResolveCase = () => {
    if (!selectedCase) return;
    const resolution = {
      time: new Date().toLocaleString('vi-VN'),
      by: 'Kiểm toán',
      outcome: 'Resolved',
      note: 'Đã cập nhật trạng thái và lưu dấu vết.',
    };
    setDisputeState((prev) =>
      prev.map((d) => (d.id === selectedCase.id ? { ...d, status: 'Resolved', decisions: [...(d.decisions || []), resolution] } : d))
    );
    setSelectedCase((prev) => (prev ? { ...prev, status: 'Resolved', decisions: [...(prev.decisions || []), resolution] } : prev));
  };

  const handleReopenCase = () => {
    if (!selectedCase) return;
    setDisputeState((prev) => prev.map((d) => (d.id === selectedCase.id ? { ...d, status: 'Under Review' } : d)));
    setSelectedCase((prev) => (prev ? { ...prev, status: 'Under Review' } : prev));
  };

  const filteredLogs = useMemo(
    () =>
      (activityLogs || []).filter(
        (log) =>
          log.id.toLowerCase().includes(query.toLowerCase()) ||
          log.actor.toLowerCase().includes(query.toLowerCase()) ||
          log.target.toLowerCase().includes(query.toLowerCase())
      ),
    [query, activityLogs]
  );

  const renderSummary = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryStats.map((item) => {
          const IconCmp = item.icon;
          return (
            <div key={item.label} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between min-w-[220px]">
              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase">{item.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{item.value}</p>
                <p className="text-xs text-slate-400 mt-1">{item.sub}</p>
              </div>
              <span className={`p-3 rounded-lg border ${toneClass[item.tone]}`}>
                <IconCmp className="w-5 h-5" />
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-slate-800 font-semibold">
              <Activity className="w-4 h-4 text-blue-600" /> Lưu lượng hệ thống (7 ngày)
            </div>
            <Tag text="Trực tiếp" tone="blue" />
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] text-slate-600 mb-2">
            <span className="px-2 py-1 rounded-md border border-blue-100 bg-blue-50 text-blue-700">Trung bình: {trafficStats.avg}% tải</span>
            <span className="px-2 py-1 rounded-md border border-emerald-100 bg-emerald-50 text-emerald-700">Đỉnh: {trafficStats.peak}%</span>
            <span className="px-2 py-1 rounded-md border border-amber-100 bg-amber-50 text-amber-700">Thấp nhất: {trafficStats.trough}%</span>
            <span className="px-2 py-1 rounded-md border border-purple-100 bg-purple-50 text-purple-700">Tổng (7d): {trafficStats.total}% tải</span>
            <span className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-700">Xu hướng: {trafficStats.trend >= 0 ? '+' : ''}{trafficStats.trend}%</span>
          </div>
          <div className="relative h-48 flex items-end justify-between space-x-2 px-2">
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="trafficFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              <path d={trafficShapes.area} fill="url(#trafficFill)" stroke="none" />
              <polyline points={trafficShapes.points} fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {trafficSeries.map((h, i) => (
              <div key={i} className="w-full flex flex-col justify-end group relative z-10">
                <div className="bg-blue-50 rounded-t relative overflow-hidden" style={{ height: `${h}%` }}>
                  <div className="absolute bottom-0 w-full bg-blue-600 rounded-t h-2/3 group-hover:h-3/4 transition-all duration-300"></div>
                </div>
                <span className="text-[11px] text-center text-slate-400 mt-2">Ngày {i + 1}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 text-slate-800 font-semibold mb-4">
            <AlertOctagon className="w-4 h-4 text-red-600" /> Cảnh báo gần đây
          </div>
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="flex items-start p-3 bg-red-50 rounded-lg border border-red-100">
                <AlertTriangle className="w-4 h-4 text-red-500 mt-1 mr-3" />
                <div className="text-sm text-slate-700">
                  <p className="font-semibold text-red-700">Chữ ký bất thường</p>
                  <p className="text-xs text-slate-500">Nguồn: Internal Monitor • 2 phút trước</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderActivity = () => (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 text-slate-600 text-sm">
          <ListFilter className="w-4 h-4" />
          <span>Nhật ký thao tác (24h)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm ID, người thực hiện, tài liệu"
              className="pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white"
            />
          </div>
          <button className="px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white hover:bg-slate-50 flex items-center gap-2">
            <Filter className="w-4 h-4" /> Bộ lọc
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="grid grid-cols-12 text-[11px] font-bold text-slate-500 uppercase bg-slate-50 px-4 py-3">
          <div className="col-span-2">Thời gian</div>
          <div className="col-span-2">Actor</div>
          <div className="col-span-2">Hành động</div>
          <div className="col-span-3">Tài liệu / Đối tượng</div>
          <div className="col-span-2">Kết quả</div>
          <div className="col-span-1 text-right">Nguồn</div>
        </div>
        <div className="divide-y divide-slate-100">
          {filteredLogs.map((log) => (
            <div key={log.id} className="grid grid-cols-12 px-4 py-3 text-sm items-center">
              <div className="col-span-2 text-slate-700">{log.time}</div>
              <div className="col-span-2">
                <div className="flex items-center gap-2 text-slate-800">
                  <User className="w-4 h-4 text-slate-400" />
                  <span className="font-semibold">{log.actor}</span>
                </div>
                <p className="text-[11px] text-slate-500">{log.role}</p>
              </div>
              <div className="col-span-2 font-semibold text-slate-800">{log.action}</div>
              <div className="col-span-3 text-slate-700">{log.target}</div>
              <div className="col-span-2 flex items-center gap-2">
                <Status text={log.result === 'Failed' ? 'Failed' : 'Success'} />
              </div>
              <div className="col-span-1 text-right text-slate-500 text-xs">{log.source}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderLedger = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-slate-700 text-sm">
        <Database className="w-4 h-4 text-indigo-600" />
        <span>Bản ghi bất biến</span>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="grid grid-cols-12 text-[11px] font-bold text-slate-500 uppercase bg-slate-50 px-4 py-3">
          <div className="col-span-3">Bản ghi</div>
          <div className="col-span-2">Block</div>
          <div className="col-span-3">Sự kiện</div>
          <div className="col-span-2">Tài liệu</div>
          <div className="col-span-2 text-right">Trạng thái</div>
        </div>
        <div className="divide-y divide-slate-100">
          {ledgerRecords.map((item) => (
            <div key={item.id} className="grid grid-cols-12 px-4 py-3 text-sm items-center">
              <div className="col-span-3">
                <p className="font-mono text-xs text-slate-800">{item.txHash}</p>
                <p className="text-[11px] text-slate-500">{item.time}</p>
              </div>
              <div className="col-span-2 text-slate-700">#{item.block}</div>
              <div className="col-span-3 flex items-center gap-2 text-slate-800 font-semibold">
                <FileText className="w-4 h-4 text-indigo-600" /> {item.type}
              </div>
              <div className="col-span-2 text-slate-700">{item.docId}</div>
              <div className="col-span-2 flex items-center justify-end gap-2">
                <Status text={item.status} />
                <button
                  type="button"
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200"
                  onClick={() => window.open('https://etherscan.io/', '_blank', 'noopener')}
                >
                  Xem
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderDisputes = () => (
    <div className="space-y-4 max-h-[70vh] overflow-auto pr-1">
      <div className="flex items-center gap-2 text-slate-700 text-sm">
        <ShieldHalf className="w-4 h-4 text-orange-600" />
        <span>Khiếu nại & điều tra</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 overflow-x-auto pb-1">
        <div className="space-y-3 min-w-[280px] max-h-[70vh] overflow-y-auto pr-1">
          {disputeState.map((d) => {
            const active = selectedCase?.id === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedCase(d)}
                className={`w-full text-left bg-white border rounded-xl p-4 shadow-sm transition min-w-[260px] ${
                  active ? 'border-slate-400' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">{d.id}</p>
                    <p className="text-base font-bold text-slate-900">{d.type}</p>
                    <p className="text-xs text-slate-500">{d.reporter}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Status text={d.status} />
                    <Tag text={severityLabel[d.severity] || d.severity} tone={d.severity === 'High' ? 'orange' : d.severity === 'Medium' ? 'purple' : 'teal'} />
                  </div>
                </div>
                <div className="text-sm text-slate-700 mt-2">
                  <div className="flex items-center gap-2 mb-1">
                    <Lock className="w-4 h-4 text-slate-400" /> Tài liệu: <span className="font-semibold">{d.docId}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <TimerReset className="w-4 h-4" /> {d.date}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-sm p-5 space-y-4 min-w-[320px]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Chi tiết tranh chấp</p>
              <p className="text-lg font-bold text-slate-900">{selectedCase?.id} — {selectedCase?.type}</p>
              <p className="text-sm text-slate-500">Chứng cứ tách biệt với quyết định. Con người chịu trách nhiệm kết luận.</p>
            </div>
            <Status text={selectedCase?.status || 'Pending'} />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleResolveCase}
              disabled={!selectedCase || selectedCase.status === 'Resolved'}
              className={`px-3 py-2 rounded-lg text-sm font-semibold border shadow-sm ${
                !selectedCase || selectedCase.status === 'Resolved'
                  ? 'bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed'
                  : 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
              }`}
            >
              Đánh dấu đã xử lý
            </button>
            <button
              type="button"
              onClick={handleReopenCase}
              disabled={!selectedCase || selectedCase.status === 'Under Review'}
              className={`px-3 py-2 rounded-lg text-sm font-semibold border shadow-sm ${
                !selectedCase || selectedCase.status === 'Under Review'
                  ? 'bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Mở lại hồ sơ
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-slate-700 text-sm font-semibold">
                <FileCheck2 className="w-4 h-4 text-slate-600" /> Dòng thời gian chứng cứ (chỉ xem)
              </div>
              {selectedCase?.timeline?.length ? (
                <div className="space-y-3 bg-slate-50 border border-slate-100 rounded-lg p-3">
                  {selectedCase.timeline.map((step, idx) => {
                    const IconCmp = step.icon || Workflow;
                    return (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-500">
                          <IconCmp className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-slate-800">{step.event}</p>
                          <p className="text-xs text-slate-500">{step.source}</p>
                        </div>
                        <span className="text-[11px] text-slate-400">{step.time}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-lg p-3 flex items-center gap-2">
                  <Box className="w-4 h-4 text-slate-400" /> Chưa có chứng cứ bổ sung
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-slate-700 text-sm font-semibold">
                <ShieldX className="w-4 h-4 text-slate-600" /> Nhật ký quyết định (người duyệt)
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 space-y-3">
                {(selectedCase?.decisions || []).length ? (
                  selectedCase.decisions.map((dec, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-white border border-slate-200">
                      <div className="flex items-center justify-between text-sm font-semibold text-slate-800">
                        <span>{decisionLabel[dec.outcome] || dec.outcome}</span>
                        <span className="text-[11px] text-slate-500">{dec.time}</span>
                      </div>
                      <p className="text-xs text-slate-500">Bởi: {dec.by}</p>
                      <p className="text-sm text-slate-700 mt-1">{dec.note}</p>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <TerminalSquare className="w-4 h-4 text-slate-400" /> Chưa có quyết định — chờ hội đồng.
                  </div>
                )}
              </div>
              <div className="text-xs text-slate-500">
                <p>Ledger lưu dấu vết. Quyết định do hội đồng kiểm duyệt chịu trách nhiệm.</p>
                <p>Không có ký ví, phí gas, hay thực thi hợp đồng trong giao diện này.</p>
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-500 border-t border-slate-100 pt-3">
            <p>Truy vết chuẩn pháp lý: mọi bước (chứng cứ, quyết định, chữ ký nội bộ) được lưu, không xoá.</p>
            <p>Trách nhiệm rõ ràng: mỗi quyết định gắn người duyệt, thời gian, và ghi chú.</p>
            <p>Blockchain bảo toàn sự thật. Con người đưa ra quyết định.</p>
          </div>
        </div>
      </div>
    </div>
  );

  const tabs = [
    { key: 'summary', label: 'Tổng quan', icon: ShieldCheck },
    { key: 'activity', label: 'Nhật ký', icon: FileText },
    { key: 'ledger', label: 'Sổ cái', icon: Database },
    { key: 'defense', label: 'Bào chữa', icon: ShieldHalf },
    { key: 'disputes', label: 'Khiếu nại', icon: AlertTriangle },
  ];

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-emerald-600 uppercase flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> Lớp kiểm toán TrustChain
          </p>
          <h1 className="text-2xl font-bold text-slate-900">Hậu kiểm & Logs</h1>
          <p className="text-sm text-slate-500">Vòng đời khiếu nại: lưu chứng cứ, quyết định do con người phê duyệt.</p>
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500">
          <span className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50">Sổ cái chống chỉnh sửa</span>
          <span className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50">Kết quả do người duyệt</span>
        </div>
      </div>

      {pendingDispute && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-orange-800">Có 1 tài liệu đang bị khiếu nại</p>
              <p className="text-xs text-orange-700">Xử lý sớm để đảm bảo uy tín tổ chức.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleFocusDispute}
              className="px-3 py-2 rounded-lg text-sm font-semibold bg-orange-700 text-white hover:bg-orange-800 shadow-sm"
            >
              Xử lý ngay
            </button>
            <button
              type="button"
              onClick={handleFocusDispute}
              className="px-3 py-2 rounded-lg text-sm font-semibold border border-orange-200 text-orange-800 bg-white hover:bg-orange-100"
            >
              Xem chi tiết
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const IconCmp = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border transition ${
                active ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <IconCmp className="w-4 h-4" /> {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'summary' && renderSummary()}
      {activeTab === 'activity' && renderActivity()}
      {activeTab === 'ledger' && renderLedger()}
      {activeTab === 'defense' && <DefensePanel viewerRole="auditor" files={sampleFiles} />}
      {activeTab === 'disputes' && renderDisputes()}
    </div>
  );
};

export default AuditLogs;
