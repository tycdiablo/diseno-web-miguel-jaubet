"use client"

import { useEffect, useRef, useState, type ChangeEvent } from "react"
import { FileUp, LoaderCircle, Sparkles, X } from "lucide-react"

const brands = ["Mutti", "Garofalo", "Famiglia Gullo"] as const

type Brand = (typeof brands)[number]
type ImportRow = {
  action: "new" | "update"
  productId?: number
  oldPrice?: number
  name: string
  size: string
  price: number
  category: string
  selected: boolean
  priceText: string
}
type ApplyResult = { created: number; updated: number; skipped: number }

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(path, init)
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error ?? "No se pudo completar la solicitud.")
  return result as T
}

const formatPrice = (value: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(value)

export function PdfPriceImporter({ onImported }: { onImported: (result: ApplyResult) => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [brand, setBrand] = useState<Brand>(brands[0])
  const [file, setFile] = useState<File | null>(null)
  const [phase, setPhase] = useState<"upload" | "reading" | "review" | "saving">("upload")
  const [rows, setRows] = useState<ImportRow[]>([])
  const [error, setError] = useState("")
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  function close() {
    setOpen(false)
    setPhase("upload")
    setRows([])
    setFile(null)
    setError("")
  }

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null
    setFile(selected)
    setError("")
  }

  async function analyze() {
    if (!file) {
      setError("Elegí primero el archivo PDF.")
      return
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("El archivo tiene que ser un PDF.")
      return
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("El PDF supera el límite de 4 MB.")
      return
    }

    setError("")
    setPhase("reading")
    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("brand", brand)
      const result = await request<{ rows: Omit<ImportRow, "selected" | "priceText">[] }>("/api/admin/import", {
        method: "POST",
        body: formData,
      })
      if (!result.rows.length) {
        setError("No encontramos productos con precio en ese PDF. Probá con otro archivo.")
        setPhase("upload")
        return
      }
      setRows(result.rows.map((row) => ({ ...row, selected: true, priceText: String(row.price) })))
      setPhase("review")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo leer el PDF.")
      setPhase("upload")
    }
  }

  function updateRow(index: number, patch: Partial<ImportRow>) {
    setRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row))
  }

  async function apply() {
    const selected = rows.filter((row) => row.selected).map((row) => ({
      action: row.action,
      ...(row.productId ? { productId: row.productId } : {}),
      name: row.name,
      size: row.size,
      category: row.category,
      price: Number(row.priceText),
    }))
    if (!selected.length) {
      setError("Seleccioná al menos un producto para aplicar.")
      return
    }
    if (selected.some((row) => !Number.isSafeInteger(row.price) || row.price < 1 || row.price > 999_999_999)) {
      setError("Revisá los precios: deben ser números enteros mayores que cero.")
      return
    }

    setError("")
    setPhase("saving")
    try {
      const result = await request<ApplyResult>("/api/admin/import/apply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ brand, rows: selected }),
      })
      await onImported(result)
      close()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron guardar los cambios.")
      setPhase("review")
    }
  }

  const selectedCount = rows.filter((row) => row.selected).length
  const newCount = rows.filter((row) => row.action === "new").length
  const updatedCount = rows.length - newCount

  return (
    <>
      <button type="button" className="admin-import-button" onClick={() => setOpen(true)}>
        <FileUp aria-hidden="true" /> Cargar lista desde PDF
      </button>
      {open && (
        <dialog
          ref={dialogRef}
          className="admin-pdf-dialog"
          aria-labelledby="pdf-import-title"
          onCancel={(event) => { event.preventDefault(); close() }}
          onClose={() => setOpen(false)}
        >
          <header className="admin-pdf-header">
            <div><span className="admin-pdf-icon"><Sparkles aria-hidden="true" /></span><div><span className="admin-pdf-kicker">ASISTENTE DE PRECIOS</span><h2 id="pdf-import-title">Importar lista desde PDF</h2></div></div>
            <button type="button" className="admin-pdf-close" onClick={close} aria-label="Cerrar importador"><X /></button>
          </header>
          {(phase === "upload" || phase === "reading") && (
            <div className="admin-pdf-content">
              <p className="admin-pdf-intro">Claude lee la lista y prepara los cambios. Vas a poder revisar y corregir cada precio antes de guardar.</p>
              <label className="admin-pdf-field">Empresa de la lista
                <select value={brand} onChange={(event) => setBrand(event.target.value as Brand)} disabled={phase === "reading"}>
                  {brands.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </label>
              <div className="admin-pdf-field">
                <span>Archivo PDF <small>Máximo 4 MB</small></span>
                <button type="button" className="admin-pdf-file" onClick={() => fileRef.current?.click()} disabled={phase === "reading"}>
                  <FileUp aria-hidden="true" /><span>{file?.name ?? "Elegí un archivo PDF"}</span>
                </button>
                <input ref={fileRef} className="admin-pdf-hidden" type="file" accept="application/pdf,.pdf" onChange={selectFile} aria-label="Elegir archivo PDF" />
              </div>
              {error && <p className="admin-pdf-error" role="alert">{error}</p>}
              <button type="button" className="admin-pdf-primary" onClick={() => void analyze()} disabled={phase === "reading"}>
                {phase === "reading" ? <><LoaderCircle className="admin-ai-spinner" /> Leyendo el PDF…</> : "Leer lista de precios"}
              </button>
            </div>
          )}
          {(phase === "review" || phase === "saving") && (
            <div className="admin-pdf-content">
              <p className="admin-pdf-intro">Revisá lo que detectó Claude. Solo se guardan los productos seleccionados.</p>
              <div className="admin-pdf-review-toolbar">
                <span>{newCount} nuevos · {updatedCount} precios a actualizar</span>
                <div><button type="button" onClick={() => setRows((current) => current.map((row) => ({ ...row, selected: true })))}>Seleccionar todos</button><button type="button" onClick={() => setRows((current) => current.map((row) => ({ ...row, selected: false })))}>Ninguno</button></div>
              </div>
              <ul className="admin-pdf-rows">
                {rows.map((row, index) => (
                  <li className={`admin-pdf-row ${row.selected ? "" : "is-unselected"}`} key={`${row.productId ?? "new"}-${index}`}>
                    <input type="checkbox" checked={row.selected} onChange={(event) => updateRow(index, { selected: event.target.checked })} aria-label={`Incluir ${row.name} ${row.size}`} />
                    <div className="admin-pdf-product"><strong>{row.name}</strong><span>{row.size || "Sin presentación"} · {row.category}</span><small>{row.action === "new" ? "Producto nuevo" : `Precio anterior: ${formatPrice(row.oldPrice ?? 0)}`}</small></div>
                    <label className="admin-pdf-price">Precio nuevo (ARS)<input type="number" min="1" max="999999999" step="1" inputMode="numeric" value={row.priceText} onChange={(event) => updateRow(index, { priceText: event.target.value })} aria-label={`Precio nuevo de ${row.name}`} /></label>
                  </li>
                ))}
              </ul>
              {error && <p className="admin-pdf-error" role="alert">{error}</p>}
              <div className="admin-pdf-actions">
                <button type="button" className="admin-pdf-primary" onClick={() => void apply()} disabled={phase === "saving" || selectedCount === 0}>
                  {phase === "saving" ? <><LoaderCircle className="admin-ai-spinner" /> Guardando…</> : `Aplicar cambios (${selectedCount})`}
                </button>
                <button type="button" className="admin-pdf-secondary" onClick={() => { setPhase("upload"); setRows([]); setError("") }} disabled={phase === "saving"}>Elegir otro PDF</button>
              </div>
            </div>
          )}
        </dialog>
      )}
    </>
  )
}
