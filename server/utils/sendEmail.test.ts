import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { sendViaSequenzy } from './sequenzy'

describe('sendViaSequenzy', () => {
  const originalFetch = globalThis.fetch

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('posts transactional payload to Sequenzy API', async () => {
    let url = ''
    let init: RequestInit | undefined
    globalThis.fetch = (async (input: string | URL | Request, opts?: RequestInit) => {
      url = String(input)
      init = opts
      return new Response(JSON.stringify({ success: true, emailSendId: 'send_88' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }) as typeof fetch

    const res = await sendViaSequenzy('seq_live_test', {
      to: [{ email: 'user@example.com' }],
      sender: { name: 'NuxtGain', email: 'noreply@example.com' },
      subject: 'Offer',
      template: '<p>Hello</p>',
    })

    assert.equal(url, 'https://api.sequenzy.com/api/v1/transactional/send')
    assert.equal(res?.emailSendId, 'send_88')
    assert.deepEqual(JSON.parse(String(init?.body)), {
      from: 'NuxtGain <noreply@example.com>',
      to: ['user@example.com'],
      subject: 'Offer',
      body: '<p>Hello</p>',
    })
  })

  it('throws on API error without leaking key', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch

    await assert.rejects(
      () =>
        sendViaSequenzy('seq_live_secret_value', {
          to: [{ email: 'user@example.com' }],
          sender: { name: 'NuxtGain', email: 'noreply@example.com' },
          subject: 'Offer',
          template: '<p>Hello</p>',
        }),
      (err: Error) => {
        assert.match(err.message, /401/)
        assert.ok(!err.message.includes('seq_live_secret_value'))
        return true
      },
    )
  })
})
