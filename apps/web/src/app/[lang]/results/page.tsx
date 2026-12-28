import { notFound } from 'next/navigation';
import { isLanguage } from '@/i18n';
import { ResultsPage } from '@/results/results-page';

export default async function Page({ params }: PageProps<'/[lang]/results'>) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  return <ResultsPage language={lang} />;
}
