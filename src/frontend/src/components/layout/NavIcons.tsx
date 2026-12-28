import type { AppRoutePath } from '@/app/routes';

interface IconProps {
  className?: string;
}

export function BrandMark({ className = 'h-8 w-8' }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={[
        'ft-btn-primary relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl text-white ring-1 ring-[#C7A66B]/70',
        className,
      ].join(' ')}
    >
      <span className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-champagne-hairline opacity-95" />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-[18px] w-[18px]"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 17V7h7" />
        <path d="M5 12h5.5" />
        <path d="M13.5 7H19" stroke="#EADAB9" />
        <path d="M16.25 7v10" stroke="#EADAB9" />
      </svg>
    </span>
  );
}

export function NavRouteIcon({
  path,
  className = 'h-[18px] w-[18px]',
}: IconProps & { path: AppRoutePath }) {
  const common = {
    'aria-hidden': true as const,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: ['shrink-0', className].join(' '),
  };

  switch (path) {
    case '/':
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.75" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.75" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.75" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.75" />
        </svg>
      );
    case '/programs':
      return (
        <svg {...common}>
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <path d="M9 12h6" />
          <path d="M9 16h4" />
        </svg>
      );
    case '/exercises':
      return (
        <svg {...common}>
          <path d="M6.5 7.5v9" />
          <path d="M17.5 7.5v9" />
          <path d="M3.5 9.5v5" />
          <path d="M20.5 9.5v5" />
          <path d="M6.5 12h11" />
        </svg>
      );
    case '/calendar':
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
          <path d="M8 3.5V6.5" />
          <path d="M16 3.5V6.5" />
          <path d="M3.5 10h17" />
          <path d="M8.5 14.5h2" />
          <path d="M13.5 14.5h2" />
        </svg>
      );
    case '/history':
      return (
        <svg {...common}>
          <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
          <path d="M3.5 4.5v3.75h3.75" />
          <path d="M12 7.5V12l3 1.75" />
        </svg>
      );
    case '/stats':
      return (
        <svg {...common}>
          <path d="M4 19.5h16" />
          <rect x="5.5" y="12.5" width="3" height="7" rx="0.75" />
          <rect x="10.5" y="8.5" width="3" height="11" rx="0.75" />
          <rect x="15.5" y="5" width="3" height="14.5" rx="0.75" />
        </svg>
      );
    case '/profile':
      return (
        <svg {...common}>
          <circle cx="12" cy="8.25" r="3.5" />
          <path d="M5 19.5a7 7 0 0 1 14 0" />
        </svg>
      );
    case '/programs/new':
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
          <path d="M12 8.25v7.5" />
          <path d="M8.25 12h7.5" />
        </svg>
      );
    case '/activities/new':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m8.75 12.25 2.25 2.25 4.5-4.75" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
  }
}

export function LogoutIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={['shrink-0', className].join(' ')}
    >
      <path d="M10 17l5-5-5-5" />
      <path d="M15 12H4" />
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
    </svg>
  );
}

export function MenuIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className={['shrink-0', className].join(' ')}
    >
      <path d="M4.5 7h15" />
      <path d="M4.5 12h15" />
      <path d="M4.5 17h15" />
    </svg>
  );
}

export function CloseIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className={['shrink-0', className].join(' ')}
    >
      <path d="M6 6l12 12" />
      <path d="M18 6l-12 12" />
    </svg>
  );
}

export function ChevronRightIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={['shrink-0', className].join(' ')}
    >
      <path d="m9.5 6.5 5.5 5.5-5.5 5.5" />
    </svg>
  );
}
