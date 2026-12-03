/** Plano decorativo. No es cartografía: no usar como dato geográfico. */
export function PlanoCampus({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 800 400"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
    >
      <rect width="800" height="400" fill="#eaedff" />
      <g fill="#d3f5ef">
        <rect x="40" y="40" width="150" height="110" rx="18" />
        <rect x="520" y="230" width="170" height="120" rx="18" />
        <circle cx="400" cy="200" r="62" />
      </g>
      <g fill="none" stroke="#ffffff" strokeLinecap="round">
        <path d="M-20 190H338M462 200H820" strokeWidth="18" />
        <path d="M400 -20V138M400 262V420" strokeWidth="18" />
        <circle cx="400" cy="200" r="62" strokeWidth="14" />
        <path d="M220 -20V420M620 -20V420M-20 330H820M-20 20H820" strokeWidth="9" />
        <path d="M444 244 620 400M356 156 220 30" strokeWidth="7" />
      </g>
      <g fill="#b4c5ff" stroke="#8ea6f5" strokeWidth="1.5">
        <path d="M250 60h110v44h-56v46h-54z" />
        <rect x="440" y="50" width="70" height="90" rx="4" />
        <rect x="530" y="50" width="66" height="50" rx="4" />
        <path d="M646 60h120v40h-80v54h-40z" />
        <rect x="50" y="220" width="64" height="84" rx="4" />
        <rect x="130" y="220" width="64" height="40" rx="4" />
        <path d="M250 226h80v76h-38v-34h-42z" />
        <rect x="646" y="216" width="46" height="90" rx="4" />
        <rect x="708" y="216" width="60" height="46" rx="4" />
        <rect x="250" y="350" width="120" height="34" rx="4" />
      </g>
      <rect x="70" y="62" width="90" height="62" rx="4" fill="#4fdbc8" stroke="#fff" strokeWidth="3" />
      <path d="M115 62v62" stroke="#fff" strokeWidth="3" />
      <path
        d="M130 330H220V190H338"
        fill="none"
        stroke="#a3122b"
        strokeWidth="4"
        strokeDasharray="2 10"
        strokeLinecap="round"
      />
      <path d="M346 184c0-13 10-23 23-23s23 10 23 23c0 17-23 38-23 38s-23-21-23-38Z" fill="#a3122b" />
      <circle cx="369" cy="184" r="8" fill="#fff" />
    </svg>
  );
}
