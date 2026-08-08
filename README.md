# 江城资源地图 · Wuhan GeoHub

> 作者：蓝莓味凝胶（berrybluegel）

一个面向作品集的武汉全栈 WebGIS 项目：前端使用 Vue 3、TypeScript、OpenLayers、Turf.js 与 ECharts，后端使用 Spring Boot、MyBatis-Plus、PostGIS 与 GeoServer。

本仓库公开的是可复现的开源版本。代码采用 MIT License；随仓库发布的 OpenStreetMap 派生数据继续遵循 ODbL 1.0。真实密钥、密码、运行日志、构建产物，以及许可条件不适合公开再分发的候选边界数据均未进入仓库。

## 演示截图

### POI、区县筛选与要素弹窗

![POI 弹窗与区县筛选](docs/images/map-poi-popup.png)

地图数据与底图：© OpenStreetMap contributors，ODbL。

### 区县定位与分类统计

![区县定位与分类统计](docs/images/district-statistics.png)

地图数据与底图：© OpenStreetMap contributors，ODbL。

### Turf.js 与 PostGIS 双通道空间分析

![Turf.js 与 PostGIS 空间分析对比](docs/images/spatial-analysis-turf-postgis.png)

地图数据与底图：© OpenStreetMap contributors，ODbL。

> 截图来自扩充后的本地演示数据库。全新克隆默认加载 25 条基础 POI；可运行 OSM 导入脚本扩充数据，因此数量可能与截图不同。

## 核心能力

- OSM、天地图矢量、天地图影像底图切换与透明度控制
- 武汉 13 个区县的边界、标签、固定配色、分组筛选与定位
- 五类 POI（教育、医疗、商业、交通、文旅）筛选、聚合、弹窗与详情
- 缓冲区、矩形、圆形和多边形分析
- Turf.js 前端即时结果与 PostGIS 后端精确结果同屏对比
- POI 分类饼图、区县柱状图、分类 × 区县热力图及地图联动
- 地理编码搜索、本地 POI 降级搜索
- 当前视野或筛选区域 CSV / GeoJSON 导出
- GeoServer WMS 可选展示
- 桌面端、平板与 375px 移动端响应式布局

## 技术架构

```mermaid
flowchart LR
  Browser["Browser"] --> Vue["Vue 3 + TypeScript"]
  Vue --> OL["OpenLayers"]
  Vue --> Turf["Turf.js"]
  Vue --> Charts["ECharts"]
  Vue --> API["Spring Boot REST API"]
  API --> MP["MyBatis-Plus"]
  MP --> PG["PostgreSQL + PostGIS"]
  Vue -. "WMS" .-> GS["GeoServer"]
  GS --> PG
```

| 层级 | 技术 |
|---|---|
| 前端 | Vue 3、TypeScript、Vite、Pinia |
| 地图与分析 | OpenLayers 10、Turf.js 7 |
| 图表 | ECharts 5、vue-echarts |
| 后端 | Java 17、Spring Boot 3.3、MyBatis-Plus 3.5 |
| 数据 | PostgreSQL 16、PostGIS 3.4 |
| 地图服务 | GeoServer 2.25、WMS/WFS |
| 测试 | JUnit、Spring Boot Test、Playwright |

## 快速开始

### 环境要求

- JDK 17 或更高版本
- Maven 3.9+
- Node.js 20+
- Docker Desktop 与 Docker Compose
- 可选：天地图浏览器端应用密钥

### 1. 配置环境变量

```bash
cp .env.example .env
```

将 `.env` 中的本地数据库和 GeoServer 密码改为自己的值。天地图 Key 可留空；留空时 OSM 底图与本地 POI 搜索仍可使用。

前端如需天地图，在 `frontend` 目录新建 `.env.local`：

```dotenv
VITE_TIANDITU_KEY=你的浏览器端应用密钥
```

`.env` 与 `.env.local` 已被 Git 忽略，禁止提交真实值。

### 2. 启动 PostGIS 与 GeoServer

```bash
docker compose up -d
```

首次创建数据卷时会依次执行：

1. `database/schema.sql`
2. `database/seed.sql`
3. `database/indexes.sql`
4. `database/04-district-boundaries-osm.sql`

第四步把基础矩形替换为 OSM 派生的武汉 13 区几何。已有旧数据卷不会重新执行初始化脚本；需要重建时请先自行备份数据，再明确删除该项目的数据卷。

### 3. 启动后端

```bash
cd backend
mvn spring-boot:run
```

后端地址：`http://localhost:8081`
健康检查：`http://localhost:8081/api/health`

### 4. 启动前端

```bash
cd frontend
npm ci
npm run dev
```

前端地址：`http://localhost:5173`

### 5. 可选：扩充 OSM POI

基础种子数据仅用于快速启动。需要更完整的作品集效果时，可阅读脚本头部说明并运行：

```bash
python scripts/import-osm-pois.py
```

导入前请确认数据库连接配置，并遵守 OpenStreetMap/Overpass API 使用要求。

### 6. 可选：配置 GeoServer WMS

Docker 会启动 GeoServer，但工作区、PostGIS 数据存储、图层和 SLD 仍需按 [GeoServer 配置说明](geoserver/README.md) 完成。前端 Vector 区县层不依赖 GeoServer，可直接使用。

## 质量检查

```bash
# 后端
cd backend
mvn clean verify

# 前端类型检查与生产构建
cd frontend
npm ci
npm run build:check

# 完整浏览器 E2E（要求前后端与 PostGIS 已运行）
npx playwright install chromium
npx playwright test --project=chromium-desktop
```

GitHub Actions 会执行后端测试和前端严格类型检查/构建，不使用 `|| true` 或 `-DskipTests` 掩盖失败。完整 E2E 依赖本地 GIS 栈，测试源码随仓库公开，但默认不在轻量 CI 中启动 GeoServer。

## 项目结构

```text
.
├── backend/        Spring Boot REST API、MyBatis-Plus、测试
├── frontend/       Vue 3、OpenLayers、Turf.js、ECharts、Playwright
├── database/       PostGIS schema、种子数据、索引、OSM 区县迁移
├── geoserver/      SLD 样式与配置说明
├── scripts/        OSM 数据导入、区县组装与质量检查工具
├── docs/           架构、API、部署、验收与 AI 项目手册
├── docker-compose.yml
├── DATA_SOURCES.md
├── SECURITY.md
└── LICENSE
```

## 数据与边界口径

- POI：基础手工演示数据 + 可选 OSM 导入数据，不是官方权威名录。
- 公开版区县：基于 OSM relation 组装并经 PostGIS `ST_MakeValid` 处理的 13 区边界。
- 汉南区：OSM 数据可能反映武汉经开区（汉南区）管理范围，和狭义行政区口径存在差异。
- 青山区：OSM 边界可能包含较多行政水域。
- 所有边界只用于技术演示，不可用于测绘、确权、规划审批或公共决策。

详细来源、修改过程和再分发要求见 [DATA_SOURCES.md](DATA_SOURCES.md)。

## 开源与安全

- 代码：MIT License，见 [LICENSE](LICENSE)。
- OSM 数据及衍生数据库：ODbL 1.0，需保留 `© OpenStreetMap contributors` 署名。
- 第三方底图、API 与依赖：分别遵守其服务条款和开源许可证。
- 安全问题与密钥处理：见 [SECURITY.md](SECURITY.md)。
- 不要提交 `.env`、`.env.local`、数据库转储、日志、GeoServer data directory、真实 API Key 或密码。

## 部署状态

本仓库当前提供完整本地运行版本，尚未声明一个已验证的公网演示地址。公开部署完成后，再在这里补充前端、后端 API 与演示视频链接。仅上传截图不等于部署完成；可访问的线上地址、可复现构建和健康检查共同通过，才算公网发布完成。

## 作者

蓝莓味凝胶 · berrybluegel
