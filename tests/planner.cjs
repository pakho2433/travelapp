const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const env={console,TextEncoder,URL,Blob};
vm.runInNewContext(['places','planner','icons'].map(n=>fs.readFileSync(''+n+'.js','utf8')).join('\n')+'\n'+fs.readFileSync('app.js','utf8').replace("const dialog=$('#dialog');","const dialog={};").split("document.addEventListener('click'")[0]+
'\nObject.assign(globalThis,{PLACES,ROUTES,journey,nearestTo,reviewPanel,routeMap,legBar,legList,legLine,reviewMap,resultsGrid,matches,nearOrigin,filterBy:(z,id="",city="",dist=15,order="")=>{zone=z;nearId=id;region=city;radius=dist;filter={order};return matches()},schedule,newTrip,sample,stop,custom,dateAdd,hours,price,report,card,renderDay,textTrip,ticketCard,notices,official,select,template,transport,byID,dayOptions,ico:icon,changeTrip:t=>{trip=t}})',env);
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

const {ROUTES,journey,nearestTo,reviewPanel,routeMap,legBar,legList,legLine,reviewMap,resultsGrid,filterBy,nearOrigin}=env;
let legs=0,walks=0;
assert.equal(new Set(PLACES.map(p=>p.google.source)).size,36);
for(const p of PLACES){
 const g=p.google;
 assert.ok(['市區','郊區'].includes(p.zone)&&p.district&&p.intro.length>12);
 assert.ok(g.rating>0&&g.rating<=5&&g.author&&g.count>0&&g.quote&&g.review);
 assert.ok(/^https:\/\/www\.google\.com\/maps\/reviews\/data=/.test(g.source));
 assert.ok(reviewMap(p).includes('query_place_id=ChIJ')&&g.via.startsWith('https://wanderlog.com/'));
 const html=reviewPanel(p);
 assert.ok(html.includes(g.source)&&html.includes(g.via)&&!html.includes('undefined'));
 for(const q of PLACES)if(p.id!==q.id){
  const from=journey(p,q),car=journey(p,q,'drive');
  assert.ok(ROUTES[p.id][q.id].every(x=>Number.isFinite(x)&&x>0));
  assert.ok(from.meters>0&&car.meters>0&&from.minutes>0&&car.minutes>0);
  assert.ok(routeMap(p,q).includes('travelmode='+(from.kind==='resort'?'walking':from.kind)));
  if(from.kind==='walking'){walks++;assert.ok(from.meters<=2000)}
  assert.ok(legLine(car).includes('米')||legLine(car).includes('公里'));legs++
 }
 const nearby=nearestTo(p,'transit');
 assert.ok(nearby.length===35&&nearby.every(({p:q,leg},i)=>q!==p&&(!i||nearby[i-1].leg.meters<=leg.meters)));
}
assert.equal(legs,1260);assert.equal(walks,48);
assert.equal(filterBy('city').length+filterBy('out').length,36);
assert.ok(filterBy('out','','星野').every(p=>p.zone==='郊區'&&p.region==='星野'));
assert.ok(resultsGrid(filterBy('city')).includes('cityResults'));
assert.ok(filterBy('all','','',15,'rating').every((p,i,all)=>!i||p.google.rating<=all[i-1].google.rating));
const plan=newTrip('路線','2027-05-05',2);changeTrip(plan);
plan.days[0].stops=[stop('canal')];
assert.equal(filterBy('near')[0].id,'sakaimachi');assert.equal(nearOrigin().id,'canal');
assert.equal(filterBy('near','rime','',2).length,2);
assert.equal(filterBy('near','rime','',500).length,35);
plan.days[0].stops.push(stop('sakaimachi'));
let testDay=schedule(plan,0);
assert.equal(testDay.totals.count,1);assert.equal(testDay.rows[1].travel,15);assert.equal(testDay.totals.meters,ROUTES.canal.sakaimachi[2]);
assert.equal(testDay.rows[1].start,testDay.rows[0].end+testDay.totals.minutes);
assert.ok(legBar(testDay.rows[1]).includes('步行約')&&legList(testDay.rows.slice(1)).includes('自駕約'));
assert.ok(textTrip().includes('820 米')&&report(false).includes('820 米'));
plan.mode='drive';testDay=schedule(plan,0);
assert.equal(testDay.rows[1].travel,10);assert.equal(testDay.rows[1].leg.kind,'driving');
plan.days[0].stops.splice(1,0,custom('午餐','',75));
testDay=schedule(plan,0);assert.ok(testDay.totals.partial&&testDay.rows[2].viaCustom&&testDay.rows[2].travel===0);
assert.ok(legBar(testDay.rows[2]).includes('未計入排程'));
assert.equal(schedule(plan,1).totals.count,0);
console.log('PASS · Google reviews, area filters, nearest order, '+legs+' route pairs, '+walks+' walking paths, exports and transport updates');

