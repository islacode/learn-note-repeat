import { FormEvent, useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { addVerb, addVerbTranslations } from './dbOperations';
import type { VerbAgentInput, VerbAgentOutput } from './types';
import { createAgentInput, getDataFromVerbForm, getTranslationsFromVerbAgentData } from './helpers';

export type RunAgentFunction = (input: VerbAgentInput) => Promise<VerbAgentOutput>;

export interface UseAddVerbReturn {
  error: string | null;
  handleSubmit: (e: FormEvent<HTMLFormElement>) => void;
  isAddingVerbPending: boolean;
  success: boolean;
  verbId: string;
  verb: string;
}

export function useAddVerb(runAgent: RunAgentFunction): UseAddVerbReturn {
  const [isAddingVerbPending, startTransition] = useTransition();
  const [verbData, setVerbData] = useState<{ verbId: string; verb: string }>({
    verbId: '',
    verb: '',
  });
  const [status, setStatus] = useState<{ error: string | null; success: boolean }>({
    error: null,
    success: false,
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({
      error: null,
      success: false,
    });

    const form = e.currentTarget;
    const formData = new FormData(form);

    const { infinitive, targetLanguage } = getDataFromVerbForm(formData);

    if (!infinitive || !targetLanguage) {
      setStatus({
        error: 'All fields are required.',
        success: false,
      });
      return;
    }

    startTransition(async () => {
      const result = await addVerb({ infinitive, targetLanguage });
      if (!result.ok) {
        setStatus({
          error: result.error ?? 'Something went wrong.',
          success: false,
        });
        return;
      }
      setStatus({
        error: null,
        success: true,
      });
      setVerbData({
        verbId: result.verbId,
        verb: formData?.get('infinitive')?.toString().trim() || '',
      });
      runAgent(createAgentInput(formData));
      form.reset();
    });
  }

  return {
    ...status,
    handleSubmit,
    isAddingVerbPending,
    ...verbData,
  };
}

export interface VerbAgentState {
  data: VerbAgentOutput | null;
  error: string | null;
  isAgentWorking: boolean;
}

export interface VerbAgentReturn extends VerbAgentState {
  run: RunAgentFunction;
  abort: () => void;
  reset: () => void;
}

export function useVerbAgent(): VerbAgentReturn {
  const [state, setState] = useState<VerbAgentState>({
    data: null,
    error: null,
    isAgentWorking: false,
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  const abort = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  }, []);

  const reset = useCallback(() => {
    abort();
    setState({ data: null, error: null, isAgentWorking: false });
  }, [abort]);

  const run = useCallback(
    async (input: VerbAgentInput): Promise<VerbAgentOutput> => {
      abort(); // cancel any in-flight request
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setState((s: VerbAgentState) => ({ ...s, isAgentWorking: true, error: null }));

      try {
        const res = await fetch('/api/verb-agent', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(input),
          signal: controller.signal,
        });

        if (!res.ok) {
          const text = await res.text().catch(() => '');
          throw new Error(`verb-agent http ${res.status}${text ? `: ${text}` : ''}`);
        }

        // const data = JSON.parse(
        //   '{"status":"ok","input":{"verb_infinitive":"vivir","target_language":"es-ES","translation_languages":["en-US","pl-PL"]},"effective_translation_languages":["en-US","pl-PL"],"ignored_translation_languages":[],"max_senses":20,"truncated":false,"error":{"code":"","message":""},"language_outputs":[{"language":"en-US","truncated":false,"senses":[{"sense_id":1,"usage_regions":[],"values":["to live","to reside"],"examples":[{"target":"Vivo en Madrid desde hace cinco años.","translation":"I have lived in Madrid for five years."},{"target":"¿Dónde vives ahora?","translation":"Where do you live now?"}]},{"sense_id":2,"usage_regions":[],"values":["to be alive","to exist"],"examples":[{"target":"Mi abuela vivió hasta los noventa años.","translation":"My grandmother lived until she was ninety."},{"target":"Todavía vive, aunque está muy enfermo.","translation":"He is still alive, although he is very ill."}]},{"sense_id":3,"usage_regions":[],"values":["to experience","to go through"],"examples":[{"target":"Vivimos una aventura increíble durante el viaje.","translation":"We experienced an incredible adventure during the trip."},{"target":"Hay que vivir el momento.","translation":"You have to live in the moment."}]},{"sense_id":4,"usage_regions":[],"values":["to live (a lifestyle)","to lead (a life)"],"examples":[{"target":"Él vive una vida muy tranquila.","translation":"He leads a very calm life."},{"target":"Viven como reyes.","translation":"They live like kings."}]}]},{"language":"pl-PL","truncated":false,"senses":[{"sense_id":1,"usage_regions":[],"values":["żyć","mieszkać"],"examples":[{"target":"Vivo en Madrid desde hace cinco años.","translation":"Mieszkam w Madrycie od pięciu lat."},{"target":"¿Dónde vives ahora?","translation":"Gdzie teraz mieszkasz?"}]},{"sense_id":2,"usage_regions":[],"values":["żyć (być żywym)"],"examples":[{"target":"Mi abuela vivió hasta los noventa años.","translation":"Moja babcia żyła do dziewięćdziesięciu lat."},{"target":"Todavía vive, aunque está muy enfermo.","translation":"On nadal żyje, chociaż jest bardzo chory."}]},{"sense_id":3,"usage_regions":[],"values":["przeżywać","doświadczać"],"examples":[{"target":"Vivimos una aventura increíble durante el viaje.","translation":"Przeżyliśmy niesamowitą przygodę podczas podróży."},{"target":"Hay que vivir el momento.","translation":"Trzeba żyć chwilą."}]},{"sense_id":4,"usage_regions":[],"values":["wieść (życie)","prowadzić (życie)"],"examples":[{"target":"Él vive una vida muy tranquila.","translation":"On wiedzie bardzo spokojne życie."},{"target":"Viven como reyes.","translation":"Oni żyją jak królowie."}]}]}]}',
        // ) as VerbAgentOutput;
        const data = (await res.json()) as VerbAgentOutput;

        setState({ data, error: null, isAgentWorking: false });
        return data;
      } catch (e) {
        const message = e instanceof Error ? e.message : 'unknown error';
        setState({ data: null, error: message, isAgentWorking: false });
        throw e;
      } finally {
        abortControllerRef.current = null;
      }
    },
    [abort],
  );

  return {
    ...state,
    run,
    abort,
    reset,
  };
}

export function useUpdateVerb(verbId: string, agentData: VerbAgentOutput | null) {
  const [isInsertPending, startTransition] = useTransition();
  const [error, setError] = useState<Record<string, unknown> | null>(null);
  const [insertsDone, setInsertsDone] = useState(false);

  useEffect(() => {
    if (!verbId || !agentData) {
      return;
    }

    startTransition(async () => {
      const translations = getTranslationsFromVerbAgentData(agentData);

      if (!translations.length) {
        setError({ error: 'No translations available' });
        return;
      }

      console.log('translations', translations);
      const { ok, error } = await addVerbTranslations(verbId, translations);
      console.log('!!!!!!!!!!!!!!!!!!!ok', ok, 'error', error);
      if (!ok) {
        setError(error);
      } else {
        setInsertsDone(true);
      }
    });
  }, [verbId, agentData]);
  return { isInsertPending, error, insertsDone, setInsertsDone };
}
