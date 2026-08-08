# 数据来源、清洗、分类与许可

## 数据来源

### 1. OpenStreetMap (OSM) POI 数据

- **来源**: [Geofabrik Download Server](https://download.geofabrik.de/asia/china.html) — 中国湖北区域
- **文件**: `hubei-latest.osm.pbf`（每日更新快照）
- **许可**: [OpenStreetMap®](https://www.openstreetmap.org/copyright) 数据遵循 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/) 许可
- **署名要求**: "© OpenStreetMap contributors"
- **数据日期**: 见下载文件名中的日期戳。种子演示数据为 2026 年手工标注。

### 2. 行政区划数据

- 武汉市区县级行政区边界
- **许可**: 公开政府数据 / 开放数据集
- 已进行可视化和几何有效性检查
- 名称、编码、边界经人工核对

### 3. 天地图底图与地理编码

- 底图瓦片和搜索/逆地理编码通过天地图 API 提供
- 需自行申请 Key: https://console.tianditu.gov.cn/
- 天地图使用 GCJ-02 坐标系，前端接入时独立转换

## 数据清洗流程

### 整体流程

```text
hubei-latest.osm.pbf
    │
    ├── osmium tags-filter → 过滤目标标签
    │
    ├── ogr2ogr → 转换为 GeoJSON
    │
    ├── ogr2ogr -clipsrc → 裁剪至武汉边界
    │
    ├── ogr2ogr → 导入 PostgreSQL poi_raw 表
    │
    ├── SQL 分类映射 → 写入 poi 表
    │
    └── ST_Contains → 关联 district 表
```

### 详细步骤

参见 `database/import-pipeline.sql`

## OSM 标签分类映射

OSM 使用自由标签体系，本项目将其映射到五个简化分类：

### 教育 (Education)

| OSM 标签 | 示例 |
|----------|------|
| `amenity=school` | 中小学 |
| `amenity=university` | 大学 |
| `amenity=college` | 学院 |
| `amenity=kindergarten` | 幼儿园 |
| `amenity=library` | 图书馆 |

**注意**: 武汉有大量高校，OSM 覆盖率较好。但部分民办学校、培训机构等可能在 OSM 中缺失或标记不完整。

### 医疗 (Healthcare)

| OSM 标签 | 示例 |
|----------|------|
| `amenity=hospital` | 综合医院 |
| `amenity=clinic` | 诊所 |
| `amenity=pharmacy` | 药房 |
| `amenity=doctors` | 诊所/医生 |
| `amenity=dentist` | 牙科 |

**注意**: OSM 中的医疗机构数据可能不完整，社区卫生服务中心、私立诊所的覆盖率较低。

### 商业 (Commercial)

| OSM 标签 | 示例 |
|----------|------|
| `shop=supermarket` | 超市 |
| `shop=convenience` | 便利店 |
| `shop=mall` | 商场 |
| `shop=department_store` | 百货 |
| `amenity=marketplace` | 菜市场 |
| `amenity=bank` | 银行 |

**注意**: 商业 POI 在 OSM 中国数据中覆盖率最差。大量商铺、市场未收录。数据仅反映 OSM 社区贡献范围。

### 交通 (Transport)

| OSM 标签 | 示例 |
|----------|------|
| `railway=station` | 火车站 |
| `railway=subway_entrance` | 地铁出入口 |
| `railway=tram_stop` | 有轨电车站 |
| `amenity=bus_station` | 公交枢纽 |
| `amenity=ferry_terminal` | 轮渡码头 |

**注意**: 武汉地铁站数据较完整，公交站点数据可能不全。

### 文旅 (Tourism)

| OSM 标签 | 示例 |
|----------|------|
| `tourism=attraction` | 景点 |
| `tourism=museum` | 博物馆 |
| `tourism=gallery` | 美术馆 |
| `leisure=park` | 公园 |
| `leisure=garden` | 花园 |
| `historic=monument` | 纪念碑 |

**注意**: 武汉东湖、黄鹤楼等知名景点数据较好。小型公园、社区花园标记不全。

## 分类规则维护

分类规则定义在:
- SQL: `database/import-pipeline.sql` 中的 CASE WHEN 映射
- 后端: `PoiCategoryMapper.xml` 和分类相关查询
- 前端: 分类颜色配置在 `src/assets/styles/variables.css`

修改分类规则时需同步更新这三处。

## 数据质量与限制

### OSM 数据局限性

1. **覆盖不完整**: OSM 在中国由志愿者维护，覆盖密度远低于商业地图（高德、百度），尤其商业类 POI 和医疗机构。
2. **时效性差异**: 不同区域的更新频率不同，核心城区（武昌、洪山）数据较新，远城区可能滞后。
3. **标签不一致**: OSM 标签由贡献者自行选择，同一类设施可能使用不同标签。
4. **名称缺失**: 部分 POI 缺少中文名称，仅有英文或拼音。
5. **地址不完整**: OSM address 标签覆盖率低，多数 POI 无完整地址。

### 已知数据问题

- 种子演示数据（database/seed.sql）为手工标注，坐标基于公开信息近似
- 种子数据仅覆盖各分类的代表性 POI，远少于实际数量
- 完整数据需运行 import-pipeline.sql 从 OSM 湖北数据提取

## 坐标系说明

- 项目统一使用 WGS84 (EPSG:4326) 存储和传输
- OpenLayers 渲染使用 Web Mercator (EPSG:3857)
- PostGIS 距离计算使用 geography 类型确保米制精度
- 天地图使用 GCJ-02，前端通过 `utils/geo/coordinate.ts` 独立转换

## 数据许可与署名

```
本项目包含 © OpenStreetMap contributors 的数据，遵循
Open Database License (ODbL) v1.0 许可。

ODbL 全文: https://opendatacommons.org/licenses/odbl/1.0/

如需使用本项目数据，您必须:
1. 署名 OpenStreetMap 及其贡献者
2. 以相同 ODbL 许可分发衍生数据库
3. 明确说明数据修改内容
```

**演示种子数据**: 手工标注，数据标注为演示用途，非官方权威名录，不保证完整性或准确性。
