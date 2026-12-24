import nodemailer from 'nodemailer'

export const smtpConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_FROM)

export type Mail = { to: string; subject: string; text: string }
type Sender = (mail: Mail) => Promise<void>

const smtpSend: Sender = async (mail) => {
  const port = Number(process.env.SMTP_PORT) || 587
  const { SMTP_USER: user, SMTP_PASS: pass } = process.env
  await nodemailer
    .createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: user ? { user, pass } : undefined })
    .sendMail({ from: process.env.SMTP_FROM, ...mail })
}

const g = globalThis as unknown as { __mailSender?: Sender }
export const sendMail: Sender = (mail) => (g.__mailSender ?? smtpSend)(mail)
/** For tests. */
export const setMailSender = (s: Sender | undefined) => {
  g.__mailSender = s
}
