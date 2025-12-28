-- Dendrite AI 配置迁移脚本
-- 创建 AI 配置表并插入当前配置

-- 1. 创建 AI 配置表
CREATE TABLE IF NOT EXISTS ai_configs (
    id SERIAL PRIMARY KEY,
    provider VARCHAR(50) NOT NULL DEFAULT 'gemini',
    model_name VARCHAR(255) NOT NULL,
    base_url TEXT,
    api_key TEXT NOT NULL,
    language VARCHAR(10) NOT NULL DEFAULT 'zh',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. 插入当前 AI 配置（从 config.yaml 迁移）
-- 如果表已存在记录则跳过
INSERT INTO ai_configs (provider, model_name, base_url, api_key, language, is_active, created_at, updated_at)
SELECT 
    'gemini',
    'models/gemini-3-flash-preview',
    'https://generativelanguage.googleapis.com/v1beta/openai/',
    'AIzaSyDU9ZgZC6LweufWrcz7fcm_Q_nm0wrWX9s',
    'zh',
    TRUE,
    NOW(),
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM ai_configs WHERE is_active = TRUE);

-- 3. 创建索引
CREATE INDEX IF NOT EXISTS idx_ai_configs_is_active ON ai_configs(is_active);

-- 4. 添加注释
COMMENT ON TABLE ai_configs IS 'AI 服务配置表';
COMMENT ON COLUMN ai_configs.provider IS 'AI 提供商: openai, gemini';
COMMENT ON COLUMN ai_configs.model_name IS '模型名称';
COMMENT ON COLUMN ai_configs.base_url IS 'API 基础 URL';
COMMENT ON COLUMN ai_configs.api_key IS 'API 密钥';
COMMENT ON COLUMN ai_configs.language IS '默认语言: zh, en';
COMMENT ON COLUMN ai_configs.is_active IS '是否启用（支持多配置切换）';

-- 验证
SELECT * FROM ai_configs;
