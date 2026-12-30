const result = document.querySelector('#result')
const buy = document.querySelector('#buy')
const term = new URLSearchParams(location.search).get('term') === 'annual' ? 'annual' : 'monthly'
const extension = location.hash.slice(1)
const send = (type,transaction) => chrome.runtime.sendMessage(extension,{type,transaction})
let completed = false
async function activate(transaction) {
  completed = true
  buy.hidden = true
  result.textContent = 'Confirming your subscription. Keep this page open.'
  for (let attempt=0;attempt<6;attempt++) {
    try {
      const response = await send('creator-activate',transaction)
      if (response?.until > Date.now()) {
        result.textContent = 'Creator is active. Return to VoxaMaster and reopen Plan to see your access.'
        return
      }
    } catch {}
    await new Promise(resolve=>setTimeout(resolve,3000))
  }
  result.textContent = 'Verification is pending. Reopen Plan to retry. Do not pay again. Keep your Paddle confirmation email.'
}
async function start() {
  const config = await (await fetch('/api/creator')).json()
  if (!config.ready) {
    result.textContent = 'Creator is coming soon. Free exports are still available.'
    return
  }
  if (!/^[a-p]{32}$/.test(extension) || !window.chrome?.runtime?.sendMessage) {
    result.textContent = 'Open Plan in the VoxaMaster extension and choose Creator to link this browser.'
    return
  }
  const state = await send('creator-connect')
  if (state?.until > Date.now()) {result.textContent = 'Creator is already active.';return}
  if (!/^[a-f0-9]{64}$/.test(state?.installation || '')) throw Error()
  const script = document.createElement('script')
  script.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'
  await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.append(script)})
  Paddle.Initialize({token:config.token,eventCallback:event=>{
    if (event.name==='checkout.completed' && !completed) activate(event.data.transaction_id)
    if (!completed && ['checkout.closed','checkout.error','checkout.payment.failed'].includes(event.name)) {
      buy.disabled=false
      result.textContent='Checkout was closed or could not finish. Check your email before trying again.'
    }
  }})
  const items = [{priceId:config.prices[term],quantity:1}]
  const preview = await Paddle.PricePreview({items})
  const total = preview.data.details.lineItems[0].formattedTotals.total
  if (!total) throw Error()
  document.querySelector('#terms').textContent = 'Payment method required. After 7 days, renews at '+total+' '+term+' unless canceled. Confirm final taxes and currency in Paddle. Cancel through your Paddle email before the trial ends to avoid a charge.'
  result.textContent = 'Keep this page open until activation finishes.'
  buy.hidden=false
  buy.onclick=()=>{
    buy.disabled=true
    try { Paddle.Checkout.open({items,customData:{installation:state.installation},settings:{displayMode:'overlay',allowLogout:true}}) }
    catch {buy.disabled=false;result.textContent='Checkout could not open. Please retry later.'}
  }
}
start().catch(()=>{result.textContent='Unable to connect. Reopen Creator from the extension or try again later.'})
