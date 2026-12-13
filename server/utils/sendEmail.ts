import brevo from '@getbrevo/brevo'
import consola from 'consola'
import type { H3Event } from 'h3'
import { sendViaSequenzy } from './sequenzy'

export interface SendEmailOptions {
  to: brevo.SendSmtpEmailToInner[]
  sender: {
    name: string
    email: string
  }
  subject: string
  template: string
}

export default async function (event: H3Event, options: SendEmailOptions) {
  const log = consola.withTag('Send Email:')
  const config = useRuntimeConfig(event)

  if (config.emailProvider === 'sequenzy') {
    if (!config.sequenzyApiKey) {
      throw new Error('NUXT_SEQUENZY_API_KEY is required when NUXT_EMAIL_PROVIDER=sequenzy')
    }
    const result = await sendViaSequenzy(config.sequenzyApiKey, options)
    log.info('Email sent successfully via Sequenzy:')
    return result
  }

  const apiInstance = new brevo.TransactionalEmailsApi()
  const apiKey = apiInstance.authentications.apiKey
  apiKey.apiKey = config.brevoKey

  const sendSmtpEmail = new brevo.SendSmtpEmail()

  sendSmtpEmail.subject = options.subject
  sendSmtpEmail.sender = options.sender
  sendSmtpEmail.to = options.to
  sendSmtpEmail.htmlContent = options.template

  const result = await apiInstance.sendTransacEmail(sendSmtpEmail)

  if (result) {
    log.info('Email sent successfully:')
    return result
  }
}
