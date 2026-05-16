import { registerAllBaseSkillsWith } from '@/lib/skills/base';
import type {
  ResolvedSkill,
  ResolvedSkillPackage,
  ResolveSkillInput,
  SkillDefinition,
} from '@/lib/skills/types';

class SkillRegistry {
  private readonly skills = new Map<string, SkillDefinition>();

  registerBaseSkill(skill: SkillDefinition): void {
    this.skills.set(skill.skillKey, skill);
  }

  listBaseSkills(): SkillDefinition[] {
    return [...this.skills.values()];
  }

  getBaseSkill(skillKey: string): SkillDefinition | null {
    return this.skills.get(skillKey) ?? null;
  }

  resolveSkillWithEnhancement(input: ResolveSkillInput): ResolvedSkill | null {
    const baseSkill = this.getBaseSkill(input.skillKey);
    if (!baseSkill) {
      return null;
    }

    const safeEnhancement = (input.enhancementMarkdown ?? '').trim();
    const effectiveInstructions = safeEnhancement
      ? `${baseSkill.agentInstructions}

## Tenant Enhancement
${safeEnhancement}`
      : baseSkill.agentInstructions;

    return {
      ...baseSkill,
      enhancementMarkdown: safeEnhancement || undefined,
      effectiveInstructions,
    };
  }

  resolveSkillForAgentSetup(input: ResolveSkillInput): ResolvedSkillPackage | null {
    const resolved = this.resolveSkillWithEnhancement(input);
    if (!resolved) {
      return null;
    }

    const effectiveVersion = resolved.enhancementMarkdown
      ? `${resolved.version}+enhanced`
      : resolved.version;

    if (resolved.toolCall) {
      return {
        type: `tool_registrations`,
        skillKey: resolved.skillKey,
        effectiveVersion,
        toolCall: resolved.toolCall,
        effectiveInstructions: resolved.effectiveInstructions,
        enhancementMarkdown: resolved.enhancementMarkdown,
      };
    }

    return {
      type: `instructions`,
      skillKey: resolved.skillKey,
      effectiveVersion,
      effectiveInstructions: resolved.effectiveInstructions,
      enhancementMarkdown: resolved.enhancementMarkdown,
    };
  }
}

export const skillRegistry = new SkillRegistry();
registerAllBaseSkillsWith(skillRegistry);

export function listBaseSkills(): SkillDefinition[] {
  return skillRegistry.listBaseSkills();
}

export function getBaseSkill(skillKey: string): SkillDefinition | null {
  return skillRegistry.getBaseSkill(skillKey);
}

export function resolveSkillWithEnhancement(
  skillKey: string,
  enhancementMarkdown?: string
): ResolvedSkill | null {
  return skillRegistry.resolveSkillWithEnhancement({ skillKey, enhancementMarkdown });
}

export function resolveSkillForAgentSetup(
  skillKey: string,
  enhancementMarkdown?: string
): ResolvedSkillPackage | null {
  return skillRegistry.resolveSkillForAgentSetup({ skillKey, enhancementMarkdown });
}
