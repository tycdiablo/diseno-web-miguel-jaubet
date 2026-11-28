import { and, eq } from "drizzle-orm"
import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "@/lib/db"
import { products } from "@/lib/db/schema"
import { isSameOriginAdministrator } from "@/lib/admin-request"

export const dynamic = "force-dynamic"

const brandSchema = z.enum(["Mutti", "Garofalo", "Famiglia Gullo"])
const categorySchema = z.enum(["Pastas", "Tomates y salsas", "Conservas", "Almacén"])
const rowSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("new"),
    name: z.string().trim().min(1).max(120),
    size: z.string().trim().max(80),
    price: z.number().int().min(1).max(999_999_999),
    category: categorySchema,
  }),
  z.object({
    action: z.literal("update"),
    productId: z.number().int().positive(),
    name: z.string().trim().min(1).max(120),
    size: z.string().trim().max(80),
    price: z.number().int().min(1).max(999_999_999),
    category: categorySchema,
  }),
])
const requestSchema = z.object({ brand: brandSchema, rows: z.array(rowSchema).min(1).max(250) })

export async function POST(request: Request) {
  if (!(await isSameOriginAdministrator(request))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "La solicitud no es válida." }, { status: 400 })
  }

  const parsed = requestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Revisá los productos seleccionados y sus precios." }, { status: 400 })
  }

  const productIds = new Set<number>()
  for (const row of parsed.data.rows) {
    if (row.action === "update") {
      if (productIds.has(row.productId)) {
        return NextResponse.json({ error: "Un producto aparece más de una vez en la lista." }, { status: 400 })
      }
      productIds.add(row.productId)
    }
  }

  const color = parsed.data.brand === "Mutti" ? "tomato" : parsed.data.brand === "Garofalo" ? "navy" : "olive"
  let created = 0
  let updated = 0
  let skipped = 0

  await db.transaction(async (transaction) => {
    for (const row of parsed.data.rows) {
      if (row.action === "update") {
        const result = await transaction.update(products)
          .set({ price: row.price, updatedAt: new Date() })
          .where(and(eq(products.id, row.productId), eq(products.brand, parsed.data.brand)))
          .returning({ id: products.id })
        if (result.length) updated++
        else skipped++
        continue
      }

      await transaction.insert(products).values({
        name: row.name,
        brand: parsed.data.brand,
        category: row.category,
        size: row.size,
        price: row.price,
        color,
        tag: null,
        image: null,
        offerEnabled: false,
        promoPrice: null,
        updatedAt: new Date(),
      })
      created++
    }
  })

  revalidatePath("/", "page")
  return NextResponse.json({ created, updated, skipped })
}
