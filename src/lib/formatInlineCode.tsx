import * as React from 'react';

export function FormattedInlineText({ text }: { text: string }): React.ReactElement {
  if (!text.includes('`')) return <>{text}</>;
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) =>
        part.startsWith('`') && part.endsWith('`') && part.length >= 2 ? (
          <code
            key={idx}
            className="mx-0.5 rounded bg-surface px-1.5 py-0.5 font-mono text-[0.9em] text-foreground"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </>
  );
}
