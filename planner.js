'use strict';
const byID = Object.fromEntries(PLACES.map(p=>[p.id,p]));
const regions = ['札幌','小樽','千歲','星野','旭川','美瑛','富良野','登別','洞爺湖','函館'];
const transport = {
 jr:['JR 東日本網上訂票','https://www.eki-net.com/zh-CHT/jreast-train-reservation/Top/Index','查詢北海道特急列車、購票及預約指定席。'],
 jrinfo:['JR 北海道乘車指南','https://www.jrhokkaido.co.jp/global/chinese/ticket/reservation/index.html','查看取票方法、訂票時限及適用車種。'],
 tomamu:['星野 TOMAMU 交通','https://www.snowtomamu.jp/access/','查看 JR 車站接駁及度假村交通安排。'],
 bus:['星野日歸接駁須知','https://www.snowtomamu.jp/winter/faq/','抵達後先到櫃台預約往 JR 站的回程接駁，並核對尾班車。'],
 gateaux:['札幌香甜王國接駁車','https://sapporo.gateauxkingdom.com/access/','從札幌站北口乘免費接駁車，免預約，請先查班次和候車位置。'],
 buffet:['香甜王國 Vigne 自助餐','https://sapporo.gateauxkingdom.com/news/restaurant/vigne/6526.html','如已訂包晚餐的住宿計劃，想指定用餐時間，建議最遲前一天向酒店確認。']
};
const relevant=p=>p?.region==='星野'?['tomamu','bus','jr']:p?.id==='gateaux'?['gateaux','buffet']:[];
const pad=n=>String(n).padStart(2,'0');
const dateAdd=(date,i)=>new Date(Date.parse(date+'T12:00:00Z')+i*86400000).toISOString().slice(0,10);
const dayOf=d=>'日一二三四五六'[new Date(d+'T12:00:00Z').getUTCDay()];
const showDate=d=>d.slice(5).replace('-','/')+'（'+dayOf(d)+'）';
const dateRange=t=>t.date.replaceAll('-','/')+' – '+dateAdd(t.date,t.days.length-1).slice(t.date.slice(0,4)===dateAdd(t.date,t.days.length-1).slice(0,4)?5:0).replaceAll('-','/');
const mins=t=>t?Number(t.slice(0,2))*60+Number(t.slice(3)):0;
const clock=m=>(m>=1440?(Math.floor(m/1440)>1?'+'+Math.floor(m/1440)+'天 ':'翌日 '):'')+pad(Math.floor(m/60)%24)+':'+pad(m%60);
const duration=m=>m>=60?Math.floor(m/60)+' 小時'+(m%60?' '+m%60+' 分鐘':''):m+' 分鐘';
const yen=n=>'¥'+n.toLocaleString('en-US');
const feeTxt=n=>n===null?'按方案收費':n===0?'免費入場':yen(n);
const stopName=s=>byID[s.id]?.name||s.name||'自訂行程';
const price=(p,d)=>!p?null:p.id==='zoo'&&d>='2027-04-29'?1400:p.id==='goryokaku'&&d>='2027-04-01'?1500:p.id==='shikisai'&&[7,8,9].includes(+d.slice(5,7))?800:p.fee;
const placeMap=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.lat+','+p.lng);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const stop=(id,time='',note='',length=0)=>({id,time,note,len:length||byID[id].mins});
const custom=(name,time,len,note='')=>({name,id:'',time,len,note});
const blankDay=()=>({start:'09:00',stops:[]});
function newTrip(name,date,count,mode='transit'){return {key:uid(),name,date,mode,days:Array.from({length:count},blankDay)}}
function sample(winter=false){
 const d=newTrip(winter?'冬日札幌與星野七天':'北海道精選五天',winter?'2027-01-08':'2027-07-12',winter?7:5);
 d.sample=true;
 const items=winter?[
 [custom('札幌站午餐','11:00',75,'預留步行至北口接駁車站的時間。'),custom('札幌站北口集合','12:30',70,'在團體巴士乘車處等候，參考班次為 13:00 出發、13:40 到達。後備班次 16:00。'),stop('gateaux','15:00','辦理入住，玩室內泳池及浸溫泉。',160),custom('酒店自助晚餐','18:30',90,'用餐時間待酒店確認。冬季自助餐如要預約，最遲前一天聯絡餐廳。')],
 [custom('酒店退房','10:30',30),custom('酒店接駁至麻生站，轉地鐵往薄野','12:10',55,'參考班次 12:10 出發，12:30 到麻生站。'),custom('薄野寄存行李及午餐','13:05',65),stop('red','14:30'),stop('odori'),stop('tower'),stop('susukino')],
 [custom('札幌站集合，乘特急到 Tomamu','08:15',175,'參考班次 08:52 出發，約 10:44 到達。請先訂好來回指定席，抵達後預約回程接駁。'),stop('raft','11:30'),stop('rime','13:00'),custom('度假村午餐及休息','14:40',120),stop('ice','17:00','如趕不上回程，刪除此站。',65),custom('接駁車及特急回札幌','19:10',175,'預留接駁時間，參考特急班次 20:20 出發、22:05 到札幌。請按實際車票及接駁集合時間調整。')],
 [stop('triangle','09:30'),stop('otaruorgel'),stop('sakaimachi','12:00','沿途吃午餐和甜品。',165),stop('canal','15:30')],
 [stop('shrine'),stop('shiroi'),stop('tanuki','14:30'),stop('moiwa','16:45')],
 [stop('nijo'),custom('退房後往 JR 千歲站寄存行李','10:30',100),stop('royce','14:00'),custom('返回千歲站附近住宿','16:30',60,'千歲站與新千歲機場是兩個不同車站。')],
 [custom('千歲站前往新千歲機場','09:00',45,'請按實際起飛時間和當日交通調整。'),custom('新千歲機場購物及辦理登機','09:45',180,'預留行李寄艙、安檢和出境時間。')]
 ]:[
 [stop('shrine'),stop('shiroi'),stop('odori')],
 [stop('triangle'),stop('otaruorgel'),stop('sakaimachi'),stop('canal','16:30')],
 [stop('farm'),stop('shikisai'),stop('bluepond'),stop('falls')],
 [stop('zoo','10:00'),stop('ramen')],
 [stop('nijo'),stop('tanuki'),stop('royce')]
 ];
 d.days.forEach((x,i)=>{x.stops=items[i];if(x.stops[0].time)x.start=x.stops[0].time});return d
}
function km(a,b){
 const r=Math.PI/180,s=Math.sin;
 return 12742*Math.asin(Math.sqrt(s((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*s((b.lng-a.lng)*r/2)**2))
}
// Driving distances follow OSM roads. Public transport times are planning allowances.
const regionalTimes = [
 ['札幌','星野',155],['札幌','小樽',65],['札幌','千歲',60],['札幌','旭川',150],['札幌','函館',285],['札幌','洞爺湖',170],['札幌','登別',130],
 ['美瑛','富良野',85],['札幌','富良野',200],['札幌','美瑛',200],['美瑛','旭川',90],['登別','洞爺湖',100],['千歲','星野',120],['旭川','富良野',130]
];
const distanceText=meters=>meters<1000?Math.round(meters/10)*10+' 米':(meters/1000).toFixed(1).replace(/\.0$/,'')+' 公里';
const legIcon=leg=>leg.kind==='walking'?'Footprints':leg.kind==='driving'?'Route':leg.kind==='resort'?'Bus':'TrainFront';
function journey(a,b,mode='transit'){
 if(!a||!b||a.id===b.id)return null;
 const road=ROUTES[a.id]?.[b.id];
 const direct=Math.round(km(a,b)*1000);
 const [meters,seconds,onFoot,footSec]=road||[direct,Math.round(direct*.115)];
 const drive=mode==='drive',same=a.region===b.region;
 const round=x=>Math.ceil(x/5)*5;
 if((a.base||b.base)&&direct<30)return {kind:'walking',name:'同區步行',minutes:5,meters:direct,basis:'直線'};
 if(['hanamaru','stellar'].includes(a.id)&&['hanamaru','stellar'].includes(b.id))return {kind:'walking',name:'商場內步行',minutes:5,meters:direct,basis:'直線'};
 if(['royce','eibisoba','b_cts'].includes(a.id)&&['royce','eibisoba','b_cts'].includes(b.id))return {kind:'walking',name:'航廈內步行',minutes:10,meters:direct,basis:'直線'};
 if(same&&a.region==='星野'){
   return {kind:'resort',name:'園內接駁／步行',meters:direct,minutes:25,basis:'直線'};
 }
 if((!drive||direct<180)&&onFoot!=null){
   return {kind:'walking',name:'步行',meters:onFoot,minutes:Math.max(5,round(footSec/60)),basis:'步行'};
 }
 const basis=road?'道路':'直線';
 if(drive)return {kind:'driving',name:'自駕',meters,minutes:Math.max(5,round(seconds/60+5)),basis};
 const regionPair=!same&&regionalTimes.find(([x,y])=>(x===a.region&&y===b.region)||(y===a.region&&x===b.region));
 const remote=[a,b].some(p=>p.zone==='郊區');
 const longBus=[a,b].some(p=>['gateaux','b_barato'].includes(p.id));
 const railTime=regionPair?regionPair[2]:0;
 const local=(seconds/60)*1.35+(remote?21:15);
 const cross=railTime?Math.max(railTime,seconds/60*.85+20):Math.max(60,seconds/60*1.25+40);
 const time=same?(longBus?Math.max(80,local):local):cross+(longBus?60:0);
 return {kind:'transit',name:'公共交通',meters,minutes:round(time),basis};
}
const gap=(a,b,mode)=>journey(a,b,mode)?.minutes||0;
const tripDistance=leg=>leg.meters<30?'同一帶':(leg.basis==='直線'?'直線 ':leg.kind==='transit'?'道路 ':'')+distanceText(leg.meters);
const legLine=leg=>leg.name+'約 '+duration(leg.minutes)+' · '+tripDistance(leg);
function routeMap(a,b,drive=false){
 const path=journey(a,b,drive?'drive':'transit');
 const mode=path?.kind==='resort'?'walking':path?.kind||'transit';
 return 'https://www.google.com/maps/dir/?api=1&origin='+a.lat+','+a.lng+'&destination='+b.lat+','+b.lng+'&travelmode='+mode;
}
const reviewMap=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.google.scope||p.name)+'&query_place_id='+encodeURIComponent(p.google.placeId);
const travelNote='短途按步行路線估算，公共交通旁的公里數為道路距離參考，並非列車里程。酒店以所選地區的代表位置計算。園內和室內以直線距離作參考。車程不含即時交通、積雪或實際班次。';
function routeTotals(rows){
 const linked=rows.filter(r=>r.leg);
 return {count:linked.length,meters:linked.reduce((s,r)=>s+r.leg.meters,0),minutes:linked.reduce((s,r)=>s+r.leg.minutes,0),partial:linked.some(r=>r.viaCustom)};
}
function nearestTo(base,mode){
 return PLACES.filter(p=>p.id!==base.id).map(p=>({p,leg:journey(base,p,mode)})).sort((a,b)=>a.leg.meters-b.leg.meters)
}

// Times use the local date in Japan. No personal locations go to a geocoder.
const baseByID=Object.fromEntries(BASES.map(b=>[b.id,b]));
const isClock=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const configured=t=>Boolean(t&&isClock(t.arrive)&&isClock(t.depart)&&baseByID[t.hotel]&&t.days?.length&&(t.days.length>1||mins(t.depart)>mins(t.arrive)));
const hotelAt=(t,i)=>baseByID[t.days[i]?.hotel]||baseByID[t.hotel]||null;
const nightsBetween=(d,e)=>Math.round((Date.parse(e)-Date.parse(d))/86400000);
const isDining=p=>p?.kind==='restaurant';
const shopping=p=>p?.kind==='mall';
const isAirport=p=>['b_cts','b_akj','b_hkd'].includes(p?.id);
const localName=p=>p.base&&p.region!==p.name&&!p.name.includes(p.region)?p.region+'・'+p.name:p.name;
const timeLabel=m=>m<0?'前一天 '+clock(1440+m):clock(m);
function endpoint(a,b,mode,viaCustom=false){
 const leg=journey(a,b,mode);
 return leg?{prev:a,p:b,leg,name:b.name,viaCustom}:null
}
function edges(t,index){
 const first=index===0,last=index===t.days.length-1,hotel=hotelAt(t,index);
 const entry=first&&baseByID[t.entry],exit=last&&baseByID[t.exit];
 const inbound=endpoint(entry,hotel,t.mode),outbound=endpoint(hotel,exit,t.mode);
 const arr=first&&isClock(t.arrive)?mins(t.arrive):null;
 const dep=last&&isClock(t.depart)?mins(t.depart):null;
 const inboundBuffer=entry?Number(t.arrivalBuffer||0):0,leaveBuffer=exit?Number(t.leaveBuffer||0):0;
 const ready=arr===null?0:arr+inboundBuffer+(inbound?.leg.minutes||0);
 const limit=dep===null?null:dep-leaveBuffer,leaveBy=limit===null?null:limit-(outbound?.leg.minutes||0);
 const usual=mins(t.days[index].start),auto=t.days[index].autoStart;
 const start=auto&&arr!==null?ready:auto&&last&&leaveBy!==null?Math.max(0,Math.min(usual,leaveBy)):Math.max(usual,ready);
 return {first,last,entry,exit,hotel,inbound,arr,dep,ready,start,limit,leaveBy,inboundBuffer,leaveBuffer}
}
function mealShift(p,arrival,len,h){
 if(!h.breakAt)return arrival;
 if(arrival<=mins(h.lunchLast)&&arrival+len<=mins(h.breakAt))return arrival;
 return Math.max(arrival,mins(h.resume))
}
function fullRoute(sc){
 return [sc.inbound,...sc.rows.filter(r=>r.leg),sc.returnLeg].filter(Boolean)
}


function hours(p,date){
 let open=p.open,close=p.close,last=null,closed=false,season='';
 const md=date.slice(5),mo=+md.slice(0,2),winter=mo>=11||mo<=3;
 const during=(start,end)=>md>=start&&md<=end;
 const dated=(start,end)=>date>=start&&date<=end;
 switch(p.id){
 case 'red':closed=md>='12-29'||md<='01-03';last='20:30';break;
 case 'shiroi':last='16:30';break;
 case 'shrine':if(md>='11-01'||md<='02-14'){open='07:00';close='16:00'}break;
 case 'tower':last='21:50';break;
 case 'beer':last='17:30';break;
 case 'moiwa':last='21:30';closed=['12-31','01-01'].includes(md);break;
 case 'shikisai':closed=['12-31','01-01'].includes(md);break;
 case 'cheese':closed=md>='12-31'||md<='01-03';break;
 case 'salmon':closed=dated('2026-12-29','2027-01-01')||dated('2027-01-12','2027-01-31');if(winter){open='10:00';close='16:00'}break;
 case 'zoo':closed=dated('2026-12-30','2027-01-01');if(winter){open='10:30';close='15:30'}break;
 case 'edo':close=md>='11-01'||md<='03-19'?'16:00':'17:00';break;
 case 'hakodate':if(!during('04-20','09-30'))last='20:30';break;
 case 'goryokaku':last='17:50';break;
 case 'farm':if(!p.months.includes(mo))season='花期以 7 月為主，這段日子可改看溫室。';break;
 case 'ice':last='21:30';break;
 }
 const seasons={rime:['2026-12-01','2027-04-05'],ice:['2026-12-20','2027-03-10'],raft:['2026-12-23','2027-04-05']};
 if(seasons[p.id]){
 const [a,b]=seasons[p.id];
 if(!dated(a,b))season='已列出的開放期為 '+a.replaceAll('-','/')+' 至 '+b.replaceAll('-','/')+'，此日請再向官方確認。';
 if(p.id==='rime'&&dated('2026-12-26','2027-01-19')||p.id==='raft'&&dated('2026-12-23','2027-01-23'))last='15:30';
 }
 let breakAt=null,lunchLast=null,resume=null;
 if(['stellar','hanamaru'].includes(p.id)&&['2026-12-31','2027-01-01','2027-02-17'].includes(date))closed=true;
 if(p.id==='daimaru'){
   if(date==='2026-12-31')close='17:00';
   if(['2027-01-01','2027-01-02'].includes(date))closed=true;
   if(date==='2027-01-03')open='09:30';
 }
 if(p.id==='mitsui'){
   if(date==='2026-12-31')close='19:00';
   if(['2027-01-01','2027-01-02'].includes(date))open='09:30';
   if(['2027-01-25','2027-01-26'].includes(date))closed=true;
 }
 if(p.id==='cocono'&&md==='01-01')season='元旦部分店舖休息，請先確認心儀店舖。';
 if(p.id==='daruma'&&(md==='12-31'||md<='01-02'))closed=true;
 if(p.id==='masa'&&(dayOf(date)==='三'||md==='01-01'))closed=true;
 if(p.id==='naruto'&&md==='01-01')closed=true;
 if(['garaku','masa','asahiramen'].includes(p.id)){
  breakAt=p.id==='masa'?'15:00':'15:30';resume='17:00';
  lunchLast=p.id==='masa'?'14:30':'15:00';
 }
 last=({hotalufood:'21:30',lucky:'20:30',asahiramen:'20:30',masa:'20:30',garaku:'20:30',hanamaru:'21:30',naruto:'20:30',letao:'17:30',eibisoba:'20:30'})[p.id]||last;
 if(p.id==='hotalufood'&&date==='2027-04-05'){close='16:00';last=null}
 return {open,close,last,closed,season,breakAt,lunchLast,resume}


}
function schedule(t,index){
 const day=t.days[index],date=dateAdd(t.date,index);
 const bounds=edges(t,index);
 let prev=bounds.hotel,via=false,end=bounds.start,cost=0,unknown=0;
 const alerts=[],rows=[],add=(text,p,level='warn',link)=>alerts.push({text,p,level,link});
 if(bounds.ready>=1440)add('預計翌日 '+clock(bounds.ready%1440)+' 才到酒店，建議把首日景點改到第二天。');
 for(const [i,s] of day.stops.entries()){
 const p=byID[s.id],h=p?hours(p,date):{};
 const leg=journey(prev,p,t.mode),viaCustom=Boolean(leg&&via);
 const travel=viaCustom?0:(leg?.minutes||0),arrival=end+travel;
 const earliest=Math.max(arrival,mins(h.open));
 const start=s.time?mins(s.time):mealShift(p,earliest,s.len,h);
 if(h.breakAt&&!h.closed){
  if(s.time&&start<mins(h.resume)&&(start>mins(h.lunchLast)||start+s.len>mins(h.breakAt)))add(p.name+' 午市 '+h.lunchLast+' 截單，晚市 '+h.resume+' 開始，請調整用餐時間。',p);
  if(!s.time&&start!==earliest)add(p.name+' 有午休，已順延至晚市 '+h.resume+'。',p,'tip');
 }
 const name=stopName(s),fee=price(p,date);
 end=start+s.len;
 if(start<arrival)add(name+' 的指定時間早於'+(i||prev?'預計抵達時間 ':'當日出發時間 ')+clock(arrival)+'，請調整次序或時間。',p);
 if(travel>=90)add(prev.name+' 至 '+name+' 預留約 '+duration(travel)+'，請核對交通安排。',p,'warn',routeMap(prev,p,t.mode==='drive'));
 if(end>=1440&&start<1440)add(name+' 的行程延至翌日，建議另選一天。',p);
 if(p){
 if(fee===null)unknown++;else cost+=fee;
 if(h.closed)add(name+(isDining(p)?' 這天通常休息，請向店方確認或改期。':' 這天休館或停駛，請改到其他日子。'),p);
 else if(h.last&&start>mins(h.last))add(name+(isDining(p)?' 已過最後落單時間 ':' 已過最後入場或登記時間 ')+h.last+'。',p);
 else if(h.close&&end>mins(h.close))add(name+' 預計 '+clock(end)+' 結束，超出 '+h.close+' 的開放時段。',p);
 else if(h.open&&start<mins(h.open))add(name+' 通常 '+h.open+' 才開放，請延後到訪。',p);
 if(h.season)add(name+' ｜ '+h.season,p);
 if(p.id==='morning'&&start>=720)add('函館朝市部分店舖中午收市，建議安排在早上。',p);
 if(p.id==='shiroi'&&!h.closed&&start<=mins(h.last))add('白色戀人公園的付費展館及體驗可提早網上購票。',p,'tip');
 if(p.id==='cheese')add('芝士工房的手作活動須至少提早四天預約。',p,'tip');
 if(p.id==='gateaux'&&t.mode!=='drive')add('香甜王國可乘札幌站北口免費接駁車，出發前先核對班次。',p,'tip',transport.gateaux[1]);
 if(p.id==='bluepond'&&[12,1,2,3].includes(+date.slice(5,7)))add('白金青池冬季可能結冰，日間未必看到藍色池水。',p,'tip');
 }
 rows.push({s,p,name,start,end,travel,prev,fee,i,leg,viaCustom});
 if(p){prev=p;via=false}else if(prev)via=true;
 }
 const returnLeg=endpoint(prev,bounds.exit,t.mode,via);
 const latest=bounds.limit===null?null:bounds.limit-(returnLeg?.leg.minutes||0);
 if(latest!==null){
   if((rows.length?end:Math.max(bounds.ready,bounds.start))>latest)add((rows.length?'最後一站預計 '+clock(end)+' 結束，':'按目前出發時間，')+'可能趕不上回程。最遲 '+timeLabel(latest)+' 要從'+(prev?.name||'最後一站')+'出發。',null,'warn',returnLeg?routeMap(prev,bounds.exit,t.mode==='drive'):null);
   else add('回程 '+clock(bounds.dep)+'，最遲 '+timeLabel(latest)+' 從'+(prev?.name||'最後一站')+'出發。'+(bounds.leaveBuffer?'已預留 '+duration(bounds.leaveBuffer)+' 辦理離境手續。':''),null,'tip');
 }
 if(rows.some(r=>r.p?.region==='星野')&&t.mode!=='drive')add('星野日歸遊請先訂好特急來回車票，抵達後向櫃台預約回程接駁。',null,'tip',transport.bus[1]);
 if(rows.length&&end>1320&&end<1440&&t.mode!=='drive'&&!rows.some(r=>r.p?.region==='星野'))add('行程於 '+clock(end)+' 結束，請確認回程末班車。',null,'warn',transport.jrinfo[1]);
 if(rows.length&&!alerts.some(a=>a.level==='warn')){
 const last=rows.at(-1).p;
 const next=last&&PLACES.filter(c=>c.region===last.region&&!rows.some(r=>r.p?.id===c.id)).sort((a,b)=>journey(last,a,t.mode).meters-journey(last,b,t.mode).meters).find(c=>{const h=hours(c,date);const when=mealShift(c,Math.max(end+gap(last,c,t.mode),mins(h.open)),c.mins,h);
 return !h.closed&&!h.season&&(!h.last||when<=mins(h.last))&&when+c.mins<=Math.min(1260,mins(h.close)||1440,bounds.limit===null?1440:bounds.limit-gap(c,bounds.exit,t.mode))});
 if(next)add('順路推薦「'+next.name+'」，從'+last.name+'出發，'+legLine(journey(last,next,t.mode))+'，建議預留 '+duration(next.mins)+'遊覽。',next,'tip');
 else if(last&&!alerts.length)add(last.tip,last,'tip');
 }
 alerts.sort((a,b)=>Number(b.level==='warn')-Number(a.level==='warn'));
 const sc={date,rows,cost,unknown,alerts,day,index,...bounds,latest,returnLeg};
 sc.totals=routeTotals(fullRoute(sc));
 return sc;
}
