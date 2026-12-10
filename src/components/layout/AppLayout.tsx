import type { ReactNode } from 'react'

export interface AppLayoutProps {
  header: ReactNode
  footer: ReactNode
  children: ReactNode
}

export function AppLayout({ header, footer, children }: AppLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 text-slate-100">
      {header}
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-2 py-6 sm:px-6">
        {children}
      </main>
      <footer className="px-2 pb-4 sm:px-6 sm:pb-6">{footer}</footer>
    </div>
  )
}
