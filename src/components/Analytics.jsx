import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from 'recharts';
import Icon from './Icon';

const LineTrend = ({ points }) => {
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = (values.reduce((acc, cur) => acc + cur, 0) / values.length).toFixed(1);
  const delta = values[values.length - 1] - values[0];

  return (
    <div className="flex flex-col gap-4 h-[26rem] w-full">
      <div className="flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 10, right: 28, left: 8, bottom: 6 }}>
            <defs>
              <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.12} />
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="#E2E8F0" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#64748B' }}
              tickMargin={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              domain={[0, (dataMax) => dataMax + 6]}
              tick={{ fontSize: 12, fill: '#64748B' }}
              tickMargin={6}
            />
            <Tooltip
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              cursor={{ stroke: '#94A3B8', strokeWidth: 1, strokeDasharray: '4 4' }}
              formatter={(value) => [`${value} lượt mua`, 'Sales']}
              labelFormatter={(label) => label}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#3B82F6"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#trendFill)"
              dot={{ r: 3, strokeWidth: 2, fill: '#fff' }}
              activeDot={{ r: 5, stroke: '#1D4ED8', strokeWidth: 2, fill: '#fff' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-600">
        {[{ label: 'Thấp nhất', value: `${min} lượt` }, { label: 'Cao nhất', value: `${max} lượt` }, { label: 'Trung bình', value: `${avg} lượt` }, { label: 'Biến động', value: `${delta > 0 ? '+' : ''}${delta} vs đầu tuần` }].map((item) => (
          <div key={item.label} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
            <p className="text-[11px] uppercase tracking-wide text-slate-400">{item.label}</p>
            <p className="text-base font-semibold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

const Radial = ({ split }) => {
  const total = split.reduce((acc, cur) => acc + cur.value, 0);
  return (
    <div className="flex-1 flex items-center justify-center relative h-52">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={split} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value">
            {split.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
            ))}
          </Pie>
          <Tooltip formatter={(val, name) => [`${val}%`, name]} />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="text-center">
          <span className="block text-2xl font-bold text-slate-800">{total}%</span>
          <span className="text-[10px] text-slate-400">Phân bổ tầng</span>
        </div>
      </div>
    </div>
  );
};

const Analytics = ({ files = [] }) => {
  const [showExplorerModal, setShowExplorerModal] = useState(false);

  const pseudoRand = (seed, min, max) => {
    const x = Math.sin(seed || 1) * 10000;
    const frac = x - Math.floor(x);
    return Math.round(min + frac * (max - min));
  };

  const normalizedFiles = useMemo(() => files.map((f) => ({ ...f, timestamp: f.timestamp || new Date().toISOString() })), [files]);

  const kpiData = useMemo(() => {
    const total = normalizedFiles.length;
    const active = normalizedFiles.filter((f) => f.status === 'ACTIVE').length;
    const flagged = normalizedFiles.filter((f) => f.status === 'FLAGGED').length;
    const revoked = normalizedFiles.filter((f) => f.status === 'REVOKED').length;
    const superseded = normalizedFiles.filter((f) => f.status === 'SUPERSEDED').length;

    return [
      { title: 'Tổng tài liệu', value: total, trend: null, icon: 'layers', color: 'text-slate-700' },
      { title: 'Đang hoạt động', value: active, trend: null, icon: 'check-circle-2', color: 'text-emerald-600' },
      { title: 'Bị gắn cờ', value: flagged, trend: null, icon: 'alert-triangle', color: 'text-amber-600' },
      { title: 'Thu hồi/Thay thế', value: revoked + superseded, trend: null, icon: 'rotate-ccw', color: 'text-red-600' },
    ];
  }, [normalizedFiles]);

  const topDocs = useMemo(() => {
    return normalizedFiles
      .slice()
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 5)
      .map((f) => {
        const seed = f.id || f.name.length;
        const sales = pseudoRand(seed, 25, 95);
        return { name: f.name, sales };
      });
  }, [normalizedFiles]);

  const trendPoints = useMemo(() => {
    const totalSales = topDocs.reduce((acc, cur) => acc + cur.sales, 0) || 10;
    const baseMax = Math.max(4, Math.round(totalSales / 20));
    const days = Array.from({ length: 7 }).map((_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      const label = date.toLocaleDateString('vi-VN', { weekday: 'short' });
      const value = pseudoRand(totalSales + i * 3, 0, baseMax);
      return { label, value };
    });
    return days;
  }, [topDocs]);

  const tierSplit = useMemo(() => {
    // Randomized split with bounds while keeping total 100
    const s1 = pseudoRand(normalizedFiles.length + 3, 25, 45);
    const s2 = pseudoRand(normalizedFiles.length + 7, 25, 45);
    const remaining = Math.max(10, 100 - s1 - s2);
    const total = s1 + s2 + remaining;
    return [
      { name: 'Tầng 1', value: Math.round((s1 / total) * 100), color: '#94A3B8' },
      { name: 'Tầng 2', value: Math.round((s2 / total) * 100), color: '#3B82F6' },
      { name: 'Tầng 3', value: Math.max(100 - Math.round((s1 / total) * 100) - Math.round((s2 / total) * 100), 10), color: '#1E40AF' },
    ];
  }, [normalizedFiles]);

  const transactions = useMemo(() => {
    return normalizedFiles
      .slice()
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 6)
      .map((f, idx) => ({
        user: f.owner || 'Tổ chức',
        type: f.docType === 'CERTIFICATE' ? 'Chứng chỉ' : 'Tài liệu',
        doc: f.name,
        tier: (f.tiers || [])[0]?.name || 'Tầng 1',
        time: new Date(f.timestamp).toLocaleString('vi-VN'),
        hash: (() => {
          const h = f.currentHash || f.originalHash || '0x';
          return `${h.slice(0, 6)}...`;
        })(),
      }));
  }, [normalizedFiles]);

  const buyers = useMemo(() => {
    const orgs = normalizedFiles.reduce((acc, f) => {
      const key = f.owner || 'Tổ chức';
      if (!acc[key]) acc[key] = { docs: 0, spend: 0, topTier: 'Tầng 1' };
      acc[key].docs += 1;
      const top = Math.max(...(f.tiers || []).map((t) => t.price || 0), 0);
      acc[key].spend += top;
      acc[key].topTier = top >= 100 ? 'Tầng 3' : top >= 50 ? 'Tầng 2' : 'Tầng 1';
      return acc;
    }, {});
    return Object.entries(orgs)
      .map(([id, val]) => ({ id, ...val }))
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 3);
  }, [normalizedFiles]);

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Thống kê & Phân tích</h1>
          <p className="text-sm text-slate-500">Tổng quan mua, doanh thu và hành vi mở khóa.</p>
        </div>
          <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center text-sm text-slate-500">
            <Icon name="calendar" className="w-4 h-4 mr-2" />
            Dec 10 - Dec 17, 2025
          </div>
          <button
            className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 flex items-center gap-2"
            onClick={() => setShowExplorerModal(true)}
          >
            <Icon name="download" className="w-4 h-4 text-slate-400" /> Xuất báo cáo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiData.map((card) => (
          <div key={card.title} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-2">
              <div className={`p-2 bg-slate-50 rounded-lg ${card.color}`}>
                <Icon name={card.icon} className="w-5 h-5" />
              </div>
              {card.trend && (
                <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-700 flex items-center gap-1">
                  <Icon name="arrow-up-right" className="w-3 h-3" /> {card.trend}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500">{card.title}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{card.value}</p>
            {card.sub && <p className="text-xs text-slate-500 mt-1">{card.sub}</p>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-5 min-h-[430px]">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-base font-bold text-slate-800">Xu hướng mua theo thời gian</h3>
            <Icon name="more-horizontal" className="w-5 h-5 text-slate-400" />
          </div>
          <LineTrend points={trendPoints} />
        </div>
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl p-5 text-white shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 -mt-2 -mr-2 w-24 h-24 bg-white opacity-5 rounded-full blur-xl"></div>
            <div className="flex items-center gap-2 mb-3">
              <Icon name="shield-check" className="w-5 h-5 text-emerald-400" />
              <h4 className="font-bold text-sm tracking-wide">TrustChain Confidence</h4>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
              <div>
                <p className="text-xs text-slate-400">On-chain Success</p>
                <p className="text-lg font-bold text-emerald-400">100%</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Gas Sponsored</p>
                <p className="text-lg font-bold flex items-center gap-1 text-amber-300">
                  <Icon name="fuel" className="w-4 h-4" /> 0.42 ETH
                </p>
              </div>
            </div>
            <div className="border-t border-slate-700 pt-3">
              <p className="text-[10px] text-slate-400 italic mb-2">All access rights are permanently recorded on-chain.</p>
              <button
                type="button"
                className="w-full py-1.5 bg-slate-700 hover:bg-slate-600 rounded text-xs font-medium transition-colors flex items-center justify-center"
                onClick={() => setShowExplorerModal(true)}
              >
                Xem trên Explorer <Icon name="arrow-up-right" className="w-3 h-3 ml-1" />
              </button>
            </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-800">Tỷ lệ theo Tầng</h3>
            </div>
            <Radial split={tierSplit} />
            <div className="mt-3 space-y-2 text-xs">
              {tierSplit.map((item) => (
                <div key={item.name} className="flex justify-between items-center">
                  <div className="flex items-center gap-2 text-slate-600">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></span>
                    {item.name}
                  </div>
                  <span className="font-bold text-slate-800">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-base font-bold text-slate-800 mb-4">Top Tài liệu bán chạy</h3>
          <div className="space-y-3">
            {topDocs.map((doc) => (
              <div key={doc.name} className="flex items-center gap-3">
                <span className="w-12 text-xs font-bold text-slate-500">{doc.sales}</span>
                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: `${doc.sales}%` }}></div>
                </div>
                <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">{doc.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-base font-bold text-slate-800 mb-4">Buyer Insights</h3>
          <div className="space-y-4 text-sm text-slate-700">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase mb-2">Phân loại người mua</p>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-blue-100 text-blue-600 rounded"><Icon name="briefcase" className="w-3 h-3" /></div>
                  <span>Doanh nghiệp</span>
                </div>
                <span className="font-bold">65%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 mb-3">
                <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '65%' }}></div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-slate-200 text-slate-600 rounded"><Icon name="user" className="w-3 h-3" /></div>
                  <span>Cá nhân</span>
                </div>
                <span className="font-bold">35%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5">
                <div className="bg-slate-400 h-1.5 rounded-full" style={{ width: '35%' }}></div>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-400 uppercase mb-2">Tỷ lệ chuyển đổi</p>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-bold">52%+</span>
                <span className="text-slate-600 text-xs">Tỷ lệ mở khóa thành công</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-base font-bold text-slate-800 mb-4">Top Buyers</h3>
          <div className="space-y-3">
            {buyers.map((b) => (
              <div key={b.id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-bold text-slate-800">{b.id}</p>
                  <p className="text-xs text-slate-500">{b.docs} tài liệu • {b.topTier}</p>
                </div>
                <span className="font-bold text-blue-700">{b.spend} TKN</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-800">Giao dịch gần đây</h3>
          <span className="text-[10px] uppercase font-bold text-slate-500">4 bản ghi</span>
        </div>
        <div className="grid grid-cols-12 text-xs font-bold text-slate-400 uppercase pb-2 border-b border-slate-100">
          <div className="col-span-3">Người dùng</div>
          <div className="col-span-3">Tài liệu</div>
          <div className="col-span-2">Tầng</div>
          <div className="col-span-2">Thời gian</div>
          <div className="col-span-2">TxHash</div>
        </div>
        <div className="divide-y divide-slate-100">
          {transactions.map((tx, idx) => (
            <div key={idx} className="grid grid-cols-12 py-3 text-sm text-slate-700">
              <div className="col-span-3 font-semibold text-slate-800">{tx.user} <span className="text-xs text-slate-500 ml-1">({tx.type})</span></div>
              <div className="col-span-3">{tx.doc}</div>
              <div className="col-span-2 font-bold text-blue-700">{tx.tier}</div>
              <div className="col-span-2 text-slate-500">{tx.time}</div>
              <div className="col-span-2 font-mono text-xs text-blue-600">{tx.hash}</div>
            </div>
          ))}
        </div>
      </div>

      {showExplorerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm px-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 relative">
            <button
              className="absolute top-3 right-3 p-2 rounded-full hover:bg-slate-100 text-slate-500"
              aria-label="Đóng"
              onClick={() => setShowExplorerModal(false)}
            >
              <Icon name="x" className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                <Icon name="shield-check" className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900">Explorer On-chain</h4>
                <p className="text-sm text-slate-500">Theo dõi giao dịch, quyền truy cập và lịch sử mở khóa.</p>
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-sm text-slate-700 space-y-2 mb-4">
              <div className="flex items-center gap-2">
                <Icon name="activity" className="w-4 h-4 text-blue-600" />
                <span>Trạng thái: <strong className="text-slate-900">Đã xác thực</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Icon name="hash" className="w-4 h-4 text-blue-600" />
                <span>Tx gần nhất: <span className="font-mono text-xs text-slate-500">0x8f...2a1</span></span>
              </div>
              <div className="flex items-center gap-2">
                <Icon name="clock" className="w-4 h-4 text-blue-600" />
                <span>Cập nhật vài giây trước</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold shadow-sm hover:bg-blue-500"
                onClick={() => window.open('https://etherscan.io/', '_blank', 'noopener')}
              >
                <Icon name="external-link" className="w-4 h-4" /> Mở Explorer
              </button>
              <button
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                onClick={() => setShowExplorerModal(false)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;
