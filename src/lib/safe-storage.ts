// Storage can be unavailable (private mode, blocked cookies); every access is
// wrapped so the app keeps working for the current visit.
export const readStorage = (key: string): null | string => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const writeStorage = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

export const removeStorage = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to do: the value was never readable either.
  }
};
