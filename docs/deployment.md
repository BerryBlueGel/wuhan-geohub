# 部署与故障排查

## 部署架构

```text
┌──────────────────────────────────────────────────┐
│                   用户浏览器                        │
└──────────┬───────────────┬───────────────────────┘
           │               │
     ┌─────▼─────┐   ┌─────▼─────────────┐
     │  Vercel   │   │  Railway/Render   │
     │  (前端)    │   │  (Spring Boot)    │
     │  免费套餐   │   │  免费/ hobby 套餐  │
     └───────────┘   └─────┬─────────────┘
                           │
              ┌────────────▼────────────┐
              │  Supabase / Docker      │
              │  PostgreSQL + PostGIS   │
              │  (数据库)               │
              └─────────────────────────┘
```

## 环境变量汇总

### 后端 (Spring Boot)

```bash
# 数据库
DB_HOST=localhost
DB_PORT=5432
DB_NAME=wuhan_geohub
DB_USER=geohub
DB_PASSWORD=<your-password>

# 服务端口
SERVER_PORT=8081

# CORS
CORS_ALLOWED_ORIGINS=https://wuhan-geohub.vercel.app,http://localhost:5173

# 天地图
TIANDITU_KEY=<your-key>

# Profile
SPRING_PROFILES_ACTIVE=prod
```

### 前端 (Vue 3 / Vite)

```bash
# .env.production (for Vercel)
VITE_API_BASE_URL=https://wuhan-geohub-api.onrender.com
VITE_TIANDITU_KEY=<your-key>
```

### 本地 Docker

```bash
# .env (docker compose)
POSTGRES_PASSWORD=<secure-password>
GEOSERVER_ADMIN_PASSWORD=<secure-password>
```

## 部署步骤

### 1. 数据库 (Supabase)

1. 创建 Supabase 项目: https://supabase.com
2. 在 SQL Editor 中启用 PostGIS:
   ```sql
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```
3. 执行 database/schema.sql
4. 执行 database/seed.sql
5. 执行 database/indexes.sql
6. 记录数据库连接信息（Host, Port, Database, User, Password）

### 2. 后端 (Railway)

1. 在 Railway 新建项目: https://railway.app
2. 选择 "Deploy from GitHub repo" → 选择 `backend/` 目录
3. Railway 会自动检测 `pom.xml` (Java Maven)
4. 配置环境变量（见上方后端环境变量）
5. 设置启动命令: `java -jar target/*.jar`
6. 等待构建和部署
7. 验证: `GET https://<your-app>.railway.app/api/health`

**替代方案 (Render)**:

1. 新建 Web Service → 连接 GitHub
2. Root Directory: `backend`
3. Build Command: `mvn clean verify`
4. Start Command: `java -jar target/wuhan-geohub-backend-1.0.0.jar`
5. 配置环境变量

### 3. 前端 (Vercel)

1. 在 Vercel 新建项目: https://vercel.com
2. 导入 GitHub 仓库，Root Directory 设为 `frontend`
3. Framework Preset: Vite
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. 配置环境变量（见上方前端环境变量）
7. 部署

**注意**: `vite.config.ts` 中的 proxy 仅在开发环境有效，生产环境使用环境变量 `VITE_API_BASE_URL`。

### 4. GeoServer (本地 Docker)

GeoServer 通常不在免费容器中运行（内存需求高），保持本地 Docker:

```bash
docker compose up -d postgis geoserver
```

公网演示时，Spring Boot GeoJSON 接口作为 WMS/WFS 的兜底。

### 5. 完整公网部署

```bash
# 1. 部署数据库
# → Supabase 创建项目、执行 SQL

# 2. 部署后端
cd backend
# → Railway/Render 部署，填入 Supabase 连接信息

# 3. 部署前端
cd frontend
# → Vercel 部署，填入后端 API URL 和天地图 Key

# 4. 验证
curl https://<api-url>/api/health
# → {"status":"UP","version":"1.0.0"}

# 5. GeoServer（可选，本地）
docker compose up -d
# → http://localhost:8080/geoserver
```

## 故障排查

### 数据库连接失败

```bash
# 检查 PostgreSQL 是否运行
docker ps | grep postgis

# 手动连接测试
docker exec -it wuhan-geohub-postgis psql -U geohub -d wuhan_geohub

# 检查 PostGIS 扩展
docker exec -it wuhan-geohub-postgis psql -U geohub -d wuhan_geohub -c "SELECT PostGIS_Version();"
```

### 后端启动失败

```bash
# 检查 Java 版本
java -version  # 需要 17+

# 检查 Maven 依赖
cd backend && ./mvnw dependency:tree

# 测试数据库连接
# 确认 application.yml 中的连接参数正确

# 查看日志
# Railway/Render: 在控制台查看部署日志
# 本地: 查看 Spring Boot 启动日志
```

### 前端地图不显示

1. 检查浏览器控制台是否有 CORS 错误
2. 确认 `VITE_API_BASE_URL` 环境变量正确
3. 确认天地图 Key 有效（`VITE_TIANDITU_KEY`）
4. 检查后端 `/api/health` 是否可访问
5. 查看 Network 标签页的 API 请求状态

### 天地图瓦片空白

1. 确认 Key 有效且有底图权限
2. 检查 Key 是否在控制台正确配置
3. 确认已添加 Referer 白名单（天地图控制台）

### GeoServer 无法访问

```bash
# 检查容器状态
docker ps | grep geoserver

# 查看日志
docker logs wuhan-geohub-geoserver

# 重启服务
docker compose restart geoserver

# 检查 CORS
curl -I http://localhost:8080/geoserver/wuhan/wms
```

### 空间查询慢

```bash
# 验证索引存在
docker exec -it wuhan-geohub-postgis psql -U geohub -d wuhan_geohub \
  -c "SELECT indexname FROM pg_indexes WHERE tablename = 'poi';"

# 重建索引
docker exec -it wuhan-geohub-postgis psql -U geohub -d wuhan_geohub \
  -c "REINDEX INDEX idx_poi_geom;"

# 分析表统计信息
docker exec -it wuhan-geohub-postgis psql -U geohub -d wuhan_geohub \
  -c "ANALYZE poi; ANALYZE district;"
```

### 导出功能异常

- CSV 导出中文乱码: 确认响应头 `Content-Type: text/csv; charset=UTF-8`
- 公式注入: 验证 `=`/`+`/`-`/`@` 前缀是否有单引号转义
- 数据量限制: 确认不超过 10,000 条

## 本地开发环境

### 快速启动

```bash
# 终端 1: 启动 GIS 服务
docker compose up -d

# 终端 2: 启动后端
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# 终端 3: 启动前端
cd frontend
npm install
npm run dev
```

打开 http://localhost:5173 即可开始开发。

前端开发时的 API 代理通过 Vite 配置自动转发到 `localhost:8081`。
