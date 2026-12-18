import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Search } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { GLOSSARY, type GlossaryEntry } from '@/data/glossary';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildPageResourceJsonLd } from '@/lib/seoSchemas';

const CATEGORIES: ('All' | GlossaryEntry['category'])[] = [
  'All',
  'Fundamentals',
  'Images',
  'Containers',
  'Networking',
  'Storage',
  'Security',
  'Production',
];

function renderInlineCode(text: string) {
  if (!text.includes('`')) return text;
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) =>
    part.startsWith('`') && part.endsWith('`') && part.length >= 2 ? (
      <code
        key={idx}
        className="mx-0.5 rounded border border-border/70 bg-surface px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function GlossaryPage() {
  useDocumentTitle(
    'Docker Glossary | DockerLearn',
    'Plain-English definitions for Docker concepts including containers, images, OverlayFS layers, namespaces, cgroups, volumes, and bridge networking.',
    {
      canonicalPath: '/glossary',
      jsonLd: buildPageResourceJsonLd({
        name: 'Docker Glossary',
        description:
          'Plain-English definitions for Docker concepts, storage drivers, Linux namespaces, networking modes, and Compose workflows.',
        path: '/glossary',
        resourceType: 'Glossary',
      }),
    },
  );
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | GlossaryEntry['category']>('All');

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(GLOSSARY)
      .filter((entry) => {
        const matchCat = category === 'All' || entry.category === category;
        const matchQuery =
          !q ||
          entry.label.toLowerCase().includes(q) ||
          entry.term.toLowerCase().includes(q) ||
          entry.short.toLowerCase().includes(q);
        return matchCat && matchQuery;
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [query, category]);

  return (
    <PageContainer>
      <div className="mb-6 space-y-2 pb-6">
        <Link
          to="/tools"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Interactive Tools
        </Link>
        <div>
          <Badge variant="brand" className="font-mono">
            Plain-English Dictionary
          </Badge>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Docker &amp; Container Glossary
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          {Object.keys(GLOSSARY).length} core terms explained without jargon. Every hoverable term
          inside lessons links right to these definitions.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                category === cat
                  ? 'border-brand bg-brand-subtle text-brand'
                  : 'border-border bg-surface text-muted-foreground hover:text-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter terms..."
            className="pl-8 text-xs"
          />
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          No glossary terms match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => (
            <Card key={entry.term}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-1.5 text-base">
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-brand" />
                    <span>{entry.label}</span>
                  </CardTitle>
                  <Badge variant="outline" className="text-xs shrink-0">
                    {entry.category}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-prose">
                  {renderInlineCode(entry.short)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
