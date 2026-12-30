(() => {
  const buttons = document.querySelectorAll('[data-term]')
  const link = document.querySelector('#upgrade')
  const localized = {}
  function select(term) {
    const annual = term === 'annual'
    for (const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.term === term))
    document.querySelector('#cost').textContent = annual ? '$19.99' : '$2.99'
    document.querySelector('#unit').textContent = annual ? 'USD per year after trial · Save $15.89' : 'USD per month after trial'
    if (localized[term]) {
      document.querySelector('#cost').textContent = localized[term]
      document.querySelector('#unit').textContent = (annual ? 'Per year' : 'Per month') + ' after trial · before applicable taxes'
      buttons[1].textContent='Annual'
    }
    link.href = '/checkout/?term=' + term
  }
  for (const b of buttons) b.onclick = () => select(b.dataset.term)
  fetch('/api/creator').then(r=>r.json()).then(config=>{
    if (!config.ready) return
    document.querySelector('#offer').textContent = 'See local pricing at checkout. Start in the extension to connect your browser.'
    link.hidden = false
    const script = document.createElement('script')
    script.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'
    script.onload = async () => {
      try {
        Paddle.Initialize({token:config.token})
        const items = Object.values(config.prices).map(priceId=>({priceId,quantity:1}))
        const preview = await Paddle.PricePreview({items})
        for (const item of preview.data.details.lineItems) {
          const term = Object.keys(config.prices).find(k=>config.prices[k]===item.price.id)
          if (term) localized[term] = item.formattedTotals.subtotal
        }
        select(document.querySelector('[data-term][aria-pressed=true]').dataset.term)
      } catch { /* Keep the USD reference prices when preview is unavailable. */ }
    }
    document.head.append(script)
  }).catch(()=>{})
})()
