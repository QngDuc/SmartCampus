<div align="center">

# 🎓 Smart Campus

**Ứng dụng đồng hành cùng sinh viên Đại học Tây Nguyên**
*Tra cứu thông tin học tập · Khám phá khuôn viên trường · Cập nhật thông báo*

![Expo](https://img.shields.io/badge/Expo-React%20Native-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)

</div>

---

## 📑 Mục lục

- [Giới thiệu](#-giới-thiệu)
- [Chức năng](#-chức-năng)
- [Công nghệ sử dụng](#-công-nghệ-sử-dụng)
- [Cấu trúc dự án](#-cấu-trúc-dự-án)
- [Yêu cầu](#-yêu-cầu)
- [Cài đặt và chạy dự án](#-cài-đặt-và-chạy-dự-án)
- [Kết nối API khi chạy app](#-kết-nối-api-khi-chạy-app)
- [API hiện có](#-api-hiện-có)
- [Kiểm tra frontend](#-kiểm-tra-frontend)
- [Lưu ý](#-lưu-ý)

---

## 📖 Giới thiệu

**Smart Campus** là ứng dụng hỗ trợ sinh viên Đại học Tây Nguyên tra cứu thông tin học tập và khám phá khuôn viên trường.

Dự án gồm hai phần:

| Thành phần | Mô tả | Thư mục |
|---|---|---|
| 📱 **Ứng dụng** | Ứng dụng đa nền tảng (web, Android, iOS) xây dựng bằng Expo/React Native | `MyApp/` |
| 🖥️ **API** | Máy chủ Node.js/Express cung cấp dữ liệu thông báo, thời khóa biểu, điểm | `backend/` |

---

## ✨ Chức năng

| | Chức năng | Chi tiết |
|---|---|---|
| 🏠 | **Tài khoản** | Trang chủ, đăng nhập, đăng ký, hồ sơ sinh viên |
| 🗺️ | **Bản đồ khuôn viên** | Xem bản đồ, tìm kiếm địa điểm, xem thông tin địa điểm |
| 📅 | **Sự kiện & lịch học** | Danh sách sự kiện, thông báo trong ứng dụng, lịch học |
| 📢 | **Thông báo trường** | Lấy thông báo mới từ website của trường |
| 🎯 | **Tra cứu học tập** | Tra thời khóa biểu và kết quả học tập theo mã sinh viên qua website trường |
| 🗄️ | **Lịch học lưu trữ** | Endpoint lịch học lưu bằng MongoDB |
| 🎨 | **Giao diện** | Chọn Sáng, Tối hoặc Theo thiết bị tại **Hồ sơ → Cài đặt → Giao diện** |

---

## 🧰 Công nghệ sử dụng

| Lớp | Công nghệ |
|---|---|
| Frontend | Expo, React Native, TypeScript |
| Backend | Node.js, Express |
| Cơ sở dữ liệu | MongoDB (local hoặc Atlas) |
| Nguồn dữ liệu | RSS và website của trường |

---

## 📂 Cấu trúc dự án

```text
SmartCampus-dev/
├── backend/        # API Node.js/Express
│   ├── server.js   # Điểm khởi chạy API
│   └── .env        # Cấu hình PORT, MONGO_URI và JWT_SECRET
└── MyApp/          # Ứng dụng Expo/React Native
```

---

## 📋 Yêu cầu

- ✅ **Node.js** phiên bản LTS và **npm**
- ✅ **Expo Go** để chạy trên điện thoại, hoặc **Android Emulator / iOS Simulator** tương ứng
- ✅ **MongoDB** (local hoặc Atlas) nếu cần dùng các API truy cập dữ liệu lịch học trong MongoDB

---

## 🚀 Cài đặt và chạy dự án

Frontend và API chạy riêng trong **hai terminal**.
### 1️⃣ Cấu hình backend

Để dùng đăng ký, đăng nhập và hồ sơ, tạo tệp `backend/.env` với URI MongoDB hợp lệ và một khóa JWT dài, ngẫu nhiên.

```env
PORT=3000
MONGO_URI=<MongoDB connection string>
JWT_SECRET=<khóa bí mật ngẫu nhiên>
```

> [!TIP]
Endpoint kiểm tra kết nối `GET /` vẫn phản hồi khi backend đang chạy mà chưa kết nối được MongoDB.

### 2️⃣ Chạy API (terminal thứ nhất)

```powershell
npm install --prefix backend
npm run api
```

Mặc định API dùng cổng `3000`. Trên máy chạy backend, mở `http://localhost:3000` để xác nhận API đang hoạt động.

### 3️⃣ Chạy ứng dụng Expo (terminal thứ hai)

```powershell
npm ci
npm install --prefix MyApp
npm start
```

Chạy các lệnh trên từ thư mục gốc `SmartCampus`. Nếu dùng Expo Go trên điện thoại, hãy thiết lập địa chỉ API LAN theo hướng dẫn bên dưới trước khi quét mã QR.

Trong giao diện Expo:

| Phím / Thao tác | Kết quả |
|---|---|
| `w` | Mở phiên bản web |
| `a` | Mở Android Emulator |
| Quét mã QR | Chạy trên điện thoại bằng Expo Go |

Có thể chạy web trực tiếp bằng:

```powershell
npm --prefix MyApp run web
```

---

## 🔌 Kết nối API khi chạy app

Expo Go dùng `EXPO_PUBLIC_API_BASE_URL` trong `MyApp/.env`. Bản web ưu tiên `EXPO_PUBLIC_WEB_API_BASE_URL`, rồi dùng `EXPO_PUBLIC_API_BASE_URL` nếu biến web chưa được đặt. Địa chỉ mặc định là `http://localhost:3000`.

### 📱 Chạy trên điện thoại thật

1. Kết nối điện thoại và máy chạy backend vào cùng mạng Wi-Fi.
2. Trên Windows, chạy `ipconfig` và lấy địa chỉ **IPv4 Address** của bộ điều hợp **Wi-Fi**. Trên điện thoại, `localhost` trỏ về chính điện thoại.
3. Tạo hoặc cập nhật `MyApp/.env`. Thay `192.168.1.5` bằng IP Wi-Fi của máy tính và thay cổng `3000` nếu backend dùng cổng khác.

   ```env
   EXPO_PUBLIC_API_BASE_URL=http://192.168.1.5:3000
   EXPO_PUBLIC_WEB_API_BASE_URL=http://localhost:3000
   ```

4. Chạy backend và Expo. Mở Expo Go bằng mã QR hoặc nhập địa chỉ Expo mà terminal hiển thị, ví dụ `exp://192.168.1.5:8081`. Cổng `8081` là cổng Metro mặc định. Cổng `3000` phục vụ API.
5. Khi IP máy tính thay đổi, cập nhật `MyApp/.env` và tải lại toàn bộ app trong Expo Go. Nếu app vẫn gọi IP cũ, dừng Metro, chạy `npm start -- --clear` từ thư mục gốc rồi quét lại mã QR.

### 🔍 Kiểm tra kết nối từ điện thoại

| Triệu chứng | Cách kiểm tra |
|---|---|
| Expo Go mở được app nhưng app báo lỗi kết nối | Trên trình duyệt điện thoại, mở `http://192.168.1.5:3000/` với IP thực tế. Nếu API phản hồi, kiểm tra lại `EXPO_PUBLIC_API_BASE_URL` và tải lại app. |
| Expo Go chưa tải được app | Mở `http://192.168.1.5:8081/status` với IP và cổng Expo thực tế. Khi Metro truy cập được, trang trả về `packager-status:running`. |
| URL hoạt động trên máy tính nhưng điện thoại không truy cập được | Kiểm tra hai thiết bị dùng cùng mạng Wi-Fi, mạng có cho các thiết bị kết nối với nhau và tường lửa trên máy tính có cho phép cổng API hoặc Metro qua mạng đó. |
| API phản hồi nhưng vẫn không đăng nhập được | Kiểm tra log backend và xác nhận `MONGO_URI`, `JWT_SECRET` đã được cấu hình. |

---

## 📡 API hiện có

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/` | Kiểm tra API đang hoạt động |
| `GET` | `/api/notices` | Lấy thông báo sinh viên từ RSS hoặc trang danh sách của trường |
| `GET` | `/api/timetable/:msv` | Tra thời khóa biểu theo mã sinh viên 8 chữ số |
| `GET` | `/api/grades/:msv` | Tra kết quả học tập theo mã sinh viên 8 chữ số |
| `GET` | `/api/schedules` | Lấy lịch học từ MongoDB |

**Ví dụ:**

```text
http://localhost:3000/api/timetable/23103047
```

---

## 🧪 Kiểm tra frontend

```powershell
cd D:\SmartCampus-dev\MyApp
npm run typecheck
npm run lint
npm run export:web
```

| Lệnh | Mục đích |
|---|---|
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm run lint` | Kiểm tra chất lượng mã nguồn |
| `npm run export:web` | Xuất bản build web |

---

## ⚠️ Lưu ý

- Một số dữ liệu sự kiện và nhắc nhở vẫn dùng dữ liệu mẫu.
- Các endpoint cần cơ sở dữ liệu chỉ hoạt động khi đã cấu hình `MONGO_URI` hợp lệ.
- Không đưa file `.env` chứa thông tin kết nối thật lên Git.

---

<div align="center">

Made with ❤️ for sinh viên Đại học Tây Nguyên

</div>
