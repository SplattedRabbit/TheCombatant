/**
 * @module    sanitize
 * @summary   DOMPurify-backed HTML sanitizer for safe modal/card rich text rendering.
 *            Prevents XSS attacks by stripping script execution vectors and untrusted tags/attributes.
 */

import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'b', 'strong', 'i', 'em', 'u', 'br', 'p', 'span', 'div', 'ul', 'ol', 'li', 'hr', 'small', 'code', 'pre'
];

const ALLOWED_ATTR = ['class', 'style', 'title'];

/**
 * Sanitizes an HTML string by removing dangerous tags, attributes, and JavaScript protocols.
 * If the input is plain text with newlines and no HTML tags, converts newlines to `<br />`.
 */
export function sanitizeHtml(dirtyHtml: string | null | undefined): string {
  if (!dirtyHtml) return '';

  const html = String(dirtyHtml);

  // 1. If it's plain text without '<' and contains newlines, preserve line breaks
  if (!html.includes('<') && html.includes('\n')) {
    return html.replace(/\n/g, '<br />');
  }

  // 2. Sanitize using DOMPurify with strict tag/attribute allowlist
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
  });
}
