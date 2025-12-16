import { useEffect, useState } from 'react';
import Icon from './Icon';
import { generateWallet } from '../utils/random';

const AuthModal = ({ isOpen, onClose, onLoginSuccess }) => {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('user');
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ email: '', password: '', name: '', domain: '' });
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  useEffect(() => {
    if (isOpen) resetForm();
  }, [isOpen]);

  const resetForm = () => {
    setStep(1);
    setError('');
    setOtp('');
    setTermsAccepted(false);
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

      if (mode === 'register' && !termsAccepted) {
        setError('Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.');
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
          wallet: null,
          walletAddress: '',
          walletStatus: role === 'organization' ? 'NONE' : undefined,
          orgStatus: role === 'organization' ? 'CREATED' : undefined,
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

      // Sau khi đăng ký: quay lại màn đăng nhập và hiển thị thông báo pending
      setMode('login');
      setStep(1);
      setTermsAccepted(false);
      setFormData((prev) => ({ ...prev, password: '' }));
      setOtp('');
      setError('Đăng ký thành công. Vui lòng đăng nhập và hoàn tất xác thực doanh nghiệp.');
      setLoading(false);
    }, 800);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col relative transition-all max-h-[84vh]">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 z-10">
          <Icon name="x" />
        </button>

        {step === 1 && (
          <div className="flex gap-2 px-3 pt-3 pb-2 bg-white border-b border-slate-100">
            <button
              onClick={() => setRole('user')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-all border ${
                role === 'user'
                  ? 'bg-blue-50 text-blue-700 border-blue-100 shadow-sm'
                  : 'bg-slate-50 text-slate-600 border-transparent hover:border-slate-200'
              }`}
            >
              <Icon name="user-round" size={16} />
              Người dùng
            </button>
            <button
              onClick={() => setRole('organization')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-all border ${
                role === 'organization'
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-100 shadow-sm'
                  : 'bg-slate-50 text-slate-600 border-transparent hover:border-slate-200'
              }`}
            >
              <Icon name="building-2" size={16} />
              Tổ chức
            </button>
          </div>
        )}

        <div className="p-6 overflow-visible">
          {step === 1 && (
            <div className="fade-in space-y-5">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  <Icon name={role === 'organization' ? 'shield-check' : 'user-round'} size={14} />
                  <span>{role === 'organization' ? 'Dành cho Tổ chức' : 'Dành cho Cá nhân'}</span>
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  {mode === 'login'
                    ? `Đăng nhập ${role === 'organization' ? 'Doanh nghiệp' : 'Cá nhân'}`
                    : role === 'organization'
                    ? 'Đăng ký Doanh nghiệp'
                    : 'Đăng ký Cá nhân'}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {mode === 'login'
                    ? 'Truy cập TrustChain để quản trị & kiểm chứng tài liệu.'
                    : role === 'organization'
                    ? 'Đăng ký để tạo tài khoản doanh nghiệp. Xác thực doanh nghiệp sẽ thực hiện sau.'
                    : 'Tạo tài khoản để tra cứu và xác thực tài liệu.'}
                </p>
              </div>

              <form onSubmit={handleSubmitStep1} className="space-y-3">
                {mode === 'register' && (
                  <>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">{role === 'organization' ? 'Tên Tổ chức / Công ty' : 'Họ và tên'}</label>
                      <input
                        type="text"
                        placeholder={role === 'organization' ? 'Ví dụ: VinGroup, FPT Software...' : 'Nguyễn Văn A'}
                        className="w-full p-3.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-slate-800"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>
                    {role === 'organization' && (
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">Domain chính thức</label>
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 text-sm">https://</span>
                          <input
                            type="text"
                            placeholder="company.com"
                            className="flex-1 p-3.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-slate-800"
                            value={formData.domain}
                            onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                            required
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">{role === 'organization' ? 'Email Quản trị (Admin)' : 'Email'}</label>
                  <input
                    type="email"
                    placeholder={role === 'organization' ? 'admin@company.com' : 'name@example.com'}
                    className="w-full p-3.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-slate-800"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                  {role === 'organization' && mode === 'register' && (
                    <p className="text-[11px] text-amber-600 flex items-center gap-1">
                      <Icon name="alert-circle" size={14} /> Email công cộng (gmail, yahoo...) sẽ bị từ chối.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Mật khẩu</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="w-full p-3.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-slate-800"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                  />
                </div>

                {mode === 'register' && (
                  <label className="flex items-start gap-3 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 text-indigo-600 focus:ring-indigo-500"
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                    />
                    <span>
                      Tôi đồng ý với <a href="#" className="text-indigo-600 font-semibold hover:underline">Điều khoản dịch vụ</a> và{' '}
                      <a href="#" className="text-indigo-600 font-semibold hover:underline">Chính sách bảo mật</a> của TrustChain.
                    </span>
                  </label>
                )}

                {error && <p className="text-red-500 text-xs text-left">{error}</p>}

                <button
                  disabled={loading}
                  className={`w-full py-3.5 text-white font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 ${
                    role === 'organization' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {loading ? <Icon name="loader-2" className="animate-spin" /> : mode === 'login' ? 'Đăng nhập' : 'Tiếp tục'}
                </button>
              </form>

              <div className="text-center text-sm text-slate-600">
                <span>{mode === 'login' ? 'Chưa có tài khoản? ' : 'Đã có tài khoản? '}</span>
                <button
                  onClick={() => handleSwitchMode(mode === 'login' ? 'register' : 'login')}
                  className={`${role === 'organization' ? 'text-indigo-600' : 'text-blue-600'} font-semibold hover:underline`}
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
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
