import { timingSafeEqual } from "node:crypto"
import { toNextJsHandler } from "better-auth/next-js"
import { db } from "@/lib/db"
import { user } from "@/lib/db/schema"
import { ADMIN_EMAIL, auth } from "@/lib/auth"

const handlers = toNextJsHandler(auth)

function matchesBootstrapToken(value: string) {
  const expected = process.env.ADMIN_BOOTSTRAP_TOKEN ?? ""
  if (expected.length < 32 || value.length !== expected.length) return false
  return timingSafeEqual(Buffer.from(value), Buffer.from(expected))
}

export const GET = handlers.GET

export async function POST(request: Request) {
  const url = new URL(request.url)

  if (url.pathname === "/api/auth/sign-up/email") {
    if (!matchesBootstrapToken(request.headers.get("x-admin-bootstrap-token") ?? "")) {
      return Response.json({ message: "Initial administrator setup is unavailable." }, { status: 403 })
    }

    let email = ""
    try {
      const body = await request.clone().json()
      email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
    } catch {
      return Response.json({ message: "Invalid registration request." }, { status: 400 })
    }

    if (email !== ADMIN_EMAIL) {
      return Response.json({ message: "Initial administrator setup is unavailable." }, { status: 403 })
    }

    const [existingUser] = await db.select({ id: user.id }).from(user).limit(1)
    if (existingUser) {
      return Response.json({ message: "Initial administrator setup is already closed." }, { status: 409 })
    }
  }

  return handlers.POST(request)
}
