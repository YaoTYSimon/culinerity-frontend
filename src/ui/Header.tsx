import { useState } from 'react';
import { Menu } from './Menu';
import { TopBar } from './TopBar';
import type { NavTarget, View } from './views';

interface Props {
  view: View;
  onNavigate: (to: NavTarget) => void;
  /** Guests choose "Create a profile" in the panel's profile block. */
  onCreateProfile?: () => void;
  /** Which drop-down panel is open. Only one at a time, so the language panel never covers the Menu (or the reverse). Optional: Header keeps its own otherwise. */
  panel?: Panel;
  onPanelChange?: (panel: Panel) => void;
}

export type Panel = 'menu' | 'lang' | null;

/**
 * Wordmark on the left (the start in a right-to-left language); the language switcher and the one Menu
 * button (avatar plus "Menu") beside it. The Menu panel (which also holds the Colours choice) drops down over the page.
 */
export function Header({ view, onNavigate, onCreateProfile = () => {}, panel: controlled, onPanelChange }: Props) {
  const [own, setOwn] = useState<Panel>(null);
  const panel = controlled === undefined ? own : controlled;
  const change = (next: Panel) => {
    setOwn(next);
    onPanelChange?.(next);
  };
  return (
    <TopBar langOpen={panel === 'lang'} onLangOpenChange={(o) => change(o ? 'lang' : panel === 'lang' ? null : panel)}>
      <Menu current={view} onNavigate={onNavigate} onCreateProfile={onCreateProfile} open={panel === 'menu'} onOpenChange={(o) => change(o ? 'menu' : panel === 'menu' ? null : panel)} />
    </TopBar>
  );
}
