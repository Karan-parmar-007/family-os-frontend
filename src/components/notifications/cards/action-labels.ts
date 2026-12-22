export const ACTION_LABELS: Record<string, { label: string; sub?: string }> = {
  ACCEPT: { label: 'Confirm', sub: 'Apply as planned' },
  ADJUST_AMOUNT: { label: 'Adjust amount', sub: 'A different amount this time' },
  ACCEPT_WITH_SPLITS: { label: 'Pay from other sources', sub: 'Choose which pools pay' },
  PAID_EXTERNALLY: { label: 'Paid outside the app', sub: 'Nothing is taken from any pool' },
  DECLINE_DELAY: { label: 'Remind me later', sub: 'Ask again in a few days' },
  SKIP_PERIOD: { label: 'Skip this time' },
  SKIP_INCREASE: { label: 'Skip and raise future EMIs', sub: 'Recalculated over the remaining months' },
  SKIP_DEFAULT: { label: 'Skip and move to defaults', sub: 'Pay later; a fine may apply' },
  REMOVE_RECURRING: { label: 'Stop this recurring item' },
  DISMISS: { label: 'Dismiss' },
  CONFIRM: { label: 'Accept' },
  REJECT: { label: 'Decline' },
  AUTO_ACCEPTED: { label: 'Confirmed automatically' },
}

/** The label for an action, or the server's code in sentence case when it is not listed. */
export function actionLabel(action: string): string {
  const known = ACTION_LABELS[action]
  if (known) return known.label
  const words = action.replace(/_/g, ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}
