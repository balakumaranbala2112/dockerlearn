import { useEffect } from 'react';
import { getPublicSiteUrl, SITE_CONFIG } from '@/config/site';

const DEFAULT_DESCRIPTION =
  'A visual Docker learning and documentation platform covering containers, images, networking, storage, Compose, security, and production deployments.';

export interface SeoMetaOptions {
  canonicalPath?: string;
  ogType?: 'website' | 'article';
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function upsertMeta(selectorAttr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector(`meta[${selectorAttr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(selectorAttr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertLink(rel: string, href: string) {
  let tag = document.head.querySelector(`link[rel="${rel}"]`);
  if (!tag) {
    tag = document.createElement('link');
    tag.setAttribute('rel', rel);
    document.head.appendChild(tag);
  }
  tag.setAttribute('href', href);
}

export function useDocumentTitle(
  title: string,
  description?: string,
  options?: SeoMetaOptions,
) {
  const canonicalPath = options?.canonicalPath;
  const ogType = options?.ogType ?? 'website';
  const noIndex = options?.noIndex ?? false;
  const serializedJsonLd = options?.jsonLd ? JSON.stringify(options.jsonLd) : '';

  useEffect(() => {
    document.title = title;

    const desc = description?.trim() || DEFAULT_DESCRIPTION;
    const base = getPublicSiteUrl().replace(/\/+$/, '');
    const rawPath = canonicalPath ?? window.location.pathname ?? '/';
    const normalizedPath = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '');
    const canonicalUrl = `${base}${normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`}`;

    upsertMeta('name', 'description', desc);
    upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
    upsertLink('canonical', canonicalUrl);

    upsertMeta('property', 'og:site_name', SITE_CONFIG.name);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:image', `${base}/og-cover.svg`);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', desc);
    upsertMeta('property', 'og:url', canonicalUrl);

    upsertMeta('name', 'twitter:card', 'summary');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', desc);

    const jsonLdId = 'dockerlearn-jsonld';
    const existingScript = document.getElementById(jsonLdId);
    if (serializedJsonLd) {
      if (existingScript) {
        existingScript.textContent = serializedJsonLd;
      } else {
        const script = document.createElement('script');
        script.id = jsonLdId;
        script.type = 'application/ld+json';
        script.textContent = serializedJsonLd;
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, canonicalPath, ogType, noIndex, serializedJsonLd]);
}
