import { EDITOR_IN_CHIEF } from "@/lib/siteConfig";

export function isVerifiedAuthor(name) {
  if (!name) return false;
  return String(name).trim().toLowerCase() === EDITOR_IN_CHIEF.name.toLowerCase();
}

export function VerifiedBadge({ size = 16, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Terverifikasi Resmi"
      className={`inline-block shrink-0 align-middle ${className}`}
    >
      <title>Pimpinan Redaksi Terverifikasi Resmi</title>
      <path
        d="M21.3 12C21.3 10.7 20.55 9.55 19.45 9C19.75 7.8 19.4 6.5 18.45 5.55C17.5 4.6 16.2 4.25 15 4.55C14.45 3.45 13.3 2.7 12 2.7C10.7 2.7 9.55 3.45 9 4.55C7.8 4.25 6.5 4.6 5.55 5.55C4.6 6.5 4.25 7.8 4.55 9C3.45 9.55 2.7 10.7 2.7 12C2.7 13.3 3.45 14.45 4.55 15C4.25 16.2 4.6 17.5 5.55 18.45C6.5 19.4 7.8 19.75 9 19.45C9.55 20.55 10.7 21.3 12 21.3C13.3 21.3 14.45 20.55 15 19.45C16.2 19.75 17.5 19.4 18.45 18.45C19.4 17.5 19.75 16.2 19.45 15C20.55 14.45 21.3 13.3 21.3 12Z"
        fill="#1D9BF0"
      />
      <path
        d="M8.9 12.25L10.9 14.25L15.2 9.75"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function VerifiedName({ name, size = 15, className = "" }) {
  if (!name) return null;
  const verified = isVerifiedAuthor(name);

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span>{name}</span>
      {verified && <VerifiedBadge size={size} />}
    </span>
  );
}
