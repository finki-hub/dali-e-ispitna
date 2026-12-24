import { siGithub } from 'simple-icons';

import { LanguageSelect } from '@/components/LanguageSelect';
import { ThemeToggle } from '@/components/ThemeToggle';
import { IconLink } from '@/components/ui/icon-controls';
import { HUB_URL, REPO_URL } from '@/lib/constants';
import { type Language, t } from '@/lib/i18n';

const GitHubIcon = () => (
  <svg
    aria-hidden="true"
    className="h-5 w-5"
    fill="currentColor"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d={siGithub.path} />
  </svg>
);

type HeaderProps = {
  language: Language;
  onLanguageChange: (language: Language) => void;
};

export const Header = ({ language, onLanguageChange }: HeaderProps) => (
  <header className="border-b bg-card print:hidden">
    <div className="container mx-auto flex min-h-16 items-center gap-3 py-2">
      <a
        className="shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        href={HUB_URL}
      >
        <img
          alt={t.header.home}
          className="block h-10 w-10 object-contain sm:h-11 sm:w-11"
          height={36}
          src="/logo.png"
          width={36}
        />
      </a>
      <h1 className="min-w-0 flex-1 text-[15px] leading-tight font-bold tracking-tight wrap-break-word sm:text-lg">
        {t.metadata.title}
      </h1>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <IconLink
          className="max-[359px]:hidden"
          href={REPO_URL}
          rel="noopener noreferrer"
          target="_blank"
          title={t.header.github}
        >
          <GitHubIcon />
        </IconLink>
        <LanguageSelect
          label={t.header.language}
          language={language}
          setLanguage={onLanguageChange}
        />
        <ThemeToggle />
      </div>
    </div>
  </header>
);
