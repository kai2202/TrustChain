import { useEffect, useState } from 'react';
import Icon from './Icon';
import { generateKey, generateWallet } from '../utils/random';

const AuthModal = ({ isOpen, onClose, onLoginSuccess }) => {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('user');
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ email: '', password: '', name: '', domain: '' });
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [newWallet, setNewWallet] = useState(null);

  useEffect(() => {
    if (isOpen) resetForm();
  }, [isOpen]);

  const resetForm = () => {
    setStep(1);
    setError('');
    setOtp('');
    setNewWallet(null);
    setFormData({ email: '', password: '', name: '', domain: '' });
  };

  const handleSwitchMode = (newMode) => {
    setMode(newMode);
    resetForm();
  };

  const handleSubmitStep1 = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      if (!formData.email.includes('@')) {
        setError('Email không hợp lệ');
        setLoading(false);
        return;
      }

      if (mode === 'register') {
        setStep(2);
      } else {
        const displayName = formData.name?.trim() || formData.email.split('@')[0] || 'User';
        const mockUser = {
          id: role === 'organization' ? `org_${Date.now()}` : `u_${Date.now()}`,
          name: displayName,
          role,
          email: formData.email,
          credits: 0,
          wallet: role === 'organization' ? generateWallet() : null,
          library: [],
        };
        onLoginSuccess(mockUser);
        onClose();
      }
      setLoading(false);
      setError('');
    }, 800);
  };

  const handleVerifyOTP = () => {
    setLoading(true);
    setTimeout(() => {
      if (otp !== '123456') {
        setError('Mã xác thực không đúng (Gợi ý: 123456)');
        setLoading(false);
        return;
      }

      if (role === 'organization') {
        setNewWallet({ address: generateWallet(), secret: generateKey() });
        setStep(3);
      } else {
        const newUser = {
          id: `u_${Date.now()}`,
          name: formData.name || formData.email.split('@')[0] || 'User',
          role: 'user',
          email: formData.email,
          credits: 0,
          wallet: null,
          library: [],
        };
        onLoginSuccess(newUser);
        onClose();
      }
      setLoading(false);
    }, 800);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col relative transition-all max-h-[90vh]">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 z-10">
          <Icon name="x" />
        </button>

        {step === 1 && (
          <div className="flex text-center border-b border-slate-100 bg-slate-50">
            <button
              onClick={() => setRole('user')}
              className={`flex-1 py-4 text-sm font-bold transition-colors ${
                role === 'user' ? 'text-blue-600 bg-white border-t-2 border-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Người dùng
            </button>
            <button
              onClick={() => setRole('organization')}
              className={`flex-1 py-4 text-sm font-bold transition-colors ${
                role === 'organization'
                  ? 'text-indigo-600 bg-white border-t-2 border-indigo-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Tổ chức / Doanh nghiệp
            </button>
          </div>
        )}

        <div className="p-8 overflow-y-auto">
          {step === 1 && (
            <div className="fade-in">
              <h2 className="text-xl font-bold text-slate-800 mb-2 text-center">
                {mode === 'login' ? 'Đăng nhập' : 'Đăng ký'} {role === 'organization' ? 'Tổ chức' : 'Tài khoản'}
              </h2>
              <p className="text-sm text-slate-500 text-center mb-6">
                {mode === 'login'
                  ? 'Truy cập vào hệ thống TrustChain'
                  : role === 'organization'
                  ? 'Xác thực & Cấp ví doanh nghiệp'
                  : 'Tạo tài khoản cá nhân mới'}
              </p>

              <form onSubmit={handleSubmitStep1} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <input
                      type="text"
                      placeholder={role === 'organization' ? 'Tên tổ chức / Công ty' : 'Họ và tên'}
                      className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                    {role === 'organization' && (
                      <input
                        type="text"
                        placeholder="Domain (VD: company.com)"
                        className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        value={formData.domain}
                        onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                        required
                      />
                    )}
                  </>
                )}
                <input
                  type="email"
                  placeholder={role === 'organization' ? 'Email quản trị' : 'Email'}
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
                <input
                  type="password"
                  placeholder="Mật khẩu"
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />

                {error && <p className="text-red-500 text-xs text-center">{error}</p>}

                <button
                  disabled={loading}
                  className={`w-full py-3 text-white font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 ${
                    role === 'organization' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {loading ? <Icon name="loader-2" className="animate-spin" /> : mode === 'login' ? 'Đăng nhập' : 'Tiếp tục'}
                </button>
              </form>

              <div className="mt-6 text-center text-sm">
                <span className="text-slate-500">{mode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'} </span>
                <button
                  onClick={() => handleSwitchMode(mode === 'login' ? 'register' : 'login')}
                  className={`font-bold hover:underline ${role === 'organization' ? 'text-indigo-600' : 'text-blue-600'}`}
                >
                  {mode === 'login' ? 'Đăng ký ngay' : 'Đăng nhập'}
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="text-center fade-in">
              <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                <Icon name="mail" size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Xác thực Email</h3>
              <p className="text-sm text-slate-500 mb-6">
                Mã xác thực 6 chữ số đã được gửi đến <span className="font-bold text-slate-800">{formData.email}</span>
              </p>

              <input
                type="text"
                maxLength="6"
                placeholder="000000"
                className="w-full text-center text-3xl font-mono p-3 border-2 border-indigo-100 rounded-xl focus:border-indigo-600 outline-none text-indigo-700 tracking-[0.5em] mb-4"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value);
                  setError('');
                }}
              />

              {error && <p className="text-red-500 text-xs mb-4">{error}</p>}

              <button
                onClick={handleVerifyOTP}
                disabled={loading || otp.length < 6}
                className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg mb-4"
              >
                {loading ? <Icon name="loader-2" className="animate-spin" /> : 'Xác thực'}
              </button>

              <button onClick={() => alert('Đã gửi lại mã (123456)')} className="text-xs text-slate-500 hover:text-indigo-600 font-bold">
                Không nhận được mã? Gửi lại
              </button>
              <div className="mt-4 border-t pt-4">
                <button onClick={() => setStep(1)} className="text-xs text-slate-400 hover:text-slate-600">
                  Quay lại bước trước
                </button>
              </div>
            </div>
          )}

          {step === 3 && role === 'organization' && newWallet && (
            <div className="fade-in">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Icon name="check-circle" size={32} />
                </div>
                <h3 className="text-xl font-bold text-slate-800">Tài khoản Tổ chức đã tạo!</h3>
                <p className="text-sm text-slate-500">Hệ thống đã cấp danh tính số cho doanh nghiệp của bạn.</p>
              </div>

              <div className="bg-slate-900 rounded-xl p-4 mb-6 border border-slate-700 shadow-inner">
                <div className="mb-4">
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Wallet Address (Public)</label>
                  <div className="bg-slate-800 p-2 rounded flex items-center justify-between">
                    <code className="text-xs font-mono text-green-400 truncate">{newWallet.address}</code>
                    <Icon name="copy" size={14} className="text-slate-500" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-red-400 block mb-1">Secret Key (Private)</label>
                  <div className="bg-slate-800 p-2 rounded">
                    <code className="text-xs font-mono text-white break-all block">{newWallet.secret}</code>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-6 flex gap-2">
                <Icon name="alert-triangle" size={16} className="text-yellow-600 shrink-0 mt-0.5" />
                <p className="text-xs text-yellow-800">
                  <strong>Quan trọng:</strong> Hãy lưu lại Secret Key ngay. Hệ thống sẽ không hiển thị lại thông tin này.
                </p>
              </div>

              <button
                onClick={() => {
                  setMode('login');
                  setStep(1);
                  setFormData((prev) => ({ ...prev, password: '' }));
                }}
                className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:bg-indigo-700 transition-all"
              >
                Đăng nhập để vào Dashboard
              </button>
            </div>
          )}
        </div>
        <div className="bg-slate-50 p-3 text-center text-[10px] text-slate-400 border-t border-slate-100">Mock Environment • OTP Demo: 123456</div>
      </div>
    </div>
  );
};

export default AuthModal;
