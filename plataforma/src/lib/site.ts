export const SITE = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '')
export const CONTATO_EMAIL = process.env.NEXT_PUBLIC_CONTATO_EMAIL || ''
export const CONTATO_WHATSAPP = process.env.NEXT_PUBLIC_CONTATO_WHATSAPP || ''
export const LOGO_URL = '/logo.png'
/** Pasta com o aplicativo ConstruOrça, copiado da raiz do repositório por scripts/copiar-app.mjs. */
export const APP_URL = '/construorca-app/index.html'
