import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const moduleUrl = (file) => pathToFileURL(path.resolve(file)).href
const users = new Map([
  ['user-a', { name: 'Alice', currency: 'THB', theme: 'dark' }],
  ['user-b', { name: 'Bob', currency: 'USD', theme: 'light' }],
])
let currentUser = 'user-a'
let mutationChecked = false

mock.module(moduleUrl('src/lib/auth/api.ts'), {
  namedExports: {
    requireApiUser: async (_request, mutating = false) => {
      mutationChecked = mutating
      return currentUser
        ? { user: { id: currentUser }, response: null }
        : { user: null, response: Response.json({ error: 'Unauthorized' }, { status: 401 }) }
    },
  },
})
mock.module(moduleUrl('src/lib/auth/security.ts'), {
  namedExports: { readJson: async (request) => request.json().catch(() => null) },
})
mock.module(moduleUrl('src/lib/prisma.ts'), {
  namedExports: {
    prisma: {
      user: {
        findUniqueOrThrow: async ({ where }) => ({ ...users.get(where.id) }),
        update: async ({ where, data }) => {
          const user = users.get(where.id)
          for (const [key, value] of Object.entries(data)) {
            if (value !== undefined) user[key] = value
          }
          return { ...user }
        },
      },
    },
  },
})

const { GET, PATCH } = await import('../src/app/api/settings/route.ts')
const getRequest = () => new Request('http://localhost/api/settings')
const patchRequest = (value) => new Request('http://localhost/api/settings', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(value),
})

test('settings changes are isolated by authenticated account', async () => {
  currentUser = 'user-a'
  const updated = await PATCH(patchRequest({ displayName: '  New name  ', currency: 'EUR', theme: 'light' }))
  assert.equal(updated.status, 200)
  assert.equal(mutationChecked, true)
  assert.deepEqual(await updated.json(), { displayName: 'New name', currency: 'EUR', theme: 'light' })
  assert.deepEqual(await (await GET(getRequest())).json(), { displayName: 'New name', currency: 'EUR', theme: 'light' })

  currentUser = 'user-b'
  const other = await GET(getRequest())
  assert.equal(other.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await other.json(), { displayName: 'Bob', currency: 'USD', theme: 'light' })
})

test('updating the theme preserves the profile and currency', async () => {
  currentUser = 'user-a'
  const updated = await PATCH(patchRequest({ theme: 'dark' }))
  assert.deepEqual(await updated.json(), { displayName: 'New name', currency: 'EUR', theme: 'dark' })
})

test('invalid input cannot change settings or select another user', async () => {
  currentUser = 'user-a'
  for (const input of [
    { displayName: '   ' },
    { displayName: 'x'.repeat(81) },
    { currency: 'XYZ' },
    { theme: 'system' },
    { id: 'user-b', displayName: 'Injected' },
    {},
  ]) {
    assert.equal((await PATCH(patchRequest(input))).status, 400)
  }
  assert.deepEqual(users.get('user-b'), { name: 'Bob', currency: 'USD', theme: 'light' })
})

test('unauthenticated requests cannot read or change settings', async () => {
  currentUser = null
  assert.equal((await GET(getRequest())).status, 401)
  assert.equal((await PATCH(patchRequest({ theme: 'dark' }))).status, 401)
})
