#!/bin/bash

set -e

echo "🚀 Knowledge Flash 生产环境部署脚本"
echo "===================================="

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. 检查环境变量
if [ ! -f .env.prod ]; then
    echo -e "${RED}❌ 错误: .env.prod 文件不存在${NC}"
    echo "请复制 .env.prod.example 并填写配置:"
    echo "  cp .env.prod.example .env.prod"
    echo "  nano .env.prod"
    exit 1
fi

# 2. 检查 Docker 和 Docker Compose
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ 错误: Docker 未安装${NC}"
    exit 1
fi

if ! docker compose version &> /dev/null; then
    echo -e "${RED}❌ 错误: Docker Compose 未安装${NC}"
    echo "请安装 Docker Compose V2"
    exit 1
fi

# 3. 拉取最新代码（可选）
read -p "是否拉取最新代码？(y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}📥 拉取最新代码...${NC}"
    git pull origin master || echo -e "${YELLOW}⚠️  Git pull 失败，继续部署...${NC}"
fi

# 4. 停止旧容器
echo -e "${YELLOW}🛑 停止旧容器...${NC}"
docker compose -f docker-compose.prod.yml down || true

# 5. 构建镜像
echo -e "${YELLOW}🔨 构建 Docker 镜像...${NC}"
docker compose -f docker-compose.prod.yml build --no-cache

# 6. 启动服务
echo -e "${YELLOW}▶️  启动服务...${NC}"
docker compose -f docker-compose.prod.yml up -d

# 7. 等待服务启动
echo -e "${YELLOW}⏳ 等待服务启动...${NC}"
sleep 15

# 8. 健康检查
echo -e "${YELLOW}🏥 健康检查...${NC}"
if curl -f http://localhost:8000/health &> /dev/null; then
    echo -e "${GREEN}✅ 后端健康检查通过${NC}"
else
    echo -e "${RED}❌ 后端健康检查失败${NC}"
    echo "查看日志: docker compose -f docker-compose.prod.yml logs backend"
fi

if curl -f http://localhost:3000 &> /dev/null; then
    echo -e "${GREEN}✅ 前端健康检查通过${NC}"
else
    echo -e "${RED}❌ 前端健康检查失败${NC}"
    echo "查看日志: docker compose -f docker-compose.prod.yml logs frontend"
fi

# 9. 显示容器状态
echo ""
echo -e "${GREEN}📊 容器状态:${NC}"
docker compose -f docker-compose.prod.yml ps

echo ""
echo -e "${GREEN}✅ 部署完成！${NC}"
echo ""
echo "常用命令:"
echo "  查看日志: docker compose -f docker-compose.prod.yml logs -f"
echo "  重启服务: docker compose -f docker-compose.prod.yml restart"
echo "  停止服务: docker compose -f docker-compose.prod.yml down"
