export function BrandLogo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Deep navy rounded-square container */}
      <rect width="32" height="32" rx="9" fill="#111827" />

      {/* Minimal geometric retail tag / diamond frame */}
      <path
        d="M8.5 10.5C8.5 9.39543 9.39543 8.5 10.5 8.5H16.2C16.7304 8.5 17.2391 8.71071 17.6142 9.08579L23.4142 14.8858C24.1953 15.6668 24.1953 16.9332 23.4142 17.7142L17.7142 23.4142C16.9332 24.1953 15.6668 24.1953 14.8858 23.4142L9.08579 17.6142C8.71071 17.2391 8.5 16.7304 8.5 16.2V10.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />

      {/* Tag eyelet */}
      <circle cx="12.25" cy="12.25" r="1.25" fill="#B9D8FF" />

      {/* Blue-green ascending analytics vector */}
      <path
        d="M12.5 19.5L15.5 16.5L17.5 18.2L20.5 14.2"
        stroke="#20B486"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
