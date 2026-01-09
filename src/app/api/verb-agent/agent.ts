import { z } from 'zod';
import { Agent, AgentInputItem, Runner, withTrace } from '@openai/agents';
import { errorObjectSchema, inputWithoutUserSettingsSchema } from '@/components/VerbForm/types';

const VerbTranslationAgentSchema = z.object({
  status: z.enum(['ok', 'error']),
  input: inputWithoutUserSettingsSchema,
  effective_translation_languages: z.array(z.string()),
  ignored_translation_languages: z.array(z.string()),
  max_senses: z.number().int().min(0).max(20),
  truncated: z.boolean(),
  error: errorObjectSchema,
  language_outputs: z.array(
    z.object({
      language: z.string().min(2),
      truncated: z.boolean(),
      senses: z
        .array(
          z.object({
            sense_id: z.number().min(1),
            usage_regions: z.array(z.string().min(2)),
            values: z.array(z.string().min(2)),
            examples: z.array(
              z.object({ target: z.string().min(2), translation: z.string().min(1) }),
            ),
          }),
        )
        .max(20),
    }),
  ),
});
const verbTranslationAgent = new Agent({
  name: 'verb_translation_agent',
  instructions: `You generate structured language-learning content for a single verb.

Input JSON (provided by the caller):
- verb_infinitive: infinitive form, written in target_language
- target_language: BCP-47 / ISO language tag (e.g., \"es-ES\", \"es-MX\", \"en-US\", \"en-GB\")
- translation_languages: array of BCP-47 / ISO language tags
- user_settings: ignore

You MUST output JSON that matches the provided JSON Schema exactly.

Rules:
1) If translation_languages is empty:
   - status=\"error\"
   - error.code=\"no_translation_languages\"
   - error.message=\"\" (empty string)
   - effective_translation_languages=[]
   - ignored_translation_languages=[]
   - max_senses=20
   - truncated=false
   - language_outputs=[]

2) If any translation language has the same primary language subtag as target_language (e.g., \"es\" matches \"es-ES\", \"es-MX\", and any \"es-*\"):
   - exclude it from effective_translation_languages
   - include it in ignored_translation_languages

3) IMPORTANT (NO 1:1 ALIGNMENT ACROSS LANGUAGES):
   - Treat each effective translation language independently.
   - Different translation languages may have different sense groupings and different numbers of senses.
   - Do not force alignment of sense counts or meanings across translation languages.

4) Output must contain language_outputs[] with one entry per language in effective_translation_languages:
   - language_outputs[i].language must equal that translation language tag.
   - Each language_outputs entry has its own senses[] list, capped at max_senses=20.
   - If a language has more than 20 major senses, include the 20 most common for that language and set language_outputs[i].truncated=true; otherwise language_outputs[i].truncated=false.
   - Set top-level truncated=true if ANY language_outputs[i].truncated is true; otherwise truncated=false.

5) For each language_outputs[i].senses[j]:
   - sense_id must be an integer starting at 1 within that language_outputs entry.
   - usage_regions must always be present, and for no,w it must always be an empty array: [].
   - values[] must contain the best verb equivalents for that sense in language_outputs[i].language (multiple entries allowed when genuinely common).
   - examples must contain exactly 2 real-life sentences in target_language demonstrating that sense (friends, work, shopping, travel, housing, etc.).
   - Write all target sentences in the target_language variant and avoid region-comparison notes or cross-dialect warnings.

6) TECHNICAL VALIDITY (MANDATORY):
   - Output must be a single valid JSON object that matches the schema.
   - Do not output any bare keys. Every key must have a value (a colon and a value).
   - Always include explicit values for these required fields:
     - top-level \"max_senses\": 20
     - top-level \"truncated\": true or false
     - top-level \"error\": null when status=\"ok\" (never omit it)
     - top-level \"language_outputs\": [] or [ ... ]
     - each language_outputs[i].truncated: true or false (never omit it)
   - Never output \"truncated\" or \"error\" without a value.

   REQUIRED TOP-LEVEL SHAPE (fill in values, keep keys present):
   {
     \"status\": \"ok\",
     \"input\": { ... },
     \"effective_translation_languages\": [ ... ],
     \"ignored_translation_languages\": [ ... ],
     \"max_senses\": 20,
     \"truncated\": false,
     \"error\": null,
     \"language_outputs\": [ ... ]
   }

7) No extra keys. JSON only. No commentary. No formatting outside JSON.`,
  model: 'gpt-4.1',
  outputType: VerbTranslationAgentSchema,
  modelSettings: {
    temperature: 0.3,
    topP: 1,
    maxTokens: 2048,
    store: true,
  },
});

type WorkflowInput = { input_as_text: string };

// Main code entrypoint
export const runWorkflow = async (workflow: WorkflowInput) => {
  return await withTrace('New agent', async () => {
    // const state = {
    //   verb_infinitive: null,
    //   target_language: null,
    //   translation_languages: [],
    //   user_settings: {
    //     tenses: [],
    //   },
    // };
    const conversationHistory: AgentInputItem[] = [
      { role: 'user', content: [{ type: 'input_text', text: workflow.input_as_text }] },
    ];
    const runner = new Runner({
      traceMetadata: {
        __trace_source__: 'agent-builder',
        workflow_id: 'wf_693c4721569881908aec3c16f111d9a1089c7002a58a0291',
      },
    });
    const verbTranslationAgentResultTemp = await runner.run(verbTranslationAgent, [
      ...conversationHistory,
    ]);
    conversationHistory.push(
      ...verbTranslationAgentResultTemp.newItems.map((item) => item.rawItem),
    );

    if (!verbTranslationAgentResultTemp.finalOutput) {
      throw new Error('Agent result is undefined');
    }

    const verbTranslationAgentResult = {
      output_text: JSON.stringify(verbTranslationAgentResultTemp.finalOutput),
      output_parsed: verbTranslationAgentResultTemp.finalOutput,
    };

    return verbTranslationAgentResult;
  });
};
