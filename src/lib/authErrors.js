// Maps Supabase Auth errors to short, customer-friendly messages.
export function friendlyAuthError(error) {
  const code = error?.code || ''
  const msg = String(error?.message || '')
  if (/invalid login credentials/i.test(msg)) return "That email and password don't match. Please try again."
  if (/email not confirmed/i.test(msg) || code === 'email_not_confirmed') return 'Please confirm your email first. Check your inbox for the confirmation link.'
  if (/already registered|already been registered/i.test(msg) || code === 'user_already_exists') return 'An account with this email already exists. Try signing in instead.'
  if (/rate limit|too many/i.test(msg) || code === 'over_email_send_rate_limit' || error?.status === 429) return 'Too many attempts. Please wait a minute and try again.'
  if (/password.*(short|least|weak)/i.test(msg) || code === 'weak_password') return 'Choose a stronger password: at least 8 characters with a letter and a number.'
  if (/network|failed to fetch/i.test(msg)) return "We couldn't reach the store. Check your connection and try again."
  return msg || 'Something went wrong. Please try again.'
}
