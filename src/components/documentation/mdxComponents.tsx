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
} from './index';
import { LessonDiagram } from '@/components/diagrams/LessonDiagram';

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
      className="my-5 overflow-x-auto rounded-lg border border-code-border bg-code-bg p-4 font-mono text-xs leading-6"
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
      className="mt-9 mb-3 scroll-mt-20 text-lg font-semibold tracking-tight text-foreground"
      {...props}
    >
      {children}
    </h2>
  ),
  h3: ({ children, id, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      id={id ?? slugifyHeading(children)}
      className="mt-6 mb-2 scroll-mt-20 text-base font-semibold tracking-tight text-foreground"
      {...props}
    >
      {children}
    </h3>
  ),
  p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="my-3 text-sm leading-7 text-muted-foreground" {...props} />
  ),
  ul: (props: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className="my-3 list-disc space-y-1.5 pl-5 text-sm leading-7 text-muted-foreground" {...props} />
  ),
  ol: (props: React.HTMLAttributes<HTMLOListElement>) => (
    <ol className="my-3 list-decimal space-y-1.5 pl-5 text-sm leading-7 text-muted-foreground" {...props} />
  ),
  li: (props: React.HTMLAttributes<HTMLLIElement>) => (
    <li className="leading-relaxed" {...props} />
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
        className="rounded border border-code-border bg-code-bg px-1.5 py-0.5 font-mono text-[12px] text-foreground"
        {...props}
      />
    );
  },
  pre: MdxPre,
  blockquote: (props: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className="my-5 border-l-2 border-brand pl-4 text-sm italic text-muted-foreground"
      {...props}
    />
  ),
  a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a className="font-medium text-brand underline-offset-4 hover:underline" {...props} />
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
};
