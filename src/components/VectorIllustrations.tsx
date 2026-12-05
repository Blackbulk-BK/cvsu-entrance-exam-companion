import React from "react";
import type { CategorySlug } from "@/lib/curriculum/data";

/**
 * Animated Flying Bird Coach vector mascot.
 */
export function CoachMascotVector({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 110 100"
      className={`${className} animate-bird-fly`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Left flapping wing */}
      <g className="bird-wing-left">
        <path
          d="M32 54C16 42 8 48 12 58C16 66 26 66 34 62Z"
          fill="#22C55E"
          stroke="#15803D"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </g>
      {/* Right flapping wing */}
      <g className="bird-wing-right">
        <path
          d="M78 54C94 42 102 48 98 58C94 66 84 66 76 62Z"
          fill="#22C55E"
          stroke="#15803D"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </g>

      {/* Body */}
      <ellipse cx="55" cy="58" rx="23" ry="25" fill="#16A34A" stroke="#15803D" strokeWidth="2.2" />
      <ellipse cx="55" cy="64" rx="14" ry="16" fill="#FEF3C7" />

      {/* Graduation Cap */}
      <polygon
        points="55,10 27,22 55,34 83,22"
        fill="#2563EB"
        stroke="#1E3A8A"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect x="42" y="26" width="26" height="8" rx="3" fill="#1D4ED8" />
      <line x1="79" y1="23" x2="79" y2="37" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="79" cy="39" r="3.2" fill="#F59E0B" />

      {/* Eyes */}
      <circle cx="45" cy="48" r="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
      <circle cx="65" cy="48" r="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
      <circle cx="46.5" cy="48" r="3.8" fill="#0F172A" />
      <circle cx="66.5" cy="48" r="3.8" fill="#0F172A" />
      <circle cx="48" cy="46.5" r="1.4" fill="#FFFFFF" />
      <circle cx="68" cy="46.5" r="1.4" fill="#FFFFFF" />

      {/* Beak */}
      <polygon
        points="55,51 50,58 60,58"
        fill="#F59E0B"
        stroke="#B45309"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="37" cy="55" r="3" fill="#FB7185" opacity="0.65" />
      <circle cx="73" cy="55" r="3" fill="#FB7185" opacity="0.65" />
    </svg>
  );
}

/**
 * Hairo — White & Black Tuxedo Cat AI Tutor vector mascot.
 */
export function HairoCatVector({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 96"
      className={`${className} animate-cat-bob`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="48" cy="50" r="40" fill="#F1F5F9" stroke="#334155" strokeWidth="2.5" />
      {/* Cat Ears */}
      <polygon points="24,38 20,12 40,26" fill="#0F172A" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="26,33 24,19 36,27" fill="#FDA4AF" />
      <polygon points="72,38 76,12 56,26" fill="#0F172A" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="70,33 72,19 60,27" fill="#FDA4AF" />

      {/* White Face Base */}
      <ellipse cx="48" cy="55" rx="27" ry="24" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" />
      {/* Black Tuxedo Cap / Mask */}
      <path
        d="M23 47C25 32 37 29 48 31C59 29 71 32 73 47C66 41 56 39 48 45C40 39 30 41 23 47Z"
        fill="#0F172A"
      />
      {/* Eyes */}
      <circle cx="37" cy="52" r="5" fill="#0F172A" />
      <circle cx="59" cy="52" r="5" fill="#0F172A" />
      <circle cx="38.5" cy="50.5" r="1.8" fill="#FFFFFF" />
      <circle cx="60.5" cy="50.5" r="1.8" fill="#FFFFFF" />
      {/* Nose & Smile */}
      <polygon points="48,57 44.5,61 51.5,61" fill="#FB7185" />
      <path d="M43 64C45 66 47 65 48 63C49 65 51 66 53 64" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
      {/* Whiskers */}
      <path d="M18 55L29 57M17 61L29 61M78 55L67 57M79 61L67 61" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
      {/* Blue Collar Tag */}
      <rect x="36" y="76" width="24" height="6" rx="3" fill="#2563EB" />
      <circle cx="48" cy="82" r="3.5" fill="#F59E0B" />
    </svg>
  );
}

/**
 * Playful colorful vector badge icon per curriculum domain.
 */
export function DomainVectorBadge({
  slug,
  className = "h-9 w-9",
}: {
  slug: CategorySlug;
  className?: string;
}) {
  if (slug === "numerical") {
    return (
      <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />
        <path d="M13 14H19M16 11V17" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M22 14H28" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M13 24L19 30M19 24L13 30" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M22 25H28M22 29H28" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (slug === "verbal") {
    return (
      <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
        <path d="M10 13C10 11.3 11.3 10 13 10H27C28.7 10 30 11.3 30 13V23C30 24.7 28.7 26 27 26H18L12 31V26H13C11.3 26 10 24.7 10 23V13Z" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2" strokeLinejoin="round" />
        <path d="M15 16H25M15 20H21" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (slug === "abstract") {
    return (
      <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2" />
        <circle cx="15" cy="15" r="5" fill="#A78BFA" stroke="#5B21B6" strokeWidth="2" />
        <polygon points="27,10 32,20 22,20" fill="#FBBF24" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
        <rect x="13" y="23" width="14" height="8" rx="2" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="2" />
      </svg>
    );
  }
  if (slug === "spatial") {
    return (
      <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#CCFBF1" stroke="#0D9488" strokeWidth="2" />
        <polygon points="20,9 30,14.5 20,20 10,14.5" fill="#5EEAD4" stroke="#0F766E" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="10,14.5 20,20 20,31 10,25.5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="30,14.5 20,20 20,31 30,25.5" fill="#99F6E4" stroke="#0F766E" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (slug === "mechanical") {
    return (
      <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#FFEDD5" stroke="#EA580C" strokeWidth="2" />
        <circle cx="17" cy="21" r="7" fill="#FDBA74" stroke="#C2410C" strokeWidth="2.2" strokeDasharray="3 2" />
        <circle cx="17" cy="21" r="2.5" fill="#FFFFFF" stroke="#C2410C" strokeWidth="1.5" />
        <circle cx="27" cy="14" r="4.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" strokeDasharray="2 2" />
      </svg>
    );
  }
  if (slug === "clerical") {
    return (
      <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
        <path d="M12 14H28M12 20H24M12 26H20" stroke="#92400E" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M24 25L27 28L32 22" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="10" fill="#FCE7F3" stroke="#DB2777" strokeWidth="2" />
      <path d="M16 10H24M18 10V17L12 28C11.4 29 12.2 30 13.4 30H26.6C27.8 30 28.6 29 28 28L22 17V10" fill="#FBCFE8" stroke="#BE185D" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="18" cy="24" r="1.5" fill="#BE185D" />
      <circle cx="22" cy="26" r="1.5" fill="#2563EB" />
    </svg>
  );
}
