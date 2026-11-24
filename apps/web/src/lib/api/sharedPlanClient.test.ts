import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { exampleFloorPlan } from '@floorplan/shared'
import { API_CONNECTION_RESTORED_EVENT, ApiError } from './httpClient'
import { getSharedPlan } from './sharedPlanClient'

const responseBody = {
  project: { name: 'Casa de prueba' },
  plan: {
    name: 'Piso principal',
    data: exampleFloorPlan,
    updatedAt: '2026-11-19T12:00:00.000Z',
  },
}

const fetchMock = vi.fn<typeof fetch>()

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('getSharedPlan', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('carga y valida el plano sin enviar cookies', async () => {
    fetchMock.mockResolvedValue(jsonResponse(responseBody))

    await expect(getSharedPlan('token-de-prueba')).resolves.toEqual(responseBody)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/shared/token-de-prueba',
      expect.objectContaining({ credentials: 'omit', method: 'GET' }),
    )
  })

  it('muestra el mismo mensaje para un enlace no disponible', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 404 }))

    await expect(getSharedPlan('token-de-prueba')).rejects.toMatchObject({
      status: 404,
      message: 'Este enlace ya no está disponible. Pide uno nuevo a la inmobiliaria.',
    })
  })

  it('traduce una caída de red a un error con opción de reintento', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(getSharedPlan('token-de-prueba')).rejects.toMatchObject({
      status: 0,
      message: 'No pudimos cargar esta propiedad. Revisa tu conexión e inténtalo nuevamente.',
    })
  })

  it('notifica cuando una respuesta confirma la recuperación de la conexión', async () => {
    const dispatchEvent = vi.fn()
    vi.stubGlobal('window', { dispatchEvent })
    fetchMock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response(null, { status: 404 }))

    await expect(getSharedPlan('token-de-prueba')).rejects.toMatchObject({ status: 0 })
    await expect(getSharedPlan('token-de-prueba')).rejects.toMatchObject({ status: 404 })

    expect(dispatchEvent).toHaveBeenCalledOnce()
    expect(dispatchEvent.mock.calls[0][0]).toMatchObject({ type: API_CONNECTION_RESTORED_EVENT })
  })

  it('traduce un timeout a un error con opción de reintento', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
    }))

    try {
      const request = getSharedPlan('token-de-prueba')
      const assertion = expect(request).rejects.toMatchObject({
        status: 0,
        timedOut: true,
        message: 'No pudimos cargar esta propiedad. Revisa tu conexión e inténtalo nuevamente.',
      })
      await vi.advanceTimersByTimeAsync(10_000)
      await assertion
    } finally {
      vi.useRealTimers()
    }
  })

  it('rechaza respuestas que no contienen JSON válido', async () => {
    fetchMock.mockResolvedValue(new Response('{', { status: 200 }))

    await expect(getSharedPlan('token-de-prueba')).rejects.toMatchObject({
      status: 200,
      message: 'El enlace devolvió información que no podemos mostrar.',
    } satisfies Partial<ApiError>)
  })

  it('rechaza JSON con una estructura de plano inválida', async () => {
    fetchMock.mockResolvedValue(jsonResponse({
      ...responseBody,
      plan: { ...responseBody.plan, data: { ...exampleFloorPlan, rooms: [{ id: 'sin-contorno' }] } },
    }))

    await expect(getSharedPlan('token-de-prueba')).rejects.toMatchObject({
      status: 200,
      message: 'El enlace devolvió información que no podemos mostrar.',
    })
  })
})