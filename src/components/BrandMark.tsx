interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-6 h-6' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="14"
        cy="14"
        r="11.5"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <ellipse
        cx="14"
        cy="14"
        rx="5.5"
        ry="11.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M2.5 14H25.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="14" cy="14" r="2.25" fill="currentColor" />
    </svg>
  );
}
