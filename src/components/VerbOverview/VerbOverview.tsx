'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/shadcn/components/ui/card';

interface VerbExample {
  example_in_target_language: string;
  translated_example: string;
}

interface VerbTranslation {
  id: string;
  translation_language: string;
  translation: string; // comma-separated meanings
  examples: VerbExample[];
}

interface VerbOverviewProps {
  infinitive: string;
  targetLanguage: string;
  translations: VerbTranslation[];
}

export default function VerbOverview({
  infinitive,
  targetLanguage,
  translations,
}: VerbOverviewProps) {
  // Group translations by language
  const translationsByLanguage = translations.reduce(
    (acc, translation) => {
      const lang = translation.translation_language;
      if (!acc[lang]) {
        acc[lang] = [];
      }
      acc[lang].push(translation);
      return acc;
    },
    {} as Record<string, VerbTranslation[]>,
  );

  return (
    <div className="space-y-6">
      {/* Verb Header */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{infinitive}</CardTitle>
          <p className="text-sm text-muted-foreground">Target language: {targetLanguage}</p>
        </CardHeader>
      </Card>

      {/* Translations grouped by language */}
      {Object.entries(translationsByLanguage).map(([language, langTranslations]) => (
        <Card key={language}>
          <CardHeader>
            <CardTitle className="text-lg">Translations to {language}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {langTranslations.map((translation) => {
              const meanings = translation.translation.split(', ').filter(Boolean);

              return (
                <div key={translation.id} className="space-y-4 border-l-2 border-primary pl-4">
                  {/* Meanings */}
                  <div>
                    <h3 className="font-semibold text-base mb-2">Meanings:</h3>
                    <p className="text-sm">{meanings.join(', ')}</p>
                  </div>

                  {/* Examples */}
                  <div className="space-y-3">
                    <h4 className="font-medium text-sm">Examples:</h4>
                    {translation.examples.map((example, idx) => (
                      <div key={idx} className="space-y-1 pl-2 border-l border-muted">
                        <p className="text-sm font-medium">{example.example_in_target_language}</p>
                        <p className="text-sm text-muted-foreground italic">
                          {example.translated_example}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
