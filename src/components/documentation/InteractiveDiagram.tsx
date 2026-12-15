import * as React from 'react';
import { useState } from 'react';
import { RotateCcw, StepForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface InteractiveDiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  role: string;
  details?: string;
}

interface InteractiveDiagramProps {
  title: string;
  filename?: string;
  nodes: InteractiveDiagramNode[];
  footerNote?: string;
  renderCanvas?: (
    selectedId: string,
    onSelect: (id: string) => void
  ) => React.ReactNode;
}

export function InteractiveDiagram({
  title,
  filename,
  nodes,
  footerNote,
  renderCanvas,
}: InteractiveDiagramProps) {
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? '');
  const selectedIndex = Math.max(
    0,
    nodes.findIndex((n) => n.id === selectedId)
  );
  const selectedNode = nodes[selectedIndex] ?? nodes[0];

  const handleNextStep = () => {
    if (nodes.length === 0) return;
    const next = nodes[(selectedIndex + 1) % nodes.length];
    if (next) setSelectedId(next.id);
  };

  const handleReset = () => {
    if (nodes[0]) setSelectedId(nodes[0].id);
  };

  return (
    <div className="my-6 overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-brand" />
          <span className="text-xs font-semibold text-foreground">{title}</span>
          {filename && (
            <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
              · {filename}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={handleNextStep}>
            <StepForward className="h-3 w-3" />
            Step ({selectedIndex + 1}/{nodes.length})
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleReset}>
            <RotateCcw className="h-3 w-3" />
            Reset
          </Button>
        </div>
      </div>

      <div className="bg-diagram-grid p-4 sm:p-6">
        {renderCanvas ? (
          renderCanvas(selectedId, setSelectedId)
        ) : (
          <div className="flex flex-col items-center gap-2">
            {nodes.map((node, idx) => {
              const isSelected = node.id === selectedNode?.id;
              return (
                <div key={node.id} className="flex w-full max-w-md flex-col items-center">
                  <button
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md border px-3.5 py-2.5 text-left transition-colors cursor-pointer',
                      isSelected
                        ? 'border-brand bg-background ring-1 ring-brand/30'
                        : 'border-border bg-background/95 hover:border-foreground/25'
                    )}
                  >
                    <div>
                      <div className="text-xs font-semibold text-foreground">{node.label}</div>
                      {node.sublabel && (
                        <div className="font-mono text-[11px] text-muted-foreground">
                          {node.sublabel}
                        </div>
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      0{idx + 1}
                    </span>
                  </button>
                  {idx < nodes.length - 1 && (
                    <div className="h-4 w-px bg-border" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedNode && (
        <div className="border-t border-border bg-surface/80 px-4 py-3 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-brand">
              {selectedNode.label}
            </span>
            {selectedNode.sublabel && (
              <span className="font-mono text-[11px] text-muted-foreground">
                {selectedNode.sublabel}
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-foreground">{selectedNode.role}</p>
          {selectedNode.details && (
            <p className="text-xs leading-relaxed text-muted-foreground">{selectedNode.details}</p>
          )}
          {footerNote && (
            <p className="pt-1 text-[11px] text-muted-foreground">{footerNote}</p>
          )}
        </div>
      )}
    </div>
  );
}
