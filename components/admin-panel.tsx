"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Building2, Check, CreditCard, LockKeyhole, Package, Plus, Save, Tag, Trash2 } from "lucide-react"
import { AdminAssistant } from "@/components/admin/assistant"
import { PdfPriceImporter } from "@/components/admin/pdf-price-importer"
import { authClient } from "@/lib/auth-client"
import type { StoreProduct, TransferDetails } from "@/lib/store-types"

type Mode = "admin" | "login" | "bootstrap" | "denied"
type EditableProduct = Omit<StoreProduct, "id"> & { id: number | null; tempId?: string }
type PanelProps = {
  mode: Mode
  products?: StoreProduct[]
  transfer?: TransferDetails
  adminEmail: string
  bootstrapReady: boolean
}

const tabs = [
  { id: "productos", label: "Productos", hint: "Catálogo y precios", icon: Package },
  { id: "oferta", label: "Ofertas", hint: "Promociones activas", icon: Tag },
  { id: "empresas", label: "Empresas", hint: "Marcas representadas", icon: Building2 },
  { id: "transferencia", label: "Transferencia", hint: "Datos de pago", icon: CreditCard },
] as const
const brands = ["Mutti", "Garofalo", "Famiglia Gullo"] as const
const categories = ["Pastas", "Tomates y salsas", "Conservas", "Almacén"] as const
const money = (value: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(value)
const productKey = (product: EditableProduct) => product.id === null ? product.tempId ?? "new" : String(product.id)

async function sendMutation(payload: Record<string, unknown>) {
  const response = await fetch("/api/admin", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error ?? "No se pudieron guardar los cambios.")
  return result
}

export default function AdminPanel({ mode, products: initialProducts = [], transfer: initialTransfer, adminEmail, bootstrapReady }: PanelProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("productos")
  const [products, setProducts] = useState<EditableProduct[]>(initialProducts)
  const [transfer, setTransfer] = useState<TransferDetails>(initialTransfer ?? { alias: "", cbu: "", holder: "Miguel Jaubet" })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const activeOfferCount = products.filter((product) => product.offerEnabled && product.promoPrice !== null).length
  const representedBrandCount = new Set(products.map((product) => product.brand)).size

  async function signIn(formData: FormData) {
    setBusy(true)
    setError("")
    const result = await authClient.signIn.email({
      email: String(formData.get("email") ?? "").trim(),
      password: String(formData.get("password") ?? ""),
    })
    setBusy(false)
    if (result.error) {
      setError("No se pudo iniciar sesión. Revisá tus datos e intentá otra vez.")
      return
    }
    router.replace("/admin")
    router.refresh()
  }

  async function bootstrap(formData: FormData) {
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-admin-bootstrap-token": String(formData.get("bootstrapToken") ?? ""),
        },
        body: JSON.stringify({
          name: String(formData.get("name") ?? "").trim(),
          email: String(formData.get("email") ?? "").trim(),
          password: String(formData.get("password") ?? ""),
        }),
      })
      if (!response.ok) {
        if (response.status === 403) {
          setError("El correo o el token de configuración no coincide con este entorno.")
        } else if (response.status === 409) {
          setError("El alta inicial ya se completó. Actualizá la página e iniciá sesión.")
        } else if (response.status === 400 || response.status === 422) {
          setError("El servidor rechazó el alta. Verificá el correo y que la contraseña tenga al menos 12 caracteres.")
        } else {
          setError("El servidor no pudo completar el alta. Reintentá en unos minutos; si persiste, requiere revisión.")
        }
        return
      }
      router.replace("/admin")
      router.refresh()
    } catch {
      setError("No se pudo conectar con el servidor. Revisá la conexión e intentá otra vez.")
    } finally {
      setBusy(false)
    }
  }

  function updateProduct(key: string, patch: Partial<EditableProduct>) {
    setProducts((current) => current.map((product) => productKey(product) === key ? { ...product, ...patch } : product))
    setNotice("")
  }

  async function saveProduct(product: EditableProduct) {
    setBusy(true)
    setError("")
    try {
      const { tempId: _tempId, ...payload } = product
      const result = await sendMutation({ action: "product.save", product: payload })
      setProducts((current) => current.map((item) => productKey(item) === productKey(product) ? result.product : item))
      setNotice(`${product.name} quedó guardado en el catálogo.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el producto.")
    } finally {
      setBusy(false)
    }
  }

  async function deleteProduct(product: EditableProduct) {
    if (product.id === null) {
      setProducts((current) => current.filter((item) => productKey(item) !== productKey(product)))
      return
    }
    if (!window.confirm(`¿Querés borrar ${product.name} del catálogo?`)) return
    setBusy(true)
    setError("")
    try {
      await sendMutation({ action: "product.delete", id: product.id })
      setProducts((current) => current.filter((item) => item.id !== product.id))
      setNotice(`${product.name} se eliminó del catálogo.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo borrar el producto.")
    } finally {
      setBusy(false)
    }
  }

  async function saveTransfer() {
    setBusy(true)
    setError("")
    try {
      await sendMutation({ action: "transfer.save", ...transfer })
      setNotice("Los datos de transferencia quedaron guardados.")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron guardar los datos.")
    } finally {
      setBusy(false)
    }
  }

  async function reloadAfterImport(result: { created: number; updated: number; skipped: number }) {
    try {
      const response = await fetch("/api/admin", { cache: "no-store" })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? "No se pudo actualizar el catálogo.")
      setProducts(data.products)
      setTransfer(data.transfer)
      setNotice(`Listo: ${result.created} productos nuevos y ${result.updated} precios actualizados${result.skipped ? ` · ${result.skipped} sin cambios` : ""}.`)
      setError("")
    } catch {
      setError("Los cambios se guardaron, pero no pudimos actualizar la vista. Recargá el panel.")
    }
  }

  async function signOut() {
    await authClient.signOut()
    router.replace("/admin")
    router.refresh()
  }

  if (mode !== "admin") {
    const isBootstrap = mode === "bootstrap"
    return (
      <main className="admin-page admin-login">
        <header className="admin-header">
          <Link className="admin-back" href="/"><ArrowLeft size={15} /> Volver al sitio</Link>
          <span><LockKeyhole size={14} /> Acceso comercial</span>
        </header>
        <div className="admin-auth-layout">
          <aside className="admin-auth-story" aria-label="Miguel Ángel Jaubet, representante comercial">
            <div className="admin-auth-brand"><span className="wordmark-emblem">MJ</span><span>MIGUEL ÁNGEL JAUBET<small>REPRESENTACIÓN COMERCIAL</small></span></div>
            <div className="admin-auth-copy">
              <span className="eyebrow">MAR DEL PLATA · DESDE 1984</span>
              <h2>Una buena mesa empieza con <em>grandes productos.</em></h2>
              <p>Un espacio de trabajo para cuidar el catálogo, las marcas y cada detalle de la atención a comercios.</p>
              <div className="admin-auth-proof"><strong>+40</strong><span>AÑOS DE EXPERIENCIA<br />AL LADO DE LOS COMERCIOS</span></div>
            </div>
            <span className="admin-auth-caption">MUTTI · GAROFALO · FAMIGLIA GULLO</span>
          </aside>
          <form
          className="login-card"
          onSubmit={(event) => {
            event.preventDefault()
            const formData = new FormData(event.currentTarget)
            void (isBootstrap ? bootstrap(formData) : signIn(formData))
          }}
        >
          <span className="login-lock"><LockKeyhole size={19} /></span>
          <span className="eyebrow">ÁREA PRIVADA</span>
          <h1>{mode === "denied" ? "Acceso restringido." : isBootstrap ? "Hola, Miguel Ángel." : "Bienvenido."}</h1>
          <p>{mode === "denied" ? "Esta cuenta no tiene permisos de administración." : isBootstrap ? "Creá la cuenta protegida para administrar el catálogo." : "Ingresá para administrar precios, imágenes y ofertas."}</p>
          {isBootstrap && <label>Nombre<input name="name" autoComplete="name" defaultValue="Miguel Ángel Jaubet" required /></label>}
          {mode !== "denied" && <>
            <label>Correo electrónico<input name="email" type="email" autoComplete="username" defaultValue={adminEmail} required /></label>
            <label>Contraseña<input name="password" type="password" autoComplete={isBootstrap ? "new-password" : "current-password"} minLength={12} required /></label>
            {isBootstrap && <label>Token de configuración<input name="bootstrapToken" type="password" autoComplete="off" required /></label>}
          </>}
          {isBootstrap && !bootstrapReady && <p className="admin-error" role="alert">Falta configurar un token de inicialización seguro de al menos 32 caracteres.</p>}
          {error && <p className="login-error" role="alert">{error}</p>}
          {mode === "denied" ? (
            <button className="button-primary button-wide" type="button" onClick={() => void signOut()}>Cerrar sesión</button>
          ) : (
            <button className="button-primary button-wide" disabled={busy || (isBootstrap && !bootstrapReady)}>
              {busy ? "Procesando…" : isBootstrap ? "Crear acceso seguro" : "Ingresar"}
            </button>
          )}
          {isBootstrap && <small>El alta se cierra automáticamente después de crear esta cuenta.</small>}
          </form>
        </div>
      </main>
    )
  }

  return (
    <>
    <main className="admin-page">
      <header className="admin-header">
        <Link className="wordmark" href="/"><span className="wordmark-emblem">MJ</span><span><strong>Miguel Ángel Jaubet</strong><small>REPRESENTANTE COMERCIAL</small></span></Link>
        <div className="admin-session"><span><LockKeyhole size={14} /> {adminEmail}</span><button type="button" onClick={() => void signOut()}>Cerrar sesión</button></div>
      </header>
      <div className="admin-wrap">
        <div className="admin-title"><div><span className="eyebrow">GESTIÓN COMERCIAL</span><h1>Tu espacio de trabajo</h1><p>Los cambios se guardan en la base de datos del sitio.</p></div><span className="admin-date">Mar del Plata · Administración</span></div>
        <section className="admin-overview" aria-label="Resumen del catálogo">
          <article><span>Productos publicados</span><strong>{products.length.toString().padStart(2, "0")}</strong><small>En el catálogo comercial</small></article>
          <article><span>Ofertas activas</span><strong>{activeOfferCount.toString().padStart(2, "0")}</strong><small>Promociones vigentes</small></article>
          <article><span>Marcas representadas</span><strong>{representedBrandCount.toString().padStart(2, "0")}</strong><small>En tu selección comercial</small></article>
        </section>
        <div className="admin-tabs" role="tablist" aria-label="Secciones de administración">
          {tabs.map((tab) => <button key={tab.id} role="tab" aria-selected={activeTab === tab.id} className={`admin-tab ${activeTab === tab.id ? "active" : ""}`} onClick={() => setActiveTab(tab.id)}><tab.icon /><span>{tab.label}<small>{tab.hint}</small></span></button>)}
        </div>
        <section className="admin-panel">
          {activeTab === "productos" && <>
            <div className="admin-panel-head"><div><h2>Catálogo y precios</h2><p>Editá el contenido público del catálogo.</p></div><div className="admin-product-head-actions"><PdfPriceImporter onImported={reloadAfterImport} /><button className="admin-add" type="button" onClick={() => setProducts((current) => [...current, { id: null, tempId: crypto.randomUUID(), name: "", brand: "Mutti", category: "Tomates y salsas", size: "", price: 0, color: "tomato", tag: null, image: null, offerEnabled: false, promoPrice: null }])}><Plus size={15} /> Agregar producto</button></div></div>
            <div className="admin-products">
              {products.map((product) => {
                const key = productKey(product)
                return <article className="admin-product-row admin-product-editor" key={key}>
                  <div className="admin-edit-grid">
                    <label>Nombre del producto<input value={product.name} maxLength={120} onChange={(event) => updateProduct(key, { name: event.target.value })} /></label>
                    <label>Marca<select value={product.brand} onChange={(event) => { const brand = event.target.value as EditableProduct["brand"]; updateProduct(key, { brand, color: brand === "Mutti" ? "tomato" : brand === "Garofalo" ? "navy" : "olive" }) }}>{brands.map((brand) => <option key={brand}>{brand}</option>)}</select></label>
                    <label>Categoría<select value={product.category} onChange={(event) => updateProduct(key, { category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
                    <label>Presentación<input value={product.size} maxLength={80} onChange={(event) => updateProduct(key, { size: event.target.value })} /></label>
                    <label>Precio regular (ARS)<input type="number" min="0" step="1" value={product.price} onChange={(event) => updateProduct(key, { price: Number(event.target.value) })} /></label>
                    <label>Etiqueta opcional<input value={product.tag ?? ""} maxLength={80} onChange={(event) => updateProduct(key, { tag: event.target.value || null })} placeholder="Más elegido" /></label>
                  </div>
                  <div className="admin-image-fields">
                    <label>Enlace de imagen (HTTPS)<input type="url" value={product.image?.startsWith("data:") ? "" : product.image ?? ""} onChange={(event) => updateProduct(key, { image: event.target.value || null })} placeholder="https://…" /></label>
                    <label>Subir imagen PNG, JPG o WebP<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (!file) return
                      if (file.size > 1_500_000) {
                        setError("La imagen debe pesar menos de 1,5 MB.")
                        event.target.value = ""
                        return
                      }
                      const reader = new FileReader()
                      reader.onload = () => updateProduct(key, { image: String(reader.result) })
                      reader.readAsDataURL(file)
                    }} /></label>
                    {product.image && <img className="admin-product-preview" src={product.image} alt={`Vista previa: ${product.name || "nuevo producto"}`} />}
                  </div>
                  <div className="admin-product-actions"><button className="admin-add" type="button" disabled={busy} onClick={() => void saveProduct(product)}><Save size={14} /> Guardar</button><button className="admin-delete" type="button" disabled={busy} aria-label={`Borrar ${product.name || "producto nuevo"}`} onClick={() => void deleteProduct(product)}><Trash2 size={15} /> Borrar</button></div>
                </article>
              })}
              {products.length === 0 && <p className="admin-hint">Todavía no hay productos. Agregá el primero para publicarlo en el catálogo.</p>}
            </div>
          </>}
          {activeTab === "oferta" && <>
            <div className="admin-panel-head"><div><h2>Ofertas de la semana</h2><p>Activá cada promoción y definí un precio menor al regular.</p></div></div>
            <div className="admin-offer-list">{products.map((product) => {
              const key = productKey(product)
              return <article className="admin-offer-row" key={key}>
                <label className="admin-offer-toggle"><input type="checkbox" checked={product.offerEnabled} onChange={(event) => updateProduct(key, { offerEnabled: event.target.checked })} /><span>{product.name}<small>{product.brand} · Precio regular {money(product.price)}</small></span></label>
                <label className="admin-promo-price">Precio promocional (ARS)<input type="number" min="0" step="1" value={product.promoPrice ?? ""} onChange={(event) => updateProduct(key, { promoPrice: event.target.value === "" ? null : Number(event.target.value) })} placeholder="Ingresá un precio" /></label>
                <button className="admin-add" type="button" disabled={busy} onClick={() => void saveProduct(product)}><Save size={14} /> Guardar oferta</button>
              </article>
            })}</div>
          </>}
          {activeTab === "empresas" && <>
            <div className="admin-panel-head"><div><h2>Empresas que represento</h2><p>Marcas disponibles en el catálogo comercial.</p></div></div>
            <div className="admin-brand-list">{[["M", "Mutti", "Salsas y conservas de tomate italiano"], ["G", "Garofalo", "Pastas secas italianas"], ["FG", "Famiglia Gullo", "Productos alimenticios"]].map(([mark, name, description]) => <article className="admin-brand-item" key={name}><span className={`brand-mark ${name === "Mutti" ? "mark-tomato" : name === "Garofalo" ? "mark-navy" : "mark-olive"}`}>{mark}</span><span><b>{name}</b><small>{description}</small></span></article>)}</div>
          </>}
          {activeTab === "transferencia" && <>
            <div className="admin-panel-head"><div><h2>Datos de transferencia</h2><p>Guardados de forma privada para compartirlos manualmente con cada cliente.</p></div></div>
            <div className="admin-fields"><label>Alias<input value={transfer.alias} maxLength={80} onChange={(event) => setTransfer((current) => ({ ...current, alias: event.target.value }))} placeholder="Ej. MIGUEL.JAUBET" /></label><label>CBU<input value={transfer.cbu} onChange={(event) => setTransfer((current) => ({ ...current, cbu: event.target.value.replace(/\D/g, "").slice(0, 22) }))} placeholder="22 dígitos" inputMode="numeric" maxLength={22} /></label><label>Titular de la cuenta<input value={transfer.holder} maxLength={120} onChange={(event) => setTransfer((current) => ({ ...current, holder: event.target.value }))} /></label></div>
            <button className="admin-add admin-save-button" type="button" disabled={busy || (transfer.cbu !== "" && transfer.cbu.length !== 22)} onClick={() => void saveTransfer()}><Save size={14} /> Guardar datos</button>
            <p className="admin-hint">Los datos bancarios no se publican en el catálogo ni en las respuestas públicas de la API.</p>
          </>}
          {error && <p className="admin-error" role="alert">{error}</p>}
          {notice && <p className="admin-message" role="status"><Check size={14} /> {notice}</p>}
        </section>
        <Link className="admin-back" href="/"><ArrowLeft size={14} /> Volver al sitio público</Link>
      </div>
    </main>
    <AdminAssistant />
    </>
  )
}
