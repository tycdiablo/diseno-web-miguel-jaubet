export function aiProviderErrorMessage(error: unknown, fallback: string) {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return "Falta configurar GOOGLE_GENERATIVE_AI_API_KEY en las variables de entorno del proyecto."
  }

  const message = error instanceof Error ? `${error.message} ${String(error.cause ?? "")}` : String(error)
  if (/resource_exhausted|rate.?limit|quota|429/i.test(message)) {
    return "Se alcanzó el límite gratuito de Gemini. Esperá un momento y volvé a intentar."
  }
  if (/api.?key.*(invalid|not valid)|invalid.*api.?key|unauthorized/i.test(message)) {
    return "La clave de Gemini no es válida. Revisá GOOGLE_GENERATIVE_AI_API_KEY en las variables del proyecto."
  }
  return fallback
}
