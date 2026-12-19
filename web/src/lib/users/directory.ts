import type { UserInfo, ProvisionUserRequest, ProvisionUserResponse } from '@cadence/shared/types'
import { getFirestore, doc, getDoc } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'
import { CadenceAPIClient } from '@cadence/api-client'
import { app } from '@/lib/firebase/app'
import { impls } from '@/lib/impls'
import { ProvisioningCache } from './provisioning-cache'

interface CachedUserInfo {
  displayName: string
  email: string
  role: 'user' | 'admin'
  timestamp: number
}

export class UserDirectory {
  private static cache: Map<string, CachedUserInfo> = new Map()
  private static cacheTimestamp: number = 0
  private static readonly CACHE_DURATION = 60 * 60 * 1000
  private static readonly CACHE_KEY = 'cadence_user_directory_v1'

  static getDisplayName(uid: string): Promise<string> {
    return this.getUserInfo(uid).then((a) => a.displayName)
  }

  static async getUserInfo(uid: string): Promise<CachedUserInfo> {
    if (this.isCacheValid() && this.cache.has(uid)) {
      return this.cache.get(uid)!
    }
    if (!this.isCacheValid()) {
      this.loadCacheFromStorage()
    }
    if (this.cache.has(uid)) {
      return this.cache.get(uid)!
    }
    try {
      const fs = getFirestore(app)
      const userDoc = await getDoc(doc(fs, 'users', uid))
      if (userDoc.exists()) {
        const userData = userDoc.data() as UserInfo
        const cachedInfo: CachedUserInfo = {
          displayName: userData.displayName,
          email: userData.email,
          role: userData.role,
          timestamp: Date.now()
        }
        this.cache.set(uid, cachedInfo)
        this.saveCacheToStorage()
        return cachedInfo
      }
    } catch (error) {
      console.warn(`Failed to fetch user ${uid} from Firestore:`, error)
    }
    return { displayName: uid, email: '', role: 'user', timestamp: Date.now() }
  }

  static async provisionCurrentUser(): Promise<UserInfo> {
    const user = impls.authProvider.currentUser
    if (!user) {
      throw new Error('No authenticated user found')
    }
    if (ProvisioningCache.isUserProvisioned(user.uid)) {
      try {
        const cachedInfo = await this.getUserInfo(user.uid)
        return {
          uid: user.uid,
          email: cachedInfo.email || user.email || '',
          displayName: cachedInfo.displayName,
          role: cachedInfo.role,
          createdAt: null as any,
          lastUpdated: null as any
        }
      } catch (error) {
        console.warn('Failed to get cached user info, will call server:', error)
      }
    }
    try {
      const request: ProvisionUserRequest = {}
      const response = await this.callProvisionFunction(request)
      if (response.success) {
        const cachedInfo: CachedUserInfo = {
          displayName: response.userInfo.displayName,
          email: response.userInfo.email,
          role: response.userInfo.role,
          timestamp: Date.now()
        }
        this.cache.set(user.uid, cachedInfo)
        this.saveCacheToStorage()
        ProvisioningCache.markUserProvisioned(user.uid)
        return response.userInfo
      } else {
        throw new Error('Provision function returned failure')
      }
    } catch (error) {
      console.error('Failed to provision current user:', error)
      throw error
    }
  }

  static async batchGetDisplayNames(uids: string[]): Promise<Record<string, string>> {
    const result: Record<string, string> = {}
    const uncachedUids: string[] = []
    for (const uid of uids) {
      if (this.isCacheValid() && this.cache.has(uid)) {
        result[uid] = this.cache.get(uid)!.displayName
      } else {
        uncachedUids.push(uid)
      }
    }
    if (uncachedUids.length > 0) {
      try {
        const fs = getFirestore(app)
        for (const uid of uncachedUids) {
          try {
            const userDoc = await getDoc(doc(fs, 'users', uid))
            if (userDoc.exists()) {
              const userData = userDoc.data() as UserInfo
              const cachedInfo: CachedUserInfo = {
                displayName: userData.displayName,
                email: userData.email,
                role: userData.role,
                timestamp: Date.now()
              }
              this.cache.set(uid, cachedInfo)
              result[uid] = userData.displayName
            } else {
              result[uid] = uid
            }
          } catch (docError) {
            console.warn(`Failed to fetch user ${uid}:`, docError)
            result[uid] = uid
          }
        }
        this.saveCacheToStorage()
      } catch (error) {
        console.warn('Failed to batch fetch users:', error)
        for (const uid of uncachedUids) {
          if (!result[uid]) result[uid] = uid
        }
      }
    }
    return result
  }

  static clearCache(): void {
    this.cache.clear()
    this.cacheTimestamp = 0
    localStorage.removeItem(this.CACHE_KEY)
    ProvisioningCache.clearAllProvisioningCache()
  }

  static forceReprovisionUser(uid: string): void {
    this.cache.delete(uid)
    this.saveCacheToStorage()
    ProvisioningCache.clearUserProvisioning(uid)
  }

  static debug = {
    isUserProvisioned: (uid: string) => ProvisioningCache.isUserProvisioned(uid),
    listProvisioningCookies: () => ProvisioningCache.debugListProvisioningCookies(),
    getCacheState: () => ({
      size: UserDirectory.cache.size,
      timestamp: UserDirectory.cacheTimestamp,
      isValid: UserDirectory.isCacheValid(),
      entries: Object.fromEntries(UserDirectory.cache.entries())
    })
  }

  private static async callProvisionFunction(
    request: ProvisionUserRequest
  ): Promise<ProvisionUserResponse> {
    const auth = getAuth()
    const client = new CadenceAPIClient({}, auth)
    const result = await client.provisionUser(request)
    return result
  }

  private static isCacheValid(): boolean {
    return this.cacheTimestamp > 0 && Date.now() - this.cacheTimestamp < this.CACHE_DURATION
  }

  private static loadCacheFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.CACHE_KEY)
      if (stored) {
        const data = JSON.parse(stored)
        if (data.timestamp && Date.now() - data.timestamp < this.CACHE_DURATION) {
          this.cache = new Map(Object.entries(data.users))
          this.cacheTimestamp = data.timestamp
        }
      }
    } catch (error) {
      console.warn('Failed to load user cache from storage:', error)
    }
  }

  private static saveCacheToStorage(): void {
    try {
      const data = {
        timestamp: Date.now(),
        users: Object.fromEntries(this.cache.entries())
      }
      localStorage.setItem(this.CACHE_KEY, JSON.stringify(data))
      this.cacheTimestamp = data.timestamp
    } catch (error) {
      console.warn('Failed to save user cache to storage:', error)
    }
  }
}
