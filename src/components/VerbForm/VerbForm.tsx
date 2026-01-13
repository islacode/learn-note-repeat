'use client';

import { Button } from '@/shadcn/components/ui/button';
import { Input } from '@/shadcn/components/ui/input';
import { Label } from '@/shadcn/components/ui/label';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/shadcn/components/ui/card';
import { useAddVerb, useUpdateVerb, useVerbAgent } from '@/components/VerbForm/hooks';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function VerbForm() {
  const router = useRouter();
  const { run, data: agentData, isAgentWorking, error: agentError } = useVerbAgent();
  const {
    error: addVerbError,
    success,
    isAddingVerbPending,
    handleSubmit,
    verbId,
    verb,
  } = useAddVerb(run);
  const {
    error: insertError,
    isInsertPending,
    insertsDone,
    setInsertsDone,
  } = useUpdateVerb(verbId, agentData);

  const noActionIsRunning = !isAgentWorking && !isAddingVerbPending && !isInsertPending;
  const noErrors = !agentError && !addVerbError && !insertError;

  console.log(
    'insertsDone',
    insertsDone,
    'noActionIsRunning',
    noActionIsRunning,
    'noErrors',
    noErrors,
  );

  useEffect(() => {
    if (insertsDone && noActionIsRunning && noErrors) {
      setInsertsDone(false);
      router.push(`/notes/verbs/${verb}`);
    }
  }, [insertsDone, noActionIsRunning, noErrors, router, setInsertsDone, verb]);

  return (
    <Card className="card max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-lg font-semibold text-(--text)">Add a new verb</CardTitle>
        <CardDescription className="text-sm text-(--text-muted)">
          Add an infinitive in your target language.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="infinitive" className="text-sm font-medium text-(--text)">
              Verb in the infinitive form
            </Label>
            <Input
              id="infinitive"
              name="infinitive"
              placeholder="to eat"
              required
              className="w-full rounded-lg border px-3 py-2 text-sm
                         bg-(--bg-alt) border-(--border)
                         text-(--text)
                         focus-visible:outline-none
                         focus-visible:ring-1
                         focus-visible:ring-(--primary-strong)"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="targetLanguage" className="text-sm font-medium text-(--text)">
              Target language two letter code
            </Label>
            <Input
              id="targetLanguage"
              name="targetLanguage"
              placeholder="en"
              required
              className="w-full rounded-lg border px-3 py-2 text-sm
                         bg-(--bg-alt) border-(--border)
                         text-(--text)
                         focus-visible:outline-none
                         focus-visible:ring-1
                         focus-visible:ring-(--primary-strong)"
            />
          </div>

          {addVerbError && <p className="text-sm text-(--accent-strong)">{addVerbError}</p>}
          {success && <p className="text-sm text-(--primary-strong)">Saved.</p>}
        </CardContent>

        <CardFooter className="pt-2">
          <Button type="submit" disabled={isAddingVerbPending} className="btn">
            {isAddingVerbPending ? 'Saving…' : 'Add verb'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
