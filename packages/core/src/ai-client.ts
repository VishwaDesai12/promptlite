export type AIProvider = 'anthropic' | 'openai';

export interface AIClientConfig {
  provider: AIProvider;
  apiKey: string;
  model?: string;
}

export interface AIEnhanceResult {
  tokenOptimized: string;
  betterEnglish: string;
}

const SYSTEM_PROMPT = `You are a prompt optimizer. Given a user's AI prompt, return a JSON object with exactly two fields:
- "tokenOptimized": a shorter version with the same meaning, using as few tokens as possible
- "betterEnglish": a clearer, more precise version in natural English

Return ONLY valid JSON. No explanation, no markdown, no code fences.`;

export async function aiEnhancePrompt(
  prompt: string,
  config: AIClientConfig
): Promise<AIEnhanceResult> {
  if (config.provider === 'anthropic') {
    return callAnthropic(prompt, config);
  }
  return callOpenAI(prompt, config);
}

async function callAnthropic(prompt: string, config: AIClientConfig): Promise<AIEnhanceResult> {
  const model = config.model ?? 'claude-haiku-4-5-20251001';
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic API error: ${res.status}`);
  const data = await res.json() as { content: { text: string }[] };
  return JSON.parse(data.content[0].text) as AIEnhanceResult;
}

async function callOpenAI(prompt: string, config: AIClientConfig): Promise<AIEnhanceResult> {
  const model = config.model ?? 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      max_tokens: 512,
    }),
  });
  if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`);
  const data = await res.json() as { choices: { message: { content: string } }[] };
  return JSON.parse(data.choices[0].message.content) as AIEnhanceResult;
}
