import {
  FormAddVerbStructure,
  TranslationForSave,
  VerbAgentInput,
  VerbAgentOutput,
  VerbExamplesDbSchema,
  VerbTranslationsDBSchema,
} from '@/components/VerbForm/types';
import { SupabaseClient } from '@supabase/supabase-js';

export function getTranslationsFromVerbAgentData(agentData: VerbAgentOutput): TranslationForSave[] {
  if (!agentData?.language_outputs) {
    return [];
  }

  const targetLanguage = agentData.input.target_language;

  return agentData.language_outputs.reduce((acc, { language, senses }): TranslationForSave[] => {
    const abc = senses.reduce((acc, { sense_id, examples, values }): TranslationForSave[] => {
      const id = crypto.randomUUID();
      const res = examples.reduce((acc, { target, translation }): TranslationForSave[] => {
        return [
          ...acc,
          {
            id,
            sentenceInTargetLanguage: target,
            sentenceTranslated: translation,
            senseId: sense_id,
            translationLanguage: language,
            meanings: values,
            targetLanguage,
          },
        ];
      }, []);

      return [...acc, ...res];
    }, []);

    return [...acc, ...abc];
  }, []);
}

export function getDataFromVerbForm(formData: FormData): FormAddVerbStructure {
  const infinitive = (formData.get('infinitive') ?? '').toString().trim();
  const targetLanguage = (formData.get('targetLanguage') ?? '').toString().trim();

  return { infinitive, targetLanguage };
}

export function createAgentInput(formData: FormData): VerbAgentInput {
  const { infinitive, targetLanguage } = getDataFromVerbForm(formData);

  return {
    verb_infinitive: infinitive,
    target_language: targetLanguage,
    translation_languages: ['en-US', 'pl-PL'],
    user_settings: {},
  };
}

export function createTranslationsInsert(translations: TranslationForSave[], verbId: string) {
  const usedIds: string[] = [];
  const translationInserts: VerbTranslationsDBSchema[] = [];
  const exampleInserts: VerbExamplesDbSchema[] = [];

  // to a possible reader
  // the translations array can have max 40 elements, so there are no performance concerns
  // I could create exampleInserts using translations.map
  // and translationInserts using translations.reduce
  // and create two separate functions for that
  // I'm not a fan of side effects, but this is also a correct solution, not to multiply loops
  translations.forEach(
    ({ id, sentenceTranslated, sentenceInTargetLanguage, translationLanguage, meanings }) => {
      exampleInserts.push({
        translation_id: id,
        example_in_target_language: sentenceInTargetLanguage,
        translated_example: sentenceTranslated,
        translation_language: translationLanguage,
      });

      if (!usedIds.includes(id)) {
        usedIds.push(id);
        translationInserts.push({
          id,
          verb_id: verbId,
          translation_language: translationLanguage,
          translation: meanings.join(', '),
        });
      }
    },
  );

  return {
    translationInserts,
    exampleInserts,
  };
}
