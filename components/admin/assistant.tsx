"use client"

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react"
import { Bot, LoaderCircle, Send, Sparkles, X } from "lucide-react"

type Message = { role: "user" | "assistant"; content: string }

const suggestions = [
  "¿Cómo cambio el precio de un producto?",
  "¿Cómo cargo una lista desde PDF?",
  "¿Cómo activo una oferta?",
]

export function AdminAssistant() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "¡Hola, Miguel Ángel! Soy el asistente del panel. Puedo guiarte para administrar productos, precios, ofertas y datos de transferencia.",
    },
  ])
  const transcriptRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" })
  }, [messages, busy, open])

  async function send(text: string) {
    const content = text.trim()
    if (!content || busy) return

    const next = [...messages, { role: "user" as const, content }].slice(-25)
    setMessages(next)
    setDraft("")
    setBusy(true)

    try {
      const response = await fetch("/api/admin/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-6) }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error ?? "No pude conectarme con el asistente.")
      setMessages((current) => [...current, { role: "assistant" as const, content: result.reply }].slice(-25))
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant" as const,
          content: error instanceof Error ? error.message : "No pude responder. Probá otra vez en un momento.",
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void send(draft)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <div className="admin-ai-widget">
      {open && (
        <section className="admin-ai-panel" aria-label="Asistente de Miguel Ángel Jaubet">
          <header className="admin-ai-header">
            <span className="admin-ai-avatar" aria-hidden="true"><Bot /></span>
            <div><strong>Asistente del panel</strong><small>Guía paso a paso para tu sitio</small></div>
            <button type="button" className="admin-ai-close" onClick={() => setOpen(false)} aria-label="Cerrar asistente"><X /></button>
          </header>
          <div className="admin-ai-transcript" ref={transcriptRef} role="log" aria-live="polite" aria-relevant="additions text">
            {messages.map((message, index) => (
              <div className={`admin-ai-message ${message.role}`} key={`${index}-${message.role}`}>
                <p>{message.content}</p>
              </div>
            ))}
            {busy && <div className="admin-ai-thinking" role="status"><LoaderCircle className="admin-ai-spinner" /> Preparando una respuesta…</div>}
            {messages.length === 1 && !busy && (
              <div className="admin-ai-suggestions" aria-label="Preguntas sugeridas">
                {suggestions.map((suggestion) => (
                  <button key={suggestion} type="button" onClick={() => void send(suggestion)}>{suggestion}</button>
                ))}
              </div>
            )}
          </div>
          <form className="admin-ai-composer" onSubmit={submit}>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribí tu consulta…"
              aria-label="Escribí una consulta para el asistente"
              rows={2}
              maxLength={1200}
            />
            <button type="submit" disabled={busy || !draft.trim()} aria-label="Enviar consulta"><Send /></button>
          </form>
        </section>
      )}
      <button
        type="button"
        className="admin-ai-launcher"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label={open ? "Cerrar asistente" : "Abrir asistente de administración"}
      >
        {open ? <X /> : <><Sparkles /><span>Asistente IA</span></>}
      </button>
    </div>
  )
}
