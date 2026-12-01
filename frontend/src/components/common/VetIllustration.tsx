/**
 * Clearly ILLUSTRATIVE male veterinarian artwork. It is a drawing, not a photograph, and does not depict
 * the real Dr. Umair Khan. Replace it by uploading a real photo in Admin → Settings.
 */
export function VetIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 380" role="img" aria-label="Illustration of a friendly male veterinarian holding a small dog" className={className}>
      <rect width="320" height="380" rx="28" fill="#dce7d9" />
      <circle cx="262" cy="64" r="44" fill="#f5f0e6" /><circle cx="46" cy="330" r="60" fill="#c7d8c2" />
      <path d="M60 380c0-70 44-112 100-112s100 42 100 112z" fill="#ffffff" />
      <path d="M130 268l30 56 30-56" fill="#274a3a" opacity=".12" />
      <path d="M120 272l40 70 40-70" fill="none" stroke="#274a3a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M160 272v40" stroke="#274a3a" strokeWidth="4" /><path d="M136 262c-10 40 4 60 24 60s34-20 24-60" fill="#cfe0cb" opacity=".0" />
      <rect x="148" y="232" width="24" height="40" rx="10" fill="#d9a77d" />
      <ellipse cx="160" cy="190" rx="52" ry="58" fill="#e0b28a" />
      <path d="M108 182c-4-44 24-66 56-66s58 20 52 62c-8-22-20-32-52-32s-46 12-56 36z" fill="#2c2a28" />
      <path d="M124 214c4 36 20 46 36 46s32-10 36-46c-12 18-24 24-36 24s-24-6-36-24z" fill="#2c2a28" opacity=".9" />
      <circle cx="140" cy="190" r="5" fill="#2c2a28" /><circle cx="180" cy="190" r="5" fill="#2c2a28" />
      <path d="M148 224c8 6 16 6 24 0" stroke="#fbf9f4" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M120 172c8-6 16-8 24-6M176 166c8-2 16 0 24 6" stroke="#2c2a28" strokeWidth="5" fill="none" strokeLinecap="round" />
      <g transform="translate(196 292)">
        <ellipse cx="34" cy="26" rx="44" ry="32" fill="#e7c9a0" />
        <circle cx="40" cy="-2" r="26" fill="#e7c9a0" />
        <path d="M18 -14c-14 -6 -22 8 -16 24 4 8 12 4 14-4z" fill="#b98a5a" /><path d="M62 -14c14 -6 22 8 16 24 -4 8 -12 4 -14-4z" fill="#b98a5a" />
        <circle cx="32" cy="-4" r="3.5" fill="#2c2a28" /><circle cx="50" cy="-4" r="3.5" fill="#2c2a28" /><ellipse cx="41" cy="6" rx="5" ry="3.5" fill="#2c2a28" />
      </g>
      <path d="M96 300c10 14 40 24 70 26" stroke="#ffffff" strokeWidth="26" strokeLinecap="round" fill="none" />
      <path d="M96 300c10 14 40 24 70 26" stroke="#e8e4d9" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M96 258c-8 24 6 50 30 54" stroke="#274a3a" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="94" cy="254" r="7" fill="#274a3a" />
    </svg>
  );
}
