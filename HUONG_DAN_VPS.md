# Hướng dẫn Cài đặt trên VPS & Kết nối API Máy tính (Local)

Để chạy ứng dụng trên VPS và cho phép nó đọc được API đang chạy dưới máy tính cá nhân của bạn, bạn cần thực hiện các bước sau:

## 1. Chuẩn bị trên VPS (Ubuntu/Debian)

### Cài đặt Node.js & PM2
```bash
# Cài đặt Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Cài đặt PM2 để quản lý quy trình
sudo npm install -g pm2
```

### Cài đặt Mã nguồn
1. Upload mã nguồn lên VPS.
2. Di chuyển vào thư mục dự án:
```bash
npm install
npm run build
```

## 2. Kết nối API từ Máy tính lên VPS (SSH Tunneling)

Vì VPS không thể trực tiếp truy cập vào `localhost` của máy tính cá nhân, bạn cần tạo một "đường ống" bảo mật (SSH Tunnel).

Giả sử API dưới máy tính của bạn đang chạy ở cổng **8080**:

Chạy lệnh này **tại máy tính cá nhân** của bạn:
```bash
ssh -R 8080:localhost:8080 user@ip_vps_cua_ban
```
*Lệnh này có nghĩa là: Bất kỳ yêu cầu nào gửi đến cổng 8080 trên VPS sẽ được chuyển về cổng 8080 trên máy tính của bạn.*

## 3. Cấu hình Ứng dụng trên VPS

### Cập nhật file `.env` trên VPS
Tạo file `.env` tại thư mục gốc của dự án trên VPS:
```env
# URL của API (Bây giờ VPS sẽ gọi qua cổng đã tunnel)
EXTERNAL_API_URL=http://localhost:8080
JWT_SECRET=chuoi_bi_mat_cua_ban
NODE_ENV=production
```

### Cập nhật `server.ts` để dùng biến môi trường
Hệ thống sẽ ưu tiên dùng `EXTERNAL_API_URL` từ file `.env`.

## 4. Khởi chạy Ứng dụng
```bash
# Chạy bằng PM2 để ứng dụng không bị tắt khi đóng terminal
pm2 start server.ts --interpreter tsx --name "gep-app"

# Lưu cấu hình PM2 để tự khởi động cùng VPS
pm2 save
pm2 startup
```

## 5. Cấu hình Nginx (Tùy chọn - Để dùng tên miền gepoder.click)
Nếu bạn muốn dùng HTTPS và tên miền, hãy cài đặt Nginx và trỏ proxy về cổng 3000.

```nginx
server {
    listen 80;
    server_name gepoder.click;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---
**Lưu ý quan trọng:** 
1. Khi tắt terminal chạy lệnh SSH Tunnel ở Bước 2, VPS sẽ mất kết nối với API máy tính. Bạn nên dùng công cụ như `autossh` để giữ kết nối này luôn mở.
2. Đảm bảo Firewall trên VPS đã mở cổng 80/443.
