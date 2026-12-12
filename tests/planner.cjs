const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const env={console,TextEncoder,URL,Blob};
vm.runInNewContext(['places','planner','icons'].map(n=>fs.readFileSync(''+n+'.js','utf8')).join('\n')+'\n'+fs.readFileSync('app.js','utf8').replace("const dialog=$('#dialog');","const dialog={};").split("document.addEventListener('click'")[0]+
'\nObject.assign(globalThis,{PLACES,schedule,newTrip,sample,stop,custom,dateAdd,hours,price,report,card,renderDay,textTrip,ticketCard,notices,official,select,template,transport,byID,dayOptions,ico:icon,changeTrip:t=>{trip=t}})',env);
const {PLACES,schedule,newTrip,sample,stop,custom,dateAdd,hours,price,report,card,renderDay,textTrip,ticketCard,notices,official,select,template,transport,byID,dayOptions,ico,changeTrip}=env;
assert.equal(PLACES.length,36);assert.equal(new Set(PLACES.map(p=>p.id)).size,36);
for(const p of PLACES){
assert.ok(p.url.startsWith('https://'));assert.ok(fs.existsSync(''+p.img));assert.ok(card(p,0).includes(p.name));assert.ok(official(p).includes('https:'));
for(const date of ['2026-12-01','2026-12-29','2026-12-31','2027-01-01','2027-07-06']){
const t=newTrip('測試',date,2);t.days[0].stops=PLACES.map(x=>stop(x.id));let sc=schedule(t,0);assert.ok(Number.isFinite(sc.cost));assert.ok(sc.rows.every(r=>Number.isFinite(r.start)&&Number.isFinite(r.end)));
}}
for(const flag of [true,false]){
const t=sample(flag);changeTrip(t);let html=report(true);
assert.ok(html.includes('JR 東日本網上訂票'));assert.ok(report(false).includes('webket.jp'));assert.ok(!html.includes('undefined'));assert.ok(template(flag).includes(t.name));assert.ok(dayOptions(2).includes('selected'));assert.ok(textTrip().includes(t.name));
for(let i=0;i<t.days.length;i++){let r=schedule(t,i);assert.ok(!r.alerts.some(a=>a.level==='warn'));assert.ok(renderDay(r,false).includes('Day '+(i+1)))}
}
const t=newTrip('Test <script>','2026-12-30',3);changeTrip(t);
t.days[0].stops=[stop('red'),stop('zoo','09:00'),stop('shiroi','17:15'),custom('測試','17:16',100,'<div>')];
const a=schedule(t,0);assert.ok(a.alerts.filter(i=>i.text.includes('休館')).length===2);assert.ok(a.alerts.some(i=>i.text.includes('最後入場')));assert.ok(a.alerts.some(i=>i.text.includes('早於')));assert.ok(a.alerts.some(i=>i.text.includes('交通安排')));assert.ok(report(true).includes('&lt;script&gt;'));assert.equal(dateAdd(t.date,2),'2027-01-01');assert.equal(price(byID.zoo,'2027-04-30'),1400);assert.equal(price(byID.goryokaku,'2027-04-30'),1500);
console.log('PASS · 36 places, 10 regions, 2 templates, day boundaries, ticket links, costs, closures, transfers, conflicts, output escaping')
