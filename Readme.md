# Tài liệu Kỹ thuật: Pixel Farm Simulator

Tài liệu này mô tả kiến trúc công nghệ và các giải pháp kỹ thuật được sử dụng để xây dựng ứng dụng mô phỏng không gian canh tác (Pixel Farm Editor).

## 1. Tổng quan
Ứng dụng là một nền tảng web (Single-Page Application - SPA) cho phép người dùng mô phỏng khu vực canh tác nông nghiệp thông qua giao diện bản đồ pixel. Hệ thống kết hợp giữa dữ liệu bản đồ vệ tinh thực tế và công cụ chỉnh sửa pixel chi tiết.

## 2. Công nghệ Cốt lõi (Tech Stack)

### Frontend (Giao diện)
*   **HTML5 / CSS3**: Xây dựng cấu trúc và giao diện người dùng. Sử dụng các kỹ thuật modern CSS như *Flexbox*, *Grid Layout*, và *CSS Variables*.
*   **Glassmorphism Design**: Giao diện được thiết kế theo phong cách kính mờ (Glassmorphism) sử dụng `backdrop-filter: blur()` để tạo cảm giác hiện đại và nổi bật trên nền bản đồ tối.
*   **JavaScript (ES6+)**: Ngôn ngữ lập trình chính, sử dụng mô hình Modular (ES Modules) để quản lý code.

### Thư viện & APIs (Libraries)
*   **Leaflet.js**: Thư viện mã nguồn mở hàng đầu cho bản đồ tương tác. Được sử dụng để hiển thị lớp bản đồ nền (Base Map).
*   **Esri World Imagery**: Cung cấp dữ liệu bản đồ vệ tinh độ phân giải cao thông qua Leaflet layer.
*   **Leaflet-Geoman**: Module mở rộng cho Leaflet, cung cấp bộ công cụ vẽ hình học (Polygon, Rectangle) mạnh mẽ để người dùng khoanh vùng canh tác trên bản đồ thực.
*   **Phosphor Icons**: Bộ icon vectors hiện đại cho các nút bấm và công cụ.

## 3. Chi tiết Kỹ thuật (Implementation Details)

### 3.1. Phân hệ Bản đồ (Map Module)
*   **File:** `src/js/map/MapTools.js`, `MapManager.js`
*   **Chức năng:** Quản lý hiển thị bản đồ và các lớp overlay.
*   **Logic:**
    *   Tích hợp công cụ vẽ Vector để người dùng định hình khu vực canh tác.
    *   Sử dụng **Local Storage** để lưu trữ liên tục các tọa độ vùng đã vẽ (GeoJSON format), đảm bảo dữ liệu không mất đi khi tải lại trang.
    *   Hệ thống quản lý danh sách overlay với khả năng điều hướng nhanh (FlyTo) và đổi tên (Metadata update).

### 3.2. Động cơ Pixel (Pixel Engine)
Đây là trái tim của ứng dụng, chịu trách nhiệm mô phỏng chi tiết canh tác.
*   **File:** `src/js/editor/GridEngine.js`
*   **Công nghệ:** **HTML5 Canvas API** (2D Context). Canvas được chọn thay vì DOM (divs) để đảm bảo hiệu năng cao khi render hàng nghìn ô pixel cùng lúc.
*   **Thuật toán chính:**
    *   **Coordinate Transformation:** Chuyển đổi tọa độ con trỏ chuột (Mouse Event ClientX/Y) sang tọa độ lưới (Grid X/Y) dựa trên hệ số thu phóng (Scale) và dịch chuyển (Offset/Pan).
    *   **Flood Fill (Bucket Tool):** Sử dụng thuật toán loang màu (tương tự BFS/DFS) để tô màu hàng loạt các ô liền kề cùng loại.
    *   **History Stack:** Cấu trúc dữ liệu ngăn xếp (Stack) để lưu trạng thái Grid sau mỗi lần vẽ, cho phép thực hiện chức năng **Undo/Redo** (Hoàn tác/Làm lại).

### 3.3. Quy trình Chuyển đổi (Map to Pixel)
*   Hệ thống tính toán **Bounding Box** (Hộp bao giới hạn) của đa giác được vẽ trên bản đồ vệ tinh.
*   Dựa trên kích thước thực tế (tính bằng mét) của Bounding Box, hệ thống khởi tạo một lưới Pixel tương ứng (ví dụ: 1 ô pixel = 1 mét vuông thực tế).

### 3.4. Quản lý Dữ liệu (Data Persistence)
*   **Import/Export:** Sử dụng `File API` và `Blob` để xuất toàn bộ dữ liệu trang trại (Grid Data + Metadata) ra file `.json` để lưu trữ hoặc chia sẻ.
*   **Image Export:** Sử dụng phương thức `canvas.toDataURL()` để rà soát và xuất hình ảnh thiết kế ra file PNG chất lượng cao.

## 4. Cấu trúc Source Code
```
e:/project/map/
├── index.html          # Entry point
├── src/
│   ├── css/            # Styles (base, layout, themes)
│   ├── js/
│   │   ├── main.js     # App Orchestrator
│   │   ├── map/        # Map logic (Leaflet wrapper)
│   │   ├── editor/     # Canvas Grid logic
│   │   └── modules/    # Data models (LabelManager)
```
"# AgriPixel---Smart-Farming-Simulator" 
