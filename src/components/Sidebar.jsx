import Icon from './Icon';

const sectionLabel = (text) => (
  <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 mt-4">{text}</p>
);

const NavButton = ({ active, icon, label, onClick, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      disabled
        ? 'text-slate-400 bg-slate-100 cursor-not-allowed'
        : active
        ? 'bg-white text-indigo-700 shadow-sm'
        : 'text-slate-600 hover:bg-white hover:shadow-sm'
    }`}
  >
    <Icon name={icon} size={18} /> {label}
  </button>
);

const Sidebar = ({ user, currentTab, setTab, onOpenAuth }) => {
  if (!user) {
    return (
      <aside className="w-64 bg-white border-r border-slate-200 h-screen pt-0 flex flex-col fixed left-0 top-0 z-20">
        <div className="p-6 cursor-pointer" onClick={() => setTab('home')}>
          <div className="flex items-center gap-2 text-indigo-700 font-bold text-xl mb-2">
            <Icon name="blocks" /> TrustChain
          </div>
          <p className="text-xs text-slate-500">Nền tảng kiểm chứng tài liệu số.</p>
        </div>
        <div className="p-4">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-center">
            <p className="text-xs text-slate-500 mb-3 font-medium">Đăng nhập để truy cập đầy đủ tính năng.</p>
            <button
              onClick={() => onOpenAuth()}
              className="w-full py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 transition-colors"
            >
              Đăng nhập / Đăng ký
            </button>
          </div>
        </div>
        <nav className="flex-1 px-4 mt-2">
          <NavButton active={currentTab === 'home'} icon="home" label="Trang chủ" onClick={() => setTab('home')} />
          <NavButton active={currentTab === 'explorer'} icon="search" label="Cổng tra cứu" onClick={() => setTab('explorer')} />
        </nav>
      </aside>
    );
  }

  const isOrg = user.role === 'organization';
  const status = isOrg ? user.orgStatus || 'CREATED' : null;
  const walletStatus = isOrg ? user.walletStatus || 'NONE' : null;
  const hasBalance = (user.credits || 0) > 0;

  const sidebarStateLabel = () => {
    if (!isOrg) return null;
    if (status === 'CREATED') return { text: 'Chưa xác thực', tone: 'bg-amber-100 text-amber-700' };
    if (status === 'EMAIL_VERIFIED') return { text: 'Chờ KYB', tone: 'bg-amber-100 text-amber-700' };
    if (status === 'KYB_PENDING') return { text: 'KYB đang xét', tone: 'bg-amber-100 text-amber-700' };
    if (status === 'KYB_VERIFIED' && walletStatus !== 'ACTIVE') return { text: 'Đã KYB - chưa có ví', tone: 'bg-blue-100 text-blue-700' };
    if (status === 'KYB_VERIFIED' && walletStatus === 'ACTIVE' && !hasBalance) return { text: 'Ví active - nạp token', tone: 'bg-blue-100 text-blue-700' };
    if (status === 'KYB_VERIFIED' && walletStatus === 'ACTIVE' && hasBalance) return { text: 'Verified Issuer', tone: 'bg-emerald-100 text-emerald-700' };
    return { text: 'Tạm treo', tone: 'bg-red-100 text-red-700' };
  };

  const userMenus = [
    {
      label: 'Chung',
      items: [{ key: 'home', icon: 'home', label: 'Trang chủ' }],
    },
    {
      label: 'Tài liệu',
      items: [
        { key: 'library', icon: 'folder', label: 'Tài liệu đã mua' },
        { key: 'history', icon: 'receipt', label: 'Lịch sử giao dịch' },
      ],
    },
    {
      label: 'Tài chính',
      items: [{ key: 'wallet', icon: 'credit-card', label: 'Ví & Token' }],
    },
    {
      label: 'Hệ thống',
      items: [{ key: 'explorer', icon: 'search', label: 'Cổng tra cứu (Read-only)' }],
    },
    {
      label: 'Tài khoản',
      items: [{ key: 'settings', icon: 'settings', label: 'Cài đặt tài khoản' }],
    },
  ];

  const orgMenus = [
    {
      label: 'Chung',
      items: [{ key: 'home', icon: 'home', label: 'Trang chủ (Enterprise)' }],
    },
    {
      label: 'Quản trị',
      items: [
        { key: 'biz-verify', icon: 'building-2', label: 'Xác thực tổ chức', disabled: false },
        { key: 'publish', icon: 'file-plus', label: 'Quản lý & Phát hành', disabled: !(status === 'KYB_VERIFIED' && walletStatus === 'ACTIVE' && hasBalance) },
      ],
    },
    {
      label: 'Phân tích',
      items: [{ key: 'analytics', icon: 'bar-chart-3', label: 'Thống kê & Phân tích', disabled: status !== 'KYB_VERIFIED' }],
    },
    {
      label: 'Tài chính',
      items: [{ key: 'wallet', icon: 'credit-card', label: 'Ví & Dịch vụ', disabled: status !== 'KYB_VERIFIED' }],
    },
    {
      label: 'Hệ thống',
      items: [
        { key: 'explorer', icon: 'search', label: 'Cổng tra cứu (issuer view)', disabled: false },
        { key: 'audit', icon: 'activity', label: 'Hậu kiểm & Logs', disabled: status !== 'KYB_VERIFIED' },
      ],
    },
  ];

  const menus = isOrg ? orgMenus : userMenus;

  const tabMap = {
    home: 'home',
    publish: 'publish',
    analytics: 'analytics',
    wallet: 'wallet',
    explorer: 'explorer',
    audit: 'audit',
    defense: 'defense',
    'biz-verify': 'biz-verify',
    revenue: 'analytics',
    library: 'library',
    history: 'transactions',
    settings: 'settings',
  };

  const handleNav = (key) => setTab(tabMap[key] || 'home');

  return (
    <aside className="w-64 bg-slate-50 border-r border-slate-200 h-screen flex flex-col fixed left-0 top-0 z-20">
      <div className="p-5">
        <div className="flex items-center gap-2 text-indigo-700 font-bold text-xl mb-6 cursor-pointer" onClick={() => setTab('home')}>
          <Icon name="blocks" /> TrustChain
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${isOrg ? 'bg-indigo-600' : 'bg-blue-500'}`}>
              {user.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-800 truncate" title={user.name}>
                {user.name}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    isOrg ? 'bg-indigo-100 text-indigo-700' : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {isOrg ? 'Organization' : 'User'}
                </span>
                {isOrg ? (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 ${sidebarStateLabel()?.tone} whitespace-normal leading-tight max-w-[96px]`}
                  >
                    <span className="h-2 w-2 rounded-full bg-current shrink-0"></span>
                    <span className="break-words">{sidebarStateLabel()?.text}</span>
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-100" title={
            isOrg ? 'Token dùng để phát hành & mở tài liệu' : 'Dùng token để mở nội dung tài liệu'
          }>
            <span className="text-slate-500 flex items-center gap-1">
              <Icon name="coins" size={14} /> Số dư
            </span>
            <span className="font-bold text-indigo-600">{user.credits.toLocaleString()} Token</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 space-y-1">
        {menus.map((section) => (
          <div key={section.label} className="space-y-1">
            {sectionLabel(section.label)}
            {section.items.map((item) => (
              <NavButton
                key={item.key}
                active={currentTab === tabMap[item.key]}
                icon={item.icon}
                label={item.label}
                disabled={item.disabled}
                onClick={() => handleNav(item.key)}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-slate-200 bg-white">
        <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 mb-3">
          <p className="text-xs font-bold text-indigo-700 mb-1">Mua thêm Token</p>
          <p className="text-[11px] text-slate-600">Dùng token để {isOrg ? 'phát hành & mở tài liệu' : 'mở nội dung tài liệu'}.</p>
          <button
            onClick={() => handleNav('wallet')}
            className="mt-2 w-full py-2 text-sm font-bold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Nạp nhanh
          </button>
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold uppercase">
          <span className="px-2 py-1 bg-slate-100 rounded">Demo / Testnet</span>
          <span>v1.0</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
