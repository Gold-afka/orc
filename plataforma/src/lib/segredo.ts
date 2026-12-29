import 'server-only'
import { createHash, timingSafeEqual } from 'node:crypto'

/** Compara segredos sem revelar, pelo tempo de resposta, quantos caracteres estavam certos. */
export function confere(recebido: string | null, esperado: string | undefined) {
  if (!recebido || !esperado) return false
  const h = (v: string) => createHash('sha256').update(v).digest()
  return timingSafeEqual(h(recebido), h(esperado))
}
