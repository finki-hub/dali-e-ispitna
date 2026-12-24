import {
  BookOpenIcon,
  CalendarDaysIcon,
  CreditCardIcon,
  GraduationCapIcon,
  MessagesSquareIcon,
  TerminalIcon,
  VideoIcon,
} from 'lucide-react';
import { useMemo } from 'react';

import { HubFooter } from '@/components/HubFooter';
import { DISCORD_URL, GITHUB_URL, HUB_URL } from '@/lib/constants';
import { currentLanguage, t, translations } from '@/lib/i18n';

const platforms = [
  { href: 'https://courses.finki-hub.com', icon: BookOpenIcon, id: 'courses' },
  {
    href: 'https://theses.finki-hub.com',
    icon: GraduationCapIcon,
    id: 'theses',
  },
  {
    href: 'https://recordings.finki-hub.com',
    icon: VideoIcon,
    id: 'recordings',
  },
  {
    href: 'https://timetables.finki-hub.com',
    icon: CalendarDaysIcon,
    id: 'timetables',
  },
  {
    href: 'https://payments.finki-hub.com',
    icon: CreditCardIcon,
    id: 'payments',
  },
  { href: 'https://shell.finki-hub.com', icon: TerminalIcon, id: 'shell' },
  { href: 'https://chat.finki-hub.com', icon: MessagesSquareIcon, id: 'chat' },
] as const;

export const Footer = () => {
  const language = currentLanguage();
  const links = useMemo(() => {
    const collator = new Intl.Collator(language);
    const labels = translations[language].footer.platforms;

    return platforms
      .map(({ href, icon, id }) => ({ href, icon, label: labels[id] }))
      .sort((a, b) => collator.compare(a.label, b.label));
  }, [language]);

  return (
    <HubFooter
      disclaimer={t.footer.disclaimer}
      discordUrl={DISCORD_URL}
      githubUrl={GITHUB_URL}
      homeLabel={t.header.home}
      homeUrl={HUB_URL}
      platforms={{ label: t.footer.otherPlatforms, links }}
    />
  );
};
