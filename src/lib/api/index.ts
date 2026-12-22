/** Public surface of the API layer. */
export { ApiError, NetworkError, apiFetch, isNetworkError } from './client'
export {
  API_BASE_URL,
  API_PREFIX,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
} from './config'
export { authApi } from './endpoints/auth'
export { familiesApi } from './endpoints/families'
export { documentsApi } from './endpoints/documents'
export { fundingApi } from './endpoints/funding'
export { notificationsApi } from './endpoints/notifications'
export { assetsApi } from './endpoints/assets'
export { personalAssetsApi } from './endpoints/personal-assets'
export { insuranceApi } from './endpoints/insurance'
export { personalInsuranceApi } from './endpoints/personal-insurance'
export { savingsApi } from './endpoints/savings'
export { upcomingApi } from './endpoints/upcoming'
export { schedulerApi } from './endpoints/scheduler'
export * from './types'
