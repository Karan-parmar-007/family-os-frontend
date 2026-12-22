export const TAG_COLORS = ['coral', 'teal', 'blue', 'amber', 'violet', 'green', 'rose', 'slate'] as const
export type TagColor = (typeof TAG_COLORS)[number]

export const TAG_LABEL: Record<TagColor, string> = {
  coral: 'Coral',
  teal: 'Teal',
  blue: 'Blue',
  amber: 'Amber',
  violet: 'Violet',
  green: 'Green',
  rose: 'Rose',
  slate: 'Slate',
}

/** Full class names so Tailwind sees them; never build these strings at runtime. */
export const TAG_CLASS: Record<TagColor, { swatch: string; soft: string; edge: string; icon: string }> = {
  coral: { swatch: 'bg-tag-coral', soft: 'bg-tag-coral/10', edge: 'border-l-tag-coral', icon: 'text-tag-coral' },
  teal: { swatch: 'bg-tag-teal', soft: 'bg-tag-teal/10', edge: 'border-l-tag-teal', icon: 'text-tag-teal' },
  blue: { swatch: 'bg-tag-blue', soft: 'bg-tag-blue/10', edge: 'border-l-tag-blue', icon: 'text-tag-blue' },
  amber: { swatch: 'bg-tag-amber', soft: 'bg-tag-amber/10', edge: 'border-l-tag-amber', icon: 'text-tag-amber' },
  violet: { swatch: 'bg-tag-violet', soft: 'bg-tag-violet/10', edge: 'border-l-tag-violet', icon: 'text-tag-violet' },
  green: { swatch: 'bg-tag-green', soft: 'bg-tag-green/10', edge: 'border-l-tag-green', icon: 'text-tag-green' },
  rose: { swatch: 'bg-tag-rose', soft: 'bg-tag-rose/10', edge: 'border-l-tag-rose', icon: 'text-tag-rose' },
  slate: { swatch: 'bg-tag-slate', soft: 'bg-tag-slate/10', edge: 'border-l-tag-slate', icon: 'text-tag-slate' },
}

export function asTag(value: string | null | undefined): TagColor | null {
  return TAG_COLORS.includes(value as TagColor) ? (value as TagColor) : null
}

/** A category's own colour, else a stable pick from its id. */
export function categoryTag(category: { id: string; color?: string | null }): TagColor {
  const own = asTag(category.color)
  if (own) return own
  let hash = 0
  for (const ch of category.id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return TAG_COLORS[hash % TAG_COLORS.length]
}
