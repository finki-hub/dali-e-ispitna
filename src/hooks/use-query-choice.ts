import { useEffect, useState } from 'react';

// Leave an absent parameter unset so the calendar can change modes at midnight.
export const useQueryChoice = <T extends string>(
  key: string,
  choices: readonly T[],
) => {
  const [search, setSearch] = useState(() => location.search);
  useEffect(() => {
    const sync = () => {
      setSearch(location.search);
    };
    addEventListener('popstate', sync);
    return () => {
      removeEventListener('popstate', sync);
    };
  }, []);

  const value = new URLSearchParams(search).get(key);
  const selected = choices.find((choice) => choice === value);
  const choose = (choice: T) => {
    if (choice === selected) return;
    const url = new URL(location.href);
    url.searchParams.set(key, choice);
    history.pushState(null, '', url);
    setSearch(url.search);
  };
  return [selected, choose] as const;
};
