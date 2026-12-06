import type { AiConfig, AppState, ContextExplanation, Settings } from '../types';
import { normalizeTerm } from './text';

export const defaultSettings: Settings = {
  fontSize: 19,
  lineHeight: 1.9,
  theme: 'paper',
  showDifficultyHints: true,
  ai: {
    enabled: false,
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
  },
};

export const STORAGE_KEY = 'linguadesk.state.v1';

export function createInitialState(): AppState {
  return {
    version: 1,
    vocab: [],
    reading: {},
    days: {},
    settings: defaultSettings,
  };
}

function sanitize(raw: unknown): AppState {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;
  const data = raw as Partial<AppState>;
  return {
    version: 1,
    vocab: Array.isArray(data.vocab) ? data.vocab : [],
    reading: data.reading && typeof data.reading === 'object' ? data.reading : {},
    days: data.days && typeof data.days === 'object' ? data.days : {},
    settings: {
      ...base.settings,
      ...(data.settings ?? {}),
      ai: {
        ...base.settings.ai,
        ...(data.settings?.ai ?? {}),
      },
    },
  };
}

export function loadState(): AppState {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) return createInitialState();
    return sanitize(JSON.parse(text));
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 隐私模式下 localStorage 可能不可用，此处静默降级为纯内存运行
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

function endpointOf(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (/\/chat\/completions$/.test(trimmed)) return trimmed;
  return `${trimmed}/chat/completions`;
}

/**
 * 可选的在线 AI 语境解析：仅在用户自行配置 OpenAI 兼容接口后启用。
 * 请求失败时由调用方回退到离线规则引擎，保证核心功能不依赖网络。
 */
export async function explainWithLlm(
  config: AiConfig,
  word: string,
  sentence: string,
  articleTitle: string,
): Promise<ContextExplanation> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(endpointOf(config.baseUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content:
              '你是一名英语精读老师。请只返回 JSON，字段为 lemma、role、sense、collocation、note，全部使用简体中文（lemma 除外）。',
          },
          {
            role: 'user',
            content: `文章标题：${articleTitle}\n句子：${sentence}\n目标词：${word}\n请解释该词在此句中的词形还原、句法角色、语境义、常见搭配，并给出一句不超过 80 字的提醒。`,
          },
        ],
      }),
    });
    if (!response.ok) {
      throw new Error(`AI 接口返回 ${response.status}`);
    }
    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = payload.choices?.[0]?.message?.content ?? '';
    const jsonText = content.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(jsonText) as Partial<ContextExplanation>;
    return {
      word,
      lemma: normalizeTerm(parsed.lemma ?? word),
      role: parsed.role ?? '',
      sense: parsed.sense ?? '',
      collocation: parsed.collocation ?? '',
      note: parsed.note ?? '',
      source: 'llm',
    };
  } finally {
    clearTimeout(timer);
  }
}
