export interface NavLinkItem {
  label: string;
  to: string;
  matchPrefix?: string;
}

export const PRIMARY_NAV_LINKS: NavLinkItem[] = [
  { label: 'Docs', to: '/docs', matchPrefix: '/docs' },
  { label: 'Architecture', to: '/architecture', matchPrefix: '/architecture' },
  { label: 'Tools', to: '/tools', matchPrefix: '/tools' },
  { label: 'Commands', to: '/commands', matchPrefix: '/commands' },
  { label: 'Projects', to: '/projects', matchPrefix: '/projects' },
  { label: 'Progress', to: '/progress', matchPrefix: '/progress' },
];
