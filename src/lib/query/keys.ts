/** Centralised TanStack Query keys for cache consistency. */
export const queryKeys = {
  currentUser: ['currentUser'] as const,
  families: ['families'] as const,
  familyTotalSavings: (familyId: string) => ['families', familyId, 'totalSavings'] as const,
  personalTotalSavings: (familyId: string) => ['families', familyId, 'personalTotalSavings'] as const,
  upcoming: (familyId: string) => ['families', familyId, 'upcoming'] as const,
  assets: (familyId: string) => ['families', familyId, 'assets'] as const,
  insurance: (familyId: string) => ['families', familyId, 'insurance'] as const,
  familySavingsLedger: (familyId: string) =>
    ['families', familyId, 'savings', 'ledger'] as const,
  globalSavings: () => ['globalSavings'] as const,
  notifications: () => ['notifications'] as const,
  notificationUnreadCount: () => ['notifications', 'unreadCount'] as const,
}
