# API 文档

Base URL: `http://localhost:8081/api`

## 通用说明

### 统一响应格式

```json
{
  "code": 200,
  "message": "success",
  "data": {},
  "timestamp": 1754208000000
}
```

### 错误响应

```json
{
  "code": 400,
  "message": "参数校验失败: bbox 格式不正确",
  "data": null,
  "timestamp": 1754208000000
}
```

### 分页响应

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 1250,
    "pages": 25,
    "current": 1,
    "size": 50,
    "records": []
  },
  "timestamp": 1754208000000
}
```

---

## 行政区接口

### `GET /api/districts`

获取所有行政区列表（不含几何数据）。

**响应示例**:
```json
[
  {
    "id": 1,
    "adcode": 420106,
    "name": "武昌区",
    "level": "district",
    "centerLon": 114.3162,
    "centerLat": 30.5539,
    "areaKm2": 87.42
  }
]
```

### `GET /api/districts/{id}`

获取单个行政区详情。

### `GET /api/districts/geojson`

获取所有行政区 GeoJSON FeatureCollection。

**响应示例**:
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": {
        "adcode": 420106,
        "name": "武昌区",
        "level": "district"
      },
      "geometry": {
        "type": "MultiPolygon",
        "coordinates": [[[[114.28, 30.52], ...]]]
      }
    }
  ]
}
```

### `GET /api/districts/{id}/geojson`

获取单个行政区 GeoJSON Feature。

### `GET /api/districts/contains?lon=114.3643&lat=30.5377`

查询包含指定坐标的行政区。

**响应**:
```json
{
  "id": 5,
  "adcode": 420106,
  "name": "武昌区",
  "level": "district",
  ...
}
```

---

## POI 接口

### `GET /api/pois`

查询 POI 列表（bbox 模式）。

**参数**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| bbox | string | 是 | `minLon,minLat,maxLon,maxLat` (WGS84) |
| categories | string | 否 | 分类 ID，逗号分隔，如 `1,2,3` |
| keyword | string | 否 | 名称关键词搜索 |
| page | int | 否 | 页码，默认 1 |
| size | int | 否 | 每页数量，默认 50，最大 200 |

**请求示例**:
```
GET /api/pois?bbox=114.25,30.50,114.45,30.65&categories=1,2&page=1&size=50
```

**响应**: 分页格式，每条 POI 包含:
```json
{
  "id": 1,
  "name": "武汉大学",
  "categoryId": 1,
  "categoryName": "教育",
  "categoryColor": "#4A90D9",
  "address": "武汉市武昌区珞珈山路16号",
  "districtId": 5,
  "districtName": "武昌区",
  "source": "osm",
  "lat": 30.5377,
  "lon": 114.3643,
  "tags": {"amenity": "university"}
}
```

### `GET /api/pois/{id}`

获取单个 POI 详情。

---

## 空间分析接口

### `POST /api/spatial/buffer`

缓冲区分析。

**请求体**:
```json
{
  "centerLon": 114.3643,
  "centerLat": 30.5377,
  "radiusMeters": 1000,
  "categoryIds": [1, 2]
}
```

**响应**:
```json
{
  "totalCount": 45,
  "categoryStats": {
    "教育": 12,
    "医疗": 8,
    "商业": 15,
    "交通": 5,
    "文旅": 5
  },
  "features": [
    {
      "type": "Feature",
      "properties": {
        "id": 1,
        "name": "华中师范大学",
        "categoryName": "教育",
        "categoryColor": "#4A90D9",
        "address": "武汉市洪山区珞喻路152号",
        "districtName": "洪山区",
        "source": "osm"
      },
      "geometry": {
        "type": "Point",
        "coordinates": [114.3674, 30.5249]
      }
    }
  ],
  "timeMs": 8.5,
  "analysisType": "buffer"
}
```

### `POST /api/spatial/within-polygon`

多边形内分析。

**请求体**:
```json
{
  "geoJson": "{\"type\":\"Polygon\",\"coordinates\":[[[114.3,30.5],[114.4,30.5],[114.4,30.6],[114.3,30.6],[114.3,30.5]]]}",
  "categoryIds": []
}
```

**约束**:
- 多边形最大顶点数: 100
- 最大面积: 500 km²
- 必须为 WGS84 坐标系
- 几何必须合法有效

**响应**: 同 buffer 格式。

### `POST /api/spatial/within-circle`

圆形区域内分析。请求体同 buffer 格式。

---

## 统计接口

### `GET /api/statistics/categories`

POI 分类统计。

**响应**:
```json
[
  {
    "categoryId": 1,
    "categoryName": "教育",
    "categoryColor": "#4A90D9",
    "count": 1520
  }
]
```

### `GET /api/statistics/districts`

各区县 POI 数量统计。

**响应**:
```json
[
  {
    "districtId": 5,
    "districtName": "武昌区",
    "adcode": 420106,
    "count": 3200
  }
]
```

### `GET /api/statistics/density`

分类×区县交叉密度统计。

**响应**:
```json
[
  {
    "districtId": 5,
    "districtName": "武昌区",
    "categoryId": 1,
    "categoryName": "教育",
    "count": 450
  }
]
```

---

## 导出接口

### `GET /api/export/pois.csv`

导出 CSV。

**参数**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| bbox | string | 是 | 范围 `minLon,minLat,maxLon,maxLat` |
| categories | string | 否 | 分类 ID，逗号分隔 |

**响应**: `text/csv; charset=UTF-8`，Content-Disposition: `attachment; filename="wuhan_pois.csv"`

**CSV 字段**: name, category, address, district, source, latitude, longitude

**安全**: 防公式注入，`=`、`+`、`-`、`@` 前缀自动转义为 `'=` 等。

**限制**: 最多 10,000 条。

### `POST /api/export/pois.geojson`

导出 GeoJSON。

**请求体**:
```json
{
  "bbox": [114.25, 30.50, 114.45, 30.65],
  "categoryIds": [1, 2]
}
```

或指定几何:
```json
{
  "geometry": "{\"type\":\"Polygon\",...}",
  "categoryIds": []
}
```

**响应**: `application/geo+json`，GeoJSON FeatureCollection。

---

## 地理编码接口

### `GET /api/geocode/search?keyword=武汉大学`

地点搜索（代理天地图搜索 API）。

**响应**:
```json
[
  {
    "name": "武汉大学",
    "address": "湖北省武汉市武昌区珞珈山路16号",
    "lon": 114.3643,
    "lat": 30.5377,
    "type": "科教文化"
  }
]
```

### `GET /api/geocode/reverse?lon=114.3643&lat=30.5377`

逆地理编码。

**响应**:
```json
{
  "address": "湖北省武汉市武昌区珞珈山路16号",
  "district": "武昌区",
  "city": "武汉市"
}
```

---

## 健康检查

### `GET /api/health`

```json
{
  "status": "UP",
  "timestamp": 1754208000000,
  "version": "1.0.0"
}
```
