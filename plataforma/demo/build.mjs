// Gera ../demo: a plataforma rodando inteira no navegador, para testar pelo GitHub Pages.
// Usa as telas e a migração reais. O PostgreSQL roda no próprio navegador (PGlite) e só o login,
// o pagamento e o envio de e-mail são simulados. Uso: npm run demo
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import postcss from '@tailwindcss/postcss'

const D = import.meta.dirname, SRC = new URL('../src/', import.meta.url).pathname
const troca = {
  'next/link': 'link.jsx', 'next/navigation': 'nav.js', 'next/cache': 'nav.js',
  '@supabase/supabase-js': 'servicos.js', '@/lib/supabase/server': 'servicos.js', '@/lib/supabase/navegador': 'servicos.js',
  '@/lib/asaas': 'servicos.js', '@/lib/sessao': 'sessao.js', '@/lib/site': 'site.js',
}
const saida = new URL('../../demo/', import.meta.url).pathname
rmSync(saida, { recursive: true, force: true })
await build({
  root: D, base: './', configFile: false, logLevel: 'warn', publicDir: false,
  css: { postcss: { plugins: [postcss({ base: SRC })] } },
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  resolve: { alias: [{ find: 'server-only', replacement: D + '/vazio.js' }] },
  plugins: [{
    name: 'demonstracao', enforce: 'pre',
    async resolveId(id, de) {
      const k = id.startsWith('./supabase/server') || id === './site' ? id.replace('./', '@/lib/') : id
      if (troca[k] && !(de ?? '').includes('/demo/site.js')) return `${D}/${troca[k]}`
      if (id.startsWith('@/')) return this.resolve(SRC + id.slice(2), de, { skipSelf: true })
    },
  }],
  oxc: { jsx: { runtime: 'automatic' } },
  build: { outDir: saida, emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 5000 },
})
// Os três arquivos do PostgreSQL vão compactados: 16 MB viram 5 MB para baixar.
const pg = new URL('../node_modules/@electric-sql/pglite/dist/', import.meta.url)
writeFileSync(saida + 'index.html', readFileSync(saida + 'index.html', 'utf8').replace('href="data:,"', 'href="../icons/icon-192.png"'))
for (const f of readdirSync(saida + 'assets')) if (/\.(wasm|data)$/.test(f)) rmSync(saida + 'assets/' + f)
for (const f of ['pglite.wasm', 'initdb.wasm', 'pglite.data']) writeFileSync(`${saida}assets/${f}.gz`, gzipSync(readFileSync(new URL(f, pg)), { level: 9 }))
