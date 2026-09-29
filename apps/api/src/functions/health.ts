import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions'

export async function health(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log(`Health check: ${request.method}`)
  return { status: 200, jsonBody: { status: 'ok', service: 'floorplan-api' } }
}

app.http('health', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'health',
  handler: health,
})
