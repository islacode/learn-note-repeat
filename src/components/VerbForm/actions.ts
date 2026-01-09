'use server';

import { revalidatePath } from 'next/cache';
import { createSupabaseServerClientSSR } from '@/supabase/server';

export async function addVerb(formData: FormData) {
  const infinitive = (formData.get('infinitive') ?? '').toString().trim();
  const targetLanguage = (formData.get('targetLanguage') ?? '').toString().trim();

  if (!infinitive || !targetLanguage) {
    return { ok: false, error: 'All fields are required.' };
  }

  const supabase = await createSupabaseServerClientSSR();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { ok: false, error: 'Not authenticated.' };
  }

  const { error } = await supabase.from('language_verbs').insert({
    user_id: user.id,
    infinitive,
    target_language: targetLanguage,
  });

  if (error) {
    return { ok: false, error: 'Could not save verb.' };
  }

  revalidatePath('/verbs'); // adjust path if needed
  return { ok: true };
}
