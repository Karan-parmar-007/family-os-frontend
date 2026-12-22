/**
 * Shared API DTOs — aligned with the FastAPI backend schemas.
 */

export interface ValidationErrorItem {
  loc: (string | number)[]
  msg: string
  type: string
}

export interface HTTPValidationError {
  detail?: ValidationErrorItem[]
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export interface UserMeResponse {
  id: string
  email: string
  name: string
  is_active: boolean
  is_email_verified: boolean
  is_super_admin: boolean
  preferred_currency: string
  personal_currency: string
  created_at: string
}

export interface FamilySummary {
  id: string
  name: string
  currency: string
  timezone?: string
  is_manager: boolean
  isManager?: boolean
  membershipCode?: string
  created_at: string
}

export interface FamilyListResponse {
  items: FamilySummary[]
  membershipCount?: number
  maxFamilyMemberships?: number
}

export interface FamilyCreateRequest {
  name: string
  currency?: string
  timezone?: string
  originAmount: number
}

export interface FamilyJoinRequestItem {
  id: string
  familyId: string
  userId: string
  userName: string
  userEmail: string
  status: string
  createdAt: string
}

export interface FamilyInviteResponse {
  id: string
  familyId: string
  email: string
  token: string
  status: string
  expiresAt: string
  createdAt: string
}

export interface FamilyCreateResponse {
  message: string
  id: string
  name: string
}

export interface FamilyMember {
  id: string
  email: string
  name: string
  isFamilyManager: boolean
  joinedAt: string
}

export interface FamilyMemberListResponse {
  items: FamilyMember[]
}

export interface FamilyTotalSavingsResponse {
  familyId: string
  totalSavings: number | null
}

export interface PersonalTotalSavingsResponse {
  familyId: string
  userId: string
  totalSavings: number | null
  keepInFamilyOnly?: boolean | null
}

export interface FamilyTotalSavingsCreateRequest {
  total_savings: number
}

export interface PersonalTotalSavingsCreateRequest {
  total_savings: number
}

export interface FamilyTotalSavingsUpdateRequest {
  amount: number
}

export interface PersonalTotalSavingsUpdateRequest {
  amount: number
}

export interface FamilyTotalSavingsUpdateResponse {
  message: string
  total_savings: number
}

export interface PersonalTotalSavingsUpdateResponse {
  message: string
  total_savings: number
}

export interface FamilyUpdateRequest {
  name?: string
  currency?: string
  convertAmounts?: boolean
}

export interface FamilyUpdateResponse {
  id: string
  name: string
  currency: string
}

/* ------------------------------------------------------------------ */
/* Income — Recurring                                                  */
/* ------------------------------------------------------------------ */

export interface DocumentInfo {
  id: string
  filename: string | null
  file_path: string | null
}

export interface GetDocumentResponse {
  document: DocumentInfo
}

/* ------------------------------------------------------------------ */
/* Family System V2 — scope, sub-families, expenses, debts, notifications */
/* ------------------------------------------------------------------ */

export interface PaginatedMeta {
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface DebtScopeViewSummary {
  id?: string
  scopeKind: 'PERSONAL' | 'FAMILY'
  familyId?: string | null
  userId?: string | null
  isPrimary?: boolean
  displayName?: string | null
  displayType?: string | null
  displayTotalAmount?: number | string | null
  displayRemainingAmount?: number | string | null
  displayEmiAmount?: number | string | null
  displayInterestRate?: number | null
  isMasked?: boolean
  showBreakdown?: boolean
  accessLevel?: string
}

export interface DebtSummary {
  id: string
  familyId: string
  debtName: string
  type: string
  status: string
  totalAmount: number
  remainingAmount: number
  totalPaid?: number
  isPersonal: boolean
  scopeType: string
  userId?: string
  showDocToAll?: boolean
  docViewerUserIds?: string[]
  hasInterest?: boolean
  interestType?: string | null
  interestRate?: number | null
  compoundingFrequency?: string | null
  fixedFeeAmount?: number | null
  hasEmi?: boolean
  emiAmount?: number | null
  emiEvery?: string | null
  emiIntervalDays?: number | null
  emiIntervalMonths?: number | null
  emiIntervalYears?: number | null
  emiNextDate?: string | null
  tenureMonths?: number | null
  documentId?: string | null
  isMasked?: boolean
  showBreakdown?: boolean
  showSplitToFamily?: boolean
  viewId?: string | null
  scopeViews?: DebtScopeViewSummary[]
  debtInTheNameOf?: string
  accessLevel?: string
  allowAutoDefault?: boolean
  startDate?: string | null
  endDate?: string | null
  real?: {
    totalAmount?: number | null
    remainingAmount?: number | null
    emiAmount?: number | null
    interestRate?: number | null
  } | null
  requiresConfirmation?: boolean
  bounceFineAmount?: number
  completedAt?: string | null
  balanceForPartPayment?: number
  splitLines?: Array<{
    poolType: string
    familyId?: string | null
    userId?: string | null
    amount: number | string
    expectedTotal?: number | string | null
    obligationRemaining?: number | string | null
  }>
  myEmiAmount?: number | null
  myObligationRemaining?: number | null
  myExpectedTotal?: number | null
  canContribute?: boolean
  isOwner?: boolean
  canPartPayment?: boolean
}

export interface DebtListResponse extends PaginatedMeta {
  items: DebtSummary[]
}

export interface NotificationMeta {
  jobType?: string
  entityName?: string
  amount?: string
  periodKey?: string
  currentSplit?: Array<{
    poolType: string
    familyId?: string | null
    amount: string
  }>
  incomeSplits?: Array<{
    familyId: string
    familyName: string
    amount: string
  }>
  personalAmount?: string
}

export interface NotificationItem {
  id: string
  type: string
  title: string
  body: string | null
  status: string
  allowedActions: string[]
  relatedJobId: string | null
  meta?: NotificationMeta | null
  actionTaken?: string | null
  createdAt: string
}

export interface NotificationListResponse extends PaginatedMeta {
  items: NotificationItem[]
}

export interface UnreadCountResponse {
  count: number
  actionableCount?: number
}

export interface NotificationActionPayload {
  newAmount?: string | null
  splitLines?: Array<{
    poolType: string
    familyId?: string | null
    userId?: string | null
    amount: string
  }> | null
  incomeAllocations?: Array<{ familyId: string; amount: string }> | null
  personalAmount?: string | null
}

export interface NotificationActionRequest {
  action: string
  delayDays?: number
  payload?: NotificationActionPayload | null
}

export interface AssetSummary {
  id: string
  familyId: string
  assetName: string
  type: string
  scopeType: string
  subFamilyId: string | null
  value: number
  accessLevel: string
  isPersonal: boolean
  documentId?: string | null
  acquiredOn?: string | null
  notes?: string | null
  inSomeoneName?: string | null
  categoryId?: string | null
  letEveryoneEdit?: boolean
  canEdit?: boolean
  currency: string
  createdAt: string
}

export interface AssetListResponse extends PaginatedMeta {
  items: AssetSummary[]
  totalValue?: number
}

export interface InsuranceSummary {
  id: string
  familyId: string
  insuranceName: string
  categoryId?: string | null
  categoryName?: string | null
  provider?: string | null
  policyNumber?: string | null
  premiumAmount: number
  coverageAmount: number
  premiumEvery?: string | null
  nextPremiumDate?: string | null
  scopeType: string
  subFamilyId: string | null
  status: string
  accessLevel: string
  isPersonal: boolean
  currency: string
  documentId?: string | null
  createdAt: string
}

export interface InsuranceListResponse extends PaginatedMeta {
  items: InsuranceSummary[]
}

export interface ScheduledJobSummary {
  id: string
  familyId: string
  subFamilyId: string | null
  jobType: string
  sourceType: string
  sourceId: string
  assignedUserId: string | null
  amount: number
  direction: string
  periodKey: string
  scheduledFor: string
  requiresConfirmation: boolean
  status: string
  attemptCount: number
  createdAt: string
}

export interface ScheduledJobListResponse extends PaginatedMeta {
  items: ScheduledJobSummary[]
}

export type ScheduledJobResponse = ScheduledJobSummary

export interface SavingsLedgerEntry {
  id: string
  poolType: string
  familyId: string | null
  subFamilyId: string | null
  userId: string | null
  amount: number
  direction: string
  sourceType: string
  sourceId: string | null
  description: string | null
  documentId: string | null
  occurredAt: string
}

export interface SavingsLedgerListResponse extends PaginatedMeta {
  items: SavingsLedgerEntry[]
}

export interface PersonalSavingsFlagRequest {
  keep_in_family_only: boolean
}

export interface PersonalSavingsFlagResponse {
  familyId: string
  userId: string
  keepInFamilyOnly: boolean
  totalSavings: number | null
}

export interface UpcomingItem {
  type: string
  direction: string
  name: string
  amount: number
  sourceType: string
  sourceId: string
  subFamilyId: string | null
  isPersonal: boolean
  date: string
  jobId?: string | null
  sourceEndpoint?: string | null
}

export interface UpcomingResponse {
  horizonDays: number
  items: UpcomingItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
