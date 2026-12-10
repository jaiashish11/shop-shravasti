export default function BrandMark({ size = 44 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="Shop Shravasti emblem"
      className="brand-mark"
    >
      <circle cx="24" cy="24" r="23" fill="#6b1522" />
      <circle cx="24" cy="24" r="20.4" fill="none" stroke="#d8b26a" strokeWidth="1.1" />
      <circle cx="24" cy="16.5" r="5.6" fill="#e8b04b" />
      <path d="M22.3 21.5h3.4l-1.7-5z" fill="#fbf3e2" />
      <path
        d="M16.6 34.5c0-7.2 3-11 7.4-11s7.4 3.8 7.4 11z"
        fill="#fbf3e2"
      />
      <path d="M14 34.5h20" stroke="#f4d79b" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M15.5 37.5h17" stroke="#e8b04b" strokeWidth="1.1" strokeLinecap="round" />
      <path
        d="M11.5 41c2.4-1.7 4.5-1.8 7-.3 2-1.4 4-1.4 5.5-.4 1.5-1 3.5-1 5.5.4 2.5-1.5 4.6-1.4 7 .3"
        stroke="#d8b26a"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}
