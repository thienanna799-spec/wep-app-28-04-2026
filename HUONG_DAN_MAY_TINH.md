# Hướng dẫn Cài đặt và Chạy trên Máy tính Cá nhân (Local)

Nếu bạn không dùng VPS mà muốn chạy trực tiếp trên máy tính của mình (Windows, Mac, hoặc Linux), hãy thực hiện các bước sau:

## 1. Cài đặt Node.js
Bạn cần cài đặt Node.js (phiên bản 18 trở lên).
*   Tải về tại: [nodejs.org](https://nodejs.org/)
*   Sau khi cài xong, kiểm tra bằng lệnh: `node -v` và `npm -v`

## 2. Chuẩn bị Mã nguồn
1. Tải bộ xuộc về máy tính.
2. Mở terminal (Command Prompt, PowerShell hoặc Terminal trên Mac) tại thư mục của bộ xuộc.

## 3. Cài đặt và Cấu hình
```bash
# Cài đặt các thư viện cần thiết
npm install
```

### Cấu hình file .env
Tạo một file tên là `.env` ở thư mục gốc (nơi chứa file package.json) và nhập nội dung sau:

```env
# Nếu API của bạn đang chạy ở cổng 8080 trên cùng máy tính:
EXTERNAL_API_URL=http://localhost:8080
EXTERNAL_API_KEY=kZr3ZDLruT1hyfSa3ZohvYD9yy4B9GLx
JWT_SECRET=chuoi_bi_mat_cua_ban
NODE_ENV=development
```

## 4. Chạy ứng dụng

### Cách 1: Chạy ở chế độ Phát triển (Development)
Dùng khi bạn muốn sửa code và thấy thay đổi ngay lập tức:
```bash
npm run dev
```

### Cách 2: Chạy ở chế độ Sản xuất (Production)
Dùng khi bạn muốn ứng dụng chạy ổn định và nhanh hơn:
```bash
npm run build
npm start
```

## 5. Truy cập
Sau khi chạy thành công, bạn mở trình duyệt và truy cập vào:
`http://localhost:3000`

---
### Câu hỏi thường gặp:

**Làm sao để biết API ở máy tính của tôi chạy cổng nào?**
*   Thông thường các API local sẽ chạy ở cổng `8080`, `5000` hoặc `3001`. Bạn hãy kiểm tra log của ứng dụng API đó.

**Lỗi "Unauthorized Domain" khi đăng nhập Google?**
*   Do bạn đang chạy trên `localhost`, bạn cần thêm `http://localhost:3000` vào danh sách **Authorized domains** trong Firebase Console (Xem chi tiết ở file `HUONG_DAN_CAU_HINH.md`).

**Làm sao để người khác truy cập được web từ máy tính của tôi?**
*   Bạn có thể dùng công cụ [ngrok](https://ngrok.com/) để đưa máy tính cá nhân ra ngoài internet: `ngrok http 3000`.
