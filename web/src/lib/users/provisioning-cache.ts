export class ProvisioningCache {
  private static readonly COOKIE_PREFIX = 'cadence_user_provisioned_'
  private static readonly COOKIE_EXPIRY_DAYS = 30

  static isUserProvisioned(uid: string): boolean {
    if (typeof document === 'undefined') return false
    const cookieName = this.getCookieName(uid)
    return this.getCookie(cookieName) === 'true'
  }

  static markUserProvisioned(uid: string): void {
    if (typeof document === 'undefined') return
    const cookieName = this.getCookieName(uid)
    const expiryDate = new Date()
    expiryDate.setDate(expiryDate.getDate() + this.COOKIE_EXPIRY_DAYS)
    const isSecure = window.location.protocol === 'https:'
    const secureFlag = isSecure ? '; Secure' : ''
    document.cookie = `${cookieName}=true; expires=${expiryDate.toUTCString()}; path=/; SameSite=Strict${secureFlag}`
  }

  static clearUserProvisioning(uid: string): void {
    if (typeof document === 'undefined') return
    const cookieName = this.getCookieName(uid)
    const isSecure = window.location.protocol === 'https:'
    const secureFlag = isSecure ? '; Secure' : ''
    document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Strict${secureFlag}`
  }

  static clearAllProvisioningCache(): void {
    if (typeof document === 'undefined') return
    const cookies = document.cookie.split(';')
    const isSecure = window.location.protocol === 'https:'
    const secureFlag = isSecure ? '; Secure' : ''
    for (const cookie of cookies) {
      const cookieName = cookie.split('=')[0].trim()
      if (cookieName.startsWith(this.COOKIE_PREFIX)) {
        document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Strict${secureFlag}`
      }
    }
  }

  static debugListProvisioningCookies(): string[] {
    if (typeof document === 'undefined') return []
    const cookies = document.cookie.split(';')
    const provisioningCookies: string[] = []
    for (const cookie of cookies) {
      const cookieName = cookie.split('=')[0].trim()
      if (cookieName.startsWith(this.COOKIE_PREFIX)) {
        provisioningCookies.push(cookie.trim())
      }
    }
    return provisioningCookies
  }

  private static getCookieName(uid: string): string {
    const encodedUid = btoa(uid).replace(/[+/=]/g, (char) => {
      switch (char) {
        case '+': return '-'
        case '/': return '_'
        case '=': return ''
        default: return char
      }
    })
    return `${this.COOKIE_PREFIX}${encodedUid}`
  }

  private static getCookie(name: string): string | null {
    if (typeof document === 'undefined') return null
    const cookies = document.cookie.split(';')
    for (const cookie of cookies) {
      const [cookieName, cookieValue] = cookie.split('=').map((s) => s.trim())
      if (cookieName === name) return cookieValue || null
    }
    return null
  }
}
