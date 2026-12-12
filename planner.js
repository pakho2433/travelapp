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
const routeMap=(a,b,drive=false)=>'https://www.google.com/maps/dir/?api=1&origin='+a.lat+','+a.lng+'&destination='+b.lat+','+b.lng+'&travelmode='+(drive?'driving':'transit');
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
// Coarse planning allowances, not departures or live route results.
const pairs=[['札幌','星野',155,145],['札幌','小樽',65,60],['札幌','千歲',60,65],['札幌','旭川',150,145],['札幌','函館',285,300],['札幌','洞爺湖',170,145],['札幌','登別',130,110],['美瑛','富良野',85,50],['札幌','富良野',200,160],['札幌','美瑛',200,170],['美瑛','旭川',90,55],['登別','洞爺湖',100,60],['千歲','星野',120,110],['旭川','富良野',130,90]];
function gap(a,b,mode){
 if(!a||!b)return 0;
 const drive=mode==='drive',k=km(a,b),pair=pairs.find(row=>row.includes(a.region)&&row.includes(b.region)&&a.region!==b.region);
 if(pair)return pair[drive?3:2];
 if([a.id,b.id].includes('gateaux')&&a.region===b.region)return drive?45:80;
 if(k<1.3)return Math.max(10,Math.ceil(k*3.6)*5);
 if(a.region==='星野'&&b.region==='星野')return 25;
 return Math.ceil((a.region===b.region?(drive?k*2+12:k*3+16):(drive?k*1.35+20:k*1.75+45))/5)*5;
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
 return {open,close,last,closed,season}
}
function schedule(t,index){
 const day=t.days[index],date=dateAdd(t.date,index);
 let prev=null,end=mins(day.start),cost=0,unknown=0;
 const alerts=[],rows=[],add=(text,p,level='warn',link)=>alerts.push({text,p,level,link});
 for(const [i,s] of day.stops.entries()){
 const p=byID[s.id],h=p?hours(p,date):{},travel=gap(prev,p,t.mode),arrival=end+travel;
 const start=s.time?mins(s.time):Math.max(arrival,mins(h.open));
 const name=stopName(s),fee=price(p,date);
 end=start+s.len;
 if(start<arrival)add(name+' 的指定時間早於'+(i?'預計抵達時間 ':'當日出發時間 ')+clock(arrival)+'，請調整次序或時間。',p);
 if(travel>=90)add(prev.name+' 至 '+name+' 預留約 '+duration(travel)+'，請核對交通安排。',p,'warn',routeMap(prev,p,t.mode==='drive'));
 if(end>=1440&&start<1440)add(name+' 的行程延至翌日，建議另選一天。',p);
 if(p){
 if(fee===null)unknown++;else cost+=fee;
 if(h.closed)add(name+' 這天休館或停駛，請改到其他日子。',p);
 else if(h.last&&start>mins(h.last))add(name+' 已過最後入場或登記時間 '+h.last+'。',p);
 else if(h.close&&end>mins(h.close))add(name+' 預計 '+clock(end)+' 結束，超出 '+h.close+' 的開放時段。',p);
 else if(h.open&&start<mins(h.open))add(name+' 通常 '+h.open+' 才開放，請延後到訪。',p);
 if(h.season)add(name+' ｜ '+h.season,p);
 if(p.id==='morning'&&start>=720)add('函館朝市部分店舖中午收市，建議安排在早上。',p);
 if(p.id==='shiroi'&&!h.closed&&start<=mins(h.last))add('白色戀人公園的付費展館及體驗可提早網上購票。',p,'tip');
 if(p.id==='cheese')add('芝士工房的手作活動須至少提早四天預約。',p,'tip');
 if(p.id==='gateaux'&&t.mode!=='drive')add('香甜王國可乘札幌站北口免費接駁車，出發前先核對班次。',p,'tip',transport.gateaux[1]);
 if(p.id==='bluepond'&&[12,1,2,3].includes(+date.slice(5,7)))add('白金青池冬季可能結冰，日間未必看到藍色池水。',p,'tip');
 }
 rows.push({s,p,name,start,end,travel,prev,fee,i});
 prev=p
 }
 if(rows.some(r=>r.p?.region==='星野')&&t.mode!=='drive')add('星野日歸遊請先訂好特急來回車票，抵達後向櫃台預約回程接駁。',null,'tip',transport.bus[1]);
 if(rows.length&&end>1320&&end<1440&&t.mode!=='drive'&&!rows.some(r=>r.p?.region==='星野'))add('行程於 '+clock(end)+' 結束，請確認回程末班車。',null,'warn',transport.jrinfo[1]);
 if(rows.length&&!alerts.some(a=>a.level==='warn')){
 const last=rows.at(-1).p;
 const next=last&&PLACES.filter(c=>c.region===last.region&&!rows.some(r=>r.p?.id===c.id)).sort((a,b)=>km(last,a)-km(last,b)).find(c=>{const h=hours(c,date);return !h.closed&&!h.season&&Math.max(end+gap(last,c,t.mode),mins(h.open))+c.mins<=Math.min(1260,mins(h.close)||1440)});
 if(next)add('順路推薦「'+next.name+'」，從'+last.name+'出發約 '+duration(gap(last,next,t.mode))+'，建議預留 '+duration(next.mins)+'遊覽。',next,'tip');
 else if(last&&!alerts.length)add(last.tip,last,'tip');
 }
 alerts.sort((a,b)=>Number(b.level==='warn')-Number(a.level==='warn'));
 return {date,rows,cost,unknown,alerts,day,index};
}
