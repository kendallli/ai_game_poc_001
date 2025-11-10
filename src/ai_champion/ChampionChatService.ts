import * as fs from 'fs';
import { LlmClient, LlmRequestOptions } from '../ai_llm/LlmClient';
import { AiLlmConfig } from '../config/types';
import { Personality, RelationshipMetrics, ChampionMeta } from './types';

export interface ChampionChatInput {
  championState: {
    unitId: string;
    name: string;
    profileSummary: string;
    personality: Personality;
    relationships: Record<string, RelationshipMetrics>;
  };
  recentChat: Array<{ speaker: "player" | "champion"; text: string }>;
  playerMessage: string;
}

export interface ChampionChatOutput {
  reply: string;
  relationshipAdjustments?: Record<string, Partial<RelationshipMetrics>>;
}

export class ChampionChatService {
  private llmClient: LlmClient;
  private systemPrompt: string;

  constructor(private config: AiLlmConfig) {
    this.llmClient = new LlmClient(config);

    // Load system prompt from file
    try {
      this.systemPrompt = fs.readFileSync(config.prompts.championChatSystem, 'utf8');
    } catch (error) {
      console.error('Failed to load champion chat system prompt:', error);
      this.systemPrompt = 'You are roleplaying as a champion warrior.';
    }
  }

  async generateChatResponse(input: ChampionChatInput): Promise<ChampionChatOutput> {
    if (!this.config.chat.enabled) {
      return this.getFallbackResponse();
    }

    try {
      const userPrompt = JSON.stringify(input, null, 2);

      const options: LlmRequestOptions = {
        temperature: this.config.chat.temperature,
        topP: this.config.chat.topP,
        maxTokens: this.config.chat.maxTokens,
      };

      const response = await this.llmClient.completeJson(
        this.systemPrompt,
        userPrompt,
        options
      );

      if (!response) {
        console.warn('LLM returned null, using fallback response');
        return this.getFallbackResponse();
      }

      // Validate and sanitize the response
      const sanitized = this.validateAndSanitize(response);
      return sanitized;

    } catch (error) {
      console.error('Error in ChampionChatService:', error);
      return this.getFallbackResponse();
    }
  }

  private validateAndSanitize(response: unknown): ChampionChatOutput {
    const obj = response as any;

    // Validate reply
    let reply = obj.reply;
    if (typeof reply !== 'string' || reply.length === 0) {
      console.warn('Invalid reply from LLM, using fallback');
      return this.getFallbackResponse();
    }

    // Limit reply length
    reply = reply.slice(0, 1000);

    const output: ChampionChatOutput = { reply };

    // Validate and clamp relationship adjustments
    if (obj.relationshipAdjustments && typeof obj.relationshipAdjustments === 'object') {
      const adjustments: Record<string, Partial<RelationshipMetrics>> = {};
      const maxDelta = this.config.championPlanner.maxRelationshipDeltaPerCall;

      for (const [entityId, metrics] of Object.entries(obj.relationshipAdjustments)) {
        if (metrics && typeof metrics === 'object') {
          const clampedMetrics: Partial<RelationshipMetrics> = {};

          for (const key of ['trust', 'respect', 'rivalry']) {
            if (typeof (metrics as any)[key] === 'number') {
              clampedMetrics[key as keyof RelationshipMetrics] = this.clamp(
                (metrics as any)[key],
                -maxDelta,
                maxDelta
              );
            }
          }

          if (Object.keys(clampedMetrics).length > 0) {
            adjustments[entityId] = clampedMetrics;
          }
        }
      }

      if (Object.keys(adjustments).length > 0) {
        output.relationshipAdjustments = adjustments;
      }
    }

    return output;
  }

  private getFallbackResponse(): ChampionChatOutput {
    // Simple fallback response
    return { reply: "..." };
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Apply relationship adjustments to champion meta
   * Clamps all values to [0, 1]
   */
  applyAdjustments(
    championMeta: ChampionMeta,
    output: ChampionChatOutput
  ): void {
    // Apply relationship adjustments
    if (output.relationshipAdjustments) {
      for (const [entityId, metrics] of Object.entries(output.relationshipAdjustments)) {
        if (!championMeta.relationships[entityId]) {
          championMeta.relationships[entityId] = {};
        }

        for (const [key, delta] of Object.entries(metrics)) {
          const currentValue = championMeta.relationships[entityId][key as keyof RelationshipMetrics] || 0.5;
          championMeta.relationships[entityId][key as keyof RelationshipMetrics] = this.clamp(
            currentValue + delta,
            0,
            1
          );
        }
      }
    }
  }
}
