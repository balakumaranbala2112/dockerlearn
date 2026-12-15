/// <reference types="vite/client" />

declare module '*.mdx' {
  import type { ComponentType } from 'react';

  export interface MdxSectionMeta {
    id: string;
    label: string;
  }

  export const sections: MdxSectionMeta[] | undefined;
  export const objectives: string[] | undefined;

  const MDXContent: ComponentType<{
    components?: Record<string, ComponentType<Record<string, unknown>>>;
  }>;
  export default MDXContent;
}
