'use client';

import dynamic from 'next/dynamic';

const Sidebar = dynamic(() => import('./Sidebar'), {
  ssr: false,
  loading: () => <div className="w-64 shrink-0 border-r border-slate-200 bg-white" />,
});

export function SidebarWrapper() {
  return <Sidebar />;
}
