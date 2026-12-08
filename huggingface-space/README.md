---
title: Smart Campus TNU
emoji: 🗺️
colorFrom: green
colorTo: blue
sdk: static
app_file: index.html
short_description: Bản đồ và tuyến đi bộ Đại học Tây Nguyên
---

# Smart Campus · Đại học Tây Nguyên

Tra cứu địa điểm và xem trước tuyến đi bộ trong khuôn viên. Tuyến và thời gian đi bộ chỉ mang tính tham khảo. Giờ hoạt động là dữ liệu mẫu của Smart Campus.

From the SmartCampus repository root, run `node huggingface-space/export-campus.cjs` to regenerate `campus.json` after changes to the campus data (requires the `MyApp` dependencies). Preview with `python -m http.server 8000 --directory huggingface-space`, then visit `http://localhost:8000`.
