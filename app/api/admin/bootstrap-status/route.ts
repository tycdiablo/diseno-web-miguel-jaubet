import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { user } from "@/lib/db/schema"

export async function GET() {
  const [existingUser] = await db.select({ id: user.id }).from(user).limit(1)
  return NextResponse.json({ canBootstrap: !existingUser })
}
