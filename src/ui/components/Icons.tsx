import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

/** TaskPilot AI 原创几何导引标识 */
export function CompassMark(props: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" {...props}>
      <rect
        x="1.5"
        y="1.5"
        width="25"
        height="25"
        rx="7"
        fill="#151925"
        stroke="rgba(154,163,230,0.42)"
        strokeWidth="1.25"
      />
      <circle
        cx="14"
        cy="14"
        r="7.5"
        stroke="rgba(154,163,230,0.28)"
        strokeWidth="1.15"
        strokeDasharray="2.5 2.5"
      />
      <path
        d="M14 6.5L17.4 14L14 21.5L10.6 14L14 6.5Z"
        fill="rgba(127,137,207,0.22)"
        stroke="#9AA3E6"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14" r="1.8" fill="#EEF1F7" />
    </svg>
  )
}

export function SlidersIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13" strokeLinecap="round" />
      <circle cx="7.5" cy="5.5" r="1.8" fill="#11141C" />
      <circle cx="13" cy="10" r="1.8" fill="#11141C" />
      <circle cx="9" cy="14.5" r="1.8" fill="#11141C" />
    </svg>
  )
}

export function ClipboardListIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <rect x="4" y="3.5" width="12" height="14" rx="2.2" />
      <path d="M7.5 3.5V2.8a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v.7" />
      <path d="M7 8.5h6M7 11.5h6M7 14.5h3.5" strokeLinecap="round" />
    </svg>
  )
}

export function FlaskIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <path d="M8 3h4M8.7 3v4.3l-4 7a1.5 1.5 0 0 0 1.3 2.2h8a1.5 1.5 0 0 0 1.3-2.2l-4-7V3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.4 12.2h7.2" strokeLinecap="round" />
    </svg>
  )
}

export function CopyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <rect x="7" y="7" width="9.5" height="9.5" rx="1.8" />
      <path d="M13 7V5.3A1.8 1.8 0 0 0 11.2 3.5H5.3A1.8 1.8 0 0 0 3.5 5.3v5.9A1.8 1.8 0 0 0 5.3 13H7" />
    </svg>
  )
}

export function CheckIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" {...props}>
      <path d="M4.5 10.5l3.6 3.5L15.5 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function AlertIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <path d="M10 3.2L17.4 16H2.6L10 3.2Z" strokeLinejoin="round" />
      <path d="M10 8v3.6M10 14h.01" strokeLinecap="round" />
    </svg>
  )
}

export function ShieldCheckIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <path d="M10 2.8l6 2.4v4.6c0 3.8-2.6 6.4-6 7.4-3.4-1-6-3.6-6-7.4V5.2l6-2.4Z" strokeLinejoin="round" />
      <path d="M7.3 10.2l1.9 1.9 3.6-3.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function LayersIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <path d="M10 3.5L17 7l-7 3.5L3 7l7-3.5Z" strokeLinejoin="round" />
      <path d="M3 10.5l7 3.5 7-3.5M3 14l7 3.5 7-3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function PlusIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" {...props}>
      <path d="M10 4.5v11M4.5 10h11" strokeLinecap="round" />
    </svg>
  )
}

export function TrashIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.55" aria-hidden="true" {...props}>
      <path d="M4.5 6h11M7.5 6V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V6M6.2 6l.7 9.6a1.4 1.4 0 0 0 1.4 1.4h3.4a1.4 1.4 0 0 0 1.4-1.4L13.8 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" {...props}>
      <path d="M5.5 7.75L10 12.25l4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function CodeBracketIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <path d="M7 6L3.2 10 7 14M13 6l3.8 4-3.8 4M11.2 4.5l-2.4 11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" aria-hidden="true" {...props}>
      <path d="M4.5 10h11M11 5.5L15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function DatabaseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.55" aria-hidden="true" {...props}>
      <ellipse cx="10" cy="5" rx="6" ry="2.2" />
      <path d="M4 5v10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2V5" />
      <path d="M4 10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2" />
    </svg>
  )
}

export function DownloadIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <path d="M10 3.5v9M6.8 9.6L10 12.8l3.2-3.2M4 15.8h12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function UploadIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <path d="M10 12.8v-9M6.8 6.8L10 3.6l3.2 3.2M4 15.8h12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function RotateIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <path d="M4.5 8.5A5.8 5.8 0 1 1 6 14.3M4.5 4.8v3.7h3.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
