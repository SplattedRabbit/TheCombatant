import { useState } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SafeNumberInput } from '../components/shared/SafeNumberInput';

function Harness({ initial = 5, min = 1, max = 10, fallback }: { initial?: number; min?: number; max?: number; fallback?: number }) {
  const [val, setVal] = useState(initial);
  return (
    <div>
      <SafeNumberInput
        aria-label="HP Roll"
        value={val}
        min={min}
        max={max}
        fallback={fallback}
        onValueChange={setVal}
      />
      <span data-testid="committed">{val}</span>
    </div>
  );
}

describe('SafeNumberInput', () => {
  it('allows clearing 5 to empty without snapping to 1, then typing 6 directly', () => {
    render(<Harness initial={5} min={1} max={10} />);
    const input = screen.getByLabelText('HP Roll') as HTMLInputElement;

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '' } });
    expect(input.value).toBe('');

    fireEvent.change(input, { target: { value: '6' } });
    expect(input.value).toBe('6');
    expect(screen.getByTestId('committed').textContent).toBe('6');

    fireEvent.blur(input);
    expect(input.value).toBe('6');
    expect(screen.getByTestId('committed').textContent).toBe('6');
  });

  it('clamps out-of-range values and empty blur to fallback/bounds', () => {
    render(<Harness initial={5} min={1} max={8} fallback={5} />);
    const input = screen.getByLabelText('HP Roll') as HTMLInputElement;

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(input.value).toBe('5');

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '99' } });
    fireEvent.blur(input);
    expect(input.value).toBe('8');

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '0' } });
    fireEvent.blur(input);
    expect(input.value).toBe('1');
  });
});
