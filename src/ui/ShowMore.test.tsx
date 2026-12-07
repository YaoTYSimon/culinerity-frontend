import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShowMore } from './ShowMore';

function Rows({ total }: { total: number }) {
  const [shown, setShown] = useState(2);
  return (
    <div>
      <ul>{Array.from({ length: Math.min(shown, total) }, (_, i) => <li key={i}><a href="#x">Row {i + 1}</a></li>)}</ul>
      {shown < total && <ShowMore onMore={() => setShown((n) => n + 2)}>Show more</ShowMore>}
    </div>
  );
}

describe('Show more keeps the keyboard in the list', () => {
  it('stays on the button while there is still more', async () => {
    render(<Rows total={10} />);
    const button = screen.getByRole('button', { name: 'Show more' });
    await userEvent.click(button);
    expect(button).toHaveFocus();
  });

  it('moves to the first new row when the button goes away', async () => {
    render(<Rows total={4} />);
    await userEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(screen.getByRole('link', { name: 'Row 3' })).toHaveFocus();
  });
});
