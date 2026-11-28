import { headers } from "next/headers"
import { ADMIN_EMAIL, auth } from "@/lib/auth"

export async function isSameOriginAdministrator(request: Request) {
  const origin = request.headers.get("origin")
  if (!origin) return false

  try {
    if (new URL(origin).origin !== new URL(request.url).origin) return false
  } catch {
    return false
  }

  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
}
