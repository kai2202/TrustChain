import { useMemo, useState } from 'react';
import {
  Shield,
  Building2,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Clock,
  UploadCloud,
  XCircle,
  Globe,
  MapPin,
  Mail,
  History,
  FileBadge,
  Ban,
  ChevronRight,
  Eye,
  Trash2,
  AlertCircle,
  Workflow,
  FileCheck,
} from 'lucide-react';

const badgeTone = (status = 'pending') => {
  if (status === 'verified') return { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'Đã xác thực (Verified Issuer)' };
  if (status === 'rejected') return { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', dot: 'bg-red-500', label: 'Bị từ chối' };
  if (status === 'pending') return { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', dot: 'bg-amber-500', label: 'Đang chờ xác minh' };
  return { bg: 'bg-slate-100', border: 'border-slate-200', text: 'text-slate-600', dot: 'bg-slate-400', label: 'Chưa xác thực' };
};

const timelineDefaults = [
  { title: 'Đã nộp hồ sơ', actor: 'User', status: 'completed', date: '10:30 15/10/2023' },
  { title: 'Xác thực Domain & Email', actor: 'System', status: 'completed', date: '10:35 15/10/2023' },
  { title: 'Thẩm định pháp lý', actor: 'Compliance', status: 'processing', date: '09:00 16/10/2023' },
  { title: 'Phê duyệt cuối cùng', actor: 'Admin', status: 'pending', date: null },
];

const statusToTimeline = (status) => {
  if (status === 'verified') return timelineDefaults.map((t, i) => (i >= 3 ? { ...t, status: 'completed', date: '10:00 16/10/2023' } : t));
  if (status === 'rejected') return timelineDefaults.map((t, i) => (i === 2 ? { ...t, status: 'rejected', date: '09:30 16/10/2023' } : t));
  return timelineDefaults.map((t) => (t.status === 'completed' ? t : { ...t, status: 'processing' }));
};

const statusLabel = (status) => {
  if (status === 'verified') return 'Approved';
  if (status === 'rejected') return 'Rejected';
  if (status === 'pending') return 'Pending Verification';
  return 'Unverified';
};

const lockMessage = {
  unverified: 'Chưa thể phát hành tài liệu',
  pending: 'Hồ sơ đang được đội ngũ Compliance xem xét',
  rejected: 'Vui lòng cập nhật hồ sơ để được duyệt',
  verified: 'Được phép phát hành tài liệu on-chain',
};

const OrgVerify = ({ user, onSubmitKyb }) => {
  const raw = user?.orgStatus || 'CREATED';
  const status = raw === 'KYB_VERIFIED' ? 'verified' : raw === 'KYB_PENDING' ? 'pending' : raw === 'REJECTED' ? 'rejected' : 'unverified';
  const [formState, setFormState] = useState({
    legalName: status !== 'unverified' ? 'CÔNG TY CỔ PHẦN CÔNG NGHỆ TRUSTCHAIN' : '',
    taxId: status !== 'unverified' ? '0109998888' : '',
    address: status !== 'unverified' ? 'Tầng 12, Tòa nhà Bitexco, Quận 1, TP.HCM' : '',
    domain: status !== 'unverified' ? 'trustchain.vn' : '',
    adminEmail: status !== 'unverified' ? 'admin@trustchain.vn' : '',
  });

  const disabled = status === 'verified' || status === 'pending';
  const tone = badgeTone(status);
  const timeline = useMemo(() => statusToTimeline(status), [status]);

  const docStatus = (base) => {
    if (status === 'rejected') return base === 'required' ? 'invalid' : 'uploaded';
    if (status === 'verified' || status === 'pending') return 'uploaded';
    return 'missing';
  };

  return (
    <div className="p-6 md:p-8 lg:p-10 space-y-6 max-w-7xl mx-auto">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 mb-1">Hồ sơ Tổ chức</p>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="text-indigo-600" size={24} /> {formState.legalName || 'Doanh nghiệp mới'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">Quản lý định danh pháp lý & Quyền phát hành (KYB)</p>
        </div>
        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border ${tone.bg} ${tone.border} ${tone.text} text-xs font-semibold`}>
          <span className={`h-2 w-2 rounded-full ${tone.dot}`}></span>
          Trạng thái: {statusLabel(status)}
        </div>
      </div>

      {status === 'unverified' && (
        <AlertCard
          icon={AlertCircle}
          tone="blue"
          title="Yêu cầu xác thực tài khoản"
          desc="Hoàn tất hồ sơ pháp lý trước khi phát hành tài liệu trên TrustChain."
        />
      )}

      {status === 'rejected' && (
        <AlertCard
          icon={Ban}
          tone="red"
          title="Hồ sơ bị từ chối"
          desc="Giấy phép kinh doanh bản scan bị mờ, không đọc rõ mã số thuế. Vui lòng tải lại bản rõ nét."
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Card title="Thông tin Pháp lý Doanh nghiệp" icon={Building2}>
            <div className="grid md:grid-cols-2 gap-4">
              <Input label="Tên pháp lý" required placeholder="VD: CÔNG TY CỔ PHẦN..." value={formState.legalName} disabled={disabled} onChange={(v) => setFormState((p) => ({ ...p, legalName: v }))} />
              <Input label="Mã số thuế / Mã số DN" required placeholder="VD: 0101234567" value={formState.taxId} disabled={disabled} onChange={(v) => setFormState((p) => ({ ...p, taxId: v }))} />
            </div>
            <Input label="Địa chỉ trụ sở chính" required placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" value={formState.address} disabled={disabled} onChange={(v) => setFormState((p) => ({ ...p, address: v }))} icon={MapPin} />
            <div className="grid md:grid-cols-2 gap-4 bg-blue-50/50 border border-blue-100 p-4 rounded-lg">
              <Input label="Domain chính thức" placeholder="company.com" value={formState.domain} disabled={disabled} onChange={(v) => setFormState((p) => ({ ...p, domain: v }))} icon={Globe} />
              <Input label="Email Quản trị" placeholder="admin@company.com" value={formState.adminEmail} disabled={disabled} onChange={(v) => setFormState((p) => ({ ...p, adminEmail: v }))} icon={Mail} helper="Email phải thuộc domain doanh nghiệp." />
            </div>
          </Card>

          <Card title="Tài liệu Chứng minh" icon={FileBadge}>
            <DocumentRow
              title="Giấy phép Đăng ký Kinh doanh"
              desc="Bản scan màu hoặc PDF ký số. Rõ nét, đầy đủ 4 góc."
              status={docStatus('required')}
              fileName="GPKD_TrustChain_2024.pdf"
              locked={disabled}
              required
            />
            <DocumentRow
              title="Giấy chứng nhận Mã số thuế"
              desc="Nếu không tích hợp trong GPKD."
              status={docStatus('optional')}
              fileName="Tax_Cert.pdf"
              locked={disabled}
            />
            <DocumentRow
              title="Giấy ủy quyền người đại diện"
              desc="Bắt buộc nếu người đăng ký không phải đại diện pháp luật."
              status={status === 'unverified' ? 'missing' : 'uploaded'}
              locked={disabled}
              optional
            />
          </Card>

          <div className="flex justify-end gap-3">
            {status === 'pending' && (
              <button disabled className="px-5 py-2.5 bg-slate-100 text-slate-400 font-semibold rounded-lg flex items-center gap-2">
                <Clock size={16} /> Đang chờ duyệt
              </button>
            )}
            {status === 'verified' && (
              <button className="px-4 py-2 bg-red-100 text-red-700 text-xs font-semibold rounded-lg flex items-center gap-2">
                <Trash2 size={14} /> Thu hồi xác thực (demo)
              </button>
            )}
            {(status === 'unverified' || status === 'rejected') && (
              <>
                <button className="px-5 py-2.5 border border-slate-300 text-slate-700 font-semibold rounded-lg hover:bg-slate-50">Lưu nháp</button>
                <button
                  className="px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-lg shadow-sm hover:bg-indigo-700 flex items-center gap-2"
                  onClick={() => onSubmitKyb?.()}
                >
                  {status === 'rejected' ? 'Cập nhật & Gửi lại' : 'Gửi hồ sơ xác thực'} <ChevronRight size={16} />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card title="Tiến trình xác thực" icon={History} tight>
            <div className="relative pl-6">
              <div className="absolute left-2 top-1 bottom-1 w-px bg-slate-100"></div>
              <div className="space-y-4">
                {timeline.map((ev, idx) => (
                  <TimelineItem key={idx} ev={ev} />
                ))}
              </div>
            </div>
          </Card>

          <div className="bg-slate-900 rounded-xl shadow-lg text-white overflow-hidden">
            <div className="p-5 border-b border-white/10 flex items-center gap-2">
              <Shield size={18} className="text-blue-300" /> Quyền lợi Issuer
            </div>
            <div className="p-4 text-sm">
              <RightsRow label="Tạo tài liệu" enabled={status === 'verified'} />
              <RightsRow label="Ký số Blockchain" enabled={status === 'verified'} />
              <RightsRow label="Nhãn Verified" enabled={status === 'verified'} />
              <RightsRow label="Cổng tra cứu công khai" enabled={status === 'verified'} />
            </div>
            {status !== 'verified' && (
              <div className="p-4 bg-blue-600/20 text-blue-100 text-xs text-center border-t border-white/10">
                {lockMessage[status]}
              </div>
            )}
          </div>

          <Card title="Lịch sử hệ thống" icon={History} tight>
            {status === 'verified' ? (
              <div className="space-y-2 text-sm text-slate-700">
                <LogItem msg="Tổ chức đã được xác thực" time="16/10/2023" tone="success" />
                <LogItem msg="Hệ thống duyệt tự động thành công" time="15/10/2023" tone="info" />
                <LogItem msg="Đã gửi yêu cầu xác thực" time="15/10/2023" tone="info" />
              </div>
            ) : (
              <div className="text-xs text-slate-400 text-center py-6">Chưa có hoạt động ghi nhận</div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

const Card = ({ title, icon: IconComp, children, tight }) => (
  <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
    <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
      <div className="bg-slate-100 p-1.5 rounded text-slate-600"><IconComp size={16} /></div>
      <h3 className="font-bold text-slate-800 text-sm">{title}</h3>
    </div>
    <div className={tight ? 'p-4' : 'p-6 space-y-4'}>{children}</div>
  </div>
);

const Input = ({ label, required, placeholder, value, onChange, disabled, icon: Ico, helper }) => (
  <div className="space-y-1.5">
    <label className="text-sm font-medium text-slate-700">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <div className="relative">
      {Ico && <Ico size={16} className="text-slate-400 absolute left-3 top-3" />}
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
        className={`w-full ${Ico ? 'pl-9' : 'pl-3'} pr-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all disabled:bg-slate-100 disabled:text-slate-500`}
      />
    </div>
    {helper && <p className="text-xs text-slate-500">{helper}</p>}
  </div>
);

const DocumentRow = ({ title, desc, status, fileName, locked, required, optional }) => {
  const tone =
    status === 'uploaded'
      ? { badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200', label: 'Đã tải lên' }
      : status === 'invalid'
      ? { badge: 'bg-red-50 text-red-700 border border-red-200', label: 'Không hợp lệ' }
      : { badge: 'bg-slate-100 text-slate-500 border border-slate-200', label: 'Chưa có' };

  return (
    <div className="p-5 border-b border-slate-100 last:border-b-0 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <div className="p-3 rounded-lg bg-slate-50 text-slate-500"><FileText size={18} /></div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-slate-800">{title}</p>
            {required && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">Bắt buộc</span>}
            {optional && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">Tùy chọn</span>}
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tone.badge}`}>{tone.label}</span>
          </div>
          <p className="text-sm text-slate-600 mt-0.5">{desc}</p>
          {fileName && status !== 'missing' && (
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <FileText size={14} /> {fileName}
              <span className="ml-auto inline-flex items-center gap-2 text-indigo-600 font-semibold">
                <Eye size={14} /> Xem
              </span>
              {!locked && (
                <button className="text-red-500 text-xs inline-flex items-center gap-1">
                  <Trash2 size={12} /> Xóa
                </button>
              )}
            </div>
          )}
          {status === 'invalid' && (
            <p className="text-xs text-red-600 mt-1">Ảnh mờ, không đạt yêu cầu.</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 text-xs text-slate-500">
        <UploadCloud size={14} /> PDF, PNG, JPG • &lt; 20MB
        <span className="ml-auto font-semibold text-slate-600">{locked ? 'Đã khóa khi chờ duyệt' : 'Kéo & Thả hoặc Chọn tệp'}</span>
      </div>
    </div>
  );
};

const TimelineItem = ({ ev }) => {
  const tone =
    ev.status === 'completed'
      ? 'bg-emerald-100 border-emerald-500 text-emerald-600'
      : ev.status === 'processing'
      ? 'bg-amber-100 border-amber-500 text-amber-600'
      : ev.status === 'rejected'
      ? 'bg-red-100 border-red-500 text-red-600'
      : 'bg-slate-50 border-slate-300 text-slate-300';
  return (
    <div className="flex gap-3">
      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${tone}`}>
        {ev.status === 'completed' ? <CheckCircle2 size={12} /> : ev.status === 'rejected' ? <XCircle size={12} /> : <div className="w-2 h-2 rounded-full bg-current" />}
      </div>
      <div className="flex-1 pb-1">
        <p className={`text-sm font-semibold ${ev.status === 'pending' ? 'text-slate-400' : 'text-slate-800'}`}>{ev.title}</p>
        {ev.date && (
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
            <Clock size={10} /> {ev.date}
          </p>
        )}
        <p className="text-xs text-slate-400 mt-0.5">{ev.actor}</p>
        {ev.status === 'rejected' && (
          <div className="mt-2 text-xs bg-red-50 text-red-700 p-2 rounded border border-red-100">Note: Ảnh mờ, không đạt yêu cầu.</div>
        )}
      </div>
    </div>
  );
};

const RightsRow = ({ label, enabled }) => (
  <div className="flex items-center justify-between py-2 border-b border-white/10 last:border-b-0">
    <span className="text-white/80">{label}</span>
    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${enabled ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/10 text-white/60'}`}>
      {enabled ? 'Mở' : 'Khóa'}
    </span>
  </div>
);

const LogItem = ({ msg, time, tone = 'info' }) => (
  <div className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${tone === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
    <History size={14} className={tone === 'success' ? 'text-emerald-600' : 'text-slate-400'} />
    <span className="flex-1">{msg}</span>
    <span className="text-[11px] text-slate-500">{time}</span>
  </div>
);

const AlertCard = ({ icon: IconComp, tone = 'blue', title, desc }) => {
  const map = {
    blue: { bg: 'bg-blue-50', border: 'border-blue-600' },
    red: { bg: 'bg-red-50', border: 'border-red-600' },
  };
  const c = map[tone];
  return (
    <div className={`${c.bg} border-l-4 ${c.border} p-4 rounded-r-lg flex items-start gap-4`}>
      <IconComp className={`${tone === 'blue' ? 'text-blue-600' : 'text-red-600'} shrink-0 mt-0.5`} size={20} />
      <div>
        <h3 className="font-bold text-sm text-slate-900">{title}</h3>
        <p className="text-sm text-slate-700 mt-1">{desc}</p>
      </div>
    </div>
  );
};

export default OrgVerify;
