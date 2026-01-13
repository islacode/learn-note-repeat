'use server';

import { revalidatePath } from 'next/cache';
import { getSupabaseInstance } from '@/supabase/server';
import { SupabaseClient } from '@supabase/supabase-js';
import { FormAddVerbStructure, TranslationForSave } from '@/components/VerbForm/types';
import { createTranslationsInsert } from '@/components/VerbForm/helpers';

export async function addVerb({ infinitive, targetLanguage }: FormAddVerbStructure) {
  const { ok, supabase, error: dbError, user } = await getSupabaseInstance();

  if (!ok) {
    return { ok, error: dbError };
  }

  const { error, data } = await (supabase as SupabaseClient)
    .from('language_verbs')
    .insert({
      user_id: user?.id,
      infinitive,
      target_language: targetLanguage,
    })
    .select('id');
  console.log('data', data);
  if (error) {
    return { ok: false, error: 'Could not save verb.' };
  }

  revalidatePath('/verbs');
  return { ok: true, verbId: data[0]?.id };
}

export async function addVerbTranslations(verbId: string, translations: TranslationForSave[]) {
  const { ok, error: dbError, supabase } = await getSupabaseInstance();
  if (!ok) {
    return { ok, error: { dbError } };
  }

  const { translationInserts, exampleInserts } = createTranslationsInsert(translations, verbId);

  console.log('>>>>>>translationInserts', translationInserts);
  console.log('>>>>>>exampleInserts', exampleInserts);

  const { error: translationBulkInsertError } = await (supabase as SupabaseClient)
    .from('language_verb_translations')
    .insert(translationInserts)
    .select();
  console.log('translationBulkInsertError', translationBulkInsertError);

  if (translationBulkInsertError) {
    return {
      ok: false,
      error: {
        errorTranslation: translationBulkInsertError,
        errorExample: null,
      },
    };
  }

  const { error: exampleBulkInsertError } = await (supabase as SupabaseClient)
    .from('language_verb_examples')
    .insert(exampleInserts);

  const insertOK = !translationBulkInsertError && !exampleBulkInsertError;
  return {
    error: insertOK
      ? null
      : {
          errorTranslation: translationBulkInsertError,
          errorExample: exampleBulkInsertError,
        },
    ok: insertOK,
  };
}
