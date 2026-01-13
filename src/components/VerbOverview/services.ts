'use server';

import {
  getVerbWithTranslationsAndExamples,
  type VerbFromDB,
  type VerbTranslationFromDB,
} from './dbOperations';

export interface VerbExample {
  example_in_target_language: string;
  translated_example: string;
}

export interface VerbTranslation {
  id: string;
  translation_language: string;
  translation: string;
  examples: VerbExample[];
}

export interface VerbWithTranslations {
  infinitive: string;
  targetLanguage: string;
  translations: VerbTranslation[];
}

export async function getVerbWithTranslations(
  infinitive: string,
): Promise<{ ok: boolean; data?: VerbWithTranslations; error?: string }> {
  // Get verb with all translations and examples in a single query
  const result = await getVerbWithTranslationsAndExamples(infinitive);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  const verb = result.data as VerbFromDB;

  // Transform the nested structure to match the component's expected format
  const translations: VerbTranslation[] = (verb.language_verb_translations || []).map(
    (translation: VerbTranslationFromDB) => ({
      id: translation.id,
      translation_language: translation.translation_language,
      translation: translation.translation,
      examples: (translation.language_verb_examples || []).map((example) => ({
        example_in_target_language: example.example_in_target_language,
        translated_example: example.translated_example,
      })),
    }),
  );

  return {
    ok: true,
    data: {
      infinitive: verb.infinitive,
      targetLanguage: verb.target_language,
      translations,
    },
  };
}
