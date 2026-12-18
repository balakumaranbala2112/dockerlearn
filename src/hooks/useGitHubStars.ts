import { useEffect, useState } from 'react';
import { SITE_CONFIG, isGitHubConfigured } from '@/config/site';

const STAR_CACHE_KEY = 'dockerlearn-github-stars-v1';
const STAR_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export function formatStarCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k`;
  }
  return String(count);
}

export interface GitHubStarsState {
  starCount: number | null;
  loading: boolean;
  error: boolean;
}

/**
 * Fetches live repository star count from GitHub's public REST API with a 1-hour
 * localStorage cache and graceful degradation when offline or rate-limited.
 */
export function useGitHubStars(): GitHubStarsState {
  const configured = isGitHubConfigured();
  const [starCount, setStarCount] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    if (!configured) {
      setStarCount(null);
      setLoading(false);
      return;
    }

    const cacheKey = `${STAR_CACHE_KEY}:${SITE_CONFIG.githubOwner}/${SITE_CONFIG.githubRepo}`;
    try {
      const raw = window.localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { count: number; ts: number };
        if (typeof parsed.count === 'number' && Date.now() - parsed.ts < STAR_CACHE_TTL_MS) {
          setStarCount(parsed.count);
          setLoading(false);
          return;
        }
      }
    } catch {
      // Ignore storage access errors
    }

    const controller = new AbortController();
    setLoading(true);
    setError(false);

    fetch(
      `https://api.github.com/repos/${encodeURIComponent(SITE_CONFIG.githubOwner)}/${encodeURIComponent(SITE_CONFIG.githubRepo)}`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/vnd.github+json' },
      }
    )
      .then((res) => {
        if (!res.ok) {
          throw new Error(`GitHub API ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data && typeof data.stargazers_count === 'number') {
          setStarCount(data.stargazers_count);
          try {
            window.localStorage.setItem(
              cacheKey,
              JSON.stringify({ count: data.stargazers_count, ts: Date.now() })
            );
          } catch {
            // Ignore storage write errors
          }
        } else {
          setError(true);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(true);
        setLoading(false);
      });

    return () => controller.abort();
  }, [configured]);

  return { starCount, loading, error };
}
