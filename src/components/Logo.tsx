interface LogoProps {
  className?: string;
}

export function Logo({ className = '' }: LogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="8" fill="#0D9488" />
        {/* Shopping bag handle */}
        <path
          d="M13.5 12.5V10.5C13.5 8.01472 15.5147 6 18 6C20.4853 6 22.5 8.01472 22.5 10.5V12.5"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Shopping bag body */}
        <path
          d="M8.75 13.5C8.75 12.6716 9.42157 12 10.25 12H25.75C26.5784 12 27.25 12.6716 27.25 13.5L28.4 26.75C28.5105 28.021 27.5086 29.125 26.2328 29.125H9.76721C8.49144 29.125 7.48948 28.021 7.6 26.75L8.75 13.5Z"
          fill="#FFFFFF"
        />
        {/* Location pin inside bag */}
        <path
          d="M18 15.25C15.7909 15.25 14 17.0409 14 19.25C14 21.95 17.1875 25.125 17.68 25.6016C17.8588 25.7745 18.1412 25.7745 18.32 25.6016C18.8125 25.125 22 21.95 22 19.25C22 17.0409 20.2091 15.25 18 15.25Z"
          fill="#0D9488"
        />
        <circle cx="18" cy="19.1" r="1.5" fill="#F59E0B" />
      </svg>
      <span className="text-[19px] font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0">
        Near by Store
      </span>
    </div>
  );
}
