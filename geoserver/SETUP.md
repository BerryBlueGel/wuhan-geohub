# GeoServer 配置说明

## 本地 Docker 运行

```bash
# 启动 PostgreSQL + PostGIS + GeoServer
docker compose up -d

# GeoServer 管理后台
# URL: http://localhost:8080/geoserver
# 用户: admin (默认密码见 .env)
```

## Workspace 配置

1. 登录 GeoServer 管理后台
2. 创建 Workspace: `wuhan`
   - Name: `wuhan`
   - Namespace URI: `http://wuhan.geohub`
   - Default Workspace: ✓

## PostGIS Store 配置

1. Stores → 新增 → PostGIS
2. 选择 `wuhan` workspace
3. 数据源名称: `wuhan_postgis`
4. 连接参数:
   - host: `postgis`（Docker 网络内）
   - port: `5432`
   - database: `wuhan_geohub`
   - schema: `public`
   - user: `geohub`
   - passwd: `geohub_dev`
5. 保存

## 图层发布

### 1. 武汉行政区边界图层

1. Layers → 新增
2. 选择 `wuhan:wuhan_postgis` → `district` 表
3. 图层名称: `wuhan_districts`
4. 标题: 武汉行政区划
5. 声明 SRS: EPSG:4326
6. 计算 Bounds（从数据）
7. 发布 → 选择 SLD 样式: `wuhan_districts`
8. 保存

在 Tile Caching 标签页:
- 启用 cached tiles for WMS
- 格式: image/png, image/png8

### 2. POI 分类图层（可选）

1. 创建 SQL View Layer: `wuhan_poi_categorized`
2. SQL:
```sql
SELECT
    poi.id,
    poi.name,
    poi.geom,
    pc.code AS category_code,
    pc.name AS category_name,
    pc.color AS category_color
FROM poi
JOIN poi_category pc ON poi.category_id = pc.id
```
3. Geometry column: `geom`, Type: Point, SRID: 4326
4. 发布并选择样式: `wuhan_poi_categories`

## CORS 配置

GeoServer 容器通过环境变量自动启用 CORS:
- `CORS_ENABLED=true`
- `CORS_ALLOWED_ORIGINS=*`

## SLD 样式文件

- `geoserver/sld/wuhan_districts.sld` — 行政区边界样式
- `geoserver/sld/wuhan_poi_categories.sld` — POI 分类点样式

## WMS 端点

- GetCapabilities: `http://localhost:8080/geoserver/wuhan/wms?service=WMS&version=1.3.0&request=GetCapabilities`
- GetMap: `http://localhost:8080/geoserver/wuhan/wms?service=WMS&version=1.3.0&request=GetMap&layers=wuhan:wuhan_districts&styles=&crs=EPSG:4326&bbox=113.7,29.9,115.1,31.4&width=800&height=600&format=image/png`

## 公网部署说明

如果公网免费容器不足以稳定运行 GeoServer:
1. 保持本地 Docker + Compose 可复现配置
2. 公网演示使用 Spring Boot GeoJSON 兜底接口
3. README 中明确标注 GeoServer 的运行位置和限制
4. 提供完整的本地启动指南
