const {test}=require('node:test')
const assert=require('node:assert/strict')
const handler=require('../api/paddle')
const monthly='pri_'+'a'.repeat(26), annual='pri_'+'b'.repeat(26)
const txn='txn_'+'c'.repeat(26), attempt=crypto.randomUUID()
const request={transaction:txn,plan:'monthly',attempt}
const item={price:{id:monthly,billing_cycle:null,unit_price:{currency_code:'USD',amount:'299'}},quantity:1}
const good={id:txn,custom_data:{attempt,plan:'monthly'},status:'completed',items:[item]}
async function call(body){
 const res={setHeader(){},status(s){this.code=s;return this},json(obj){return [this.code,obj]}}
 return handler({method:body?'POST':'GET',body,headers:{'content-type':'application/json'}},res)
}
test('sandbox configuration and transaction checks',async t=>{
 const key='pdl_sdbx_apikey_'+crypto.randomUUID()
 Object.assign(process.env,{PADDLE_SANDBOX_CLIENT_TOKEN:'live_invalid',PADDLE_SANDBOX_MONTHLY_PRICE_ID:monthly,PADDLE_SANDBOX_ANNUAL_PRICE_ID:annual,PADDLE_SANDBOX_API_KEY:''})
 assert.equal((await call())[0],503)
 process.env.PADDLE_SANDBOX_CLIENT_TOKEN='test_123456789012'
 assert.equal((await call(request))[0],503)
 process.env.PADDLE_SANDBOX_API_KEY=key
 const [code,config]=await call()
 assert.equal(code,200)
 assert.deepEqual(config.prices,{monthly,annual})
 assert.ok(!JSON.stringify(config).includes(key))
 assert.equal((await call({...request,transaction:'../'}))[0],400)
 let data=good
 t.mock.method(global,'fetch',async (url,options)=>{
   assert.equal(url,'https://sandbox-api.paddle.com/transactions/'+txn)
   assert.equal(options.headers.Authorization,'Bearer '+key)
   return Response.json({data})
 })
 assert.deepEqual(await call(request),[200,{verified:true}])
 for(const change of [{custom_data:{}},{subscription_id:'sub_x'},{status:'canceled'},{items:[]},{items:[item,item]},{items:[{...item,quantity:2}]},{items:[{...item,price:{...item.price,id:annual}}]}]){
   data={...good,...change}
   assert.equal((await call(request))[0],409)
 }
 data={...good,status:'paid'}
 assert.equal((await call(request))[0],202)
})

test('sandbox overlay handles missing config, decline, close, both plans and completion',async()=>{
 const run=async ready=>{
   const elements={button:{disabled:true},fieldset:{querySelector:()=>({value:plan})},'#status':{}}
   let plan='monthly',mode,cb,opened
   const context={crypto,AbortSignal,setTimeout,clearTimeout,document:{getElementById:id=>elements['#'+id],querySelector:s=>elements[s]},
     fetch:async()=>Response.json({ready,token:'test_example',prices:{monthly,annual}}),
     window:{Paddle:{Environment:{set(v){mode=v}},Initialize(o){cb=o.eventCallback},Checkout:{open(o){opened=o;cb({name:'checkout.loaded'})}}}}}
   require('node:vm').runInNewContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'../checkout/checkout.js'),'utf8'),context)
   await new Promise(resolve=>setImmediate(resolve))
   assert.equal(elements.button.disabled,!ready)
   if(!ready)return
   await elements.button.onclick()
   assert.equal(mode,'sandbox')
   assert.equal(opened.items[0].priceId,monthly)
   cb({name:'checkout.payment.failed'})
   assert.match(elements['#status'].textContent,/declined/)
   cb({name:'checkout.closed'})
   assert.equal(elements.button.disabled,false)
   plan='annual'
   await elements.button.onclick()
   assert.equal(opened.items[0].priceId,annual)
   cb({name:'checkout.completed',data:{transaction_id:txn}})
   cb({name:'checkout.closed'})
   assert.match(elements['#status'].textContent,/No pass/)
 }
 await run(false)
 await run(true)
})
