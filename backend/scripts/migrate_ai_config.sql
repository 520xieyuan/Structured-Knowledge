-- Dendrite AI Configuration Migration Script
-- Create AI config table and insert current configuration

-- 1. Create AI config table
CREATE TABLE IF NOT EXISTS ai_configs (
    id SERIAL PRIMARY KEY,
    provider VARCHAR(50) NOT NULL DEFAULT 'gemini',
    model_name VARCHAR(255) NOT NULL,
    base_url TEXT,
    api_key TEXT NOT NULL,
    language VARCHAR(10) NOT NULL DEFAULT 'en',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Insert current AI configuration (Migrated from config.yaml)
-- Skip if table already has records
INSERT INTO ai_configs (provider, model_name, base_url, api_key, language, is_active, created_at, updated_at)
SELECT 
    'gemini',
    'models/gemini-pro',
    'https://generativelanguage.googleapis.com/v1beta/openai/',
    'YOUR_API_KEY_HERE',
    'en',
    TRUE,
    NOW(),
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM ai_configs WHERE is_active = TRUE);

-- 3. Create Index
CREATE INDEX IF NOT EXISTS idx_ai_configs_is_active ON ai_configs(is_active);

-- 4. Add Comments
COMMENT ON TABLE ai_configs IS 'AI Service Configuration Table';
COMMENT ON COLUMN ai_configs.provider IS 'AI Provider: openai, gemini';
COMMENT ON COLUMN ai_configs.model_name IS 'Model Name';
COMMENT ON COLUMN ai_configs.base_url IS 'API Base URL';
COMMENT ON COLUMN ai_configs.api_key IS 'API Key';
COMMENT ON COLUMN ai_configs.language IS 'Default Language: zh, en';
COMMENT ON COLUMN ai_configs.is_active IS 'Is Active (Supports multi-config switching)';

-- Verify
SELECT * FROM ai_configs;
