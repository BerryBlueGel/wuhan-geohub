# Wuhan GeoHub：AI 项目手册与交接文档

> 面向 Codex、Claude Code、DeepSeek、ChatGPT、Gemini 等代码代理的单文件项目上下文。
>
> 作者标识：蓝莓味凝胶（berrybluegel）<br>
> 项目根目录：仓库根目录（下文记为 `<repo-root>`）<br>
> 文档生成基线：Git `b0bf1e4`，公开发布修订于 2026-08-08<br>
> 文档性质：开发手册、历史复盘、故障知识库、验收清单和后续 AI 操作约束。

> **公开版说明：** 本文保留了本地开发期间对高德、天地图与 DataV 候选边界的历史复盘，但这些候选数据及完整迁移文件不随公开仓库分发。公开版默认执行 `database/04-district-boundaries-osm.sql`，以许可清晰的 OSM 派生边界保证可复现性。遇到“当前状态”与历史章节冲突时，以仓库 README、DATA_SOURCES.md、当前代码和实际运行证据为准。

---

## 0. AI 读取协议

任何接手本项目的 AI，应先完整阅读本文件，再按以下优先级判断事实：

1. 当前运行结果、数据库查询和浏览器 Network/Console 证据；
2. 当前代码、SQL、配置模板和 Git 历史；
3. 本文件；
4. `README.md` 与 `docs/` 下其他专题文档；
5. 历史对话、旧截图和旧完成报告。

原因：项目经过多轮修复，本地开发版与公开版的数据口径可能不同。不得只根据完成报告或端口可访问就宣称功能完成。

### 0.1 接手后的第一组命令

```powershell
Set-Location '<repo-root>'
git status --short
git log --oneline -10
docker compose ps
Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
  Where-Object LocalPort -in 5173,8081,8080,5432
```

### 0.2 强制安全规则

- 不读取、输出、截图或提交 `.env`、密钥、密码、Token、连接串和 Authorization Header。
- 只能读取 `.env.example` 和变量名；真实值由环境变量注入。
- 不得执行 `git reset --hard`、重新初始化仓库、删除 Docker volume 或覆盖数据库。
- 修改区县边界前先建备份表，并保留原始来源、日期、坐标系与许可证说明。
- 不得用参考 JPG 截图直接描边并声称是权威 GIS 数据。
- 不得通过 `|| true`、跳过测试、吞异常、可选断言等方式制造“通过”。
- 每个独立阶段建立 Git 检查点，连接中断后从最后一次提交继续。
- 文件统一使用 UTF-8；PowerShell 控制台乱码不等于源文件损坏，不要因此整文件重写。

---

## 1. 项目定位

### 1.1 项目名称

- 中文：江城资源地图
- 英文：Wuhan GeoHub
- 作者：蓝莓味凝胶 / berrybluegel

“江城”是武汉常见别称，项目名表达“武汉城市资源地图”，不是单独的行政区或数据标准名称。

### 1.2 作品目标

完成一个可用于作品集展示的全栈 WebGIS：默认聚焦武汉中心城区，同时保留武汉全市 13 个市辖区的浏览、筛选、统计与空间分析能力。重点展示 GIS 技术闭环，而不是通用后台管理能力。

### 1.3 明确的非目标

- 不做用户注册、登录、评论、收藏和权限管理。
- 不做测绘级、确权级、规划审批级行政边界产品。
- 不把第三方地图 API 数据包装成官方权威成果。
- 不为了“功能数量”继续堆积与 GIS 展示无关的模块。

### 1.4 核心展示故事

```text
浏览武汉资源
  -> 切换底图和图层
  -> 按 POI 分类或区县筛选
  -> 点击 POI/区县查看详情
  -> 搜索地点并定位
  -> 绘制缓冲区、矩形、圆形或多边形
  -> Turf.js 即时分析
  -> PostGIS 精确确认
  -> 对比结果与耗时
  -> ECharts 展示统计并联动地图
  -> 导出 CSV/GeoJSON
```

---

## 2. 当前状态快照

以下内容是文档生成时的基线；数据量、运行端口和测试数可能随后续提交变化，使用前应重新验证。

```yaml
project_status:
  git_head: b0bf1e4
  worktree_at_snapshot: clean
  local_services_at_snapshot: stopped
  deployment: not_completed
  public_urls_in_readme: none
  active_district_boundary: public OSM-derived 13-district migration
  active_district_count: 13
  database_district_rows_last_seen: 14  # 13 district + 1 Wuhan city aggregate
  poi_count_last_live_check: 2308
  poi_categories: 5
  backend_tests_last_recorded: 29 passed
  frontend_build_check_last_recorded: passed
  playwright_desktop_last_recorded: 67 passed
  acceptance_status: partial
```

“测试通过但验收仍为 partial”的原因：部分新增 Playwright 用例存在条件式提前返回、只检查“没有失败请求”而不确认请求确实发生、用直接 WMS 请求替代浏览器 OpenLayers 请求等弱断言。必须补强后才能把关键交互称为强 E2E 验收。

---

## 3. 技术架构

```mermaid
flowchart LR
  U["Browser"] --> V["Vue 3 + TypeScript + Vite"]
  V --> OL["OpenLayers"]
  V --> T["Turf.js"]
  V --> E["ECharts"]
  V --> P["Pinia"]
  V -->|"REST /api"| S["Spring Boot 3.3 / Java 17"]
  S --> M["MyBatis-Plus + XML SQL"]
  M --> DB["PostgreSQL 16 + PostGIS 3.4"]
  OL -->|"WMS GetMap"| GS["GeoServer 2.25"]
  GS --> DB
  OL --> OSM["OpenStreetMap tiles"]
  OL --> TDT["Tianditu tiles"]
```

### 3.1 前端

- Vue 3.5 + TypeScript 5.6 + Vite 6
- OpenLayers 10：地图、图层、Overlay、Draw、Cluster、WMS
- Turf.js 7：浏览器端即时空间判断
- ECharts 5 + vue-echarts：饼图、柱状图、分类×区县热力图
- Pinia：地图视角、筛选、选中对象、分析状态
- Axios：统一请求与响应处理
- Playwright：浏览器端自动化验收

### 3.2 后端

- Spring Boot 3.3.2，Java 17
- Spring MVC + Jakarta Validation
- MyBatis-Plus 3.5.7 + XML Mapper
- PostgreSQL JDBC + PostGIS JDBC + JTS
- Controller / Service / Mapper 分层
- 统一 Result、全局异常处理、CORS 配置

### 3.3 数据与地图服务

- PostgreSQL 16 + PostGIS 3.4
- GeoServer 2.25.2
- GIST 空间索引
- Docker Compose 保存 PostGIS 与 GeoServer volume
- GeoJSON Vector 是主要交互层；WMS 是本地/专题展示层和可选能力

### 3.4 本地端口

| 服务 | 地址 | 端口 |
|---|---|---:|
| Vue/Vite | `http://localhost:5173` | 5173 |
| Spring Boot | `http://localhost:8081` | 8081 |
| GeoServer | `http://localhost:8080/geoserver` | 8080 |
| PostgreSQL/PostGIS | `localhost:5432` | 5432 |

---

## 4. 目录与职责

```text
work/
├── frontend/                   Vue 3 SPA
│   ├── src/api/                API 模块和 DTO 类型
│   ├── src/components/map/     地图控件、弹窗、图层面板、绘制工具
│   ├── src/components/panels/  搜索、详情、区县筛选、导出
│   ├── src/components/analysis/缓冲区与绘制分析结果
│   ├── src/components/charts/  ECharts 图表
│   ├── src/composables/        地图、POI、区县、分析、搜索、导出逻辑
│   ├── src/stores/             Pinia 状态
│   ├── src/utils/              固定色板、坐标和几何校验
│   └── tests/e2e/              Playwright 测试
├── backend/
│   ├── src/main/java/...       Controller/Service/Mapper/Entity/DTO/VO/Config
│   ├── src/main/resources/     application.yml 与 Mapper XML
│   └── src/test/               Controller、集成和几何质量测试
├── database/                   schema、seed、index、迁移、导入 SQL
├── geoserver/                  SLD 与 GeoServer 配置说明
├── scripts/                    POI/区县导入、对比、迁移和验证脚本
├── docs/                       架构、API、部署、数据管线、对比报告
├── docker-compose.yml
├── .env.example               仅变量模板
└── README.md
```

关键入口：

- 地图页：`frontend/src/views/MapView.vue`
- 看板页：`frontend/src/views/DashboardView.vue`
- 地图初始化：`frontend/src/composables/useMap.ts`
- POI 图层：`frontend/src/composables/usePoiLayer.ts`
- 区县图层：`frontend/src/composables/useDistrictLayer.ts`
- 绘制分析：`frontend/src/composables/useDrawAnalysis.ts`
- 缓冲区分析：`frontend/src/composables/useBufferAnalysis.ts`
- 后端空间查询：`backend/src/main/resources/mapper/PoiMapper.xml`
- 数据表：`database/schema.sql`
- 公开版区县迁移：`database/04-district-boundaries-osm.sql`

---

## 5. 数据模型与空间约定

### 5.1 主要表

| 表 | 用途 | 空间字段 |
|---|---|---|
| `district` | 武汉市/区县及边界元数据 | `geometry(MultiPolygon, 4326)` |
| `poi_category` | 教育、医疗、商业、交通、文旅分类 | 无 |
| `poi` | POI 属性、来源、坐标、所属区 | `geometry(Point, 4326)` |
| `analysis_log` | 空间分析类型、参数摘要、耗时和数量 | Point/Polygon + JSONB |

空间索引：

- `idx_poi_geom`：`poi.geom` GIST
- `idx_district_geom`：`district.geom` GIST
- `idx_analysis_log_geom`：`analysis_log.center_geom` GIST

### 5.2 坐标系原则

```yaml
storage_and_api: EPSG:4326 WGS84
openlayers_view: EPSG:3857 Web Mercator
turf_input: EPSG:4326 longitude_latitude
postgis_distance: geography in meters
amap_source: GCJ-02, converted to WGS84 before storage
```

注意：

- GeoJSON 坐标顺序必须是 `[longitude, latitude]`，不要颠倒。
- OpenLayers View 内部使用 3857；请求后端前必须转换回 4326。
- 高德边界明确按 GCJ-02 转 WGS84。
- 天地图不同服务/下载数据的坐标语义必须查对应说明，不能看到中国地图数据就盲目套用 GCJ 偏移。
- PostGIS 距离查询使用 `geom::geography`，否则 4326 上的距离单位是度，不是米。

### 5.3 POI 分类与统一颜色

| 分类 | 色值 |
|---|---|
| 教育 | `#4A90D9` |
| 医疗 | `#E8553D` |
| 商业 | `#F39C12` |
| 交通 | `#8E44AD` |
| 文旅 | `#27AE60` |

颜色必须在地图点、聚合、图例、详情条形图和 ECharts 中保持一致。

### 5.4 区县筛选语义

- 武汉市辖区共 13 个，adcode 见 `frontend/src/utils/colors.ts`。
- 中心城区 7 个：江岸、江汉、硚口、汉阳、武昌、青山、洪山。
- 远城区 6 个：东西湖、汉南、蔡甸、江夏、黄陂、新洲。
- 区县之间为 OR；POI 分类之间为 OR；区县与分类之间为 AND。
- `selectedDistrictCodes` 使用 `string[]` 并整体替换，不用原地修改 Set。
- 默认全部选中。
- “同步筛选 POI 和统计”默认关闭；打开后才影响 POI、图例和 ECharts。

---

## 6. 行政区边界：完整演进与当前结论

这是本项目最费时间、也最容易被 AI 误判的部分。

### 6.1 第一版：矩形种子数据

最初 13 区是简化矩形，只能证明接口与图层能跑，不能作为作品集最终边界。表现为大量规则矩形、互相覆盖和明显不符合武汉轮廓。

结论：合法几何不等于正确边界。

### 6.2 第二版：OSM relation 重建

使用 Overpass `rel(id);out geom;` 获取 relation 和 way geometry，再用纯 JavaScript：

1. 按共享端点拼接 way 片段；
2. 形成闭合 ring；
3. 分离 outer/inner；
4. 以点在多边形测试把 hole 归属正确 outer；
5. 构造 Polygon/MultiPolygon；
6. PostGIS 执行 `ST_MakeValid -> ST_CollectionExtract(3) -> ST_Multi`；
7. 标签点使用 `ST_PointOnSurface`。

旧脚本的根因：把每个 outer way 单独首尾闭合，并把多个 outer ring 放进同一个 Polygon 坐标结构，后续 ring 被解释成洞。`ST_MakeValid` 只能把非法几何变合法，不能恢复丢失的行政拓扑语义。

OSM 又出现数据口径问题：

- 汉南区 relation 对应“武汉经开区（汉南区）管理范围”，包含跨原行政区代管区域，面积约 480 km²；
- 青山区边界包含较多长江行政水域，面积显著大于常见陆域口径。

结论：OSM 几何可以合法且拓扑完整，但名称相同的数据仍可能代表不同管理口径。

### 6.3 多源对比

项目随后归档/对比：

- OSM 13 区 relation；
- DataV.GeoAtlas 候选；
- 天地图 GS(2024)0650 下载数据；
- 高德行政区域查询 API。

比较维度：记录数、adcode、几何类型、SRID、有效性、点数、面积、重叠、空洞、已知点归属、来源与许可。

用户提供的武汉行政区划 JPG 只用于肉眼检查拓扑关系，没有直接描边或转成测绘数据。

### 6.4 公开版当前启用版本

公开仓库默认使用 OSM 13 区 relation 组装结果：

- 存储坐标为 WGS84 / EPSG:4326；
- 初始化脚本：`database/04-district-boundaries-osm.sql`；
- 原始 relation 缓存与派生 GeoJSON 保存在 `scripts/data/`，遵循 ODbL；
- 汉南区可能反映经开区管理范围，青山区可能包含较多行政水域；
- 本地曾用于视觉对比的高德、天地图与 DataV 候选不随公开仓库分发。

历史候选对比只用于说明数据决策过程，不应被 AI 当成公开版可执行文件。不得为了视觉连续性手工填洞，除非取得许可清晰且更可靠的数据源，并完成拓扑证据链。

### 6.5 边界变更后的强制质量检查

```sql
-- 仅区级应为 13 条；总表可能另有 1 条武汉市聚合记录
SELECT level, count(*) FROM district GROUP BY level;

SELECT id, name, ST_SRID(geom), ST_GeometryType(geom), ST_IsValid(geom)
FROM district
WHERE level = 'district';

-- 成对重叠检查，按业务阈值识别异常面积
SELECT a.name, b.name,
       ST_Area(ST_Intersection(a.geom, b.geom)::geography) / 1000000.0 AS overlap_km2
FROM district a
JOIN district b ON a.id < b.id
WHERE a.level = 'district' AND b.level = 'district'
  AND ST_Intersects(a.geom, b.geom);

-- POI 无归属、重复归属和统计总和必须检查
```

点落在边界线上时使用 `ST_Covers`，不要只用严格 `ST_Contains`。参考面积 `reference_area_km2` 必须与计算面积分开保存，禁止用 `ST_Area` 覆盖参考值后再拿两者“对比”。

### 6.6 展示样式原则

- 固定 adcode→颜色映射，禁止随机颜色；定义在 `frontend/src/utils/colors.ts`。
- 填充低透明，保留底图道路、水系和地名。
- 选中与 hover 只增强当前区，隐藏区不能响应点击。
- 区名使用 PointOnSurface/interior point，不使用 extent 中心。
- WMS 与 Vector 必须使用同一颜色语义。

---

## 7. 主要功能的实现方式

### 7.1 底图与图层

- OSM 始终可用。
- 天地图矢量/影像依赖 `VITE_TIANDITU_KEY`，无 Key 时 UI 禁用。
- 切换底图只改变已有 layer 的 visible，不重复创建底图。
- 透明度应用在当前底图；不能意外持久化为 0。
- GeoServer WMS 初始不可见，状态必须与复选框一致。

### 7.2 POI 加载、聚合和点击

- 地图移动后根据 bbox 请求 `/api/pois`。
- 低缩放使用 Cluster source，高缩放展示点位。
- 聚合开关状态放在 composable/store 中，不能随 moveend 重新初始化。
- 取消再勾选聚合时，应正确切回对应 source/layer 并刷新。
- 单要素聚合先解包再打开 POI 弹窗；多要素聚合放大地图。
- Overlay 必须 `map.addOverlay(...)`；打开用 `setPosition(coordinate)`，关闭用 `setPosition(undefined)`。

### 7.3 区县筛选与 WMS

- Pinia 保存 `selectedDistrictCodes`，默认 13 区。
- 全选、清空、中心城区、远城区和单区定位都使用数组整体替换。
- 清空时同步清除 hover、selected 和详情面板，避免第一次清空残留一块高亮。
- 未选区不得渲染，也不得命中 pointer/click。
- WMS 动态筛选使用白名单 adcode 生成 `CQL_FILTER`，不能拼接任意用户输入。
- `source.updateParams()` 后 `refresh()`，并注意 GeoWebCache 旧瓦片。
- 开启 WMS 后仍保留透明交互 Vector 层，否则区县点击会失效。

### 7.4 搜索

- 正确后端端点：`GET /api/geocode/search?keyword=...`。
- 逆地理编码：`GET /api/geocode/reverse`。
- 历史错误是前端调用 `/forward?address=`，造成 404/空结果。
- 天地图不可用或返回空时，降级为本地 POI 搜索。
- 使用防抖、请求取消、空状态和错误状态，避免旧请求覆盖新结果。

### 7.5 缓冲区双通道分析

1. 用户从 POI、搜索结果或地图点选择中心；
2. Turf.js 在浏览器对已加载 POI 即时统计；
3. 请求 `POST /api/spatial/buffer`；
4. PostGIS 以 `ST_DWithin(...::geography, radiusMeters)` 查询全表；
5. 同屏展示命中数、耗时、分类分布和差异说明；
6. 两个结果用不同图层/样式高亮。

前端当前只分析视口已加载 POI，后端分析数据库全表，因此数量不同通常是设计差异，不应简单判为计算错误。演示时必须解释这一点。

### 7.6 矩形、圆形和多边形分析

- 矩形必须使用 OpenLayers `Draw` 的 `type: 'Circle' + createBox()`。
- 正确手势是按下、拖动、松开；若用 LineString，会要求双击结束，用户会误以为第二点无响应。
- Geometry 从 3857 转成 4326 后再传后端。
- 多边形接口要求 `geoJson` 字符串，而不是 `geometry` 对象：

```ts
await spatialApi.polygon({
  geoJson: JSON.stringify(geometry),
})
```

- 后端 DTO：`PolygonRequestDTO.geoJson: String`。
- 顶点和面积限制必须在前后端共同验证。

### 7.7 看板与联动

- 饼图：POI 分类分布。
- 柱状图：各区 POI 数量。
- 热力图：分类×区县矩阵。
- 图表点击通过 Pinia 或 URL query 把分类/区县传回地图。
- 地图选择区县后更新图表或导航至带筛选参数的看板。
- 初期“数据加载失败 404”来自 API 契约错位，不是 ECharts 本身。

### 7.8 导出

- CSV：`GET /api/export/pois.csv`。
- GeoJSON：`POST /api/export/pois.geojson`。
- Axios 在 `responseType: 'blob'` 时必须跳过统一 JSON 解包。
- 每次导出只发一次实际请求；不要为了计数再重复导出。
- CSV 需处理 UTF-8 和公式注入前缀 `= + - @`。
- 应用当前 bbox、分类和可选区县筛选；单次上限 10,000 条。

### 7.9 信息面板

- 外层 `SidePanel` 负责唯一标题和关闭按钮。
- `DistrictInfoPanel`/`DetailPanel` 只渲染内容。
- 双层组件都画标题会出现“信息面板 + 武昌区”两套关闭按钮。
- 分类进度条必须是 block/inline-block；普通 inline 元素的 width/height 不生效。

---

## 8. 当前 REST API 契约速查

Base URL：本地 `http://localhost:8081/api`。前端模块通常省略 `/api`，由 Axios baseURL/Vite proxy 补齐。

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/health` | 健康检查 |
| GET | `/api/districts` | 区县列表，不含完整几何 |
| GET | `/api/districts/{id}` | 单区详情 |
| GET | `/api/districts/geojson` | 全部边界 GeoJSON |
| GET | `/api/districts/{id}/geojson` | 单区 GeoJSON |
| GET | `/api/districts/contains?lon=&lat=` | 点所属区，后端用 ST_Covers |
| GET | `/api/pois` | bbox、分类、关键词和分页查询 |
| GET | `/api/pois/{id}` | POI 详情 |
| POST | `/api/spatial/buffer` | 缓冲区查询 |
| POST | `/api/spatial/within-polygon` | 任意面查询，body 的 `geoJson` 是字符串 |
| POST | `/api/spatial/within-circle` | 圆形查询 |
| GET | `/api/statistics/categories` | 分类统计 |
| GET | `/api/statistics/districts` | 区县统计 |
| GET | `/api/statistics/density` | 分类×区县统计 |
| GET | `/api/geocode/search?keyword=` | 正向搜索 |
| GET | `/api/geocode/reverse` | 逆地理编码 |
| GET | `/api/export/pois.csv` | CSV Blob |
| POST | `/api/export/pois.geojson` | GeoJSON Blob |

修改任何 API 前，必须同时检查：Controller 注解、DTO、Service、Mapper XML、前端 `src/api/modules`、`src/api/types.ts` 和 E2E 请求断言。

---

## 9. 本地启动、检查与停止

### 9.1 启动前准备

1. 启动 Docker Desktop；仅打开 GUI 不代表 Engine 已就绪。
2. 等待 `docker info` 成功。
3. 确认 `.env` 只在本地存在且 Git 忽略。
4. 检查 5173、8081、8080、5432 是否被旧进程占用。

### 9.2 推荐启动顺序

终端 A：

```powershell
Set-Location '<repo-root>'
docker info
docker compose up -d
docker compose ps
```

等待 PostGIS healthy 和 GeoServer 可访问后，终端 B：

```powershell
Set-Location '<repo-root>\backend'
$env:JAVA_HOME = '<本机可用的 JDK 17/21 路径>'
mvn spring-boot:run
```

若 Maven Wrapper 在本机失效，使用系统 Maven 3.9+：

```powershell
mvn --version
mvn spring-boot:run
```

终端 C：

```powershell
Set-Location '<repo-root>\frontend'
npm ci
npm run dev
```

### 9.3 启动后最小烟测

```powershell
Invoke-WebRequest 'http://localhost:5173' -UseBasicParsing
Invoke-RestMethod 'http://localhost:8081/api/health'
Invoke-RestMethod 'http://localhost:8081/api/districts'
Invoke-WebRequest 'http://localhost:8080/geoserver/wuhan/wms?service=WMS&request=GetCapabilities' -UseBasicParsing
```

随后必须打开浏览器检查 Console 和 Network。HTTP 200 首页不代表 Vue 已正确挂载，也不代表地图 canvas、API、WMS 或交互可用。

### 9.4 安全停止与关机

1. 先停止 Vite；
2. 再停止 Spring Boot；
3. 执行：

```powershell
Set-Location '<repo-root>'
git status --short
docker compose stop
docker compose ps
```

`docker compose stop` 会保留 volume。不要用 `down -v`，除非用户明确要求删除数据库和 GeoServer 数据。

---

## 10. 质量门禁与诚实验收

### 10.1 后端

```powershell
Set-Location backend
.\mvnw.cmd test
```

最后一次记录：29 tests，0 failure，0 error，0 skip。这个数字是历史证据，接手后应重跑。

核心后端测试：

- `DistrictGeometryQualityTest`
- `PoiControllerTest`
- `SpatialAnalysisIntegrationTest`
- `StatisticsControllerTest`

### 10.2 前端类型与构建

```powershell
Set-Location frontend
npm run build:check
```

最后一次记录：类型检查与 Vite 构建通过。现有非阻断警告：

- POI 模块同时静态/动态导入；
- 看板 chunk 约 1 MB，超过 500 kB 建议阈值。

后续可通过路由懒加载、ECharts 更细粒度按需导入和 manualChunks 优化，但不要把警告误报成构建失败。

### 10.3 Playwright

```powershell
Set-Location frontend
npx playwright test --project=chromium-desktop
```

最后一次记录：67 passed。仍需审计/补强 `core-webgis-interactions.spec.ts`：

- 禁止 `if (!box) return`；元素缺失应失败。
- 结果面板不能 `if (panelVisible)` 后才断言；必须出现。
- 矩形必须模拟真实的起点→终点 drag-release，不能绕回起点。
- 空间 API 不仅要“没有失败请求”，还要确认请求发生、状态 200、body 契约正确。
- WMS 必须捕获 OpenLayers 发出的 GetMap，断言 200 和 `image/png`；直接 curl 只能作补充。
- 信息面板、移动端滚动不能做可选断言。
- 滚动测试至少确认 `scrollHeight > clientHeight`，操作后 `scrollTop` 实际变化。

### 10.4 浏览器验收清单

- `/`、`/dashboard`、`/about` 都能渲染且可滚动。
- Console 无 uncaught error。
- 本地 API/WMS Network 无 4xx/5xx。
- OSM 底图出现；天地图在 Key 有效时出现。
- 13 区数量、颜色、标签和筛选正确。
- 清空区县一次就全部消失，且无残留 hover/selected。
- WMS 开关有实际 GetMap；切换筛选后 CQL 生效。
- 聚合关闭再开启仍显示。
- POI 点击弹窗与详情正常。
- 缓冲区和三种绘制工具都出现 Turf 与 PostGIS 结果。
- 矩形以一次 drag-release 完成。
- 看板三图有数据，交互能回到地图。
- CSV/GeoJSON 只触发一次下载请求。
- 375/390 px 下侧栏可折叠、区县筛选可滚动、按钮可操作。

---

## 11. 已踩过的坑、根因与正确处理

| 现象 | 根因 | 正确处理 |
|---|---|---|
| 地图页白屏 | Vue 运行时/组件接线错误，不是单纯服务未启动 | 查 Console 首个异常、路由、组件 import 和挂载；再查 Network |
| 看板 404 | 前后端路径/参数契约不一致 | 以 Controller 为源，逐层同步前端 API 模块与 DTO |
| 关于页不能下滑 | App shell 固定高度/overflow 继承错误 | 地图页与普通文档页使用不同滚动容器策略 |
| 页面出现 `panels/SearchPanel.vue` 等文字 | 组件占位壳未实现 | 搜索占位文本并替换为真实组件，不能只让构建通过 |
| 左侧栏被导航遮住 | header、map、sidebar 的 top/height/z-index 不一致 | 用统一 header 高度变量并检查 375–1920 px |
| 导航看似不居中 | 左右品牌/GitHub 宽度不对称 | 导航绝对居中或使用三列 grid，而非只用 flex space-between |
| 地图中间圆点奇怪 | 搜索/中心/分析 marker 语义和样式重叠 | 不同 marker 使用明确样式和生命周期，关闭分析时清理 |
| GeoServer WMS 无反应 | 只创建 layer 未 `map.addLayer`，或 URL/visible 不一致 | 实际加入地图，监听 tile error，并用浏览器 GetMap 验证 |
| WMS 筛选仍显示全部 | Vector 过滤了但 WMS 参数没更新 | 白名单生成 CQL_FILTER，updateParams + refresh |
| 开 WMS 后区县不能点 | 交互 Vector 层也被移除/遮蔽 | 保留透明交互 Vector 层并控制 zIndex |
| 聚合关后再开不显示 | 重新加载时状态重置或 source 没切回 | 状态进 store/composable，切层后 refresh/change |
| POI 点击没弹窗 | Overlay 未注册或未 setPosition | map.addOverlay；点击 setPosition，关闭置 undefined |
| 单 POI 聚合无法点击 | 点击到 cluster wrapper，不是内部 feature | 单个解包，多要素放大 |
| 搜索始终空 | 错用 `/forward?address=` | 使用 `/api/geocode/search?keyword=`，并提供本地 POI 降级 |
| 导出报错/文件损坏 | Blob 被统一 JSON 拦截器解包 | responseType=blob 时直接返回 Blob |
| 一次导出发两次请求 | 先“统计数量”又调用同一导出接口 | 一次请求完成下载，数量从响应/已有状态取得 |
| 缓冲区没反应 | 入口没有传中心点、Overlay/面板未接线或 API 契约错 | 从 POI/搜索/详情统一设置分析中心，确认真实 POST |
| PostGIS 一直转圈/400 | 前端发 `geometry` 对象，后端要 `geoJson` 字符串 | `geoJson: JSON.stringify(geometry)` |
| 矩形第二点要双击 | 错用 LineString 绘制结束语义 | Circle + createBox，按下拖动松开 |
| 清空区县第一次残留一块 | selected/hover 样式状态与筛选数组更新不同步 | 原子替换数组，并同步清理选中、hover、详情和缓存样式 |
| 区县标签在奇怪位置 | 用 bbox/extent 中心落到区外或水面 | ST_PointOnSurface 或 interior point |
| 中心城区缺失/直线过多 | 低精度、混源拼接、过度抽稀或错误环组装 | 统一同源高精度 13 区，检查点数、共享边界和拓扑 |
| OSM 汉南范围过大 | relation 是经开区管理范围，不是狭义行政区 | 明确 boundary_scope；当前改用统一高德 13 区 |
| `ST_MakeValid` 后仍形状错 | 它只保证几何合法，不保证行政语义正确 | 回到原始 way/ring 组装和数据口径检查 |
| 区县信息面板重复标题 | 外层和内层都画 header/close | 只让 SidePanel 拥有外壳 |
| 分类条没有颜色 | inline span 的宽高不生效 | display:block/inline-block，并使用统一分类色 |
| JSONB 日志写入失败 | Java String 以 VARCHAR 绑定 jsonb 列 | 自定义 JsonbTypeHandler 用 PGobject(type=jsonb)，开启 autoResultMap |
| API 返回 200 但无分析日志 | 写日志异常被 catch，主业务仍返回成功 | 单独查询 analysis_log 并检查后端日志，不能只看 HTTP 200 |
| Docker 重启后网页打不开 | Docker Desktop Engine 未就绪，后端依赖 DB | Docker Desktop→docker info→Compose→后端→前端 |
| Vite 端口漂移 | launch/config 与实际端口不一致 | 固定 5173，并检查端口占用 |
| 中文文件“乱码” | PowerShell 当前 code page 误显示 UTF-8 | 用 `Get-Content -Encoding UTF8`，不要盲目覆写源文件 |
| AI API 连接中断 | 模型服务、VPN、长响应或代理链中断 | 小阶段工作、频繁 Git 提交、重开窗口时用本文件恢复上下文 |

---

## 12. JSONB 修复的技术细节

`analysis_log.request_params` 是 PostgreSQL `jsonb`。直接把 Java `String` 绑定进去会报：

```text
column "request_params" is of type jsonb but expression is of type character varying
```

当前正确实现：

- `JsonbTypeHandler extends BaseTypeHandler<String>`；
- 构造 `PGobject`；
- `setType("jsonb")`；
- `setValue(json)`；
- `PreparedStatement.setObject(...)`；
- `AnalysisLog` 使用 `@TableName(value = "analysis_log", autoResultMap = true)`；
- 字段使用 `@TableField(typeHandler = JsonbTypeHandler.class)`。

日志只保存合法、精简的 JSON 参数摘要，例如分析类型、中心点、半径或面摘要。不能保存密码、Key、Cookie、Authorization、完整请求头或不必要的个人数据。

---

## 13. 环境变量与密钥规则

文档只记录变量名，不记录任何真实值：

```text
POSTGRES_PASSWORD
POSTGRES_DB
POSTGRES_USER
DB_HOST
DB_PORT
GEOSERVER_ADMIN_USER
GEOSERVER_ADMIN_PASSWORD
GEOSERVER_URL
TIANDITU_KEY
VITE_TIANDITU_KEY
VITE_GAODE_KEY
VITE_API_BASE_URL
VITE_GEOSERVER_WMS_URL
SERVER_PORT
SPRING_PROFILES_ACTIVE
CORS_ALLOWED_ORIGINS
```

安全建议：

- 用户曾在 AI 对话中粘贴第三方地图 Key；公网发布前应旋转 Key。
- 在地图平台控制台配置域名/Referer 白名单、配额和告警。
- Vite 的 `VITE_*` 会进入浏览器包，不是服务器秘密；只能放允许公开、已限制域名的 Web Key。
- 数据库密码、GeoServer 管理密码只能在本地 `.env` 或部署平台 Secret 中。
- `.env.example` 中的默认开发值不能用于公网。
- 提交前执行 `git diff --cached`，搜索可疑 Key、密码和连接串。

---

## 14. 数据许可与作品集表述

- OSM POI：保留 `© OpenStreetMap contributors` 与 ODbL 署名。
- 高德边界：说明来源、GCJ-02→WGS84 转换与用途限制；遵守平台条款。
- 天地图候选：记录审图号/来源元数据和下载时间；仅按对应服务条款使用。
- DataV：许可不清晰时只做内部对比，不作为最终公开数据源。
- 手工种子 POI：明确是演示近似数据。
- 页面和 README 必须写明：行政边界用于学习、作品集和一般分析，不用于测绘、确权或审批。
- 不要说“官方标准高精度边界”，除非来源许可和数据说明能直接支持该表述。

---

## 15. 当前未完成与建议优先级

### P0：发布前必须完成

1. 补强关键 Playwright 测试，删除条件式跳过和弱断言。
2. 在真实浏览器完成地图、WMS、聚合、缓冲区、三种绘制、导出和移动端滚动验收。
3. 修正 README 中可能过时的 POI 数量和部署状态。
4. 审计环境变量和 Git 历史，旋转曾在对话中暴露的地图 Key。
5. 建立真实 GitHub 远程仓库并推送。
6. 决定生产数据迁移方案并验证 Supabase/PostGIS 扩展。
7. 部署后端和前端，配置 `VITE_API_BASE_URL`、CORS 精确白名单与 HTTPS。

### P1：作品集质量提升

1. 拆分 dashboard/ECharts 大 chunk，减少首屏体积。
2. 压缩 `frontend/public/branding/berrybluegel.png`，生成 favicon/常用尺寸版本。
3. 补充真实截图、2 分钟演示视频、架构图和 Turf/PostGIS 对比表。
4. 对 2,308 条 POI 重新生成数据质量报告：缺失名称、重复点、区县归属、分类覆盖。
5. 给公开演示加入数据更新时间、来源说明和免责声明。
6. 进行手机、平板、桌面跨设备验收。

### P2：可选增强

- 服务端缓存、限流与监控。
- 真实热力渲染或网格密度层。
- WMS 生产替代方案；免费平台通常不适合长期运行 GeoServer。
- 数据版本化和可重复导入流水线。
- 性能压测、EXPLAIN ANALYZE 与慢查询优化。

发布平台的免费额度、休眠策略和产品限制会变化；在真正部署时必须查当日官方文档，不能依赖本文件中的历史方案名称。

---

## 16. 推荐的后续工作步骤

```text
阶段 A：重新建立可验证基线
  git status/log
  启动四服务
  health/API/WMS smoke test
  后端测试 + build:check + Playwright

阶段 B：补强 E2E
  空间分析确认真实 POST 与 body
  真实矩形 drag-release
  OpenLayers WMS GetMap 证据
  区县清空无残留
  移动筛选真实滚动

阶段 C：文档和数据一致性
  查询当前 POI/区县数
  修正 README 过时描述
  写数据来源与局限
  生成截图和演示脚本

阶段 D：发布
  GitHub
  托管 PostGIS
  Spring Boot 服务
  Vercel 前端
  生产环境变量/CORS/HTTPS
  上线后 smoke + E2E

阶段 E：作品集交付
  在线链接
  README 截图与架构图
  2 分钟视频
  Turf/PostGIS 对比数据
  技术难点复盘
```

---

## 17. 给新 AI 的可复制启动命令

```text
继续现有 Wuhan GeoHub 项目，不重新初始化，不重复导入区县数据。

项目路径：
<repo-root>

开始前必须完整阅读：
docs/AI_PROJECT_HANDBOOK.md

然后执行：
1. git status --short
2. git log --oneline -10
3. 检查 Docker 与 5173/8081/8080/5432
4. 报告当前基线和本轮精确修改范围

约束：
- 不读取或输出 .env 和密钥；
- 不 reset，不删 volume，不重建项目；
- 当前公开区县基线是 `database/04-district-boundaries-osm.sql`；
- 不运行已移除的旧矩形/错误环组装脚本覆盖当前边界；
- 修改前先定位根因，修改后必须有测试和浏览器 Network/Console 证据；
- 不用 if/return、skip、catch 忽略或 || true 绕过验收；
- 每个独立阶段单独 Git 提交；
- 连接中断时从最后提交继续；
- 完成本轮要求后停止，不自行扩展范围。
```

---

## 18. 提交历史中的关键里程碑

| 提交 | 含义 |
|---|---|
| `bef2e43` | 从 OSM relation 正确组装 13 区几何 |
| `2175b71` | 天地图/高德候选与汉南、青山口径比较 |
| `a2613d7` | 统一天地图候选，消除混源边界缝隙 |
| `3bcaa21` | 使用完整高德 13 区详细边界 |
| `dd3dab4` | 不把高德原始响应提交 Git |
| `4f1b054` | 数据来源与本地导入文档 |
| `7917f6f` | 前端启动端口恢复为 5173 |
| `1bad137` | 矩形改为 drag-release 完成 |
| `e186aad` | 加入 berrybluegel 品牌资源 |
| `85582c8` | 信息面板去重与分类颜色修复 |
| `e5baa84` | analysis_log JSONB 持久化修复 |
| `66fe101` | 新增核心 WebGIS 浏览器交互测试 |
| `b0bf1e4` | 移除过时 Compose version 字段 |

历史提交用于定位决策，不代表每个阶段方案仍是当前最终方案。

---

## 19. 最终建议

这个项目最有作品集价值的部分，不是“页面很多”，而是完整展示以下工程能力：

1. 多源 GIS 数据的坐标、许可、口径与质量控制；
2. OpenLayers 的真实图层、Overlay、Cluster、Draw 和 WMS 接线；
3. Turf.js 与 PostGIS 的双通道空间分析及差异解释；
4. 前后端 DTO、GeoJSON、Blob 和空间 SQL 契约；
5. 从视觉异常追到数据拓扑、状态管理或渲染生命周期根因；
6. 用浏览器 Network、数据库查询和强断言 E2E 提供独立验收证据。

后续开发应优先完成“强验收 + 公网部署 + 展示材料”，不要再扩大功能战线。一个稳定、数据口径诚实、可以公开访问并讲清技术难点的作品，比继续加入低质量功能更有说服力。
