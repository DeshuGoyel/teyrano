import React from 'react';

/**
 * The Teyrano mark, exactly as it appears on the public site
 * (`index.html`): a deep-green rounded square carrying two white strokes —
 * a roof line and a doorway. Shared by the login screen and the console so
 * the brand never drifts between the two entries.
 */
export const TeyranoMark: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    className={className}
    aria-hidden="true"
    role="presentation"
  >
    <rect width="32" height="32" rx="9" fill="#0E7A55" />
    <path
      d="M7.5 12.8 Q16 7.2 24.5 12.8"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M13 25.5v-8.2a3 3 0 0 1 6 0v8.2"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);
