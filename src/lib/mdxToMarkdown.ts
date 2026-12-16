/** Converts raw MDX lesson source into clean, readable Markdown by stripping imports/exports and formatting custom JSX components. */
export function convertMdxToCleanMarkdown(rawMdx: string, lessonTitle?: string): string {
  let text = rawMdx.replace(/\r\n/g, '\n');

  // Remove ESM import statements and exported sections array
  text = text.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
  text = text.replace(/export\s+const\s+sections\s*=\s*\[[\s\S]*?\];\s*/g, '');

  // Convert self-closing and wrapped <GlossaryTerm>
  text = text.replace(
    /<GlossaryTerm[^>]*term=["']([^"']+)["'][^>]*\/>/g,
    (_, term) => term.replace(/-/g, ' ')
  );
  text = text.replace(/<GlossaryTerm[^>]*>([\s\S]*?)<\/GlossaryTerm>/g, '$1');

  // Convert <LessonDiagram ... /> and <InteractiveDiagram ... />
  text = text.replace(
    /<(?:LessonDiagram|InteractiveDiagram)[^>]*diagramId=["']([^"']+)["'][^>]*\/>/g,
    (_, id) => `\n> Diagram: \`${id}\` (interactive visual on DockerLearn)\n`
  );

  // Convert <CodeBlock ... /> with template literal or quoted code prop
  text = text.replace(
    /<CodeBlock[\s\S]*?\/>/g,
    (block) => {
      const langMatch = /language=["']([^"']+)["']/.exec(block);
      const fileMatch = /filename=["']([^"']+)["']/.exec(block);
      const tmplMatch = /code=\{`([\s\S]*?)`\}/.exec(block);
      const quoteMatch = /code=["']([\s\S]*?)["']/.exec(block);
      const code = (tmplMatch?.[1] ?? quoteMatch?.[1] ?? '').trim();
      if (!code) return '';
      const lang = langMatch?.[1] ?? 'text';
      const header = fileMatch ? `**${fileMatch[1]}**\n\n` : '';
      return `\n${header}\`\`\`${lang}\n${code}\n\`\`\`\n`;
    }
  );

  // Convert <TerminalBlock ... />
  text = text.replace(
    /<TerminalBlock[\s\S]*?\/>/g,
    (block) => {
      const cmdMatch = /command=(?:\{`([\s\S]*?)`\}|["']([^"']+)["'])/.exec(block);
      const outMatch = /output=(?:\{`([\s\S]*?)`\}|["']([^"']+)["'])/.exec(block);
      const cmd = (cmdMatch?.[1] ?? cmdMatch?.[2] ?? '').trim();
      const out = (outMatch?.[1] ?? outMatch?.[2] ?? '').trim();
      if (!cmd) return '';
      const body = out ? `$ ${cmd}\n\n${out}` : `$ ${cmd}`;
      return `\n\`\`\`bash\n${body}\n\`\`\`\n`;
    }
  );

  // Convert <StackExamples ... /> blocks into readable Node / Python / Go sections
  text = text.replace(
    /<StackExamples[\s\S]*?\/>/g,
    (block) => {
      const parts: string[] = [];
      for (const stackName of ['node', 'python', 'go'] as const) {
        const stackMatch = new RegExp(
          `${stackName}=\\{\\{([\\s\\S]*?)\\}\\}(?=\\s*(?:node|python|go|title|\\/>))`
        ).exec(block);
        if (!stackMatch) continue;
        const inner = stackMatch[1];
        const lang = /language:\s*['"]([^'"]+)['"]/.exec(inner)?.[1] ?? 'text';
        const file = /filename:\s*['"]([^'"]+)['"]/.exec(inner)?.[1] ?? stackName;
        const codeMatch = /code:\s*(?:`([\s\S]*?)`|['"]([\s\S]*?)['"])/.exec(inner);
        const code = (codeMatch?.[1] ?? codeMatch?.[2] ?? '').replace(/\\n/g, '\n').trim();
        if (code) {
          const label = stackName === 'node' ? 'Node.js' : stackName === 'python' ? 'Python' : 'Go';
          parts.push(`#### ${label} (\`${file}\`)\n\n\`\`\`${lang}\n${code}\n\`\`\``);
        }
      }
      return parts.length > 0 ? `\n${parts.join('\n\n')}\n` : '';
    }
  );

  // Convert <StoryHook>, <AnalogyCard>, <ConceptExplanation>, <InfoCallout>, <WarningCallout>, <GoDeeper>, <TryItBlock>
  text = text.replace(
    /<(StoryHook|AnalogyCard|ConceptExplanation|InfoCallout|WarningCallout|GoDeeper|TryItBlock)([^>]*)>([\s\S]*?)<\/\1>/g,
    (_, tag, attrs, body) => {
      const title = /title=["']([^"']+)["']/.exec(attrs)?.[1] ?? tag;
      const cleanBody = body.trim();
      if (tag === 'WarningCallout' || tag === 'InfoCallout' || tag === 'StoryHook') {
        const quoted = cleanBody
          .split('\n')
          .map((line: string) => `> ${line}`)
          .join('\n');
        return `\n> **${title}**\n>\n${quoted}\n`;
      }
      return `\n### ${title}\n\n${cleanBody}\n`;
    }
  );

  // Convert <RecapCard items={[...]} /> and <KeyTakeaways items={[...]} />
  text = text.replace(
    /<(?:RecapCard|KeyTakeaways)[\s\S]*?items=\{(\[[\s\S]*?\])\}[\s\S]*?\/>/g,
    (_, arrLiteral) => {
      const items = arrLiteral
        .split('\n')
        .map((line: string) => line.trim())
        .filter((line: string) => /^['"`]/.test(line))
        .map((line: string) => `- ${line.replace(/^['"`]|['"`],?$/g, '')}`);
      return items.length > 0 ? `\n### Key Takeaways\n\n${items.join('\n')}\n` : '';
    }
  );

  // Strip KnowledgeCheck and interactive-only self-closing embeds
  text = text.replace(/<KnowledgeCheck[\s\S]*?\/>/g, '');
  text = text.replace(/<DockerfileBuilder(?:Embed)?[\s\S]*?\/>/g, '');
  text = text.replace(/<PlaygroundCallout[\s\S]*?\/>/g, '');
  text = text.replace(/<ComparisonTable[\s\S]*?\/>/g, '\n*(Comparison table omitted in plain text export)*\n');

  // Convert common inline HTML tags to Markdown
  text = text
    .replace(/<code>([\s\S]*?)<\/code>/g, '`$1`')
    .replace(/<strong>([\s\S]*?)<\/strong>/g, '**$1**')
    .replace(/<em>([\s\S]*?)<\/em>/g, '*$1*')
    .replace(/\{\s*' '\s*\}/g, ' ')
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&rsquo;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<\/?(?:div|span|section|p)[^>]*>/g, '');

  const cleaned = text.replace(/\n{3,}/g, '\n\n').trim();
  return lessonTitle ? `# ${lessonTitle}\n\n${cleaned}\n` : `${cleaned}\n`;
}
