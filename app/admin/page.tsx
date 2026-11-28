import { headers } from "next/headers"
import AdminPanel from "@/components/admin-panel"
import { auth, ADMIN_EMAIL } from "@/lib/auth"
import { getCatalog, getTransferDetails } from "@/lib/catalog"
import { db } from "@/lib/db"
import { user } from "@/lib/db/schema"

export const dynamic = "force-dynamic"

export default async function AdminPage() {
  const [session, existingUser] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    db.select({ id: user.id }).from(user).limit(1).then((rows) => rows[0]),
  ])
  const isAdministrator = session?.user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  const mode = isAdministrator ? "admin" : session ? "denied" : existingUser ? "login" : "bootstrap"
  const [products, transfer] = isAdministrator
    ? await Promise.all([getCatalog(), getTransferDetails()])
    : [undefined, undefined]

  return (
    <AdminPanel
      mode={mode}
      products={products}
      transfer={transfer}
      adminEmail={ADMIN_EMAIL}
      bootstrapReady={(process.env.ADMIN_BOOTSTRAP_TOKEN?.length ?? 0) >= 32}
    />
  )
}
