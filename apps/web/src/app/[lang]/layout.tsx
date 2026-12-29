import '@fontsource-variable/dm-sans';
import '@fontsource-variable/inter';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { ConversationProvider } from '@/conversation/conversation-provider';
import { dictionaries, isLanguage, languages } from '@/i18n';
import { Footer } from '@/ui/footer';
import { Header } from '@/ui/header';
import '../globals.css';

export const dynamicParams = false;

export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };

export function generateStaticParams() {
  return languages.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  const { support, description } = dictionaries[lang];
  return { title: `Nordwarm: ${support.title}`, description };
}

export default async function Layout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  return (
    <html lang={lang}>
      <body>
        <ConversationProvider>
          <Header />
          {children}
          <Footer />
        </ConversationProvider>
      </body>
    </html>
  );
}
