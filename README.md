# 🔴 Forex Factory Red News Dataset (2017 – 2026)

Kho dữ liệu **Tin Đỏ (High Impact Only)** chuẩn **Forex Factory**, quy đổi múi giờ Việt Nam (**UTC+7**), phân chia **theo từng tuần ISO (`weeks/YYYY-Www.json`)** để khớp trực tiếp với dữ liệu nến M1 theo tuần trên ứng dụng `app_daily_trading`.

---

## 🗂️ Cấu Trúc Kho Dữ Liệu

| File / Thư mục | Mô tả |
| :--- | :--- |
| `weeks/YYYY-Www.json` | Tin Đỏ gom theo từng tuần (Thứ 2 → Chủ Nhật giờ VN) để match trực tiếp với nến tuần |
| `red_news_all.json.gz` | Gói nén tổng hợp toàn bộ 2017–2026 (**103 KB**) giúp web nạp tức thì 1 lần |
| `manifest.json` | Chỉ mục thống kê số tuần, tổng tin Đỏ, tin Đỏ USD theo từng năm |
| `.github/workflows/weekly-news-sync.yml` | Tự động cập nhật & commit tin Đỏ mới vào **Chủ Nhật hàng tuần** sau khi đóng tuần |

---

## 📊 Thống Kê Tin Đỏ (High Impact) — Tổng **6,735** tin (2,471 tin USD) / **429** tuần

| Năm | Số tuần | Tổng Tin Đỏ | Tin Đỏ USD |
| :---: | :---: | :---: | :---: |
| **2017** | 53 | 995 | 373 |
| **2018** | 52 | 831 | 280 |
| **2019** | 53 | 838 | 244 |
| **2020** | 51 | 749 | 256 |
| **2021** | 51 | 540 | 205 |
| **2022** | 51 | 671 | 256 |
| **2023** | 51 | 896 | 361 |
| **2024** | 53 | 921 | 373 |
| **2025** | 14 | 250 | 111 |
| **2026** | 2 | 44 | 12 |

---
*Phạm vi hiện tại: **2017-01-01 → 2026-12-18** • Tự động cập nhật mỗi tuần từ Forex Factory.*
