import { getVerbWithTranslations } from '@/components/VerbOverview/services';
import VerbOverview from '@/components/VerbOverview/VerbOverview';
import { notFound } from 'next/navigation';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getVerbWithTranslations(slug);

  if (!result.ok || !result.data) {
    notFound();
  }

  return <VerbOverview {...result.data} />;
}
