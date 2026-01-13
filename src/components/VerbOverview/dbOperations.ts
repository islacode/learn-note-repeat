'use server';

import { getSupabaseInstance } from '@/supabase/server';
import { SupabaseClient } from '@supabase/supabase-js';

export interface VerbExampleFromDB {
  translation_id: string;
  example_in_target_language: string;
  translated_example: string;
  translation_language: string;
}

export interface VerbTranslationFromDB {
  id: string;
  verb_id: string;
  translation_language: string;
  translation: string;
  language_verb_examples: VerbExampleFromDB[];
}

export interface VerbFromDB {
  id: string;
  infinitive: string;
  target_language: string;
  language_verb_translations: VerbTranslationFromDB[];
}

export async function getVerbWithTranslationsAndExamples(infinitive: string) {
  const { ok, supabase, error: dbError, user } = await getSupabaseInstance();

  if (!ok) {
    return { ok, error: dbError };
  }

  const { error, data } = await (supabase as SupabaseClient)
    .from('language_verbs')
    .select(
      `
      id,
      infinitive,
      target_language,
      language_verb_translations (
        id,
        verb_id,
        translation_language,
        translation,
        language_verb_examples (
          translation_id,
          example_in_target_language,
          translated_example,
          translation_language
        )
      )
    `,
    )
    .eq('infinitive', infinitive)
    .eq('user_id', user?.id)
    .maybeSingle();

  if (error) {
    return { ok: false, error: 'Could not fetch verb data.' };
  }

  if (!data) {
    return { ok: false, error: 'Verb not found.' };
  }

  return { ok: true, data: data as VerbFromDB };
}
