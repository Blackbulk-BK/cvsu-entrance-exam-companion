import React from "react";
import type { CategorySlug } from "@/lib/curriculum/data";

/**
 * Playful vector mascot ("Coach Pip") for CvSU Entrance Exam Companion.
 */
export function CoachMascotVector({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 96"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="48" cy="52" r="38" fill="#DCFCE7" stroke="#16A34A" strokeWidth="3" />
      {/* Body */}
      <ellipse cx="48" cy="58" rx="24" ry="26" fill="#15803D" />
      <ellipse cx="48" cy="64" rx="15" ry="17" fill="#FEF3C7" />
      {/* Graduation Cap */}
      <polygon points="48,10 20,22 48,34 76,22" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="35" y="26" width="26" height="8" rx="3" fill="#1D4ED8" />
      <line x1="72" y1="23" x2="72" y2="38" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
      <circle cx="72" cy="40" r="3.5" fill="#F59E0B" />
      {/* Expressive Eyes */}
      <circle cx="38" cy="48" r="8.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
      <circle cx="58" cy="48" r="8.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
      <circle cx="39.5" cy="48" r="4" fill="#1E293B" />
      <circle cx="59.5" cy="48" r="4" fill="#1E293B" />
      <circle cx="41" cy="46.5" r="1.5" fill="#FFFFFF" />
      <circle cx="61" cy="46.5" r="1.5" fill="#FFFFFF" />
      {/* Beak */}
      <polygon points="48,51 43,58 53,58" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Cheeks */}
      <circle cx="30" cy="55" r="3" fill="#FB7185" opacity="0.65" />
      <circle cx="66" cy="55" r="3" fill="#FB7185" opacity="0.65" />
      {/* Sparkle */}
      <path d="M16 26L18 21L20 26L25 28L20 30L18 35L16 30L11 28L16 26Z" fill="#F59E0B" />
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
