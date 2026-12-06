import { useState, type CSSProperties } from 'react';

/* ---------- Tapered app icon ---------- */
/* Four white wedges tapering toward an ember square.
   "Small cut" variant (≤32px) thickens wedges and enlarges the core
   so the shape doesn't break up at toolbar scale. */

function TaperedGlyph({
  size,
  smallCut,
  wedgeFill = '#FFFFFF',
  emberFill = '#2F4FCC',
}: {
  size: number;
  smallCut: boolean;
  wedgeFill?: string;
  emberFill?: string;
}) {
  if (smallCut) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        aria-hidden="true"
        style={{ display: 'block' }}
      >
        <path
          d="M64.42 70.93 L73.33 84.65 A8 8 0 0 0 84.65 73.33 L70.93 64.42 A4.6 4.6 0 0 0 64.42 70.93Z"
          fill={wedgeFill}
        />
        <path
          d="M29.07 64.42 L15.35 73.33 A8 8 0 0 0 26.67 84.65 L35.58 70.93 A4.6 4.6 0 0 0 29.07 64.42Z"
          fill={wedgeFill}
        />
        <path
          d="M35.58 29.07 L26.67 15.35 A8 8 0 0 0 15.35 26.67 L29.07 35.58 A4.6 4.6 0 0 0 35.58 29.07Z"
          fill={wedgeFill}
        />
        <path
          d="M70.93 35.58 L84.65 26.67 A8 8 0 0 0 73.33 15.35 L64.42 29.07 A4.6 4.6 0 0 0 70.93 35.58Z"
          fill={wedgeFill}
        />
        <rect
          x="38.5"
          y="38.5"
          width="23"
          height="23"
          rx="5"
          fill={emberFill}
        />
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path
        d="M64.71 69.23 L74.75 84.65 A7 7 0 0 0 84.65 74.75 L69.23 64.71 A3.2 3.2 0 0 0 64.71 69.23Z"
        fill={wedgeFill}
      />
      <path
        d="M30.77 64.71 L15.35 74.75 A7 7 0 0 0 25.25 84.65 L35.29 69.23 A3.2 3.2 0 0 0 30.77 64.71Z"
        fill={wedgeFill}
      />
      <path
        d="M35.29 30.77 L25.25 15.35 A7 7 0 0 0 15.35 25.25 L30.77 35.29 A3.2 3.2 0 0 0 35.29 30.77Z"
        fill={wedgeFill}
      />
      <path
        d="M69.23 35.29 L84.65 25.25 A7 7 0 0 0 74.75 15.35 L64.71 30.77 A3.2 3.2 0 0 0 69.23 35.29Z"
        fill={wedgeFill}
      />
      <rect x="40" y="40" width="20" height="20" rx="5" fill={emberFill} />
    </svg>
  );
}

export function Logo({
  size = 22,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const smallCut = size <= 32;
  const containerRadius = Math.max(4, Math.round(size * 0.22));
  const glyphSize = Math.round(size * 0.62);
  const style: CSSProperties = {
    width: size,
    height: size,
    borderRadius: containerRadius,
    background: '#0A0A0A',
  };
  return (
    <span
      style={style}
      className={`inline-flex items-center justify-center shrink-0 border border-logo-edge ${className}`}
      aria-hidden="true"
    >
      <TaperedGlyph size={glyphSize} smallCut={smallCut} />
    </span>
  );
}

export function Brand({
  size = 22,
  showText = true,
}: {
  size?: number;
  showText?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <Logo size={size} />
      {showText && (
        <span className="text-[14px] font-medium tracking-tight">
          Only Blocker
        </span>
      )}
    </div>
  );
}

/* ---------- Letter avatar (fallback when no favicon) ---------- */
export function LetterAvatar({
  domain,
  size = 18,
  className = '',
}: {
  domain: string;
  size?: number;
  className?: string;
}) {
  const style: CSSProperties = { width: size, height: size };
  const letter = domain.charAt(0).toLowerCase();
  return (
    <span
      style={style}
      className={`inline-flex items-center justify-center rounded-xs bg-raised text-fg-3 font-mono text-[10px] shrink-0 ${className}`}
      aria-hidden="true"
    >
      {letter}
    </span>
  );
}

/* ---------- Favicon with layered fallbacks ---------- */
// Tries sources in order: live tab icon → Chrome's local favicon cache →
// letter avatar. Each failed source triggers onError, advancing to the next.
//
// The blocklist never leaves the device: inside the extension, icons come from
// Chrome's `_favicon` endpoint (needs the "favicon" permission), which reads
// the local cache with no network request. Outside the extension (the craft
// stage, where there is no cache) it falls back to Google's s2 service so
// captures show real icons; the extension never takes that branch.
type ChromeRuntime = { runtime?: { id?: string; getURL: (path: string) => string } };

function faviconUrl(domain: string, size: number): string {
  const chromeApi = (globalThis as { chrome?: ChromeRuntime }).chrome;
  if (chromeApi?.runtime?.id) {
    const url = new URL(chromeApi.runtime.getURL('/_favicon/'));
    url.searchParams.set('pageUrl', `https://${domain}`);
    url.searchParams.set('size', String(size));
    return url.toString();
  }
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=${size}`;
}

export function SiteFavicon({
  domain,
  size = 18,
  tabIconUrl,
  className = '',
}: {
  domain: string;
  size?: number;
  tabIconUrl?: string;
  className?: string;
}) {
  const sources: string[] = [];
  if (tabIconUrl) sources.push(tabIconUrl);
  sources.push(faviconUrl(domain, size * 2));

  const [idx, setIdx] = useState(0);
  if (idx >= sources.length) {
    return <LetterAvatar domain={domain} size={size} className={className} />;
  }

  return (
    <img
      key={idx}
      src={sources[idx]}
      alt=""
      width={size}
      height={size}
      onError={() => setIdx((i) => i + 1)}
      className={`rounded-xs shrink-0 object-contain ${className}`}
      aria-hidden="true"
    />
  );
}

/* ---------- Icons ---------- */
export function PauseIcon({ size = 11 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M9 5v14" />
      <path d="M15 5v14" />
    </svg>
  );
}

export function LockIcon({ size = 11 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export function ClockIcon({ size = 12 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}

export function CloseIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export function PuzzleIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z" />
    </svg>
  );
}

export function PinIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M12 17v5" />
      <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
    </svg>
  );
}

export function ArrowUpRightIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M7 7h10v10" />
      <path d="M7 17 17 7" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 12 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function CoffeeIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M10 2v2" />
      <path d="M14 2v2" />
      <path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
    </svg>
  );
}
