import { Menu } from './Menu';
import { TopBar } from './TopBar';
import type { NavTarget, View } from './views';

interface Props {
  view: View;
  onNavigate: (to: NavTarget) => void;
  /** Guests choose "Create a profile" in the panel's profile block. */
  onCreateProfile?: () => void;
}

/**
 * Wordmark on the left (the start in a right-to-left language); the language switcher and the one Menu
 * button (avatar plus "Menu") beside it. The Menu panel (which also holds the Colours choice) drops down over the page.
 */
export function Header({ view, onNavigate, onCreateProfile = () => {} }: Props) {
  return (
    <TopBar>
      <Menu current={view} onNavigate={onNavigate} onCreateProfile={onCreateProfile} />
    </TopBar>
  );
}
