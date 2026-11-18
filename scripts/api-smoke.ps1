param(
  [string]$Base = 'http://localhost:7071/api'
)

# Comprobaciones de integración de la API. Usa SIEMPRE correos @fsuni.test y
# los elimina al terminar (scripts/cleanup-test-users.cjs).
$ErrorActionPreference = 'Stop'
$stamp = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$email1 = "prueba.$stamp@fsuni.test"
$email2 = "otro.$stamp@fsuni.test"
$password = 'ClaveSegura123'
$results = @()

function Call {
  param([string]$Method, [string]$Path, $Body, $Session)
  $params = @{ Uri = "$Base$Path"; Method = $Method; TimeoutSec = 40 }
  if ($null -ne $Body) {
    $params.Body = ($Body | ConvertTo-Json -Depth 20)
    $params.ContentType = 'application/json'
  }
  if ($null -ne $Session) { $params.WebSession = $Session }
  try {
    $r = Invoke-WebRequest @params -UseBasicParsing
    return [pscustomobject]@{
      Status = [int]$r.StatusCode; Body = $r.Content; Headers = $r.Headers
    }
  } catch {
    $resp = $_.Exception.Response
    if ($null -eq $resp) { throw }
    $code = [int]$resp.StatusCode
    $stream = $resp.GetResponseStream()
    # Invoke-WebRequest deja el stream consumido en algunas respuestas (p. ej.
    # 404 detrás del proxy de Static Web Apps); se rebobina antes de leerlo.
    if ($stream.CanSeek) { $stream.Position = 0 }
    $reader = New-Object System.IO.StreamReader($stream)
    return [pscustomobject]@{
      Status = $code; Body = $reader.ReadToEnd(); Headers = $resp.Headers
    }
  }
}

function Check {
  param([string]$Name, [bool]$Condition, [string]$Detail = '')
  if ($Condition) { $script:results += "PASS  $Name" }
  else { $script:results += "FAIL  $Name  $Detail" }
}

function Json($text) {
  if ([string]::IsNullOrWhiteSpace($text)) { return $null }
  try { return $text | ConvertFrom-Json } catch { return $null }
}

# 1. health
$r = Call 'GET' '/health' $null $null
Check 'GET /health responde 200' ($r.Status -eq 200) "status=$($r.Status)"

# 2. sesión anónima
$r = Call 'GET' '/v1/projects' $null $null
Check 'GET /v1/projects sin sesión => 401' ($r.Status -eq 401) "status=$($r.Status)"

# 3. registro y login
$r = Call 'POST' '/v1/auth/register' @{ email = $email1; password = $password; displayName = 'Usuario Prueba' } $null
Check 'POST /v1/auth/register => 201' ($r.Status -eq 201) "status=$($r.Status) body=$($r.Body)"
$user1 = (Json $r.Body).user
Check 'El registro no devuelve el hash' ($r.Body -notmatch 'passwordHash')
$session1 = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$r = Call 'POST' '/v1/auth/login' @{ email = $email1; password = $password } $session1
Check 'POST /v1/auth/login => 200' ($r.Status -eq 200) "status=$($r.Status) body=$($r.Body)"
$cookie = $session1.Cookies.GetCookies("$Base/") | Where-Object { $_.Name -eq 'fp_session' }
Check 'La cookie de sesión es HttpOnly' ($null -ne $cookie -and $cookie.HttpOnly) 'cookie fp_session no HttpOnly'

# 4. /me
$r = Call 'GET' '/v1/auth/me' $null $session1
Check 'GET /v1/auth/me => 200 con el mismo usuario' ($r.Status -eq 200 -and (Json $r.Body).user.id -eq $user1.id) "status=$($r.Status)"

# 5. email duplicado
$r = Call 'POST' '/v1/auth/register' @{ email = $email1; password = $password; displayName = 'Duplicado' } $null
Check 'Registro con email repetido => 409' ($r.Status -eq 409) "status=$($r.Status)"

# 6. contraseña incorrecta
$r = Call 'POST' '/v1/auth/login' @{ email = $email1; password = 'ClaveIncorrecta1' } $null
Check 'Login con contraseña incorrecta => 401' ($r.Status -eq 401) "status=$($r.Status)"

# 7. validaciones de registro
$r = Call 'POST' '/v1/auth/register' @{ email = 'no-es-email'; password = $password; displayName = 'X Y' } $null
Check 'Email inválido => 400' ($r.Status -eq 400) "status=$($r.Status)"
$r = Call 'POST' '/v1/auth/register' @{ email = "corto.$stamp@fsuni.test"; password = '123'; displayName = 'X Y' } $null
Check 'Contraseña corta => 400' ($r.Status -eq 400) "status=$($r.Status)"

# 8. proyectos
$r = Call 'POST' '/v1/projects' @{ name = 'Casa Prueba' } $session1
Check 'POST /v1/projects => 201' ($r.Status -eq 201) "status=$($r.Status) body=$($r.Body)"
$project1 = (Json $r.Body).project

$r = Call 'GET' '/v1/projects' $null $session1
$list = (Json $r.Body).projects
Check 'GET /v1/projects lista 1 proyecto' ($r.Status -eq 200 -and @($list).Count -eq 1) "status=$($r.Status) count=$(@($list).Count)"

$r = Call 'PATCH' "/v1/projects/$($project1.id)" @{ name = 'Casa Renombrada' } $session1
Check 'PATCH /v1/projects/{id} => 200' ($r.Status -eq 200 -and (Json $r.Body).project.name -eq 'Casa Renombrada') "status=$($r.Status)"

$r = Call 'PATCH' "/v1/projects/$($project1.id)" @{ } $session1
Check 'PATCH sin campos => 400' ($r.Status -eq 400) "status=$($r.Status)"

# 9. planos
$planData = @{ width = 8; height = 6; walls = @(@{ x1 = 0; y1 = 0; x2 = 8; y2 = 0 }) }
$r = Call 'POST' "/v1/projects/$($project1.id)/plans" @{ name = 'Planta baja'; data = $planData } $session1
Check 'POST /v1/projects/{id}/plans => 201' ($r.Status -eq 201) "status=$($r.Status) body=$($r.Body)"
$plan1 = (Json $r.Body).plan

$r = Call 'GET' "/v1/plans/$($plan1.id)" $null $session1
$storedPlan = (Json $r.Body).plan
Check 'GET /v1/plans/{id} devuelve el JSON guardado' ($r.Status -eq 200 -and $storedPlan.data.width -eq 8 -and @($storedPlan.data.walls).Count -eq 1) "status=$($r.Status) body=$($r.Body)"

$r = Call 'PATCH' "/v1/plans/$($plan1.id)" @{ data = @{ width = 10; height = 6 }; name = 'Planta editada' } $session1
Check 'PATCH /v1/plans/{id} actualiza nombre y data' ($r.Status -eq 200 -and (Json $r.Body).plan.name -eq 'Planta editada') "status=$($r.Status)"
$r = Call 'GET' "/v1/plans/$($plan1.id)" $null $session1
Check 'El cambio de data persiste' ((Json $r.Body).plan.data.width -eq 10) "body=$($r.Body)"

$r = Call 'GET' "/v1/projects/$($project1.id)" $null $session1
Check 'GET /v1/projects/{id} incluye el plano' ($r.Status -eq 200 -and @((Json $r.Body).project.plans).Count -eq 1) "status=$($r.Status)"
$r = Call 'GET' '/v1/projects' $null $session1
Check 'El listado cuenta los planos' ((Json $r.Body).projects[0]._count.plans -eq 1) "body=$($r.Body)"

# 10. enlaces compartidos de solo lectura
$r = Call 'POST' "/v1/projects/$($project1.id)/share" $null $session1
Check 'POST /share sin cuerpo => 201' ($r.Status -eq 201) "status=$($r.Status) body=$($r.Body)"
$share1 = Json $r.Body
$token1 = $share1.token
Check 'El token tiene 43 caracteres base64url' ($token1 -match '^[A-Za-z0-9_-]{43}$') "token=$token1"
Check 'La creación no devuelve expiresAt cuando no se fija' ($null -eq $share1.expiresAt) "body=$($r.Body)"

$r = Call 'GET' "/v1/projects/$($project1.id)/share" $null $session1
Check 'GET /share => activo y sin token' ($r.Status -eq 200 -and (Json $r.Body).active -eq $true -and $r.Body -notmatch 'token') "status=$($r.Status) body=$($r.Body)"

$r = Call 'GET' "/v1/shared/$token1" $null $null
$public = Json $r.Body
Check 'GET /shared/{token} público => 200 sin sesión' ($r.Status -eq 200) "status=$($r.Status) body=$($r.Body)"
Check 'La vista pública trae nombre y plano con data' ($null -ne $public -and $public.project.name -eq 'Casa Renombrada' -and $public.plan.data.width -eq 10) "body=$($r.Body)"
$planProps = @($public.plan.PSObject.Properties.Name)
$projectProps = @($public.project.PSObject.Properties.Name)
Check 'La vista pública no expone campos sensibles' (
  ($planProps -join ',') -eq 'name,data,updatedAt' -and
  ($projectProps -join ',') -eq 'name' -and
  $r.Body -notmatch 'passwordHash|tokenHash|userId|email|fp_session'
) "body=$($r.Body)"
Check 'La respuesta pública es no-store' ($r.Headers['Cache-Control'] -eq 'no-store') "headers=$($r.Headers)"

$r = Call 'GET' '/v1/shared/no-es-un-token' $null $null
Check 'Token malformado => 400' ($r.Status -eq 400) "status=$($r.Status) body=$($r.Body)"
$r = Call 'GET' '/v1/shared/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' $null $null
Check 'Token inexistente => 404 uniforme' ($r.Status -eq 404 -and (Json $r.Body).error -eq 'Enlace no encontrado') "status=$($r.Status) body=$($r.Body)"

$r = Call 'POST' "/v1/projects/$($project1.id)/share" @{} $session1
Check 'Regenerar enlace => 201' ($r.Status -eq 201) "status=$($r.Status) body=$($r.Body)"
$token2 = (Json $r.Body).token
Check 'El token regenerado es distinto' ($token2 -ne $token1) "token1=$token1 token2=$token2"
$r = Call 'GET' "/v1/shared/$token1" $null $null
Check 'El token anterior deja de funcionar => 404' ($r.Status -eq 404 -and (Json $r.Body).error -eq 'Enlace no encontrado') "status=$($r.Status) body=$($r.Body)"

$past = (Get-Date).AddDays(-1).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
$r = Call 'POST' "/v1/projects/$($project1.id)/share" @{ expiresAt = $past } $session1
Check 'expiresAt pasado => 400' ($r.Status -eq 400) "status=$($r.Status) body=$($r.Body)"
$future = (Get-Date).AddDays(2).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
$r = Call 'POST' "/v1/projects/$($project1.id)/share" @{ expiresAt = $future } $session1
Check 'expiresAt futuro => 201 y se devuelve' ($r.Status -eq 201 -and $null -ne (Json $r.Body).expiresAt) "status=$($r.Status) body=$($r.Body)"
$token3 = (Json $r.Body).token

# 11. aislamiento entre usuarios
$session2 = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$r = Call 'POST' '/v1/auth/register' @{ email = $email2; password = $password; displayName = 'Otro Usuario' } $session2
Check 'Segundo usuario registrado => 201' ($r.Status -eq 201) "status=$($r.Status)"
$r = Call 'GET' "/v1/projects/$($project1.id)" $null $session2
Check 'Otro usuario no ve el proyecto => 404' ($r.Status -eq 404) "status=$($r.Status)"
$r = Call 'GET' "/v1/plans/$($plan1.id)" $null $session2
Check 'Otro usuario no ve el plano => 404' ($r.Status -eq 404) "status=$($r.Status)"
$r = Call 'PATCH' "/v1/projects/$($project1.id)" @{ name = 'Hackeado' } $session2
Check 'Otro usuario no puede renombrar => 404' ($r.Status -eq 404) "status=$($r.Status)"
$r = Call 'DELETE' "/v1/plans/$($plan1.id)" $null $session2
Check 'Otro usuario no puede borrar el plano => 404' ($r.Status -eq 404) "status=$($r.Status)"
$r = Call 'GET' '/v1/projects' $null $session2
Check 'El segundo usuario ve 0 proyectos' (@((Json $r.Body).projects).Count -eq 0) "body=$($r.Body)"
$r = Call 'POST' '/v1/projects' @{ name = 'Proyecto ajeno' } $session2
$project2 = (Json $r.Body).project
$r = Call 'POST' "/v1/projects/$($project1.id)/plans" @{ name = 'Intruso'; data = @{ a = 1 } } $session2
Check 'Otro usuario no puede crear planos en mi proyecto => 404' ($r.Status -eq 404) "status=$($r.Status)"

$r = Call 'POST' "/v1/projects/$($project1.id)/share" $null $session2
Check 'Otro usuario no puede crear el enlace => 404' ($r.Status -eq 404) "status=$($r.Status) body=$($r.Body)"
$r = Call 'GET' "/v1/projects/$($project1.id)/share" $null $session2
Check 'Otro usuario no puede consultar el enlace => 404' ($r.Status -eq 404) "status=$($r.Status) body=$($r.Body)"
$r = Call 'DELETE' "/v1/projects/$($project1.id)/share" $null $session2
Check 'Otro usuario no puede revocar el enlace => 404' ($r.Status -eq 404) "status=$($r.Status) body=$($r.Body)"

# 12. revocación
$r = Call 'DELETE' "/v1/projects/$($project1.id)/share" $null $session1
Check 'DELETE /share => 204' ($r.Status -eq 204) "status=$($r.Status)"
$r = Call 'GET' "/v1/shared/$token3" $null $null
Check 'El token revocado deja de funcionar => 404 uniforme' ($r.Status -eq 404 -and (Json $r.Body).error -eq 'Enlace no encontrado') "status=$($r.Status) body=$($r.Body)"
$r = Call 'GET' "/v1/projects/$($project1.id)/share" $null $session1
Check 'GET /share tras revocar => inactivo' ($r.Status -eq 200 -and (Json $r.Body).active -eq $false) "status=$($r.Status) body=$($r.Body)"
$r = Call 'DELETE' "/v1/projects/$($project1.id)/share" $null $session1
Check 'Revocar dos veces => 204 (idempotente)' ($r.Status -eq 204) "status=$($r.Status)"

# 13. borrado en cascada (incluye ShareLink)
$r = Call 'POST' "/v1/projects/$($project1.id)/share" $null $session1
$tokenCascade = (Json $r.Body).token
$r = Call 'DELETE' "/v1/projects/$($project1.id)" $null $session1
Check 'DELETE /v1/projects/{id} => 204' ($r.Status -eq 204) "status=$($r.Status)"
$r = Call 'GET' "/v1/plans/$($plan1.id)" $null $session1
Check 'El plano se eliminó en cascada => 404' ($r.Status -eq 404) "status=$($r.Status)"
$r = Call 'GET' "/v1/shared/$tokenCascade" $null $null
Check 'El enlace se eliminó en cascada => 404' ($r.Status -eq 404) "status=$($r.Status)"
$r = Call 'DELETE' "/v1/projects/$($project2.id)" $null $session2
Check 'El segundo usuario borra su proyecto => 204' ($r.Status -eq 204) "status=$($r.Status)"

# 14. logout
$r = Call 'POST' '/v1/auth/logout' $null $session1
Check 'POST /v1/auth/logout => 204' ($r.Status -eq 204) "status=$($r.Status)"
$r = Call 'GET' '/v1/auth/me' $null $session1
Check 'Tras logout, /me => 401' ($r.Status -eq 401) "status=$($r.Status)"

$results | ForEach-Object { $_ }
'---'
$failed = @($results | Where-Object { $_ -like 'FAIL*' }).Count
"TOTAL=$($results.Count) FALLOS=$failed"
"USUARIO_PRUEBA=$email1"
"USUARIO_PRUEBA_2=$email2"
