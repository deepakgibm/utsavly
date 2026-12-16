import React from 'react';

/**
 * Renders a Schema.org JSON-LD script block safely escaped for HTML embedding.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Array<Record<string, unknown>> }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <script
      type="application/ld+json"
      // Safe: serialized JSON-LD with `<` escaped to `\u003c`
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
