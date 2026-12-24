/**
 * Payload normally starts on the first request. The autopilot's cron and the bot's long polling
 * must start with the server, so it is started here when either is switched on.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    if (process.env.AUTOPILOT_AUTORUN !== '1' && process.env.TELEGRAM_MODE !== 'polling') return
    const { getPayload } = await import('payload')
    const config = (await import('@payload-config')).default
    await getPayload({ config, cron: true }).catch((err) => console.error('Startup failed:', err))
  }
}
