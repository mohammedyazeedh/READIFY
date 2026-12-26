export function BrandBookIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="28" height="28" rx="7" fill="#1C1C1E" />
      <path
        d="M7.5 8.75C7.5 8.05964 8.05964 7.5 8.75 7.5H12.75C13.4404 7.5 14 8.05964 14 8.75V20.25C14 19.6977 13.5523 19.25 13 19.25H8.75C8.05964 19.25 7.5 18.6904 7.5 18V8.75Z"
        stroke="#FAF9F6"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 8.75C20.5 8.05964 19.9404 7.5 19.25 7.5H15.25C14.5596 7.5 14 8.05964 14 8.75V20.25C14 19.6977 14.4477 19.25 15 19.25H19.25C19.9404 19.25 20.5 18.6904 20.5 18V8.75Z"
        stroke="#D6C7B2"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SearchIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle
        cx="9"
        cy="9"
        r="5.75"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M13.25 13.25L17 17"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ChevronDownIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M4.25 6.25L8 10L11.75 6.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function UserIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle
        cx="10"
        cy="6.75"
        r="3.25"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M4.25 16.5C4.25 13.7386 6.82436 11.75 10 11.75C13.1756 11.75 15.75 13.7386 15.75 16.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function LogOutIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M8 4.25H5.25C4.42157 4.25 3.75 4.92157 3.75 5.75V14.25C3.75 15.0784 4.42157 15.75 5.25 15.75H8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M12.75 6.75L16.25 10M16.25 10L12.75 13.25M16.25 10H7.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CloseIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M5.5 5.5L14.5 14.5M14.5 5.5L5.5 14.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}
