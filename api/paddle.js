// Public sandbox configuration and optional read-only transaction check.
// Never return the server API key, customer data or a production license.
module.exports = async function paddle(req,res) {
  res.setHeader('Cache-Control','no-store')
  const send = (code,body) => res.status(code).json(body)
  const token = process.env.PADDLE_SANDBOX_CLIENT_TOKEN || ''
  const prices = {
    monthly: process.env.PADDLE_SANDBOX_MONTHLY_PRICE_ID || '',
    annual: process.env.PADDLE_SANDBOX_ANNUAL_PRICE_ID || ''
  }
  const ready = /^test_[a-zA-Z0-9]{10,}$/.test(token) &&
    prices.monthly !== prices.annual &&
    Object.values(prices).every(id => /^pri_[a-z0-9]{26}$/.test(id))
  const key = process.env.PADDLE_SANDBOX_API_KEY || ''
  const canVerify = key.startsWith('pdl_sdbx_apikey_')
  if(!ready) return send(503,{ready:false})
  if(req.method === 'GET') return send(200,{ready,token,prices,canVerify})
  if(req.method !== 'POST') return send(405,{error:'method'})
  if(!canVerify) return send(503,{error:'verification_disabled'})
  const {transaction,plan,attempt} = req.body || {}
  if(!/^application\/json\b/i.test(req.headers['content-type'] || '') ||
     typeof plan !== 'string' || !Object.hasOwn(prices,plan) ||
     typeof transaction !== 'string' || !/^txn_[a-z0-9]{26}$/.test(transaction) ||
     typeof attempt !== 'string' || !/^[a-f0-9-]{36}$/.test(attempt))
    return send(400,{error:'invalid'})
  try {
    const response = await fetch('https://sandbox-api.paddle.com/transactions/'+transaction,{
      headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(5000)
    })
    if(!response.ok) return send(502,{error:'provider'})
    const {data} = await response.json()
    const item = data?.items?.[0]
    if(data?.id !== transaction || data.custom_data?.attempt !== attempt ||
       data.custom_data?.plan !== plan || data.items?.length !== 1 ||
       item?.quantity !== 1 || item?.price?.id !== prices[plan] ||
       item.price.billing_cycle !== null || item.price.unit_price?.currency_code !== 'USD' ||
       item.price.unit_price.amount !== (plan === 'monthly' ? '299' : '1999') ||
       data.subscription_id != null)
      return send(409,{error:'mismatch'})
    if(data.status === 'paid' || data.status === 'ready') return send(202,{verified:false})
    return data.status === 'completed' ? send(200,{verified:true}) : send(409,{error:'incomplete'})
  } catch { return send(502,{error:'provider'}) }
}
