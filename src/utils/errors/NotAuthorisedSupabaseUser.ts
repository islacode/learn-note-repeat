import { ExtendableError } from './ExtendableErrorClass';

export class NotAuthorisedSupabaseUserError extends ExtendableError {
  constructor(m = 'Supabase user not authorised') {
    super(m);
  }
}
