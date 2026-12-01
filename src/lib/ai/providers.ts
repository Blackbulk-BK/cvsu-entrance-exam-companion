export type AiProviderName = "groq" | "gemini";

export interface AiGenerateOptions {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  jsonMode?: boolean;
  feature?: string;
  imageBase64?: {
    mimeType: string;
    data: string;
  };
}

export interface AiGenerateResult {
  text: string;
  provider: AiProviderName;
  model: string;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
  fallbackUsed: boolean;
}

export interface ProviderHealthSnapshot {
  provider: AiProviderName;
  configured: boolean;
  keyCount: number;
  available: boolean;
  circuitOpenUntil: string | null;
  consecutiveFailures: number;
  lastErrorCode: string | null;
  lastSuccessAt: string | null;
}

interface InternalCircuitState {
  consecutiveFailures: number;
  circuitOpenUntilMs: number;
  lastErrorCode: string | null;
  lastSuccessAt: string | null;
}

const circuitState: Record<AiProviderName, InternalCircuitState> = {
  groq: { consecutiveFailures: 0, circuitOpenUntilMs: 0, lastErrorCode: null, lastSuccessAt: null },
  gemini: { consecutiveFailures: 0, circuitOpenUntilMs: 0, lastErrorCode: null, lastSuccessAt: null },
};

const CIRCUIT_FAILURE_THRESHOLD = 3;
const CIRCUIT_OPEN_DURATION_MS = 60_000;

export function getGroqKeys(): string[] {
  const candidates = [
    process.env.GROQ_API_KEY_1,
    process.env.GROQ_API_KEY_2,
    process.env.GROQ_API_KEY_3,
    process.env.GROQ_API_KEY_4,
    process.env.GROQ_API_KEY,
  ];
  return candidates.filter(
    (k): k is string => Boolean(k && k.trim().length > 10 && !k.includes("YOUR_GROQ"))
  );
}

export function getGeminiKey(): string | null {
  const k = process.env.GEMINI_API_KEY;
  if (!k || k.trim().length < 10 || k.includes("YOUR_GEMINI")) return null;
  return k.trim();
}

export function getProviderHealthSnapshots(): ProviderHealthSnapshot[] {
  const now = Date.now();
  const groqKeys = getGroqKeys();
  const geminiKey = getGeminiKey();

  const build = (provider: AiProviderName, keyCount: number): ProviderHealthSnapshot => {
    const state = circuitState[provider];
    const open = state.circuitOpenUntilMs > now;
    return {
      provider,
      configured: keyCount > 0,
      keyCount,
      available: keyCount > 0 && !open,
      circuitOpenUntil: open ? new Date(state.circuitOpenUntilMs).toISOString() : null,
      consecutiveFailures: state.consecutiveFailures,
      lastErrorCode: state.lastErrorCode,
      lastSuccessAt: state.lastSuccessAt,
    };
  };

  return [build("groq", groqKeys.length), build("gemini", geminiKey ? 1 : 0)];
}

function recordSuccess(provider: AiProviderName) {
  circuitState[provider] = {
    consecutiveFailures: 0,
    circuitOpenUntilMs: 0,
    lastErrorCode: null,
    lastSuccessAt: new Date().toISOString(),
  };
}

function recordFailure(provider: AiProviderName, code: string) {
  const state = circuitState[provider];
  const failures = state.consecutiveFailures + 1;
  circuitState[provider] = {
    consecutiveFailures: failures,
    circuitOpenUntilMs: failures >= CIRCUIT_FAILURE_THRESHOLD ? Date.now() + CIRCUIT_OPEN_DURATION_MS : 0,
    lastErrorCode: code,
    lastSuccessAt: state.lastSuccessAt,
  };
}

function isCircuitOpen(provider: AiProviderName): boolean {
  return circuitState[provider].circuitOpenUntilMs > Date.now();
}

async function sleepWithJitter(ms: number): Promise<void> {
  const jitter = Math.floor(Math.random() * 250);
  await new Promise((resolve) => setTimeout(resolve, ms + jitter));
}

function parseRetryAfterMs(headerVal: string | null): number {
  if (!headerVal) return 1200;
  const seconds = Number(headerVal);
  if (!Number.isNaN(seconds) && seconds > 0) {
    return Math.min(seconds * 1000, 8000);
  }
  return 1200;
}

class ProviderError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly retryAfterMs: number = 0
  ) {
    super(message);
  }
}

async function callGroq(opts: AiGenerateOptions, apiKey: string): Promise<AiGenerateResult> {
  const start = Date.now();
  const model = "openai/gpt-oss-120b";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 25_000);

  try {
    const body: Record<string, unknown> = {
      model,
      messages: [
        { role: "system", content: opts.systemPrompt },
        { role: "user", content: opts.userPrompt },
      ],
      temperature: opts.temperature ?? 0.3,
      max_tokens: opts.maxTokens ?? 1400,
    };
    if (opts.jsonMode) {
      body.response_format = { type: "json_object" };
    }

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const retryAfterMs = res.status === 429 ? parseRetryAfterMs(res.headers.get("retry-after")) : 0;
      throw new ProviderError(`Groq HTTP ${res.status}`, res.status, retryAfterMs);
    }

    const data = await res.json();
    const text: string = data?.choices?.[0]?.message?.content ?? "";
    if (!text) {
      throw new ProviderError("Groq returned empty response", 502);
    }

    return {
      text,
      provider: "groq",
      model,
      promptTokens: data?.usage?.prompt_tokens ?? 0,
      completionTokens: data?.usage?.completion_tokens ?? 0,
      latencyMs: Date.now() - start,
      fallbackUsed: false,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(opts: AiGenerateOptions, apiKey: string): Promise<AiGenerateResult> {
  const start = Date.now();
  const model = "gemini-2.5-flash";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 28_000);

  try {
    const parts: Record<string, unknown>[] = [{ text: opts.userPrompt }];
    if (opts.imageBase64) {
      parts.push({
        inline_data: {
          mime_type: opts.imageBase64.mimeType,
          data: opts.imageBase64.data,
        },
      });
    }

    const generationConfig: Record<string, unknown> = {
      temperature: opts.temperature ?? 0.3,
      maxOutputTokens: opts.maxTokens ?? 2048,
    };
    if (opts.jsonMode) {
      generationConfig.responseMimeType = "application/json";
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: opts.systemPrompt }] },
          contents: [{ role: "user", parts }],
          generationConfig,
        }),
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      const retryAfterMs = res.status === 429 ? parseRetryAfterMs(res.headers.get("retry-after")) : 0;
      throw new ProviderError(`Gemini HTTP ${res.status}`, res.status, retryAfterMs);
    }

    const data = await res.json();
    const text: string =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    if (!text) {
      throw new ProviderError("Gemini returned empty response", 502);
    }

    return {
      text,
      provider: "gemini",
      model,
      promptTokens: data?.usageMetadata?.promptTokenCount ?? 0,
      completionTokens: data?.usageMetadata?.candidatesTokenCount ?? 0,
      latencyMs: Date.now() - start,
      fallbackUsed: false,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Executes an AI request using configured primary/fallback providers,
 * handling HTTP 429 Retry-After, exponential backoff with jitter, and circuit breaking.
 */
export async function generateWithAiFailover(opts: AiGenerateOptions): Promise<AiGenerateResult> {
  // Multimodal image OCR requires Gemini vision directly
  const primaryEnv = (process.env.AI_PRIMARY_PROVIDER === "gemini" ? "gemini" : "groq") as AiProviderName;
  const fallbackEnv = (process.env.AI_FALLBACK_PROVIDER === "groq" ? "groq" : "gemini") as AiProviderName;

  const order: AiProviderName[] = opts.imageBase64
    ? ["gemini"]
    : primaryEnv === fallbackEnv
      ? [primaryEnv]
      : [primaryEnv, fallbackEnv];

  let lastErr: Error | null = null;

  for (let idx = 0; idx < order.length; idx += 1) {
    const provider = order[idx];
    if (isCircuitOpen(provider)) {
      continue;
    }

    if (provider === "groq") {
      const keys = getGroqKeys();
      if (keys.length === 0) continue;

      for (let attempt = 0; attempt < Math.min(keys.length, 3); attempt += 1) {
        const key = keys[attempt];
        try {
          const result = await callGroq(opts, key);
          recordSuccess("groq");
          return { ...result, fallbackUsed: idx > 0 };
        } catch (err) {
          const pErr = err instanceof ProviderError ? err : new ProviderError("Groq request failed", 500);
          lastErr = pErr;
          recordFailure("groq", `HTTP_${pErr.statusCode}`);
          if (pErr.statusCode === 429 || pErr.statusCode >= 500) {
            await sleepWithJitter(pErr.retryAfterMs || 600 * Math.pow(2, attempt));
          } else {
            break;
          }
        }
      }
    }

    if (provider === "gemini") {
      const key = getGeminiKey();
      if (!key) continue;

      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const result = await callGemini(opts, key);
          recordSuccess("gemini");
          return { ...result, fallbackUsed: idx > 0 };
        } catch (err) {
          const pErr = err instanceof ProviderError ? err : new ProviderError("Gemini request failed", 500);
          lastErr = pErr;
          recordFailure("gemini", `HTTP_${pErr.statusCode}`);
          if (pErr.statusCode === 429 || pErr.statusCode >= 500) {
            await sleepWithJitter(pErr.retryAfterMs || 700 * Math.pow(2, attempt));
          } else {
            break;
          }
        }
      }
    }
  }

  throw new Error(
    lastErr?.message ||
      "All configured AI providers are temporarily unavailable. Core study features remain usable offline/online."
  );
}
