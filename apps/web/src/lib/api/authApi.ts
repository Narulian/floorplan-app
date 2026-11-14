import { apiRequest } from './httpClient'

export interface AuthUser {
  id: string
  email: string
  displayName: string
  createdAt: string
  updatedAt: string
}

interface UserResponse {
  user: AuthUser
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isAuthUser(value: unknown): value is AuthUser {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.email === 'string' &&
    typeof value.displayName === 'string' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  )
}

function isUserResponse(value: unknown): value is UserResponse {
  return isRecord(value) && isAuthUser(value.user)
}

function isEmptyResponse(value: unknown): value is void {
  return value === undefined
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiRequest('/api/v1/auth/me', isUserResponse)
  return response.user
}

export async function login(input: { email: string; password: string }): Promise<AuthUser> {
  const response = await apiRequest('/api/v1/auth/login', isUserResponse, {
    method: 'POST',
    body: input,
  })
  return response.user
}

export async function register(input: {
  email: string
  password: string
  displayName: string
}): Promise<AuthUser> {
  const response = await apiRequest('/api/v1/auth/register', isUserResponse, {
    method: 'POST',
    body: input,
  })
  return response.user
}

export function logout(): Promise<void> {
  return apiRequest('/api/v1/auth/logout', isEmptyResponse, { method: 'POST' })
}
