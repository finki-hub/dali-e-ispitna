import { ExamStatus } from '@/components/ExamStatus';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { useLanguage } from '@/hooks/use-language';
import { t } from '@/lib/i18n';

export default function App() {
  const [language, setLanguage] = useLanguage();

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:ring-2 focus:ring-ring print:hidden"
        href="#main"
      >
        {t.app.skipToContent}
      </a>
      <Header
        language={language}
        onLanguageChange={setLanguage}
      />

      <main
        className="container mx-auto grid flex-1 py-4 sm:py-6"
        id="main"
      >
        <ExamStatus />
      </main>

      <Footer />
    </div>
  );
}
