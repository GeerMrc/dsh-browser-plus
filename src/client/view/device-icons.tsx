import type { ReactNode } from 'react'
/**
 * Viewport device icons (plan-012 re-selection, user-directed): the official
 * primitives library has no device-class glyphs, and the first attempt
 * (fullscreen/compact/compare-split) read as three unrelated symbols. These
 * three are the Lucide monitor / smartphone / tablet pair-designed family
 * (https://lucide.dev, ISC License) — one design system, one semantics per
 * mode: a desktop monitor for the untouched page, a phone for Mobile, a
 * tablet for Pad.
 *
 * Geometry contract with the DSH toolbar: rendered at the neighbors' 14px
 * (the translate Globe's default), the 24-unit Lucide grid scales by 14/24,
 * so strokeWidth 24/14 compensates back to the official ICON_REGULAR_STROKE
 * 1px visual weight; fill none, stroke currentColor — the same tokens every
 * official artwork uses.
 */

/** Props mirror the official artwork shape (size override only). */
export interface ViewportDeviceIconProps {
  readonly size?: number
}

const STROKE_WIDTH = 24 / 14

/** Lucide `monitor`: display with stand — the free/default desktop page. */
export function IconMonitor({ size = 14 }: ViewportDeviceIconProps): ReactNode {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-icon="monitor">
    <rect width="20" height="14" x="2" y="3" rx="2" />
    <line x1="8" x2="16" y1="21" y2="21" />
    <line x1="12" x2="12" y1="17" y2="21" />
  </svg>
}

/** Lucide `smartphone`: tall rounded handset — the Mobile mode. */
export function IconSmartphone({ size = 14 }: ViewportDeviceIconProps): ReactNode {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-icon="smartphone">
    <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
    <path d="M12 18h.01" />
  </svg>
}

/** Lucide `tablet`: wide rounded slate — the Pad mode. */
export function IconTablet({ size = 14 }: ViewportDeviceIconProps): ReactNode {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-icon="tablet">
    <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
    <line x1="12" x2="12.01" y1="18" y2="18" />
  </svg>
}

/** Lucide `star` outline: the unbookmarked state (same 24/14 contract). */
export function IconStarOutline({ size = 14 }: ViewportDeviceIconProps): ReactNode {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-icon="star-outline">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
}

/** Lucide `star` filled: the bookmarked state (fill carries the pressed tone). */
export function IconStarFilled({ size = 14 }: ViewportDeviceIconProps): ReactNode {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor"
    strokeWidth={STROKE_WIDTH} strokeLinejoin="round" aria-hidden="true" data-icon="star-filled">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
}

/** Lucide `plus`: create-folder affordance (same 24/14 contract). */
export function IconPlus({ size = 14 }: ViewportDeviceIconProps): ReactNode {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={STROKE_WIDTH} strokeLinecap="round" aria-hidden="true" data-icon="plus">
    <path d="M5 12h14" /><path d="M12 5v14" />
  </svg>
}

/** Lucide `minus`: delete affordance (same 24/14 contract). */
export function IconMinus({ size = 14 }: ViewportDeviceIconProps): ReactNode {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={STROKE_WIDTH} strokeLinecap="round" aria-hidden="true" data-icon="minus">
    <path d="M5 12h14" />
  </svg>
}

/** Lucide `folder`: bookmark folder affordance (same 24/14 contract). */
export function IconFolder({ size = 14 }: ViewportDeviceIconProps): ReactNode {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-icon="folder">
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
  </svg>
}

/** Lucide `x`: modal close affordance (same 24/14 contract). */
export function IconClose({ size = 14 }: ViewportDeviceIconProps): ReactNode {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={STROKE_WIDTH} strokeLinecap="round" aria-hidden="true" data-icon="close">
    <path d="M18 6 6 18" /><path d="m6 6 12 12" />
  </svg>
}
