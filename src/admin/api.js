// Calls to public/api/admin.php. The CSRF token comes from login / "me".
let csrf = ''

export class ApiError extends Error {
  constructor(code, status, data) {
    super(code)
    this.code = code
    this.status = status
    this.data = data
  }
}

export async function call(action, data = {}) {
  let res
  try {
    res = await fetch(`${import.meta.env.BASE_URL}api/admin.php`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF': csrf },
      body: JSON.stringify({ action, ...data })
    })
  } catch {
    throw new ApiError('network', 0)
  }
  const json = await res.json().catch(() => ({}))
  // session expired → the shell shows the login form again
  if (res.status === 401 && json.error === 'auth' && action !== 'me') window.dispatchEvent(new Event('admin-logout'))
  if (!json.ok) throw new ApiError(json.error || 'generic', res.status, json)
  if (json.csrf) csrf = json.csrf
  return json
}
