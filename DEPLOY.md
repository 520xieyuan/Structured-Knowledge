# Knowledge Flash 生产环境部署指南

## 快速开始

### 1. 配置环境变量

```bash
cp .env.prod.example .env.prod
nano .env.prod
```

填写以下配置：
- `DATABASE_URL`: 外部 PostgreSQL 连接字符串
- `OPENAI_API_KEY`: OpenAI API Key
- `GEMINI_API_KEY`: Gemini API Key
- `VITE_API_URL`: 前端 API 地址（如 `https://yourdomain.com/api`）

### 2. 部署到服务器

```bash
# 赋予执行权限
chmod +x deploy.sh

# 执行部署
./deploy.sh
```

### 3. 配置 SSL 证书（可选）

```bash
# 使用 Let's Encrypt
sudo certbot certonly --standalone -d yourdomain.com
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem nginx/ssl/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem nginx/ssl/
```

## 常用命令

```bash
# 查看日志
docker compose -f docker-compose.prod.yml logs -f

# 重启服务
docker compose -f docker-compose.prod.yml restart

# 停止服务
docker compose -f docker-compose.prod.yml down

# 清理旧镜像
docker system prune -a
```

## 文件说明

- `docker-compose.prod.yml` - 生产环境 Docker Compose 配置
- `.env.prod.example` - 环境变量模板
- `knowledge_flash/Dockerfile.prod` - 前端生产 Dockerfile
- `nginx/nginx.conf` - Nginx 反向代理配置
- `deploy.sh` - 一键部署脚本

详细部署方案请查看 `deployment_plan.md`
