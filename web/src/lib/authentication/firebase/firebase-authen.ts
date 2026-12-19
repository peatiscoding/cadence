import type { FirebaseApp } from 'firebase/app'
import type { IAuthenticationProvider, ICurrentSession } from '../interface'
import {
  type Auth,
  type User,
  getAuth,
  signOut,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged
} from 'firebase/auth'

import { app } from '@/lib/firebase/app'
import { UserDirectory } from '@/lib/users/directory'

const _helpers = {
  mapFirebaseUserToSession(user: User): ICurrentSession {
    return {
      uid: user.uid,
      displayName: user.displayName || 'Unknown User',
      email: user.email || '',
      avatarUrl: user.photoURL || ''
    }
  }
}

export class FirebaseAuthenticationProvider implements IAuthenticationProvider {
  public static shared(): IAuthenticationProvider {
    return new FirebaseAuthenticationProvider(app)
  }

  private auth: Auth

  constructor(app: FirebaseApp) {
    this.auth = getAuth(app)
  }

  async getCurrentUid(): Promise<string> {
    const user = this.auth.currentUser ?? await new Promise<User | null>((resolve) => {
      const unsub = onAuthStateChanged(this.auth, (u) => { unsub(); resolve(u) })
    })
    if (user?.uid) {
      return user.uid
    }
    throw new Error(`UID cannot be retrieved`)
  }

  async getCurrentSession(): Promise<ICurrentSession> {
    const user = this.auth.currentUser ?? await new Promise<User | null>((resolve) => {
      const unsub = onAuthStateChanged(this.auth, (u) => { unsub(); resolve(u) })
    })
    if (user) {
      return _helpers.mapFirebaseUserToSession(user)
    }
    throw new Error(`Session cannot be retrieved`)
  }

  async login(): Promise<void> {
    const provider = new GoogleAuthProvider()
    await signInWithPopup(this.auth, provider)
  }

  async logout(): Promise<void> {
    return signOut(this.auth)
  }

  get currentUser() {
    return this.auth.currentUser
  }

  onAuthStateChanged(callback: (user: ICurrentSession | null) => void): () => void {
    return onAuthStateChanged(this.auth, async (user) => {
      if (user && user.uid) {
        try {
          await UserDirectory.provisionCurrentUser()
        } catch (error) {
          console.warn('Failed to provision user on auth state change:', error)
        }
        callback(_helpers.mapFirebaseUserToSession(user))
      } else {
        UserDirectory.clearCache()
        callback(null)
      }
    })
  }
}
