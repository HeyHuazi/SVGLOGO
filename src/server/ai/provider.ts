/*
 * [INPUT]: 依赖 Node 环境变量 AI_API_KEY / AI_BASE_URL / AI_MODEL
 * [OUTPUT]: 对外提供 AiConfig 与 loadAiConfig；未配置时返回 null，调用方降级为本地规则
 * [POS]: server/ai 的配置入口，密钥只存在于服务端进程，浏览器与构建产物永远无法读取
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

export interface AiConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  timeoutMs: number;
}

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4o-mini";

export function loadAiConfig(env: NodeJS.ProcessEnv = process.env): AiConfig | null {
  const apiKey = env.AI_API_KEY?.trim();
  if (!apiKey) return null;
  return {
    apiKey,
    baseUrl: (env.AI_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, ""),
    model: env.AI_MODEL?.trim() || DEFAULT_MODEL,
    timeoutMs: 15_000,
  };
}
