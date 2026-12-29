// Copia o aplicativo ConstruOrça (raiz do repositório) para public/, antes do dev e do build.
import { cpSync, rmSync } from 'node:fs'
const destino = new URL('../public/construorca-app/', import.meta.url)
rmSync(destino, { recursive: true, force: true })
for (const f of ['index.html', 'anthropic-sdk.js', 'manifest.webmanifest', 'icons', 'vendor'])
  cpSync(new URL(`../../${f}`, import.meta.url), new URL(f, destino), { recursive: true })
