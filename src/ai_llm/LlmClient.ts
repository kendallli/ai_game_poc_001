import * as https from 'https';
import * as http from 'http';
import { AiLlmConfig } from '../config/types';

export interface LlmRequestOptions {
  temperature: number;
  topP: number;
  maxTokens: number;
}

export class LlmClient {
  private apiKey: string;

  constructor(private config: AiLlmConfig) {
    // Get API key from environment variable based on provider
    const envVar = this.getApiKeyEnvVar();
    this.apiKey = process.env[envVar] || '';

    if (!this.apiKey) {
      console.warn(`Warning: ${envVar} environment variable not set. LLM features will be disabled.`);
    }
  }

  private getApiKeyEnvVar(): string {
    switch (this.config.provider.toLowerCase()) {
      case 'openai':
        return 'OPENAI_API_KEY';
      case 'anthropic':
        return 'ANTHROPIC_API_KEY';
      default:
        return 'LLM_API_KEY';
    }
  }

  async completeJson(
    systemPrompt: string,
    userPrompt: string,
    options: LlmRequestOptions
  ): Promise<unknown | null> {
    if (!this.apiKey) {
      console.warn('LLM API key not available, skipping request');
      return null;
    }

    let lastError: Error | null = null;
    const maxRetries = this.config.timeouts.maxRetries;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await this.makeRequest(systemPrompt, userPrompt, options);
        return result;
      } catch (error) {
        lastError = error as Error;
        console.warn(`LLM request attempt ${attempt + 1}/${maxRetries + 1} failed:`, error);

        if (attempt < maxRetries) {
          // Simple exponential backoff
          await this.sleep(Math.min(1000 * Math.pow(2, attempt), 5000));
        }
      }
    }

    console.error('LLM request failed after all retries:', lastError);
    return null;
  }

  private async makeRequest(
    systemPrompt: string,
    userPrompt: string,
    options: LlmRequestOptions
  ): Promise<unknown> {
    const provider = this.config.provider.toLowerCase();

    if (provider === 'openai') {
      return this.makeOpenAiRequest(systemPrompt, userPrompt, options);
    } else if (provider === 'anthropic') {
      return this.makeAnthropicRequest(systemPrompt, userPrompt, options);
    } else {
      throw new Error(`Unsupported LLM provider: ${provider}`);
    }
  }

  private async makeOpenAiRequest(
    systemPrompt: string,
    userPrompt: string,
    options: LlmRequestOptions
  ): Promise<unknown> {
    // Determine hostname and path based on custom base URL
    let hostname = 'api.openai.com';
    let basePath = '';

    if (this.config.apiBaseUrl) {
      const url = new URL(this.config.apiBaseUrl);
      hostname = url.hostname + (url.port ? `:${url.port}` : '');
      basePath = url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname;
    }

    const requestBody: any = {
      model: this.config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: options.temperature,
      top_p: options.topP,
      max_tokens: options.maxTokens,
    };

    // Only add response_format for OpenAI API, not for Ollama/local models
    if (!this.config.apiBaseUrl) {
      requestBody.response_format = { type: 'json_object' };
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    // Only add Authorization header if using OpenAI API
    if (!this.config.apiBaseUrl && this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    const responseText = await this.httpsPost(
      hostname,
      `${basePath}/chat/completions`,
      requestBody,
      headers
    );

    const response = JSON.parse(responseText);

    if (response.error) {
      throw new Error(`OpenAI API error: ${response.error.message}`);
    }

    const content = response.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    // Try to parse as JSON
    // For local models that might not return strict JSON, try to extract it
    try {
      return JSON.parse(content);
    } catch (e) {
      // Try to extract JSON from markdown code blocks or text
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('No valid JSON found in response');
    }
  }

  private async makeAnthropicRequest(
    systemPrompt: string,
    userPrompt: string,
    options: LlmRequestOptions
  ): Promise<unknown> {
    const requestBody = {
      model: this.config.model,
      system: systemPrompt,
      messages: [
        { role: 'user', content: userPrompt }
      ],
      temperature: options.temperature,
      top_p: options.topP,
      max_tokens: options.maxTokens
    };

    const responseText = await this.httpsPost(
      'api.anthropic.com',
      '/v1/messages',
      requestBody,
      {
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json'
      }
    );

    const response = JSON.parse(responseText);

    if (response.error) {
      throw new Error(`Anthropic API error: ${response.error.message}`);
    }

    const content = response.content?.[0]?.text;
    if (!content) {
      throw new Error('No content in Anthropic response');
    }

    // Attempt to extract JSON from response
    // Anthropic doesn't guarantee JSON mode, so we try to parse it
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    throw new Error('No valid JSON found in Anthropic response');
  }

  private httpsPost(
    hostname: string,
    path: string,
    body: any,
    headers: Record<string, string>
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const bodyStr = JSON.stringify(body);

      // Determine if we should use http or https based on config
      const useHttp = this.config.apiBaseUrl && this.config.apiBaseUrl.startsWith('http://');
      const protocol = useHttp ? http : https;

      const options = {
        hostname,
        path,
        method: 'POST',
        headers: {
          ...headers,
          'Content-Length': Buffer.byteLength(bodyStr)
        },
        timeout: this.config.timeouts.requestTimeoutMs
      };

      const req = protocol.request(options, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            resolve(data);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${data}`));
          }
        });
      });

      req.on('error', (error) => {
        reject(error);
      });

      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });

      req.write(bodyStr);
      req.end();
    });
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
