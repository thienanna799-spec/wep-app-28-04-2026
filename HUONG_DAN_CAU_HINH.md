# Hướng dẫn cấu hình Tên miền tùy chỉnh (gepoder.click)

Để hệ thống Đăng nhập Google hoạt động trên tên miền của bạn, bạn cần thực hiện các bước sau:

## 0. Cấu hình Thông tin Firebase (Nếu dùng dự án riêng)
Nếu bạn sử dụng dự án Firebase của riêng mình, hãy cập nhật file `firebase-applet-config.json` ở thư mục gốc với các thông tin (apiKey, projectId, appId, v.v.) lấy từ phần **Project Settings** trong Firebase Console.

## 1. Cấu hình Firebase Console
1. Truy cập [Firebase Console](https://console.firebase.google.com/).
2. Chọn dự án của bạn.
3. Vào mục **Authentication** > **Settings** > **Authorized domains**.
4. Nhấn **Add domain** và nhập: `gepoder.click`.

## 2. Cấu hình Tên miền tùy chỉnh cho Đăng nhập (Custom Auth Domain)
Để khi đăng nhập nó hiện tên miền `gepoder.click` thay vì `firebaseapp.com`, bạn phải đảm bảo:
1. Bạn đã trỏ tên miền `gepoder.click` về Firebase Hosting (nếu dùng Firebase Hosting).
2. Hoặc nếu dùng Server riêng/VPS: Bạn phải cấu hình Proxy để đường dẫn `https://gepoder.click/__/auth/...` trỏ về `https://gen-lang-client-0267172098.firebaseapp.com/__/auth/...`.

## 3. Cấu hình Google Cloud Console (Bắt buộc)
1. Truy cập [Google Cloud Console Credentials](https://console.cloud.google.com/apis/credentials).
2. Tìm mục **OAuth 2.0 Client IDs**.
3. Tại mục **Authorized JavaScript origins**, thêm: `https://gepoder.click`.
4. Tại mục **Authorized redirect URIs**, thêm: `https://gepoder.click/__/auth/handler`.
5. Nhấn **SAVE**.

## 3. Cấu hình Môi trường (.env)
Khi chạy trên server riêng, hãy tạo file `.env` và cấu hình các biến sau:
```env
JWT_SECRET=một_chuỗi_bí_mật_tùy_chọn
NODE_ENV=production
```

## 4. Cài đặt và Chạy
1. Chạy `npm install` để cài đặt thư viện.
2. Chạy `npm run build` để biên dịch frontend.
3. Chạy `npm start` để khởi động server.

---
**Lưu ý:** Nếu bạn gặp lỗi "Unauthorized Domain", hãy kiểm tra lại Bước 1. Hệ thống đã được cập nhật để hiển thị thông báo lỗi chi tiết hơn giúp bạn chẩn đoán.
