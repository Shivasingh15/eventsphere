import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  fetchCurrentUser,
  getStoredToken,
  loginUser,
  registerUser,
  setStoredToken,
} from '../services/api'
import type { User } from '../types'

export interface AuthContextValue {
  user: User | null
  token: string | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (fullName: string, email: string, password: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  isLoading: false,
  login: async () => {},
  register: async () => {},
  logout: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken())
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()))

  useEffect(() => {
    let active = true
    const init = async () => {
      if (!token) {
        setIsLoading(false)
        return
      }
      try {
        const profile = await fetchCurrentUser()
        if (active) setUser(profile)
      } catch {
        setStoredToken(null)
        if (active) {
          setToken(null)
          setUser(null)
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void init()
    return () => {
      active = false
    }
  }, [token])

  const login = useCallback(async (email: string, password: string) => {
    const auth = await loginUser(email, password)
    setStoredToken(auth.access_token)
    setToken(auth.access_token)
    setUser(auth.user)
  }, [])

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    const auth = await registerUser(fullName, email, password)
    setStoredToken(auth.access_token)
    setToken(auth.access_token)
    setUser(auth.user)
  }, [])

  const logout = useCallback(() => {
    setStoredToken(null)
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
