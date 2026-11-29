const gatewaySetupUrl = "https://vercel.com/tycdiablos-projects/~/ai?modal=add-credit-card"

export function aiGatewayErrorMessage(error: unknown, fallback: string) {
  const message = error instanceof Error ? `${error.message} ${String(error.cause ?? "")}` : String(error)
  if (/credit card on file|customer_verification_required/i.test(message)) {
    return `La IA no está habilitada para este equipo: Vercel AI Gateway requiere agregar una tarjeta de crédito para procesar solicitudes. Configurala acá: ${gatewaySetupUrl}`
  }
  return fallback
}
