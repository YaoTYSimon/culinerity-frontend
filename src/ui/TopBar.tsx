import type { ReactNode } from 'react';
import { DraftNote, LanguageSwitcher } from '../i18n/LanguageSwitcher';

/**
 * The top of every screen: the wordmark, the language switcher (always there, so a person who cannot read
 * the page can still change it) and whatever the screen adds (the Menu). The draft line sits under it.
 * The row is `relative` so the switcher's and the Menu's panels drop over the page from its bottom edge.
 */
export function TopBar({ children, langOpen, onLangOpenChange }: { children?: ReactNode; langOpen?: boolean; onLangOpenChange?: (open: boolean) => void }) {
  return (
    <header className="relative">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 py-2">
        <p className="text-base font-extrabold tracking-tight">Culinerity</p>
        <div className="ms-auto flex flex-wrap items-center justify-end gap-2">
          <LanguageSwitcher open={langOpen} onOpenChange={onLangOpenChange} />
          {children}
        </div>
      </div>
      <DraftNote />
    </header>
  );
}
