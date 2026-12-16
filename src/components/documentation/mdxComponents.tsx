import * as React from 'react';
import {
  ArchitectureDiagram,
  CodeBlock,
  ComparisonTable,
  ComponentDetails,
  ConceptExplanation,
  DiagramLegend,
  InfoCallout,
  InteractiveDiagram,
  KeyTakeaways,
  KnowledgeCheck,
  LearningObjectives,
  StepByStep,
  TerminalBlock,
  WarningCallout,
  StoryHook,
  AnalogyCard,
  GoDeeper,
  TryItBlock,
  RecapCard,
  GlossaryTerm,
  PlaygroundCallout,
} from './index';
import { LessonDiagram } from '@/components/diagrams/LessonDiagram';
import { StackExamples } from '@/components/documentation/StackExamples';
import type { BuilderLanguage } from '@/lib/dockerfileBuilder/generator';

const LazyDockerfileBuilderWidget = React.lazy(() =>
  import('@/components/tools/DockerfileBuilderWidget').then((m) => ({
    default: m.DockerfileBuilderWidget,
  }))
);

function DockerfileBuilderEmbed(props: { defaultLanguage?: BuilderLanguage; compact?: boolean }) {
  return (
    <React.Suspense
      fallback={
        <div className="my-6 h-48 animate-pulse rounded-xl border border-border bg-surface/50" />
      }
    >
      <LazyDockerfileBuilderWidget {...props} />
    </React.Suspense>
  );
}

function slugifyHeading(children: React.ReactNode): string {
  const text = typeof children === 'string' ? children : '';
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface MdxPreProps extends React.HTMLAttributes<HTMLPreElement> {
  children?: React.ReactElement<{ className?: string; children?: string }>;
}

function MdxPre({ children, ...props }: MdxPreProps) {
  if (React.isValidElement(children)) {
    const className = children.props?.className ?? '';
    const langMatch = /language-([^\s]+)/.exec(className);
    const code = typeof children.props?.children === 'string' ? children.props.children : '';
    if (code) {
      return <CodeBlock code={code} language={langMatch?.[1] ?? 'text'} />;
    }
  }
  return (
    <pre
      className="my-6 overflow-x-auto rounded-lg border border-code-border bg-code-bg p-4 font-mono text-sm leading-relaxed"
      {...props}
    >
      {children}
    </pre>
  );
}

export const mdxComponents = {
  h2: ({ children, id, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      id={id ?? slugifyHeading(children)}
      className="mt-10 mb-3.5 scroll-mt-20 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl"
      {...props}
    >
      {children}
    </h2>
  ),
  h3: ({ children, id, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      id={id ?? slugifyHeading(children)}
      className="mt-7 mb-2.5 scroll-mt-20 font-display text-lg font-semibold tracking-tight text-foreground"
      {...props}
    >
      {children}
    </h3>
  ),
  p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="my-4 lesson-prose" {...props} />
  ),
  ul: (props: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className="my-4 list-disc space-y-2 pl-6 lesson-prose" {...props} />
  ),
  ol: (props: React.HTMLAttributes<HTMLOListElement>) => (
    <ol className="my-4 list-decimal space-y-2 pl-6 lesson-prose" {...props} />
  ),
  li: (props: React.HTMLAttributes<HTMLLIElement>) => (
    <li className="leading-[1.75]" {...props} />
  ),
  strong: (props: React.HTMLAttributes<HTMLElement>) => (
    <strong className="font-semibold text-foreground" {...props} />
  ),
  code: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => {
    if (className?.includes('language-')) {
      return <code className={className} {...props} />;
    }
    return (
      <code
        className="rounded border border-code-border bg-code-bg px-1.5 py-0.5 font-mono text-[0.875em] text-foreground"
        {...props}
      />
    );
  },
  pre: MdxPre,
  blockquote: (props: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className="my-6 border-l-3 border-brand bg-surface/60 py-2 pl-4 pr-3 lesson-prose italic"
      {...props}
    />
  ),
  a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a className="font-semibold text-brand underline-offset-4 hover:underline" {...props} />
  ),
  LearningObjectives,
  ConceptExplanation,
  ArchitectureDiagram,
  InteractiveDiagram,
  DiagramLegend,
  ComponentDetails,
  CodeBlock,
  TerminalBlock,
  InfoCallout,
  WarningCallout,
  ComparisonTable,
  StepByStep,
  KeyTakeaways,
  KnowledgeCheck,
  LessonDiagram,
  StoryHook,
  AnalogyCard,
  GoDeeper,
  TryItBlock,
  RecapCard,
  GlossaryTerm,
  PlaygroundCallout,
  DockerfileBuilder: DockerfileBuilderEmbed,
  StackExamples,
};
