const KEY = 'grantlink_email'

/** The last address someone typed, kept in their own browser so they needn't retype it. */
export function getSavedEmail(): string {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveEmail(email: string) {
  try {
    localStorage.setItem(KEY, email)
  } catch {
    // Storage is off: they'll retype it next time
  }
}
