import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireApiUser } from '@/lib/auth/api'
import { readJson } from '@/lib/auth/security'
import { SUPPORTED_CURRENCIES } from '@/lib/finance'
import { prisma } from '@/lib/prisma'

const settingsInput = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  currency: z.enum(SUPPORTED_CURRENCIES).optional(),
  theme: z.enum(['dark', 'light']).optional(),
}).strict().refine((value) => Object.keys(value).length > 0)

export async function GET(request: Request) {
  const auth = await requireApiUser(request)
  if (!auth.user) return auth.response

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: auth.user.id },
    select: { name: true, currency: true, theme: true },
  })
  return NextResponse.json(
    { displayName: user.name, currency: user.currency, theme: user.theme },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function PATCH(request: Request) {
  const auth = await requireApiUser(request, true)
  if (!auth.user) return auth.response

  const parsed = settingsInput.safeParse(await readJson(request))
  if (!parsed.success) {
    return NextResponse.json({ error: 'ข้อมูลการตั้งค่าไม่ถูกต้อง' }, { status: 400 })
  }

  const { displayName, currency, theme } = parsed.data
  const user = await prisma.user.update({
    where: { id: auth.user.id },
    data: { name: displayName, currency, theme },
    select: { name: true, currency: true, theme: true },
  })
  return NextResponse.json(
    { displayName: user.name, currency: user.currency, theme: user.theme },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
