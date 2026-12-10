/*
 * [INPUT]: 依赖 src/data/svgs.ts 生成索引中的品牌官网 url 与 Node 原生 fetch 并发池
 * [OUTPUT]: 提供只读官网死链门禁：仅 HTTP 404/410（服务器明确否认）判死链并退出码 1；反爬拒绝与网络不可达降为警告（不可达 ≠ 不存在）
 * [POS]: scripts 的链接质量门禁，与 check:library/check:generated 同族；不进 prebuild（外网检查不阻塞构建），CI 或手动按需执行
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */

import { readFile } from "node:fs/promises";

const INDEX = "src/data/svgs.ts";
const CONCURRENCY = 16;
const TIMEOUT_MS = 10_000;
const RETRIES = 1;
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) SVGLOGO-LinkCheck/1.0";

// 服务器明确否认资源存在，唯一的确定性死链证据
const NOT_FOUND = new Set([404, 410]);

interface Outcome {
  url: string;
  verdict: "ok" | "warn" | "dead";
  detail: string;
}

function extractUrls(source: string): string[] {
  return [...source.matchAll(/url: "(https?:\/\/[^"]+)"/g)].map(
    (match) => match[1],
  );
}

async function probe(url: string, method: "HEAD" | "GET"): Promise<Response> {
  return fetch(url, {
    method,
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "user-agent": USER_AGENT, accept: "*/*" },
  });
}

async function checkUrl(url: string): Promise<Outcome> {
  // HEAD 优先省带宽；部分服务器只认 GET，降级重试
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    const method = attempt === 0 ? "HEAD" : "GET";
    try {
      const response = await probe(url, method);
      const status = response.status;
      void response.body?.cancel();
      if (status < 400 || response.redirected)
        return { url, verdict: "ok", detail: "" };
      if (NOT_FOUND.has(status))
        return { url, verdict: "dead", detail: `HTTP ${status}` };
      // 5xx 与其余 4xx：服务器在响应 = 域名活着，不判死
      return {
        url,
        verdict: "warn",
        detail: `HTTP ${status}（服务器响应异常，放行）`,
      };
    } catch (cause) {
      if (attempt < RETRIES) continue;
      // 网络不可达（DNS/超时/被墙）无法证明死亡，降为警告
      return {
        url,
        verdict: "warn",
        detail: `不可达（${cause instanceof Error ? cause.message : "网络错误"}，无法判定）`,
      };
    }
  }
  return { url, verdict: "warn", detail: "未执行" };
}

async function runPool(urls: string[]): Promise<Outcome[]> {
  const results: Outcome[] = [];
  const queue = [...urls];
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    for (let url = queue.shift(); url; url = queue.shift())
      results.push(await checkUrl(url));
  });
  await Promise.all(workers);
  return results;
}

async function main() {
  const urls = extractUrls(await readFile(INDEX, "utf8"));
  console.log(`🔗 检查 ${urls.length} 个品牌官网 URL（并发 ${CONCURRENCY}）\n`);
  const outcomes = await runPool(urls);

  const dead = outcomes.filter((outcome) => outcome.verdict === "dead");
  const warned = outcomes.filter((outcome) => outcome.verdict === "warn");
  for (const outcome of dead)
    console.log(`❌ ${outcome.url} → ${outcome.detail}`);
  for (const outcome of warned.slice(0, 15))
    console.log(`⚠️  ${outcome.url} → ${outcome.detail}`);
  if (warned.length > 15)
    console.log(`⚠️  … 另 ${warned.length - 15} 个警告（反爬/不可达，放行）`);
  console.log(
    `\n${dead.length ? "⛔" : "✅"} ${urls.length} 检查 / ${dead.length} 死链 / ${warned.length} 警告放行`,
  );
  if (dead.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
