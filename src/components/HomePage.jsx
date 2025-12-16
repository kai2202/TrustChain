import Icon from './Icon';

const HomePage = ({ user, onOpenAuth, setTab }) => (
  <div className="max-w-5xl mx-auto p-8 pb-20 fade-in">
    <div className="text-center py-12">
      <div className="inline-flex items-center justify-center p-3 bg-indigo-50 rounded-2xl mb-6">
        <Icon name="blocks" size={48} className="text-indigo-600" />
      </div>
      <h1 className="text-4xl font-bold text-slate-800 mb-6">
        Nền tảng kiểm chứng tài liệu <br /> & chứng chỉ số
      </h1>
      <p className="text-lg text-slate-500 max-w-2xl mx-auto leading-relaxed mb-8">
        TrustChain giúp tổ chức phát hành tài liệu minh bạch và cho phép người dùng kiểm chứng tính xác thực an toàn.
      </p>

      {!user && (
        <div className="flex justify-center gap-4">
          <button
            onClick={() => onOpenAuth()}
            className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all"
          >
            Bắt đầu ngay
          </button>
          <button
            onClick={() => setTab('explorer')}
            className="px-8 py-3 bg-white text-indigo-600 border border-indigo-200 rounded-xl font-bold hover:bg-indigo-50 transition-all"
          >
            Tra cứu nhanh
          </button>
        </div>
      )}
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 hover:border-indigo-300 transition-all group">
        <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          <Icon name="building-2" size={24} />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">Dành cho Tổ chức</h3>
        <p className="text-slate-500 mb-6">Đăng ký doanh nghiệp, xác thực danh tính và phát hành tài liệu có chữ ký số.</p>
        {user?.role === 'organization' ? (
          <button
            onClick={() => setTab('publish')}
            className="text-indigo-600 font-bold flex items-center gap-1 hover:gap-2 transition-all"
          >
            Quản lý tài liệu <Icon name="arrow-right" size={16} />
          </button>
        ) : (
          <div className="text-sm text-slate-400">Yêu cầu tài khoản Tổ chức</div>
        )}
      </div>
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 hover:border-blue-300 transition-all group">
        <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          <Icon name="user" size={24} />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">Dành cho Người dùng</h3>
        <p className="text-slate-500 mb-6">Lưu trữ, quản lý và mua quyền truy cập các tài liệu đã được xác thực.</p>
        {user?.role === 'user' ? (
          <button
            onClick={() => setTab('explorer')}
            className="text-blue-600 font-bold flex items-center gap-1 hover:gap-2 transition-all"
          >
            Vào tủ đồ cá nhân <Icon name="arrow-right" size={16} />
          </button>
        ) : (
          <div className="text-sm text-slate-400">Yêu cầu tài khoản Người dùng</div>
        )}
      </div>
    </div>
  </div>
);

export default HomePage;
