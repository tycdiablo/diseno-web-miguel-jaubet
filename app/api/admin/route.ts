import { and, eq } from "drizzle-orm"
import { NextResponse } from "next/server"
import { z } from "zod"
import { headers } from "next/headers"
import { revalidatePath } from "next/cache"
import { auth, ADMIN_EMAIL } from "@/lib/auth"
import { db } from "@/lib/db"
import { products, siteSettings } from "@/lib/db/schema"
import { getCatalog, getTransferDetails } from "@/lib/catalog"

const imageSchema = z
  .string()
  .max(2_100_000)
  .nullable()
  .refine((value) => {
    if (!value) return true
    if (/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value)) return true
    try {
      return new URL(value).protocol === "https:"
    } catch {
      return false
    }
  }, "Usá una imagen PNG, JPG, WebP o un enlace HTTPS.")

const productSchema = z
  .object({
    id: z.number().int().positive().nullable().optional(),
    name: z.string().trim().min(1).max(120),
    brand: z.enum(["Mutti", "Garofalo", "Famiglia Gullo"]),
    category: z.enum(["Pastas", "Tomates y salsas", "Conservas", "Almacén"]),
    size: z.string().trim().min(1).max(80),
    price: z.number().int().min(0).max(999_999_999),
    color: z.enum(["tomato", "navy", "olive"]),
    tag: z.string().trim().max(80).nullable(),
    image: imageSchema,
    offerEnabled: z.boolean(),
    promoPrice: z.number().int().min(0).max(999_999_999).nullable(),
  })
  .refine(
    (product) => !product.offerEnabled || (product.promoPrice !== null && product.promoPrice < product.price),
    { message: "El precio promocional debe ser menor al precio regular.", path: ["promoPrice"] },
  )

const transferSchema = z.object({
  action: z.literal("transfer.save"),
  alias: z.string().trim().max(80),
  cbu: z.string().trim().refine((value) => value === "" || /^\d{22}$/.test(value)),
  holder: z.string().trim().min(1).max(120),
})

const mutationSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("product.save"), product: productSchema }),
  z.object({ action: z.literal("product.delete"), id: z.number().int().positive() }),
  transferSchema,
])

async function isAdministrator() {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
}

export async function GET() {
  if (!(await isAdministrator())) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 })
  }

  const [catalog, transfer] = await Promise.all([getCatalog(), getTransferDetails()])
  return NextResponse.json({ products: catalog, transfer })
}

export async function POST(request: Request) {
  if (!(await isAdministrator())) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "La solicitud no es válida." }, { status: 400 })
  }

  const parsed = mutationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Revisá los datos ingresados." }, { status: 400 })
  }

  if (parsed.data.action === "product.save") {
    const { id, ...values } = parsed.data.product
    const update = { ...values, updatedAt: new Date() }
    if (id) {
      const [saved] = await db.update(products).set(update).where(eq(products.id, id)).returning()
      if (!saved) return NextResponse.json({ error: "No se encontró el producto." }, { status: 404 })
      revalidatePath("/", "page")
      return NextResponse.json({ product: saved })
    }

    const [saved] = await db.insert(products).values(update).returning()
    revalidatePath("/", "page")
    return NextResponse.json({ product: saved }, { status: 201 })
  }

  if (parsed.data.action === "product.delete") {
    const [deleted] = await db.delete(products).where(eq(products.id, parsed.data.id)).returning({ id: products.id })
    if (!deleted) return NextResponse.json({ error: "No se encontró el producto." }, { status: 404 })
    revalidatePath("/", "page")
    return NextResponse.json({ success: true })
  }

  const values = [
    ["transferAlias", parsed.data.alias],
    ["transferCbu", parsed.data.cbu],
    ["transferHolder", parsed.data.holder],
  ] as const

  await db.transaction(async (transaction) => {
    for (const [key, value] of values) {
      await transaction
        .insert(siteSettings)
        .values({ key, value, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: { value, updatedAt: new Date() },
        })
    }
  })

  revalidatePath("/admin", "page")
  return NextResponse.json({ success: true })
}
