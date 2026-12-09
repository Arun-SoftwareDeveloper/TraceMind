import type { ZodSchema } from 'zod';

export interface AIProvider {
  readonly name: string;
  generateStructured<T>(params: {
    systemPrompt: string;
    userPrompt: string;
    schema: ZodSchema<T>;
  }): Promise<T>;
}

class OllamaProvider implements AIProvider {
  public readonly name = 'ollama';
  private readonly baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  private readonly model = process.env.OLLAMA_MODEL || 'llama3.1';

  async generateStructured<T>(params: {
    systemPrompt: string;
    userPrompt: string;
    schema: ZodSchema<T>;
  }): Promise<T> {
    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        format: 'json',
        stream: false,
        messages: [
          { role: 'system', content: params.systemPrompt },
          { role: 'user', content: params.userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Ollama error (${res.status})`);
    const body = (await res.json()) as { message?: { content?: string } };
    const parsedJson = JSON.parse(body.message?.content || '{}');
    return params.schema.parse(parsedJson);
  }
}

class OpenAICompatibleProvider implements AIProvider {
  public readonly name = 'openai';
  private readonly baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  private readonly apiKey = process.env.OPENAI_API_KEY || '';
  private readonly model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  async generateStructured<T>(params: {
    systemPrompt: string;
    userPrompt: string;
    schema: ZodSchema<T>;
  }): Promise<T> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        response_format: { type: 'json_object' },
        temperature: 0.1,
        messages: [
          { role: 'system', content: params.systemPrompt },
          { role: 'user', content: params.userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI-compatible API error (${res.status})`);
    const body = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const parsedJson = JSON.parse(body.choices?.[0]?.message?.content || '{}');
    return params.schema.parse(parsedJson);
  }
}

class GeminiProvider implements AIProvider {
  public readonly name = 'gemini';
  private readonly apiKey = process.env.GEMINI_API_KEY || '';

  async generateStructured<T>(params: {
    systemPrompt: string;
    userPrompt: string;
    schema: ZodSchema<T>;
  }): Promise<T> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${this.apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: params.systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: params.userPrompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    });
    if (!res.ok) throw new Error(`Gemini API error (${res.status})`);
    const body = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = body.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    return params.schema.parse(JSON.parse(raw));
  }
}

export function resolveAIProviderName(): string {
  const configured = (process.env.AI_PROVIDER || 'fallback').toLowerCase();
  if (configured === 'gemini' && process.env.GEMINI_API_KEY) return 'gemini';
  if (configured === 'openai' && process.env.OPENAI_API_KEY) return 'openai';
  if (configured === 'ollama') return 'ollama';
  return 'fallback';
}

export function getExternalAIProvider(): AIProvider | null {
  const name = resolveAIProviderName();
  if (name === 'gemini') return new GeminiProvider();
  if (name === 'openai') return new OpenAICompatibleProvider();
  if (name === 'ollama') return new OllamaProvider();
  return null;
}
