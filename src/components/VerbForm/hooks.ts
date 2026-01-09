import { FormEvent, useCallback, useRef, useState, useTransition } from 'react';
import { addVerb } from './actions';
import type { UseVerbAgentState, VerbAgentInput, VerbAgentOutput } from './types';

export function useAddVerb() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const result = await addVerb(formData);
      if (!result.ok) {
        setError(result.error ?? 'Something went wrong.');
        return;
      }
      setSuccess(true);
      form.reset();
    });
  }

  return {
    error,
    handleSubmit,
    isPending,
    success,
  };
}

export function useVerbAgent() {
  const [state, setState] = useState<UseVerbAgentState>({
    data: null,
    error: null,
    isLoading: false,
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  const abort = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  }, []);

  const reset = useCallback(() => {
    abort();
    setState({ data: null, error: null, isLoading: false });
  }, [abort]);

  const run = useCallback(
    async (input: VerbAgentInput): Promise<VerbAgentOutput> => {
      abort(); // cancel any in-flight request
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setState((s) => ({ ...s, isLoading: true, error: null }));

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

        const data = (await res.json()) as VerbAgentOutput;

        setState({ data, error: null, isLoading: false });
        return data;
      } catch (e) {
        const message = e instanceof Error ? e.message : 'unknown error';
        setState({ data: null, error: message, isLoading: false });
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
