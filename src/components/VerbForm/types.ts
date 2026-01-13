import { z } from 'zod';

export const verbAgentInputSchema = z.object({
  verb_infinitive: z.string().min(1),
  target_language: z.string().min(2), // BCP-47 (light validation)
  translation_languages: z.array(z.string().min(2)),
  user_settings: z.record(z.string(), z.unknown()).optional(),
});

export type VerbAgentInput = z.infer<typeof verbAgentInputSchema>;

export const verbAgentExampleSchema = z.object({
  target: z.string(),
  translation: z.string(),
});

export const verbAgentSenseSchema = z.object({
  sense_id: z.number().int(),
  usage_regions: z.array(z.string()),
  values: z.array(z.string()),
  examples: z.tuple([verbAgentExampleSchema, verbAgentExampleSchema]), // exactly 2
});

export const verbAgentLanguageOutputSchema = z.object({
  language: z.string(),
  truncated: z.boolean(),
  senses: z.array(verbAgentSenseSchema),
});

export const inputWithoutUserSettingsSchema = verbAgentInputSchema.omit({
  user_settings: true,
});

export const errorObjectSchema = z.object({
  code: z.string(),
  message: z.string(),
});

const verbAgentErrorOutputSchema = z.object({
  status: z.literal('error'),
  input: inputWithoutUserSettingsSchema,
  effective_translation_languages: z.array(z.string()),
  ignored_translation_languages: z.array(z.string()),
  max_senses: z.literal(20),
  truncated: z.literal(false),
  error: errorObjectSchema,
  language_outputs: z.array(z.never()), // enforces []
});

const verbAgentOkOutputSchema = z.object({
  status: z.literal('ok'),
  input: inputWithoutUserSettingsSchema,
  effective_translation_languages: z.array(z.string()),
  ignored_translation_languages: z.array(z.string()),
  max_senses: z.literal(20),
  truncated: z.boolean(),
  error: errorObjectSchema,
  language_outputs: z.array(verbAgentLanguageOutputSchema),
});

export const verbAgentOutputSchema = z.discriminatedUnion('status', [
  verbAgentErrorOutputSchema,
  verbAgentOkOutputSchema,
]);

export type VerbAgentOutput = z.infer<typeof verbAgentOutputSchema>;

export type VerbAgentOutputError = z.infer<typeof verbAgentErrorOutputSchema>;

export type VerbAgentOutputInput = z.infer<typeof inputWithoutUserSettingsSchema>;

export interface AgentPayload extends VerbAgentInput {
  input_as_text: string;
}

export interface OutputTextObject {
  output_text: string;
}

export type VerbAgentWorkflowResult = VerbAgentOutput | OutputTextObject | string;

type Sense = VerbAgentOutput['language_outputs'][0]['senses'][0];

export interface TranslationForSave {
  id: string;
  translationLanguage: VerbAgentOutput['language_outputs'][0]['language'];
  meanings: Sense['values'];
  sentenceInTargetLanguage: Sense['examples'][0]['target'];
  sentenceTranslated: Sense['examples'][0]['translation'];
  senseId: Sense['sense_id'];
  targetLanguage: VerbAgentInput['target_language'];
}

export interface VerbTranslationsDBSchema {
  id: TranslationForSave['id'];
  verb_id: string;
  translation_language: TranslationForSave['translationLanguage'];
  translation: string;
}

export interface VerbExamplesDbSchema {
  translation_id: string;
  example_in_target_language: TranslationForSave['sentenceInTargetLanguage'];
  translated_example: TranslationForSave['sentenceTranslated'];
  translation_language: TranslationForSave['translationLanguage'];
}

export interface FormAddVerbStructure {
  infinitive: string;
  targetLanguage: string;
}
