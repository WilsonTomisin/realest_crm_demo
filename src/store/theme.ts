import { useCallback, useEffect, useState } from 'react';

export type ThemeChoice = 'light' | 'dark' | 'system';

const KEY = 'realest-crm-demo:theme';

function read(): ThemeChoice {
  const stored = localStorage.getItem(KEY);
  return stored === 'light' || stored === 'dark' ? stored : 'system';
}

function apply(choice: ThemeChoice) {
  const root = document.documentElement;
  if (choice === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', choice);
}

/**
 * Theme is stamped on <html data-theme>. "system" removes the attribute and lets
 * the prefers-color-scheme media query in styles.css decide.
 */
export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>(() => {
    try {
      return read();
    } catch {
      return 'system';
    }
  });

  useEffect(() => {
    apply(choice);
    try {
      if (choice === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, choice);
    } catch {
      // Non-fatal: the theme still applies for this session.
    }
  }, [choice]);

  const toggle = useCallback(() => {
    setChoice((current) => {
      const isDark =
        current === 'dark' ||
        (current === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      return isDark ? 'light' : 'dark';
    });
  }, []);

  const resolved: 'light' | 'dark' =
    choice === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : choice;

  return { choice, setChoice, toggle, resolved };
}
