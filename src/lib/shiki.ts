import type { HighlighterCore } from 'shiki/core';

let highlighterPromise: Promise<HighlighterCore> | null = null;

const LANGUAGE_ALIASES: Record<string, string> = {
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  yml: 'yaml',
  docker: 'dockerfile',
  js: 'javascript',
  ts: 'typescript',
  env: 'ini',
  plaintext: 'text',
  txt: 'text',
};

const SUPPORTED_LANGS = new Set([
  'dockerfile',
  'bash',
  'yaml',
  'json',
  'javascript',
  'typescript',
  'nginx',
  'ini',
]);

export function normalizeLanguage(lang?: string): string {
  if (!lang) return 'text';
  const lower = lang.toLowerCase().trim();
  const mapped = LANGUAGE_ALIASES[lower] ?? lower;
  return SUPPORTED_LANGS.has(mapped) ? mapped : 'text';
}

export function getShikiHighlighter(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = Promise.all([
      import('shiki/core'),
      import('shiki/engine/javascript'),
      import('@shikijs/themes/github-light'),
      import('@shikijs/themes/github-dark'),
      import('@shikijs/langs/dockerfile'),
      import('@shikijs/langs/bash'),
      import('@shikijs/langs/yaml'),
      import('@shikijs/langs/json'),
      import('@shikijs/langs/javascript'),
      import('@shikijs/langs/typescript'),
      import('@shikijs/langs/nginx'),
      import('@shikijs/langs/ini'),
    ]).then(
      ([
        { createHighlighterCore },
        { createJavaScriptRegexEngine },
        githubLight,
        githubDark,
        dockerfile,
        bash,
        yaml,
        json,
        javascript,
        typescript,
        nginx,
        ini,
      ]) =>
        createHighlighterCore({
          themes: [githubLight.default, githubDark.default],
          langs: [
            dockerfile.default,
            bash.default,
            yaml.default,
            json.default,
            javascript.default,
            typescript.default,
            nginx.default,
            ini.default,
          ],
          engine: createJavaScriptRegexEngine(),
        })
    );
  }
  return highlighterPromise;
}

export async function highlightCodeToHtml(
  code: string,
  lang: string | undefined,
  theme: 'light' | 'dark'
): Promise<string> {
  const normalized = normalizeLanguage(lang);
  if (normalized === 'text') {
    return '';
  }
  const highlighter = await getShikiHighlighter();
  return highlighter.codeToHtml(code, {
    lang: normalized,
    theme: theme === 'dark' ? 'github-dark' : 'github-light',
  });
}
