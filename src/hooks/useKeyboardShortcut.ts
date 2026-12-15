import { useEffect } from 'react';

export function useKeyboardShortcut(
  key: string,
  callback: () => void,
  options: { metaOrCtrl?: boolean } = { metaOrCtrl: true }
) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const matchesKey = event.key.toLowerCase() === key.toLowerCase();
      const matchesModifier = options.metaOrCtrl
        ? event.metaKey || event.ctrlKey
        : true;

      if (matchesKey && matchesModifier) {
        event.preventDefault();
        callback();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [key, callback, options.metaOrCtrl]);
}
