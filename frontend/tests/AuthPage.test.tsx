import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthPage } from '../src/pages/AuthPage'
import { AuthContext } from '../src/context/AuthContext'
import { ToastProvider } from '../src/context/ToastContext'

describe('AuthPage', () => {
  const renderAuth = (loginMock = vi.fn(), registerMock = vi.fn()) => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider
            value={{
              user: null,
              token: null,
              isLoading: false,
              login: loginMock,
              register: registerMock,
              logout: vi.fn(),
            }}
          >
            <AuthPage />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>,
    )
    return { loginMock, registerMock }
  }

  it('submits login credentials when Sign In form is completed', async () => {
    const user = userEvent.setup()
    const loginMock = vi.fn().mockResolvedValue(undefined)
    renderAuth(loginMock)

    await user.type(screen.getByLabelText(/email address/i), 'shiva@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'Password@123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('shiva@example.com', 'Password@123')
    })
  })

  it('switches to Register mode and submits full_name, email, and password', async () => {
    const user = userEvent.setup()
    const registerMock = vi.fn().mockResolvedValue(undefined)
    renderAuth(vi.fn(), registerMock)

    await user.click(screen.getByRole('button', { name: /create account/i }))
    await user.type(screen.getByLabelText(/full name/i), 'Shiva Singh')
    await user.type(screen.getByLabelText(/email address/i), 'shiva@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'Password@123')
    await user.click(screen.getByRole('button', { name: /create my account/i }))

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith('Shiva Singh', 'shiva@example.com', 'Password@123')
    })
  })
})
