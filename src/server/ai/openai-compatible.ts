/*
 * [INPUT]: 依赖全局 fetch、AbortSignal 与 provider 的 AiConfig
 * [OUTPUT]: 对外提供 chatCompletionJson，请求 OpenAI 兼容 chat/completions 并解析 JSON 输出
 * [POS]: server/ai 的唯一出站适配器，负责超时、状态码与 JSON 围栏剥离，不记录密钥与完整响应
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import type { AiConfig } from "./provider";

export interface ChatMessages {
  system: string;
  user: string;
}

function extractJson(content: string): unknown {
  const stripped = content
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  return JSON.parse(stripped);
}

export async function chatCompletionJson(
  config: AiConfig,
  messages: ChatMessages,
): Promise<unknown> {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: messages.system },
        { role: "user", content: messages.user },
      ],
    }),
    signal: AbortSignal.timeout(config.timeoutMs),
  });

  if (!response.ok) throw new Error(`AI 服务响应异常（${response.status}）`);
  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: unknown } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim())
    throw new Error("AI 响应缺少有效内容");
  return extractJson(content);
}
