'use server';

import { cookies } from 'next/headers';
import { SupabaseClient, User } from '@supabase/supabase-js';
import { CookieAdapter, CookieToSet, createSupabaseClient } from './supabaseClient';
import { NotAuthorisedSupabaseUserError } from '@/errors/NotAuthorisedSupabaseUser';

export async function createSupabaseServerClientSSR() {
  const cookieStore = await cookies();
  const adapter: CookieAdapter = {
    getAll: () => cookieStore.getAll(),
    setAll: (cookiesToSet: CookieToSet[]) => {
      try {
        cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
      } catch {
        // some server contexts can't mutate headers; ok to ignore
      }
    },
  };

  return createSupabaseClient(adapter);
}

export async function createSupabaseInstance() {
  const supabase = await createSupabaseServerClientSSR();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new NotAuthorisedSupabaseUserError();
  }

  return { ok: true, user, supabase };
}

export interface SupabaseInstanceReturn {
  ok: boolean;
  user?: User;
  supabase?: SupabaseClient;
  error?: string;
}

export async function getSupabaseInstance(): Promise<SupabaseInstanceReturn> {
  try {
    return await createSupabaseInstance();
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}
