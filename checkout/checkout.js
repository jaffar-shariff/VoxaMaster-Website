'use strict'
const button = document.querySelector('button')
const plans = document.querySelector('fieldset')
const message = text => document.getElementById('status').textContent = text
let config, active, initialized = false, timer
const lock = state => { button.disabled = plans.disabled = state }
function reset(text) {
  clearTimeout(timer)
  active = null
  lock(false)
  message(text)
}
async function verify(transaction, order) {
  const fallback = 'Test checkout finished. Confirm the transaction in Paddle Sandbox. No pass was issued.'
  if (!config.canVerify || !transaction) return message(fallback)
  message('Checking the sandbox transaction…')
  try {
    for (let i=0;i<5;i++) {
      const res = await fetch('/api/paddle',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({transaction,plan:order.plan,attempt:order.attempt}),
        signal:AbortSignal.timeout(8000)
      })
      if (res.status === 202) {
        await new Promise(resolve=>setTimeout(resolve,1500))
        continue
      }
      if (res.ok && (await res.json()).verified === true)
        return message('Sandbox payment verified. No charge or pass was issued.')
      break
    }
  } catch {}
  message('Could not verify the test payment. Check Paddle Sandbox before retrying.')
}
function onEvent(event) {
  if (!active) return
  switch (event.name) {
    case 'checkout.loaded':
      clearTimeout(timer)
      message('Test checkout is open.')
      break
    case 'checkout.payment.failed':
      message('Test payment declined. Try another sandbox payment method.')
      break
    case 'checkout.closed':
      reset('Checkout closed. You can try again.')
      break
    case 'checkout.error':
      reset('Checkout unavailable. Check the sandbox prices and domain.')
      break
    case 'checkout.completed': {
      const order = active
      clearTimeout(timer)
      active = null
      button.textContent = 'Test finished'
      verify(event.data?.transaction_id,order)
      break
    }
  }
}
async function start() {
  try {
    const response = await fetch('/api/paddle',{cache:'no-store',signal:AbortSignal.timeout(8000)})
    if (!response.ok) throw Error()
    config = await response.json()
    if (!config.ready || !config.token.startsWith('test_')) throw Error()
    lock(false)
    message('Choose a pass to simulate a payment.')
  } catch { message('Sandbox checkout is not configured. The free demo is still available.') }
}
function loadPaddle() {
  if (window.Paddle) return Promise.resolve()
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://cdn.paddle.com/paddle/v2/paddle.js'
    script.onload=resolve
    script.onerror=()=>{script.remove();reject(Error())}
    document.head.append(script)
  })
}
button.onclick = async () => {
  if (button.disabled) return
  const plan=plans.querySelector(':checked').value
  const order={plan,attempt:crypto.randomUUID()}
  active=order
  lock(true)
  message('Opening Paddle Sandbox…')
  timer=setTimeout(()=>reset('Checkout timed out. Reload and try again.'),20000)
  try {
    await loadPaddle()
    if (active!==order) return
    if (!initialized) {
      window.Paddle.Environment.set('sandbox')
      window.Paddle.Initialize({token:config.token,eventCallback:onEvent})
      initialized=true
    }
    window.Paddle.Checkout.open({
      items:[{priceId:config.prices[plan],quantity:1}],
      settings:{displayMode:'overlay'},customData:order
    })
  } catch { reset('Paddle could not open. Check your connection and try again.') }
}
start()
