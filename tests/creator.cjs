const assert=require('node:assert/strict'),handler=require('../api/creator'),crypto=require('crypto')
const transaction='txn_'+'a'.repeat(26),secret='b'.repeat(64),installation=crypto.createHash('sha256').update(secret).digest('hex')
async function run(method,body){
 let ans
 await handler({method,body},{setHeader(){},status(code){return {json(data){ans={code,data}}}}})
 return ans
}
async function main(){
 assert.equal((await run('GET')).data.ready,false)
 Object.assign(process.env,{PADDLE_CLIENT_TOKEN:'live_mock',PADDLE_API_KEY:'pdl_live_apikey_mock',CREATOR_ENABLED:'true',VERCEL_ENV:'production'})
 const config=(await run('GET')).data
 assert(config.ready && !JSON.stringify(config).includes('apikey'))
 const subid='sub_'+'c'.repeat(26)
 for(const id of Object.values(config.prices)){
 const row={custom_data:{installation},customer_id:'user',items:[{quantity:1,price:{id,product_id:'pro_01mb3ecfxqfr6s3p3k1h2atm7t'}}]}
 const tx={...row,id:transaction,status:'completed',subscription_id:subid}
 const sub={...row,id:subid,current_billing_period:{ends_at:new Date(Date.now()+3600000).toISOString()},status:'trialing'}
 global.fetch=async url=>({ok:true,json:async()=>({data:url.includes('/subscriptions/')?sub:url.includes('transactions?')?[tx]:tx})})
 const test=async code=>assert.equal((await run('POST',{transaction,secret})).code,code)
 await test(200);sub.status='active';await test(200)
 for (const status of ['canceled','paused','past_due']) {sub.status=status;await test(403)}
 sub.status='active';tx.adjustments=[{action:'refund',status:'approved'}];await test(403);tx.adjustments=[]
 assert.equal((await run('POST',{transaction,secret:'d'.repeat(64)})).code,403)
 tx.status='pending';await test(403);tx.status='completed'
 sub.current_billing_period.ends_at='2020-01-01';await test(403)
 global.fetch=async()=>{throw Error()};await test(503)
 }
 console.log('Both price IDs passed access and denial tests')
}
main().catch(e=>{console.error(e);process.exitCode=1})
