import * as fs from 'fs';
import { LlmClient, LlmRequestOptions } from '../ai_llm/LlmClient';
import { AiLlmConfig } from '../config/types';
import { Personality, RelationshipMetrics, ChampionMeta } from './types';
import { ChampionMemory } from '../memory/types';

export interface ChampionPlannerInput {
  championState: {
    unitId: string;
    name: string;
    profileSummary: string;
    personality: Personality;
    relationships: Record<string, RelationshipMetrics>;
  };
  currentSituation: {
    waveNumber: number;
    timePhase: "day" | "night";
    townStatus: {
      castleHpPercent: number;
      wallsIntactCount: number;
      wallsTotalCount: number;
      morale: number;
    };
    playerRecentActionSummary: string;
  };
  recentMemories: Array<{
    summary: string;
    tags: string[];
    emotionalImpact: number;
  }>;
  availableIntentions: string[];
}

export interface ChampionPlannerOutput {
  chosenIntention: string;
  personalityAdjustments?: Partial<Personality>;
  relationshipAdjustments?: Record<string, Partial<RelationshipMetrics>>;
  dialogueToPlayer?: string;
}

export class ChampionPlanner {
  private llmClient: LlmClient;
  private systemPrompt: string;

  constructor(private config: AiLlmConfig) {
    this.llmClient = new LlmClient(config);

    // Load system prompt from file
    try {
      this.systemPrompt = fs.readFileSync(config.prompts.championPlannerSystem, 'utf8');
    } catch (error) {
      console.error('Failed to load champion planner system prompt:', error);
      this.systemPrompt = 'You are an AI assistant helping to determine champion tactics.';
    }
  }

  async planChampionIntention(input: ChampionPlannerInput): Promise<ChampionPlannerOutput> {
    if (!this.config.championPlanner.enabled) {
      return this.getFallbackPlan(input);
    }

    try {
      const userPrompt = JSON.stringify(input, null, 2);

      const options: LlmRequestOptions = {
        temperature: this.config.championPlanner.temperature,
        topP: this.config.championPlanner.topP,
        maxTokens: this.config.championPlanner.maxTokens,
      };

      const response = await this.llmClient.completeJson(
        this.systemPrompt,
        userPrompt,
        options
      );

      if (!response) {
        console.warn('LLM returned null, using fallback plan');
        return this.getFallbackPlan(input);
      }

      // Validate and sanitize the response
      const sanitized = this.validateAndSanitize(response, input);
      return sanitized;

    } catch (error) {
      console.error('Error in ChampionPlanner:', error);
      return this.getFallbackPlan(input);
    }
  }

  private validateAndSanitize(
    response: unknown,
    input: ChampionPlannerInput
  ): ChampionPlannerOutput {
    const obj = response as any;

    // Validate chosenIntention
    let chosenIntention = obj.chosenIntention;
    if (
      typeof chosenIntention !== 'string' ||
      !input.availableIntentions.includes(chosenIntention)
    ) {
      console.warn(`Invalid intention "${chosenIntention}", using fallback`);
      chosenIntention = input.availableIntentions[0] || 'HOLD_LINE';
    }

    const output: ChampionPlannerOutput = { chosenIntention };

    // Validate and clamp personality adjustments
    if (obj.personalityAdjustments && typeof obj.personalityAdjustments === 'object') {
      const adjustments: Partial<Personality> = {};
      const maxDelta = this.config.championPlanner.maxPersonalityDeltaPerCall;

      for (const key of ['bravery', 'empathy', 'greed', 'discipline', 'loyaltyToTown']) {
        if (typeof obj.personalityAdjustments[key] === 'number') {
          adjustments[key as keyof Personality] = this.clamp(
            obj.personalityAdjustments[key],
            -maxDelta,
            maxDelta
          );
        }
      }

      if (Object.keys(adjustments).length > 0) {
        output.personalityAdjustments = adjustments;
      }
    }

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

    // Validate dialogue
    if (obj.dialogueToPlayer && typeof obj.dialogueToPlayer === 'string') {
      // Limit dialogue length
      output.dialogueToPlayer = obj.dialogueToPlayer.slice(0, 500);
    }

    return output;
  }

  private getFallbackPlan(input: ChampionPlannerInput): ChampionPlannerOutput {
    // Deterministic fallback: choose first available intention
    const chosenIntention = input.availableIntentions[0] || 'HOLD_LINE';
    return { chosenIntention };
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Apply personality and relationship adjustments to champion meta
   * Clamps all values to [0, 1]
   */
  applyAdjustments(
    championMeta: ChampionMeta,
    output: ChampionPlannerOutput
  ): void {
    // Apply personality adjustments
    if (output.personalityAdjustments) {
      for (const [key, delta] of Object.entries(output.personalityAdjustments)) {
        const currentValue = championMeta.personality[key as keyof Personality];
        championMeta.personality[key as keyof Personality] = this.clamp(
          currentValue + delta,
          0,
          1
        );
      }
    }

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
