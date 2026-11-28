"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, Building2, Check, CreditCard, LockKeyhole, Package, Plus, Save, Trash2, Tag } from "lucide-react"

const demoProducts = [
  { name: "Passata di pomodoro · 700 g", brand: "Mutti", price: 4250 },
  { name: "Polpa finissima · 400 g", brand: "Mutti", price: 2890 },
  { name: "Spaghetti N°5 · 500 g", brand: "Garofalo", price: 4890 },
  { name: "Penne ziti rigate · 500 g", brand: "Garofalo", price: 4890 },
  { name: "Aceite de oliva extra virgen · 500 ml", brand: "Famiglia Gullo", price: 8750 },
]
const tabs = [
  { id: "productos", label: "Precios y productos", hint: "Actualizá el catálogo", icon: Package },
  { id: "oferta", label: "Oferta semanal", hint: "Activá una promoción", icon: Tag },
  { id: "empresas", label: "Empresas", hint: "Tus marcas representadas", icon: Building2 },
  { id: "transferencia", label: "Transferencia", hint: "Datos para tus clientes", icon: CreditCard },
]

export default function AdminPage() {
  const [unlocked, setUnlocked] = useState(false)
  const [password, setPassword] = useState("")
  const [error, setError] = useState(false)
  const [activeTab, setActiveTab] = useState("productos")
  const [products, setProducts] = useState(demoProducts)
  const [offerEnabled, setOfferEnabled] = useState(true)
  const [saved, setSaved] = useState(false)
  const [offerProduct, setOfferProduct] = useState(demoProducts[0].name)
  const [offerPrice, setOfferPrice] = useState("3890")
  const [alias, setAlias] = useState("")
  const [cbu, setCbu] = useState("")

  const save = () => { setSaved(true); window.setTimeout(() => setSaved(false), 2200) }
  if (!unlocked) return <main className="admin-page admin-login"><header className="admin-header"><Link className="admin-back" href="/"><ArrowLeft size={15}/> Volver al sitio</Link><span><LockKeyhole size={14}/> Acceso comercial</span></header><form className="login-card" onSubmit={e => { e.preventDefault(); if (password === "jaubet40") setUnlocked(true); else setError(true) }}><span className="login-lock"><LockKeyhole size={19}/></span><span className="eyebrow">ÁREA PRIVADA</span><h1>Hola, Miguel.</h1><p>Ingresá tu clave para administrar precios y ofertas.</p><label>Contraseña<input type="password" autoComplete="current-password" value={password} onChange={e => {setPassword(e.target.value);setError(false)}} placeholder="Tu contraseña" required/></label>{error && <span className="login-error">La clave ingresada no es correcta.</span>}<button className="button-primary button-wide">Ingresar <ArrowLeft className="login-arrow" size={15}/></button><small>Vista de demostración · Clave: jaubet40</small></form></main>

  return <main className="admin-page"><header className="admin-header"><Link className="wordmark" href="/"><span className="wordmark-emblem">MJ</span><span><strong>Miguel Jaubet</strong><small>REPRESENTANTE COMERCIAL</small></span></Link><span><LockKeyhole size={14}/> Panel de administración</span></header><div className="admin-wrap"><div className="admin-title"><div><span className="eyebrow">GESTIÓN COMERCIAL</span><h1>Tu espacio de trabajo</h1><p>Un lugar sencillo para mantener todo al día.</p></div><span className="admin-date">Mar del Plata · Administración</span></div><div className="admin-tabs" role="tablist" aria-label="Secciones de administración">{tabs.map(tab => <button key={tab.id} role="tab" aria-selected={activeTab === tab.id} className={`admin-tab ${activeTab === tab.id ? "active" : ""}`} onClick={() => setActiveTab(tab.id)}><tab.icon/><span>{tab.label}<small>{tab.hint}</small></span></button>)}</div><section className="admin-panel">
    {activeTab === "productos" && <><div className="admin-panel-head"><div><h2>Precios y productos</h2><p>Actualizá un precio y guardá los cambios.</p></div><button className="admin-add" onClick={() => setProducts(p => [...p, { name: "Nuevo producto", brand: "Mutti", price: 0 }])}><Plus size={15}/> Agregar producto</button></div><div className="admin-products">{products.map((p,i)=><div className="admin-product-row" key={`${p.name}-${i}`}><span><b>{p.name}</b><small>{p.brand}</small></span><label className="admin-price-input"><span className="sr-only">Precio de {p.name}</span><input type="number" min="0" value={p.price} onChange={e => setProducts(items => items.map((item,index) => index === i ? {...item,price:Number(e.target.value)} : item))}/></label><button onClick={save}><Save size={13}/> Guardar</button><button aria-label={`Borrar ${p.name}`} onClick={() => {if (window.confirm(`¿Querés borrar ${p.name}?`)) setProducts(items => items.filter((_,index)=>index!==i))}}><Trash2 size={14}/></button></div>)}</div>{saved && <div className="admin-message"><Check size={14}/> Cambios guardados en esta vista de demostración.</div>}</>}
    {activeTab === "oferta" && <><div className="admin-panel-head"><div><h2>Oferta de la semana</h2><p>Activá o pausá la promoción cuando quieras.</p></div></div><div className="admin-promo"><button className={`toggle-demo ${offerEnabled ? "on" : ""}`} role="switch" aria-checked={offerEnabled} aria-label="¿Hay oferta esta semana?" onClick={() => setOfferEnabled(!offerEnabled)}><span/></button><div><h3>¿Hay oferta esta semana?</h3><p>{offerEnabled ? "La promoción está visible en el catálogo." : "La promoción está pausada y no se verá en el sitio."}</p></div></div><div className="admin-fields"><label>Producto en oferta<select value={offerProduct} onChange={e => setOfferProduct(e.target.value)}>{products.map(p=><option key={p.name}>{p.name}</option>)}</select></label><label>Precio promocional (ARS)<input type="number" value={offerPrice} onChange={e=>setOfferPrice(e.target.value)}/></label></div><button className="admin-add admin-save-button" onClick={save}><Save size={14}/> Guardar oferta</button>{saved && <div className="admin-message"><Check size={14}/> Oferta actualizada en esta vista de demostración.</div>}</>}
    {activeTab === "empresas" && <><div className="admin-panel-head"><div><h2>Empresas que represento</h2><p>Las marcas que forman parte de tu cartera.</p></div><button className="admin-add" onClick={save}><Plus size={15}/> Agregar empresa</button></div><div className="admin-brand-list">{[["M","Mutti","Salsas y conservas de tomate italiano"],["G","Garofalo","Pastas secas italianas"],["FG","Famiglia Gullo","Productos alimenticios"]].map(([mark,name,desc])=><article className="admin-brand-item" key={name}><span className={`brand-mark ${name === "Mutti" ? "mark-tomato" : name === "Garofalo" ? "mark-navy" : "mark-olive"}`}>{mark}</span><span><b>{name}</b><small>{desc}</small></span></article>)}</div><p className="admin-hint">¿Se suma una nueva marca? Agregala acá para tenerla presente en tu cartera comercial. La edición está disponible en esta vista de demostración.</p>{saved && <div className="admin-message"><Check size={14}/> Listo, guardamos la acción en esta vista de demostración.</div>}</>}
    {activeTab === "transferencia" && <><div className="admin-panel-head"><div><h2>Datos de transferencia</h2><p>Se comparten directamente con el cliente al confirmar el pedido.</p></div></div><div className="admin-fields"><label>Alias<input value={alias} onChange={e=>setAlias(e.target.value)} placeholder="Ej. MIGUEL.JAUBET"/></label><label>CBU<input value={cbu} onChange={e=>setCbu(e.target.value)} placeholder="Ingresá los 22 dígitos" inputMode="numeric" maxLength={22}/></label><label>Titular de la cuenta<input defaultValue="Miguel Jaubet"/></label></div><button className="admin-add admin-save-button" onClick={save}><Save size={14}/> Guardar datos</button>{saved && <div className="admin-message"><Check size={14}/> Datos guardados en esta vista de demostración.</div>}<p className="admin-hint">Por seguridad, nunca compartimos datos bancarios antes de confirmar el pedido con vos.</p></>}
  </section><p className="admin-hint">Los cambios de este panel son una demostración visual y no se guardan al cerrar la página. Para habilitar la gestión real hace falta conectar el panel a una base de datos y protegerlo con autenticación segura.</p><Link className="admin-back" href="/"><ArrowLeft size={14}/> Volver al sitio público</Link></div></main>
}
