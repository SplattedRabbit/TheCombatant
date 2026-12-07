import { describe, it, expect } from 'vitest';
import { sanitizeHtml } from '../utils/sanitize';

describe('sanitizeHtml (DOMPurify)', () => {
  it('preserves plain-text newlines as <br />', () => {
    expect(sanitizeHtml('Line 1\nLine 2')).toBe('Line 1<br />Line 2');
  });

  it('allows safe formatting tags and strips dangerous scripts/handlers', () => {
    const dirty = '<p><strong>Hello</strong> <img src=x onerror=alert(1)><script>alert(2)</script><a href="javascript:alert(3)">click</a></p>';
    const clean = sanitizeHtml(dirty);
    expect(clean).toContain('<strong>Hello</strong>');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('javascript:');
    expect(clean).not.toContain('<img');
  });
});
