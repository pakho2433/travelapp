const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const env={console,TextEncoder,URL,Blob};
vm.runInNewContext(['places','planner','icons'].map(n=>fs.readFileSync(''+n+'.js','utf8')).join('\n')+'\n'+fs.readFileSync('app.js','utf8').replace("const dialog=$('#dialog');","const dialog={};").split("document.addEventListener('click'")[0]+
'\nObject.assign(globalThis,{PLACES,BASES,readBasics,edges,setHotel,hotelAt,configured,fullRoute,exportNotes,homeRow,returnRow,ROUTES,journey,nearestTo,reviewPanel,routeMap,legBar,legList,legLine,reviewMap,resultsGrid,matches,nearOrigin,filterBy:(z,id="",city="",dist=15,order="")=>{zone=z;nearId=id;region=city;radius=dist;filter={order};return matches()},schedule,newTrip,sample,stop,custom,dateAdd,hours,price,report,card,renderDay,textTrip,ticketCard,notices,official,select,template,transport,byID,dayOptions,ico:icon,changeTrip:t=>{trip=t}})',env);
const {PLACES,schedule,newTrip,sample,stop,custom,dateAdd,hours,price,report,card,renderDay,textTrip,ticketCard,notices,official,select,template,transport,byID,dayOptions,ico,changeTrip}=env;
assert.equal(PLACES.length,56);assert.equal(new Set(PLACES.map(p=>p.id)).size,56);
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
console.log('PASS · 56 places, 10 regions, 2 templates, day boundaries, ticket links, costs, closures, transfers, conflicts, output escaping')

const {ROUTES,journey,nearestTo,reviewPanel,routeMap,legBar,legList,legLine,reviewMap,resultsGrid,filterBy,nearOrigin}=env;
let legs=0,walks=0;
assert.equal(new Set(PLACES.map(p=>p.google.source)).size,56);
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
  assert.ok(ROUTES[p.id][q.id].every(x=>Number.isFinite(x)&&x>=0));
  assert.ok(from.meters>0&&car.meters>0&&from.minutes>0&&car.minutes>0);
  assert.ok(routeMap(p,q).includes('travelmode='+(from.kind==='resort'?'walking':from.kind)));
  if(from.kind==='walking'){walks++;assert.ok(from.meters<=2000)}
  assert.ok(legLine(car).includes('米')||legLine(car).includes('公里'));legs++
 }
 const nearby=nearestTo(p,'transit');
 assert.ok(nearby.length===55&&nearby.every(({p:q,leg},i)=>q!==p&&(!i||nearby[i-1].leg.meters<=leg.meters)));
}
assert.equal(legs,3080);assert.equal(walks>48,true);
assert.equal(filterBy('city').length+filterBy('out').length,56);
assert.ok(filterBy('out','','星野').every(p=>p.zone==='郊區'&&p.region==='星野'));
assert.ok(resultsGrid(filterBy('city')).includes('cityResults'));
assert.ok(filterBy('all','','',15,'rating').every((p,i,all)=>!i||p.google.rating<=all[i-1].google.rating));
const plan=newTrip('路線','2027-05-05',2);changeTrip(plan);
plan.days[0].stops=[stop('canal')];
assert.equal(filterBy('near')[0].id,'masa');assert.equal(nearOrigin().id,'canal');
assert.equal(filterBy('near','rime','',2).length,3);
assert.equal(filterBy('near','rime','',500).length,55);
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


const {BASES,readBasics,edges,setHotel,hotelAt,configured,fullRoute,exportNotes,homeRow,returnRow}=env;
assert.equal(PLACES.filter(x=>x.kind==='mall').length,9);
assert.equal(PLACES.filter(x=>x.kind==='restaurant').length,11);
assert.equal(BASES.length,30);
const all=[...BASES,...PLACES];let tested=0;
for(const a of all)for(const b of all){
 if(a===b)continue;
 const route=ROUTES[a.id][b.id];
 assert.ok(route&&route.every(x=>Number.isFinite(x)&&x>=0));
 for(const m of ['transit','drive']){
 const l=journey(a,b,m);
 assert.ok(l.minutes>0&&Number.isFinite(l.minutes)&&Number.isFinite(l.meters)&&l.meters>=0);
 }
 tested++
}
const form={date:'2027-03-10',until:'2027-03-12',arrive:'09:35',depart:'11:35',entry:'b_cts',exit:'b_cts',arrivalBuffer:90,leaveBuffer:150,hotel:'b_ss'};
for(const k of ['date','until','arrive','depart','hotel'])assert.equal(typeof readBasics({...form,[k]:''}),'string');
assert.equal(typeof readBasics({...form,until:form.date,depart:'08:45'}),'string');
assert.equal(typeof readBasics({...form,until:'2027-06-14'}),'string');
assert.equal(readBasics(form),3);
let demo=newTrip('旅程',form.date,3);assert.ok(!configured(demo));Object.assign(demo,form);changeTrip(demo);
demo.days.forEach(d=>d.autoStart=true);
assert.ok(configured(demo));demo.days[0].stops=[stop('cocono'),stop('garaku')];
let sc=schedule(demo,0);
assert.equal(sc.start,575+90+sc.inbound.leg.minutes);
assert.equal(sc.rows[0].prev.id,'b_ss');assert.equal(sc.rows[0].start,sc.start+sc.rows[0].travel);
assert.equal(sc.rows[1].start,17*60);
assert.equal(fullRoute(sc).length,3);
assert.ok(homeRow(sc).includes('薄野站')&&exportNotes(sc).head.includes('09:35'));
setHotel(demo,1,'b_sp','one');assert.equal(hotelAt(demo,2).id,'b_ss');
setHotel(demo,1,'b_chi','after');assert.equal(hotelAt(demo,1).id,'b_chi');assert.equal(hotelAt(demo,2).id,'b_chi');
assert.equal(hotelAt(demo,0).id,'b_ss');
sc=schedule(demo,2);assert.equal(sc.latest,695-150-sc.returnLeg.leg.minutes);
assert.ok(sc.start<=sc.latest);assert.ok(returnRow(sc).includes('11:35'));
demo.days[2].stops=[stop('goryokaku')];sc=schedule(demo,2);
assert.ok(sc.alerts.some(x=>x.text.includes('趕不上')));
assert.ok(report(false).includes('11:35')&&textTrip().includes('JR 千歲站')&&textTrip().includes('09:35'));
assert.equal(hours(byID.masa,'2027-03-10').closed,true);
assert.equal(hours(byID.stellar,'2026-12-31').closed,true);
assert.ok(hours(byID.garaku,'2027-03-10').breakAt);
for (const b of BASES){
 setHotel(demo,0,b.id,'all');for(const i of [0,1,2]){const u=schedule(demo,i);
 assert.ok(!/undefined|NaN/.test(renderDay(u,false)+JSON.stringify(exportNotes(u))))}
}
console.log('PASS · '+tested+' directional pairs, trip prerequisites, first/last day, multiple hotels, airport, lunch break and export');

