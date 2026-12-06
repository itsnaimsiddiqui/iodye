import React from 'react';

interface JsonLdProps {
  data: Record<string, unknown>;
}

/**
 * Renders clean Schema.org JSON-LD structured data into static HTML output.
 */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  );
}
