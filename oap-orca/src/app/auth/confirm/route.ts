import type { EmailOtpType } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
import { SITE } from '@/lib/site'
import { supabaseUsuario } from '@/lib/supabase/server'
import { caminhoInterno } from '@/lib/validacao'

/** Destino dos links de confirmação de e-mail e de nova senha. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const supabase = await supabaseUsuario()
  const token_hash = q.get('token_hash')
  const type = q.get('type') as EmailOtpType | null
  const code = q.get('code')

  let ok = false
  if (token_hash && type) ok = !(await supabase.auth.verifyOtp({ token_hash, type })).error
  else if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error

  const destino = type === 'recovery' ? '/nova-senha' : caminhoInterno(q.get('next'))
  return NextResponse.redirect(new URL(ok ? destino : '/login?link=invalido', SITE))
}
