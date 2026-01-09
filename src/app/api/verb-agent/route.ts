import { NextResponse } from 'next/server';
import {
  AgentPayload,
  verbAgentInputSchema,
  verbAgentOutputSchema,
  VerbAgentWorkflowResult,
} from '@/components/VerbForm/types';
import { buildErrorOutput, parseAgentWorkflowResult, zodIssuesToString } from './helpers';
import { runWorkflow } from './agent';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  // 1) Parse JSON body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      buildErrorOutput({
        input: { verb_infinitive: '', target_language: '', translation_languages: [] },
        code: 'invalid_json',
        message: 'Request body is not valid JSON.',
      }),
      { status: 400 },
    );
  }
  console.log('body', body);
  // 2) Validate input with Zod
  const inputResult = verbAgentInputSchema.safeParse(body);
  if (!inputResult.success) {
    return NextResponse.json(
      buildErrorOutput({
        input: { verb_infinitive: '', target_language: '', translation_languages: [] },
        code: 'invalid_input',
        message: zodIssuesToString(inputResult.error),
      }),
      { status: 400 },
    );
  }

  const input = inputResult.data;
  console.log('input', input);
  console.log('payload', {
    input_as_text: JSON.stringify(input),
    ...input,
  });
  // 3) Run workflow
  let workflowResult: unknown;
  try {
    // Agent Builder exports usually accept `input_as_text`.
    // Start nodes also commonly use `input_as_text` as the default “user input” variable.
    workflowResult = await runWorkflow({
      input_as_text: JSON.stringify(input),
      ...input,
    } as AgentPayload);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Workflow execution failed.';
    return NextResponse.json(
      buildErrorOutput({
        input: {
          verb_infinitive: input.verb_infinitive,
          target_language: input.target_language,
          translation_languages: input.translation_languages,
        },
        code: 'workflow_failed',
        message,
      }),
      { status: 500 },
    );
  }
  console.log('workflowResult', workflowResult);
  // 4) Normalize workflow output to JSON (either already-an-object, or JSON-in-text)
  let candidateOutput;
  try {
    candidateOutput = parseAgentWorkflowResult(workflowResult as VerbAgentWorkflowResult);
  } catch {
    return NextResponse.json(
      buildErrorOutput({
        input: {
          verb_infinitive: input.verb_infinitive,
          target_language: input.target_language,
          translation_languages: input.translation_languages,
        },
        code: 'invalid_agent_output_json',
        message: 'Agent returned output_text that is not valid JSON.',
      }),
      { status: 502 },
    );
  }
  console.log('candidateOutput', candidateOutput);
  // 5) Validate output with Zod
  const outputResult = verbAgentOutputSchema.safeParse(candidateOutput);
  if (!outputResult.success) {
    return NextResponse.json(
      buildErrorOutput({
        input: {
          verb_infinitive: input.verb_infinitive,
          target_language: input.target_language,
          translation_languages: input.translation_languages,
        },
        code: 'invalid_agent_output_shape',
        message: zodIssuesToString(outputResult.error),
      }),
      { status: 502 },
    );
  }

  // 6) Return validated output
  return NextResponse.json(outputResult.data, { status: 200 });
}
