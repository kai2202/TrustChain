# TrustChain Vite Demo

Demo React + Vite mô phỏng luồng kiểm chứng nội dung cho doanh nghiệp: KYB, ví/token, Explorer, nhật ký kiểm toán.

## Công nghệ
- React 18, Vite 5
- Tailwind CSS
- Recharts
- Lucide Icons

## Tính năng chính
- Luồng KYB cho tổ chức: tạo hồ sơ, trạng thái pending, tự động verified sau vài giây.
- Ví & Token: tạo/active ví, nạp token, kiểm tra số dư khi mua hoặc tiêu thụ (có cảnh báo thiếu token).
- Explorer: mở khóa từng tầng tài liệu, ghi nhận lịch sử giao dịch và hiển thị toast khi thiếu token.
- Audit & Dispute: bảng nhật ký, bản ghi blockchain, khu vực phản hồi/giải trình, báo cáo analytics.
- Người dùng cuối: thư viện tài liệu đã mua và lịch sử giao dịch đồng bộ với Explorer.

## Bắt đầu nhanh
1) Cài đặt phụ thuộc:
```bash
npm install
```
2) Chạy dev server:
```bash
npm run dev
```
3) Build production:
```bash
npm run build
```
4) Xem trước bản build:
```bash
npm run preview
```

## Cách dùng
- Đăng nhập ở header, chọn vai trò tổ chức hoặc người dùng. Trạng thái phiên được lưu trong `localStorage` (khóa trong `src/constants.js`).
- Tính năng tổ chức (publish, analytics, audit, defense, biz-verify, wallet) phụ thuộc trạng thái KYB và ví/balance.
- Người dùng có thể duyệt Explorer, mở khóa tầng, nhận toast khi thiếu token, xem thư viện và lịch sử giao dịch.

## Cấu trúc thư mục
- `src/App.jsx`: Điều hướng, điều kiện truy cập, state toàn cục, toast.
- `src/components/`: Các màn tính năng (Explorer, WalletPage, AuditLogs, DefensePanel, OrgVerify, Sidebar, ...).
- `src/constants.js`: Dữ liệu khởi tạo và khóa phiên.
- `src/utils/random.js`: Sinh hash mô phỏng cho dữ liệu demo.

## Ghi chú phát triển
- Tailwind đã cấu hình sẵn qua `tailwind.config.js` và `postcss.config.js`.
- Vị trí/hiệu ứng toast được đặt trong `src/App.jsx`; chỉnh tại đó nếu cần.
- Không cần backend; toàn bộ luồng được mô phỏng trong bộ nhớ cho mục đích demo.
