export function BrandMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#161F3E" />
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7.25" stroke="#7C3AED" strokeOpacity="0.45" strokeWidth="1.5" />
      <ellipse cx="16" cy="10.5" rx="7.5" ry="3" stroke="#C4B5FD" strokeWidth="1.75" />
      <path d="M8.5 10.5V16C8.5 17.6569 11.8579 19 16 19C20.1421 19 23.5 17.6569 23.5 16V10.5" stroke="#A78BFA" strokeWidth="1.75" />
      <path d="M8.5 16V21.5C8.5 23.1569 11.8579 24.5 16 24.5C20.1421 24.5 23.5 23.1569 23.5 21.5V16" stroke="#7C3AED" strokeWidth="1.75" />
    </svg>
  );
}
