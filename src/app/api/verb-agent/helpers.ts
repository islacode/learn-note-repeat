import {
  OutputTextObject,
  VerbAgentOutputError,
  VerbAgentOutputInput,
  VerbAgentWorkflowResult,
} from '@/components/VerbForm/types';
import { ZodError } from 'zod';

export function buildErrorOutput(args: {
  input: VerbAgentOutputInput;
  code: string;
  message: string;
}): VerbAgentOutputError {
  return {
    status: 'error' as const,
    input: args.input,
    effective_translation_languages: args.input.translation_languages,
    ignored_translation_languages: [] as string[],
    max_senses: 20 as const,
    truncated: false as const,
    error: { code: args.code, message: args.message },
    language_outputs: [] as const,
  };
}

export function stripJsonFences(text: string): string {
  // Handles ```json ... ``` or ``` ... ```
  const t = text.trim();
  if (!t.startsWith('```')) {
    return t;
  }

  // Remove the starting fence line
  const firstNewline = t.indexOf('\n');
  if (firstNewline === -1) {
    return t;
  }

  const withoutFirstLine = t.slice(firstNewline + 1);
  const lastFence = withoutFirstLine.lastIndexOf('```');
  if (lastFence === -1) {
    return t;
  }

  return withoutFirstLine.slice(0, lastFence).trim();
}

export function zodIssuesToString(error: ZodError): string {
  // In Zod v4, issues are on `error.issues` (not `error.errors`). :contentReference[oaicite:1]{index=1}
  return error.issues
    .map((i) => `${i.path.length ? i.path.join('.') : '(root)'}: ${i.message}`)
    .join('; ');
}

function isOutputTextWrapper(v: VerbAgentWorkflowResult): v is OutputTextObject {
  return !!v && typeof (v as OutputTextObject)?.output_text === 'string';
}

export function parseAgentWorkflowResult(result: VerbAgentWorkflowResult): unknown {
  if (typeof result === 'string') {
    return JSON.parse(stripJsonFences(result));
  }

  if (isOutputTextWrapper(result)) {
    return JSON.parse(stripJsonFences(result.output_text));
  }

  // Already the object output
  return result;
}
