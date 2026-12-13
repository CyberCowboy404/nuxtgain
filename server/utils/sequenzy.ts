const SEQUENZY_SEND_URL = 'https://api.sequenzy.com/api/v1/transactional/send'

export interface SequenzyEmailInput {
  to: Array<{ email: string }>
  sender: {
    name: string
    email: string
  }
  subject: string
  template: string
}

export async function sendViaSequenzy(apiKey: string, options: SequenzyEmailInput) {
  const from = options.sender.name
    ? `${options.sender.name} <${options.sender.email}>`
    : options.sender.email
  const to = options.to.map(recipient => recipient.email)

  const response = await fetch(SEQUENZY_SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to,
      subject: options.subject,
      body: options.template,
    }),
  })

  const data = (await response.json().catch(() => null)) as {
    success?: boolean
    emailSendId?: string
    error?: string
  } | null

  if (!response.ok || data?.success === false) {
    const detail = data?.error || response.statusText || 'Unknown error'
    throw new Error(`Sequenzy send failed (${response.status}): ${detail}`)
  }

  return data
}
