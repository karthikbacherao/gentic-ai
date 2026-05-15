/** Preset ids declared in `models/defs/registry.yaml`. */
export const PACKAGED_MODEL_PRESET_IDS = [
  'preset_gemini_3_flash_preview',
  'preset_gemini_3_1_pro_preview',
  'preset_gemini_3_1_flash_lite',
] as const;

export type PackagedModelPresetId = (typeof PACKAGED_MODEL_PRESET_IDS)[number];
