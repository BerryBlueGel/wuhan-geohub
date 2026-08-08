# 架构设计

## 系统架构图

```mermaid
flowchart TB
    subgraph Client["客户端"]
        Browser["浏览器<br/>Vue 3 + TypeScript"]
    end

    subgraph Frontend["前端层 (Vercel)"]
        Vue["Vue 3 SPA"]
        OL["OpenLayers<br/>地图渲染"]
        Turf["Turf.js<br/>前端空间分析"]
        ECharts["ECharts<br/>图表可视化"]
    end

    subgraph Backend["后端层 (Railway/Render)"]
        SB["Spring Boot 3.3<br/>REST API"]
        subgraph Layers["分层架构"]
            Ctrl["Controller 层<br/>请求路由、参数校验"]
            Svc["Service 层<br/>业务逻辑、空间查询"]
            Mapper["Mapper 层<br/>MyBatis-Plus XML<br/>PostGIS SQL"]
        end
    end

    subgraph Data["数据层"]
        PG["PostgreSQL 16<br/>+ PostGIS 3.4<br/>(Supabase/Docker)"]
        GS["GeoServer 2.25<br/>WMS / WFS<br/>(Docker)"]
    end

    subgraph External["外部服务"]
        TDT["天地图 API<br/>底图瓦片 + 地理编码"]
        OSM["OpenStreetMap<br/>瓦片 + 原始数据"]
    end

    Browser --> Vue
    Vue --> OL
    Vue --> Turf
    Vue --> ECharts
    Vue -->|"Axios"| SB
    OL -->|"WMS GetMap"| GS
    OL -->|"XYZ Tiles"| TDT
    OL -->|"XYZ Tiles"| OSM
    SB --> Ctrl
    Ctrl --> Svc
    Svc --> Mapper
    Mapper -->|"JDBC"| PG
    GS -->|"JDBC"| PG
    SB -->|"代理"| TDT
```

## 职责划分

### Vue 3 前端

| 职责 | 实现 |
|------|------|
| 地图交互 | OpenLayers Map、View、Layer 管理 |
| 底图切换 | OSM / 天地图矢量 / 天地图影像 XYZ Source |
| POI 图层 | VectorLayer + Cluster Source（低缩放聚合） |
| Turf 即时分析 | turf.circle、turf.booleanPointInPolygon、turf.bboxPolygon |
| 绘制工具 | ol/interaction/Draw（Circle、Rectangle、Polygon） |
| 图表联动 | ECharts 事件 → Pinia store → 地图操作 |
| 响应式布局 | CSS Grid/Flexbox + 媒体查询 (375px–1920px) |
| 状态管理 | Pinia stores: mapStore, uiStore |

### Spring Boot 后端

| 职责 | 实现 |
|------|------|
| POI 查询 | bbox 过滤 + 分类筛选 + 关键词搜索 + 分页 |
| 精确空间分析 | PostGIS `ST_DWithin` + `ST_Intersects` + `geography` 转换 |
| 统计聚合 | SQL GROUP BY + PostGIS 空间聚合 |
| 导出 | CSV（防公式注入）+ GeoJSON FeatureCollection |
| 地理编码代理 | 代理天地图搜索 API，服务端缓存 + 限流 |
| 参数校验 | `@Valid` + JSR-380 + 自定义 Geometry 校验 |
| 异常处理 | `@RestControllerAdvice` 全局异常 → 统一 Result |

### PostGIS 数据库

| 职责 | 实现 |
|------|------|
| 空间存储 | geometry(Point, 4326) + geometry(MultiPolygon, 4326) |
| 空间索引 | GIST index on poi.geom + district.geom |
| 距离查询 | `ST_DWithin(geom::geography, center::geography, radius_m)` |
| 包含查询 | `ST_Contains(district.geom, poi.geom)` |
| 相交查询 | `ST_Intersects(geom, polygon_geom)` |
| 聚合统计 | `COUNT` + `GROUP BY` + spatial joins |

### GeoServer

| 职责 | 实现 |
|------|------|
| 行政区 WMS | district 图层 → 边界渲染 + 标签 |
| POI 专题 WMS | poi 分类图层 → 颜色编码点 |
| SLD 样式 | 行政区边界 + POI 分类符号 |
| CORS | 允许前端跨域请求 |
| 兜底方案 | Spring Boot GeoJSON 接口替代（公网部署） |

## 数据流

### POI 查询流

```
用户操作 → 地图 moveend → 计算 bbox (EPSG:4326)
→ GET /api/pois?bbox=minLon,minLat,maxLon,maxLat&categories=1,2
→ PoiMapper.findByBbox() → ST_MakeEnvelope + ST_Within
→ 返回 PageResult<PoiDTO> → 渲染 VectorLayer
```

### 缓冲区分析流

```
用户点击 → 选择中心点 + 半径
→ Turf.js: turf.circle(center, radius) + booleanPointInPolygon → 即时结果
→ 同时 POST /api/spatial/buffer → PostGIS ST_DWithin → 精确结果
→ 前端对比展示双结果 + 耗时
```

### 图表联动流

```
图表点击 → emit(categoryId/districtId)
→ Pinia store 更新 → 地图: 筛选图层 / 定位飞行
→ 反之: 地图点击区县 → store 更新 → 图表高亮
```

## 坐标系约定

```
┌─────────────────────────────────────┐
│           统一存储: WGS84/EPSG:4326  │
├─────────────────────────────────────┤
│ OpenLayers View: EPSG:3857          │
│ 底图瓦片: EPSG:3857                 │
│ API 输入输出: EPSG:4326             │
│ Turf.js 计算: EPSG:4326 (度数)      │
│ PostGIS 距离: geography 转换 (米)   │
├─────────────────────────────────────┤
│ 天地图瓦片: GCJ-02 → 独立转换       │
│ API 统一输出 WGS84                  │
└─────────────────────────────────────┘
```

## 安全设计

- 所有 API Key 通过环境变量注入，不提交仓库
- CSV 导出防公式注入（`=`、`+`、`-`、`@` 前缀转义）
- GeoJSON 输入验证 SRID、坐标范围、几何合法性
- 多边形限制最大顶点数 (100) 和面积 (500 km²)
- 导出记录数上限 10,000
- CORS 白名单配置
- 地理编码接口服务端限流 + 缓存
- MyBatis-Plus 参数化查询，不拼接不安全 SQL
- `.env` 加入 `.gitignore`
