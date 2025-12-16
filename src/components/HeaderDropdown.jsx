import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const HeaderDropdown = ({ user, onLogout, onNavigate }) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const isOrg = user?.role === 'organization';
  const orgName = user?.name || 'Company ABC';
  const initials = orgName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!open) return;
      if (menuRef.current && !menuRef.current.contains(e.target) && triggerRef.current && !triggerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleNavigate = (tab) => {
    setOpen(false);
    if (onNavigate) onNavigate(tab);
  };

  const handleExplorer = () => {
    setOpen(false);
    window.open('https://etherscan.io/', '_blank', 'noopener');
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-3 px-3 py-1.5 rounded-full border border-slate-200 bg-white shadow-sm hover:shadow-md transition"
      >
        <div className={`w-10 h-10 rounded-full text-white flex items-center justify-center font-bold text-sm ${isOrg ? 'bg-gradient-to-br from-slate-800 to-slate-700' : 'bg-blue-600'}`}>
          {initials}
        </div>
        <div className="flex flex-col items-start text-left">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">{orgName}</span>
            {isOrg ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                <Icon name="shield-check" className="w-3 h-3" /> Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-full">User</span>
            )}
          </div>
          <span className="text-[11px] text-slate-500">{isOrg ? 'Enterprise Account' : 'User Account'}</span>
        </div>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} className="w-4 h-4 text-slate-400" />
      </button>

      {open && (
        <div
          ref={menuRef}
          className="absolute right-0 mt-3 w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 z-20 divide-y divide-slate-100"
        >
          <div className="flex items-start justify-between pb-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">{isOrg ? 'Organization' : 'User'}</p>
              <p className="text-base font-bold text-slate-900">{orgName}</p>
              {isOrg ? (
                <div className="flex items-center gap-2 mt-1 text-xs text-emerald-700">
                  <Icon name="badge-check" className="w-4 h-4" /> Verified Organization
                </div>
              ) : (
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                  <Icon name="user" className="w-4 h-4" /> Read-only verification access
                </div>
              )}
              <div className="mt-2 inline-flex items-center gap-2 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-600" title="Blockchain operations are managed by TrustChain">
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
                TESTNET LIVE
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase text-slate-500 font-bold">Environment</p>
              <p className="text-sm font-semibold text-slate-800">Testnet</p>
            </div>
          </div>

          {isOrg ? (
            <div className="py-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Enterprise Wallet</p>
                  <p className="text-lg font-bold text-slate-900">{(user?.credits || 0).toLocaleString()} TKN</p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">Gas Sponsored</span>
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <p className="flex items-center gap-2"><Icon name="wallet" className="w-4 h-4 text-slate-500" /> System-managed (Custodial)</p>
                <p className="flex items-center gap-2"><Icon name="fuel" className="w-4 h-4 text-slate-500" /> Gas Sponsored by TrustChain</p>
                <p className="flex items-center gap-2"><Icon name="file-text" className="w-4 h-4 text-slate-500" /> Used for issuance, access unlocks, and fees</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800"
                  onClick={() => handleNavigate('wallet')}
                >
                  <Icon name="credit-card" className="w-4 h-4" /> Xem chi tiết ví
                </button>
                <button
                  type="button"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-white border border-slate-200 text-sm font-semibold text-slate-800 rounded-lg hover:bg-slate-50"
                  onClick={() => handleNavigate('wallet')}
                >
                  <Icon name="plus-circle" className="w-4 h-4" /> Mua thêm token
                </button>
              </div>
            </div>
          ) : (
            <div className="py-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Số dư token</p>
                  <p className="text-lg font-bold text-slate-900">{(user?.credits || 0).toLocaleString()} TKN</p>
                </div>
                <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded-full">Read-only</span>
              </div>
              <p className="text-xs text-slate-500">USER không thấy ví nội bộ hay log phát hành.</p>
              <button
                type="button"
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
                onClick={() => handleNavigate('wallet')}
              >
                <Icon name="plus-circle" className="w-4 h-4" /> Mua Token
              </button>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <Icon name="shield-off" className="w-3 h-3" /> Enterprise-only features ẩn hoàn toàn.
              </div>
            </div>
          )}

          <div className="py-4 grid gap-2 text-sm text-slate-800">
            <p className="text-xs font-semibold text-slate-500">Account Settings</p>
            {isOrg ? (
              <>
                <button type="button" className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100">
                  <span className="flex items-center gap-2"><Icon name="settings" className="w-4 h-4 text-slate-500" /> Cài đặt tổ chức</span>
                  <Icon name="chevron-right" className="w-4 h-4 text-slate-400" />
                </button>
                <button type="button" className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100">
                  <span className="flex items-center gap-2"><Icon name="users" className="w-4 h-4 text-slate-500" /> Quản lý thành viên & phân quyền</span>
                  <Icon name="chevron-right" className="w-4 h-4 text-slate-400" />
                </button>
                <button type="button" className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100">
                  <span className="flex items-center gap-2"><Icon name="key" className="w-4 h-4 text-slate-500" /> Bảo mật & API</span>
                  <Icon name="chevron-right" className="w-4 h-4 text-slate-400" />
                </button>
              </>
            ) : (
              <button
                type="button"
                className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100"
                onClick={() => handleNavigate('settings')}
              >
                <span className="flex items-center gap-2"><Icon name="settings" className="w-4 h-4 text-slate-500" /> Cài đặt tài khoản</span>
                <Icon name="chevron-right" className="w-4 h-4 text-slate-400" />
              </button>
            )}
          </div>

          <div className="pt-4 grid gap-2 text-sm">
            <button
              type="button"
              className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100 text-slate-800"
              onClick={handleExplorer}
            >
              <span className="flex items-center gap-2"><Icon name="external-link" className="w-4 h-4 text-slate-500" /> Xem trên Explorer</span>
              <Icon name="arrow-up-right" className="w-4 h-4 text-slate-400" />
            </button>
            {!isOrg && (
              <div className="text-[11px] text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 font-semibold">
                This feature is available for verified organizations only.
              </div>
            )}
            <button
              type="button"
              className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-red-50 border border-transparent hover:border-red-100 text-red-600 font-semibold"
              onClick={() => {
                setOpen(false);
                if (onLogout) onLogout();
              }}
            >
              <span className="flex items-center gap-2"><Icon name="log-out" className="w-4 h-4" /> Đăng xuất</span>
              <Icon name="arrow-right" className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HeaderDropdown;
