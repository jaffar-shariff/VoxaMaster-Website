const { createHash } = require('node:crypto')
const prices = {
  monthly: 'pri_01mb3ernc38w286a6wnwmv2e0h',
  annual: 'pri_01mb3f0y26s1s686w33d0beay1'
}
const product = 'pro_01mb3ecfxqfr6s3p3k1h2atm7t'
const validItem = row => row.items?.length === 1 && row.items[0].quantity === 1 &&
  row.items[0].price?.product_id === product && Object.values(prices).includes(row.items[0].price.id)

async function read(path) {
  const r = await fetch('https://api.paddle.com/' + path, {
    headers: { Authorization: 'Bearer ' + process.env.PADDLE_API_KEY },
    signal: AbortSignal.timeout(4500), redirect: 'error'
  })
  if (!r.ok) throw new Error('Verification unavailable')
  return (await r.json()).data
}

module.exports = async (req,res) => {
  res.setHeader('Cache-Control','private, no-store')
  const send = (status,data={}) => res.status(status).json(data)
  const { PADDLE_API_KEY:key, PADDLE_CLIENT_TOKEN:token, CREATOR_ENABLED:enabled, VERCEL_ENV } = process.env
  const production = VERCEL_ENV === 'production' && key?.startsWith('pdl_live_apikey_')
  if (req.method === 'GET') {
    if (!production || enabled !== 'true' || !token?.startsWith('live_')) return send(200,{ready:false})
    return send(200,{ready:true,token,prices})
  }
  if (req.method !== 'POST') return send(405)
  if (!production) return send(503)
  const {transaction,secret} = req.body || {}
  if (typeof transaction !== 'string' || !/^txn_[a-z0-9]{26}$/.test(transaction) ||
      typeof secret !== 'string' || !/^[a-f0-9]{64}$/.test(secret)) return send(400)
  const binding = createHash('sha256').update(secret).digest('hex')
  try {
    const tx = await read('transactions/' + transaction)
    if (tx.id !== transaction || tx.status !== 'completed' || tx.custom_data?.installation !== binding ||
        !validItem(tx) || !/^sub_[a-z0-9]{26}$/.test(tx.subscription_id)) return send(403)
    const id = tx.subscription_id
    const [sub,rows] = await Promise.all([
      read('subscriptions/' + id),
      read('transactions?subscription_id=' + id + '&status=completed&include=adjustments&order_by=created_at%5BDESC%5D&per_page=1')
    ])
    const until = Date.parse(sub.current_billing_period?.ends_at)
    const latest = rows[0]
    if (sub.id !== id || sub.customer_id !== tx.customer_id || sub.custom_data?.installation !== binding ||
        !['trialing','active'].includes(sub.status) || !(until > Date.now()) || !validItem(sub) ||
        latest?.subscription_id !== id || latest.status !== 'completed' || !validItem(latest) ||
        latest.adjustments?.some(a=>['refund','chargeback','chargeback_warning'].includes(a.action) &&
          !['rejected','reversed'].includes(a.status))) return send(403)
    return send(200,{until})
  } catch { return send(503) }
}
