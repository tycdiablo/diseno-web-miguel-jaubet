import { inArray } from "drizzle-orm"
import { db } from "@/lib/db"
import { products, siteSettings } from "@/lib/db/schema"
import type { StoreProduct, TransferDetails } from "@/lib/store-types"

export async function getCatalog(): Promise<StoreProduct[]> {
  const rows = await db.select().from(products).orderBy(products.id)
  return rows.map((product) => ({
    id: product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    size: product.size,
    price: product.price,
    color: product.color,
    tag: product.tag,
    image: product.image,
    offerEnabled: product.offerEnabled,
    promoPrice: product.promoPrice,
  }))
}

export async function getTransferDetails(): Promise<TransferDetails> {
  const rows = await db
    .select()
    .from(siteSettings)
    .where(inArray(siteSettings.key, ["transferAlias", "transferCbu", "transferHolder"]))
  const values = new Map(rows.map((row) => [row.key, row.value]))

  return {
    alias: values.get("transferAlias") ?? "",
    cbu: values.get("transferCbu") ?? "",
    holder: values.get("transferHolder") ?? "Miguel Jaubet",
  }
}
