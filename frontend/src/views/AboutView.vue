<template>
  <div class="about-view">
    <HeaderBar />

    <main class="about-content">
      <!-- Hero section -->
      <section class="about-hero">
        <div class="creator-profile">
          <img
            class="creator-avatar"
            src="/branding/berrybluegel.png"
            alt="蓝莓味凝胶头像"
          />
          <div class="creator-copy">
            <span class="creator-label">CREATED BY</span>
            <strong>蓝莓味凝胶</strong>
            <span class="creator-handle">berrybluegel</span>
          </div>
        </div>
        <h1>江城资源地图 · Wuhan GeoHub</h1>
        <p class="hero-subtitle">武汉城市资源空间分析平台 -- 全栈 GIS 技术展示项目</p>
        <div class="hero-meta">
          <a href="https://github.com" target="_blank" rel="noopener" class="hero-link">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
            GitHub
          </a>
          <a href="/docs/api" class="hero-link" target="_blank">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
            </svg>
            API 文档
          </a>
        </div>
      </section>

      <!-- Project description -->
      <section class="about-section">
        <h2>项目简介</h2>
        <p>
          Wuhan GeoHub 是一套面向武汉城市资源的空间分析平台，以 GIS 全栈技术展示为核心目标。
          平台默认聚焦武汉核心城区，同时保留全市 13 个行政区的统计、对比和定位能力。
        </p>
        <p>
          用户可以浏览城市 POI（兴趣点）数据、按分类筛选图层、搜索地点、在地图上绘制分析范围（圆形、矩形、多边形），
          获得前端 Turf.js 即时结果与后端 PostGIS 精确结果的对比展示，并在地图与统计图表之间无缝联动。
        </p>

        <div class="disclaimer">
          <strong>重要声明：</strong>
          本项目 POI 由基础手工演示数据与可选 OpenStreetMap 导入数据组成，非官方权威名录，不保证完整性或准确性。
          所有统计数据和地图展示均为演示用途，不反映真实武汉资源分布。
        </div>
      </section>

      <!-- Data sources & licensing -->
      <section class="about-section">
        <h2>数据来源与许可</h2>

        <div class="data-source-card">
          <h3>OpenStreetMap</h3>
          <p>
            本项目 POI 数据来源于
            <a href="https://www.openstreetmap.org/" target="_blank" rel="noopener">OpenStreetMap</a>
            贡献者，遵循
            <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener">
              Open Database License (ODbL) v1.0
            </a>
            许可协议。
          </p>
          <div class="attribution-box">
            <p>Contains information from OpenStreetMap and OpenStreetMap Foundation, which is made available under the Open Database License.</p>
            <p class="attribution-copyright">&copy; OpenStreetMap contributors.</p>
          </div>
        </div>

        <div class="data-source-card">
          <h3>天地图 (Tianditu)</h3>
          <p>
            天地图底图瓦片和地理编码服务由
            <a href="https://www.tianditu.gov.cn/" target="_blank" rel="noopener">国家地理信息公共服务平台 -- 天地图</a>
            提供。使用天地图服务需自行申请 API Key，Key 不提交到本仓库。
          </p>
        </div>

        <div class="data-source-card">
          <h3>数据说明</h3>
          <ul>
            <li><strong>数据日期：</strong>种子数据集基于 2025 年公开 OSM 数据快照，经手工校对和扩充</li>
            <li><strong>分类方法：</strong>基于 OSM 标签体系进行中文分类映射（教育、医疗、商业、交通、文旅五大类），分类规则为简化的近似映射，不完全匹配中国城市资源分类标准</li>
            <li><strong>行政区边界：</strong>公开版使用 OSM relation 组装的武汉 13 区边界；汉南区管理范围和青山区行政水域口径可能与狭义行政区示意图不同，不具法律效力</li>
            <li><strong>演示数据非官方权威名录</strong> -- 不得用于正式规划、决策或商业用途</li>
          </ul>
        </div>

        <div class="disclaimer">
          <strong>ODbL 合规要求：</strong>
          如需使用本项目数据，您必须 (1) 署名 OpenStreetMap 及其贡献者，
          (2) 以相同 ODbL 许可分发衍生数据库，
          (3) 明确说明数据修改内容。
        </div>
      </section>

      <!-- Technology stack -->
      <section class="about-section">
        <h2>技术栈</h2>
        <div class="tech-grid">
          <div class="tech-column">
            <div class="tech-col-header">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
                <line x1="8" y1="21" x2="16" y2="21"/>
                <line x1="12" y1="17" x2="12" y2="21"/>
              </svg>
              <span>前端 Frontend</span>
            </div>
            <ul>
              <li><strong>Vue 3</strong> -- Composition API + script setup</li>
              <li><strong>TypeScript</strong> -- 严格类型检查</li>
              <li><strong>OpenLayers 10</strong> -- Web 地图渲染引擎</li>
              <li><strong>Turf.js 7</strong> -- 浏览器端空间分析</li>
              <li><strong>ECharts 5</strong> -- 统计图表可视化</li>
              <li><strong>Vite</strong> -- 构建工具</li>
              <li><strong>Pinia</strong> -- 状态管理</li>
              <li><strong>Vue Router</strong> -- 路由管理</li>
            </ul>
          </div>

          <div class="tech-column">
            <div class="tech-col-header">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <ellipse cx="12" cy="5" rx="9" ry="3"/>
                <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
                <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
              </svg>
              <span>后端 Backend</span>
            </div>
            <ul>
              <li><strong>Java 17</strong></li>
              <li><strong>Spring Boot 3.3</strong> -- REST API 框架</li>
              <li><strong>MyBatis-Plus 3.5</strong> -- ORM / 数据访问</li>
              <li><strong>PostgreSQL 16</strong> -- 关系数据库</li>
              <li><strong>PostGIS 3.4</strong> -- 空间数据库扩展</li>
              <li><strong>GeoServer 2.25</strong> -- OGC 标准 Web 地图服务</li>
            </ul>
          </div>

          <div class="tech-column">
            <div class="tech-col-header">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 16s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
                <line x1="4" y1="22" x2="4" y2="16"/>
              </svg>
              <span>GIS & 部署</span>
            </div>
            <ul>
              <li><strong>PostgreSQL + PostGIS</strong> -- 核心空间数据引擎</li>
              <li><strong>GeoServer</strong> -- WMS/WFS 地图服务</li>
              <li><strong>Vercel</strong> -- 前端静态部署</li>
              <li><strong>Railway / Render</strong> -- 后端服务部署</li>
              <li><strong>Supabase</strong> -- 托管 PostgreSQL</li>
              <li><strong>Docker Compose</strong> -- 本地 GIS 服务</li>
            </ul>
          </div>
        </div>
      </section>

      <!-- Architecture diagram -->
      <section class="about-section">
        <h2>系统架构</h2>
        <div class="architecture-diagram">
          <div class="arch-row">
            <div class="arch-box arch-box--client">
              <span class="arch-label">浏览器</span>
              <span class="arch-tech">Vue 3 + OpenLayers + ECharts</span>
            </div>
          </div>
          <div class="arch-arrow">&#8595; HTTP / REST</div>
          <div class="arch-row arch-row--two">
            <div class="arch-box arch-box--frontend">
              <span class="arch-label">Vercel (CDN)</span>
              <span class="arch-tech">静态资源托管</span>
            </div>
            <div class="arch-box arch-box--mapservice">
              <span class="arch-label">GeoServer</span>
              <span class="arch-tech">WMS &#183; WFS</span>
            </div>
          </div>
          <div class="arch-arrow">&#8595;</div>
          <div class="arch-row">
            <div class="arch-box arch-box--backend">
              <span class="arch-label">Spring Boot REST API</span>
              <span class="arch-tech">Java 17 &#183; Railway / Render</span>
            </div>
          </div>
          <div class="arch-arrow">&#8595; JDBC / SQL</div>
          <div class="arch-row">
            <div class="arch-box arch-box--database">
              <span class="arch-label">PostgreSQL + PostGIS</span>
              <span class="arch-tech">Supabase / Docker</span>
            </div>
          </div>
        </div>
      </section>

      <!-- API documentation -->
      <section class="about-section">
        <h2>API 文档</h2>
        <p>
          后端提供 RESTful API，API 基础路径为 <code>/api</code>。完整的接口文档请参考项目仓库中的
          <code>openapi.yaml</code> 或运行后端后访问 Swagger UI。
        </p>
        <div class="api-endpoints">
          <div class="api-endpoint">
            <span class="api-method api-method--get">GET</span>
            <span class="api-path">/api/pois</span>
            <span class="api-desc">查询 POI 列表（支持关键词、分类、区县筛选和分页）</span>
          </div>
          <div class="api-endpoint">
            <span class="api-method api-method--get">GET</span>
            <span class="api-path">/api/pois/bbox</span>
            <span class="api-desc">根据地图范围获取 POI</span>
          </div>
          <div class="api-endpoint">
            <span class="api-method api-method--get">GET</span>
            <span class="api-path">/api/pois/categories</span>
            <span class="api-desc">获取 POI 分类列表</span>
          </div>
          <div class="api-endpoint">
            <span class="api-method api-method--get">GET</span>
            <span class="api-path">/api/districts/geojson</span>
            <span class="api-desc">获取武汉各区行政区划 GeoJSON</span>
          </div>
          <div class="api-endpoint">
            <span class="api-method api-method--post">POST</span>
            <span class="api-path">/api/spatial/buffer</span>
            <span class="api-desc">缓冲区空间分析</span>
          </div>
          <div class="api-endpoint">
            <span class="api-method api-method--post">POST</span>
            <span class="api-path">/api/spatial/polygon</span>
            <span class="api-desc">多边形空间分析</span>
          </div>
          <div class="api-endpoint">
            <span class="api-method api-method--get">GET</span>
            <span class="api-path">/api/statistics/*</span>
            <span class="api-desc">统计数据接口（分类、区县、密度）</span>
          </div>
          <div class="api-endpoint">
            <span class="api-method api-method--get">GET</span>
            <span class="api-path">/api/geocode/search</span>
            <span class="api-desc">地理编码搜索（天地图）</span>
          </div>
          <div class="api-endpoint">
            <span class="api-method api-method--get">GET</span>
            <span class="api-path">/api/export/pois.{csv,geojson}</span>
            <span class="api-desc">数据导出</span>
          </div>
        </div>
      </section>

      <!-- Known limitations -->
      <section class="about-section">
        <h2>已知限制与局限性</h2>
        <div class="limitations-grid">
          <div class="limitation-item">
            <h4>GeoServer 公网部署</h4>
            <p>免费容器平台资源有限，难以稳定运行 GeoServer。公网演示使用 Spring Boot 内嵌 GeoJSON 兜底方案，WMS/WFS 服务在本地 Docker Compose 中可用。</p>
          </div>
          <div class="limitation-item">
            <h4>POI 数据覆盖</h4>
            <p>OSM 在中国大陆的数据覆盖不完整，商业类和交通类 POI 覆盖率显著低于实际数量。种子数据经过手工扩充但仍不全面。</p>
          </div>
          <div class="limitation-item">
            <h4>天地图 API Key</h4>
            <p>天地图瓦片和地理编码服务需要用户自行申请 Key，Key 通过环境变量注入，不提交到代码仓库。未配置 Key 时将降级使用 OSM 底图。</p>
          </div>
          <div class="limitation-item">
            <h4>坐标系差异</h4>
            <p>天地图使用 GCJ-02 坐标系，与 OSM 使用的 WGS84 存在偏移（约 300-500 米）。本项目统一入库为 WGS84，使用天地图数据时进行坐标转换。</p>
          </div>
          <div class="limitation-item">
            <h4>导出限制</h4>
            <p>单次导出最多 10,000 条记录。超出时将提示用户缩小地图范围或增加筛选条件。</p>
          </div>
          <div class="limitation-item">
            <h4>空间分析约束</h4>
            <p>多边形绘制最大顶点数 100，最大分析面积约 50,000 km&sup2;。超限时将给出明确提示。</p>
          </div>
          <div class="limitation-item">
            <h4>OSM 分类映射</h4>
            <p>OSM 的 key=value 标签体系不能完全匹配中国城市资源分类标准。当前分类采用简化近似映射，部分 POI 可能归类不准确。</p>
          </div>
          <div class="limitation-item">
            <h4>性能限制</h4>
            <p>前端 Turf.js 在单个视口内分析超过 5,000 个 POI 时可能出现卡顿。建议缩放到城区级别进行分析。PostGIS 后端无此限制。</p>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer class="about-footer">
        <div class="footer-main">
          <p>&copy; 2026 Wuhan GeoHub</p>
          <p>Created by 蓝莓味凝胶 · berrybluegel</p>
          <p class="footer-built">Built with dedication for GIS and open data</p>
        </div>
        <div class="footer-disclaimer">
          本项目所有统计数据和地图展示均为演示用途。基础种子与可选 OSM 导入数据不反映真实武汉资源分布。
          如需扩充可复现数据，请运行仓库内 OSM 导入脚本并保留 ODbL 署名。
        </div>
        <div class="footer-links">
          <a href="https://github.com" target="_blank" rel="noopener">GitHub</a>
          <span class="link-sep">|</span>
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OSM Copyright</a>
          <span class="link-sep">|</span>
          <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener">ODbL License</a>
        </div>
      </footer>
    </main>
  </div>
</template>

<script setup lang="ts">
import HeaderBar from '@/components/layout/HeaderBar.vue'
</script>

<style scoped>
.about-view {
  min-height: 100vh;
  background: #f5f7fa;
}

/* ---- Content ---- */
.about-content {
  max-width: 960px;
  margin: 0 auto;
  padding: 32px 24px 48px;
}

/* ---- Hero ---- */
.about-hero {
  text-align: center;
  padding: 40px 0 32px;
}

.creator-profile {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
  padding: 8px 16px 8px 8px;
  border: 1px solid #d6e7fb;
  border-radius: 999px;
  background: linear-gradient(135deg, #f7fbff, #edf5ff);
  box-shadow: 0 8px 24px rgba(74, 144, 217, 0.12);
}

.creator-avatar {
  width: 58px;
  height: 58px;
  object-fit: cover;
  border: 3px solid #fff;
  border-radius: 50%;
  background: #9bc8ff;
  box-shadow: 0 0 0 1px #b8d8f8;
}

.creator-copy {
  display: grid;
  justify-items: start;
  line-height: 1.25;
}

.creator-label {
  color: #5a7fa9;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.creator-copy strong {
  color: #17365d;
  font-size: 15px;
}

.creator-handle {
  color: #5a7fa9;
  font-size: 12px;
}

.about-hero h1 {
  font-size: 30px;
  font-weight: 700;
  color: #0a1628;
  margin: 0 0 8px;
}

.hero-subtitle {
  font-size: 16px;
  color: #5a6c8a;
  margin: 0 0 20px;
  line-height: 1.5;
}

.hero-meta {
  display: flex;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
}

.hero-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border: 1px solid #d0d5dd;
  border-radius: 6px;
  color: #1a2a4a;
  font-size: 13px;
  text-decoration: none;
  transition: all 0.2s;
}

.hero-link:hover {
  border-color: #1a73e8;
  color: #1a73e8;
  background: #f0f6ff;
}

/* ---- Sections ---- */
.about-section {
  background: #fff;
  border-radius: 10px;
  padding: 28px 32px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.about-section h2 {
  font-size: 20px;
  font-weight: 600;
  color: #0a1628;
  margin: 0 0 16px;
  padding-bottom: 10px;
  border-bottom: 2px solid #eef2f7;
}

.about-section p {
  font-size: 14px;
  line-height: 1.8;
  color: #444;
  margin: 0 0 12px;
}

.about-section p:last-child {
  margin-bottom: 0;
}

.about-section ul {
  padding-left: 20px;
  margin: 0 0 12px;
}

.about-section li {
  font-size: 14px;
  line-height: 1.8;
  color: #444;
}

/* ---- Disclaimer ---- */
.disclaimer {
  background: #fff8e1;
  border: 1px solid #ffc107;
  border-left: 4px solid #f39c12;
  border-radius: 6px;
  padding: 14px 18px;
  font-size: 13px;
  color: #856404;
  line-height: 1.7;
  margin-top: 16px;
}

/* ---- Data source cards ---- */
.data-source-card {
  margin-bottom: 20px;
}

.data-source-card h3 {
  font-size: 16px;
  font-weight: 600;
  color: #1a2a4a;
  margin: 0 0 8px;
}

.attribution-box {
  background: #f0f4f8;
  border: 1px solid #d0d7e2;
  border-radius: 6px;
  padding: 14px 18px;
  font-size: 12px;
  color: #555;
  line-height: 1.7;
  font-style: italic;
}

.attribution-box p {
  font-size: 12px;
  color: #555;
  margin: 0 0 4px;
}

.attribution-copyright {
  font-weight: 600;
  color: #333;
  font-style: normal;
}

/* ---- Tech grid ---- */
.tech-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.tech-column {
  background: #f8f9fb;
  border-radius: 8px;
  padding: 18px 20px;
}

.tech-col-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #1a73e8;
  margin-bottom: 12px;
}

.tech-column ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.tech-column li {
  font-size: 13px;
  line-height: 2;
  color: #555;
  padding-left: 12px;
  position: relative;
}

.tech-column li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 11px;
  width: 5px;
  height: 5px;
  background: #1a73e8;
  border-radius: 50%;
}

/* ---- Architecture diagram ---- */
.architecture-diagram {
  background: #f0f4f8;
  border-radius: 8px;
  padding: 28px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
}

.arch-row {
  display: flex;
  gap: 16px;
  justify-content: center;
  width: 100%;
}

.arch-row--two {
  max-width: 600px;
}

.arch-box {
  padding: 14px 24px;
  border-radius: 8px;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 180px;
}

.arch-box--client {
  background: #e8f0fe;
  border: 2px solid #1a73e8;
}

.arch-box--frontend {
  background: #e3f2fd;
  border: 2px solid #42a5f5;
}

.arch-box--mapservice {
  background: #f3e5f5;
  border: 2px solid #ab47bc;
}

.arch-box--backend {
  background: #e8f5e9;
  border: 2px solid #66bb6a;
}

.arch-box--database {
  background: #fff3e0;
  border: 2px solid #ff9800;
}

.arch-label {
  font-size: 14px;
  font-weight: 600;
  color: #1a2a4a;
}

.arch-tech {
  font-size: 11px;
  color: #777;
}

.arch-arrow {
  font-size: 20px;
  color: #aaa;
  padding: 4px 0;
  text-align: center;
}

/* ---- API endpoints ---- */
.api-endpoints {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 12px;
}

.api-endpoint {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 6px 10px;
  background: #f8f9fb;
  border-radius: 4px;
  font-size: 13px;
}

.api-method {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 3px;
  text-transform: uppercase;
  flex-shrink: 0;
  min-width: 44px;
  text-align: center;
}

.api-method--get {
  background: #e8f5e9;
  color: #2e7d32;
}

.api-method--post {
  background: #e3f2fd;
  color: #1565c0;
}

.api-path {
  font-family: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
  font-size: 12px;
  color: #1a2a4a;
  flex-shrink: 0;
}

.api-desc {
  font-size: 12px;
  color: #777;
}

/* ---- Limitations grid ---- */
.limitations-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.limitation-item {
  background: #fafafa;
  border: 1px solid #eef2f7;
  border-radius: 8px;
  padding: 16px 18px;
}

.limitation-item h4 {
  font-size: 14px;
  font-weight: 600;
  color: #1a2a4a;
  margin: 0 0 6px;
}

.limitation-item p {
  font-size: 12px;
  color: #666;
  line-height: 1.7;
  margin: 0;
}

/* ---- Footer ---- */
.about-footer {
  text-align: center;
  padding: 32px 0;
}

.footer-main {
  margin-bottom: 16px;
}

.footer-main p {
  margin: 0 0 4px;
  font-size: 13px;
  color: #999;
}

.footer-built {
  font-style: italic;
}

.footer-disclaimer {
  max-width: 560px;
  margin: 0 auto 16px;
  font-size: 12px;
  color: #aaa;
  line-height: 1.6;
  background: #fff8e1;
  border: 1px solid #ffe082;
  border-radius: 6px;
  padding: 12px 16px;
}

.footer-links {
  font-size: 12px;
  color: #999;
}

.footer-links a {
  color: #5a6c8a;
  text-decoration: none;
}

.footer-links a:hover {
  color: #1a73e8;
}

.link-sep {
  margin: 0 8px;
  color: #ccc;
}

/* ---- Responsive ---- */
@media (max-width: 768px) {
  .about-content {
    padding: 16px 12px 32px;
  }

  .about-hero h1 {
    font-size: 24px;
  }

  .about-section {
    padding: 18px 16px;
  }

  .tech-grid {
    grid-template-columns: 1fr;
  }

  .limitations-grid {
    grid-template-columns: 1fr;
  }

  .arch-box {
    min-width: 120px;
    padding: 10px 14px;
  }

  .api-endpoint {
    flex-wrap: wrap;
    gap: 4px;
  }
}

@media (max-width: 480px) {
  .arch-row {
    flex-direction: column;
    align-items: center;
  }
}
</style>
