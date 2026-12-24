import { LANGUAGE_STORAGE_KEY } from './constants';
import { hubFooter } from './locales/hub-footer';
import { readStorage, writeStorage } from './safe-storage';

const questionParts = (before: string, word: string, after = '?') => ({
  after,
  before,
  question: before + word + after,
  word,
});

const mk = {
  app: { skipToContent: 'Прескокни до содржината' },
  calendar: 'Академски календар',
  days: 'за {days} дена',
  // For 21, 31, 101 and so on, but not 11 or 111.
  daysEndingInOne: 'за {days} ден',
  description:
    'Провери дали е во тек испитна сесија или колоквиумска недела и кога почнува или завршува според академскиот календар на ФИНКИ за прв циклус студии.',
  exams: {
    ask: 'А испитна?',
    ends: 'Испитната сесија завршува {time}.',
    ...questionParts('Дали е ', 'испитна'),
    starts: 'Следната испитна сесија започнува {time}.',
  },
  footer: hubFooter.mk,
  header: {
    github: 'ФИНКИ Хаб на GitHub',
    home: 'ФИНКИ Хаб',
    language: 'Јазик',
    themeToDark: 'Префрли на темна тема',
    themeToLight: 'Префрли на светла тема',
  },
  loading: 'Се проверува календарот…',
  locale: 'mk_MK',
  midterms: {
    ask: 'А колоквиумска?',
    ends: 'Колоквиумската недела завршува {time}.',
    ...questionParts('Дали е ', 'колоквиумска'),
    starts: 'Следната колоквиумска недела започнува {time}.',
  },
  months:
    'јануари февруари март април мај јуни јули август септември октомври ноември декември',
  no: 'НЕ',
  retry: 'Обиди се повторно',
  source: 'Академски календар на ФИНКИ за прв циклус студии',
  today: 'денес',
  tomorrow: 'утре',
  unavailable: 'Нема достапни податоци за денес.',
  unpublished: 'Следните датуми сѐ уште не се објавени.',
  yes: 'ДА',
};

const en = {
  app: { skipToContent: 'Skip to content' },
  calendar: 'Academic calendar',
  days: 'in {days} days',
  daysEndingInOne: 'in {days} days',
  description:
    'Check whether exam season or midterm week is underway and when it starts or ends, based on the FCSE undergraduate academic calendar.',
  exams: {
    ask: 'What about exams?',
    ends: 'The exam session ends {time}.',
    ...questionParts('Is it ', 'exam season'),
    starts: 'The next exam session starts {time}.',
  },
  footer: hubFooter.en,
  header: {
    github: 'FINKI Hub on GitHub',
    home: 'FINKI Hub',
    language: 'Language',
    themeToDark: 'Switch to dark theme',
    themeToLight: 'Switch to light theme',
  },
  loading: 'Checking the calendar…',
  locale: 'en_GB',
  midterms: {
    ask: 'What about midterms?',
    ends: 'Midterm week ends {time}.',
    ...questionParts('Is it ', 'midterm week'),
    starts: 'The next midterm week starts {time}.',
  },
  months:
    'January February March April May June July August September October November December',
  no: 'NO',
  retry: 'Try again',
  source: 'FINKI undergraduate academic calendar',
  today: 'today',
  tomorrow: 'tomorrow',
  unavailable: 'No calendar data available for today.',
  unpublished: 'The next dates have not been published yet.',
  yes: 'YES',
};

const sq = {
  app: { skipToContent: 'Kalo te përmbajtja' },
  calendar: 'Kalendari akademik',
  days: 'pas {days} ditësh',
  daysEndingInOne: 'pas {days} ditësh',
  description:
    'Kontrollo nëse po zhvillohet afati i provimeve apo java e kolokuiumeve dhe kur fillon ose mbaron sipas kalendarit akademik të ciklit të parë në FINKI.',
  exams: {
    ask: 'Po provimet?',
    ends: 'Afati i provimeve përfundon {time}.',
    ...questionParts('A është ', 'afati i provimeve'),
    starts: 'Afati i ardhshëm i provimeve fillon {time}.',
  },
  footer: hubFooter.sq,
  header: {
    github: 'FINKI Hub në GitHub',
    home: 'FINKI Hub',
    language: 'Gjuha',
    themeToDark: 'Kalo në temën e errët',
    themeToLight: 'Kalo në temën e çelët',
  },
  loading: 'Po kontrollohet kalendari…',
  locale: 'sq_AL',
  midterms: {
    ask: 'Po kolokuiumet?',
    ends: 'Java e kolokuiumeve përfundon {time}.',
    ...questionParts('A është ', 'java e kolokuiumeve'),
    starts: 'Java e ardhshme e kolokuiumeve fillon {time}.',
  },
  months:
    'janar shkurt mars prill maj qershor korrik gusht shtator tetor nëntor dhjetor',
  no: 'JO',
  retry: 'Provo përsëri',
  source: 'Kalendari akademik i FINKI-t për ciklin e parë të studimeve',
  today: 'sot',
  tomorrow: 'nesër',
  unavailable: 'Nuk ka të dhëna për sot.',
  unpublished: 'Datat e ardhshme ende nuk janë publikuar.',
  yes: 'PO',
};

const tr = {
  app: { skipToContent: 'İçeriğe geç' },
  calendar: 'Akademik takvim',
  days: '{days} gün sonra',
  daysEndingInOne: '{days} gün sonra',
  description:
    'FINKI lisans akademik takvimine göre sınav döneminin veya vize haftasının devam edip etmediğini, ne zaman başlayıp biteceğini öğren.',
  exams: {
    ask: 'Peki ya finaller?',
    ends: 'Sınav dönemi {time} bitiyor.',
    ...questionParts('', 'Sınav dönemi', ' mi?'),
    starts: 'Bir sonraki sınav dönemi {time} başlıyor.',
  },
  footer: hubFooter.tr,
  header: {
    github: "GitHub'da FINKI Hub",
    home: 'FINKI Hub',
    language: 'Dil',
    themeToDark: 'Koyu temaya geç',
    themeToLight: 'Açık temaya geç',
  },
  loading: 'Takvim kontrol ediliyor…',
  locale: 'tr_TR',
  midterms: {
    ask: 'Peki ya vizeler?',
    ends: 'Vize haftası {time} bitiyor.',
    ...questionParts('', 'Vize haftası', ' mı?'),
    starts: 'Bir sonraki vize haftası {time} başlıyor.',
  },
  months:
    'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık',
  no: 'HAYIR',
  retry: 'Tekrar dene',
  source: 'FINKI lisans akademik takvimi',
  today: 'bugün',
  tomorrow: 'yarın',
  unavailable: 'Bugün için takvim bilgisi yok.',
  unpublished: 'Sonraki tarihler henüz yayımlanmadı.',
  yes: 'EVET',
};

type Localized<T> = T extends string
  ? string
  : { readonly [Key in keyof T]: Localized<T[Key]> };
const withTitle = (copy: Localized<typeof mk>) => ({
  ...copy,
  metadata: { title: `${copy.header.home} / ${copy.exams.question}` },
});

export const translations = {
  en: withTitle(en),
  mk: withTitle(mk),
  sq: withTitle(sq),
  tr: withTitle(tr),
};
export type Language = keyof typeof translations;
export const languageNames = {
  en: 'English',
  mk: 'Македонски',
  sq: 'Shqip',
  tr: 'Türkçe',
} as const satisfies Record<Language, string>;

export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && Object.hasOwn(translations, value);

export const storedLanguage = (): Language => {
  const stored =
    typeof document === 'undefined' ? null : readStorage(LANGUAGE_STORAGE_KEY);

  return isLanguage(stored) ? stored : 'mk';
};

const state = { language: storedLanguage() };
const listeners = new Set<() => void>();

// The active dictionary. Code reads t.section.key when it renders, so
// switching the language swaps the sections in place and re-renders.
export const t = { ...translations[state.language] };

export const currentLanguage = (): Language => state.language;

export const setLanguage = (language: Language): void => {
  if (language === state.language) return;

  state.language = language;
  writeStorage(LANGUAGE_STORAGE_KEY, language);
  Object.assign(t, translations[language]);

  for (const listener of listeners) listener();
};

export const subscribeLanguage = (listener: () => void): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const countdown = (days: number) => {
  if (days === 0) return t.today;
  if (days === 1) return t.tomorrow;
  const endsInOne = days % 10 === 1 && days % 100 !== 11;
  const copy = endsInOne ? t.daysEndingInOne : t.days;
  return copy.replace('{days}', () => String(days));
};
