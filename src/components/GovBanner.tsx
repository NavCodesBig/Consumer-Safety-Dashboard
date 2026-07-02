import { useState } from 'react';

// Small inline US flag, drawn locally so no external asset is needed.
function FlagIcon() {
  return (
    <svg width="16" height="11" viewBox="0 0 16 11" aria-hidden="true" className="shrink-0">
      <rect width="16" height="11" fill="#ffffff" />
      {[0, 2, 4, 6, 8, 10].map((y) => (
        <rect key={y} y={y} width="16" height="1" fill="#d83933" />
      ))}
      <rect width="7" height="6" fill="#162e51" />
    </svg>
  );
}

/**
 * USWDS-style "official website" banner with the expandable
 * "Here's how you know" section.
 */
export function GovBanner() {
  const [open, setOpen] = useState(false);

  return (
    <section aria-label="Official website banner" className="bg-canvas border-b border-line">
      <div className="max-w-5xl mx-auto px-6 py-1.5 flex flex-wrap items-center gap-2 text-xs text-ink">
        <FlagIcon />
        <span>An official website of the United States government</span>
        <button
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="text-primary underline underline-offset-2 hover:text-primary-dark"
        >
          Here's how you know
        </button>
      </div>

      {open && (
        <div className="max-w-5xl mx-auto px-6 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-ink">
          <div className="flex gap-2">
            <span aria-hidden="true" className="text-lg leading-none">🏛️</span>
            <p>
              <strong className="font-bold">Official websites use .gov</strong>
              <br />
              A <strong>.gov</strong> website belongs to an official government
              organization in the United States.
            </p>
          </div>
          <div className="flex gap-2">
            <span aria-hidden="true" className="text-lg leading-none">🔒</span>
            <p>
              <strong className="font-bold">Secure .gov websites use HTTPS</strong>
              <br />A lock or <strong>https://</strong> means you've safely connected to
              the .gov website. Share sensitive information only on official, secure
              websites.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
