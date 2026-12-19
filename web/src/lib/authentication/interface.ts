export interface ICurrentSession {
  uid: string
  displayName: string
  email: string
  avatarUrl: string
}

export interface IAuthenticationProvider {
  getCurrentUid(): Promise<string>
  getCurrentSession(): Promise<ICurrentSession>
  login(): Promise<void>
  logout(): Promise<void>
  currentUser: any | null
  onAuthStateChanged(callback: (user: ICurrentSession | null) => void): () => void
}
