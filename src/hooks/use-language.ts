import { useEffect, useSyncExternalStore } from 'react';

import {
  currentLanguage,
  type Language,
  setLanguage,
  subscribeLanguage,
  t,
} from '@/lib/i18n';

// The current language. Calling it from App re-renders the whole tree when
// the language changes.
export const useLanguage = (): [Language, (language: Language) => void] => {
  const language = useSyncExternalStore(subscribeLanguage, currentLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.metadata.title;
    const tags = [
      ['meta[name="author"]', t.header.home],
      ['meta[name="description"]', t.description],
      ['meta[property="og:site_name"]', t.header.home],
      ['meta[property="og:title"]', t.metadata.title],
      ['meta[property="og:description"]', t.description],
      ['meta[property="og:locale"]', t.locale],
      ['meta[name="twitter:title"]', t.metadata.title],
      ['meta[name="twitter:description"]', t.description],
    ] as const;
    for (const [selector, content] of tags) {
      document.head.querySelector(selector)?.setAttribute('content', content);
    }
  }, [language]);
  return [language, setLanguage];
};
