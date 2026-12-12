'use strict';
const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(n,size=19,fill=false)=>`<svg width="${size}" height="${size}" class="icon" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]||''}</svg>`;
const btn=(action,content,cls='',id='',hint='')=>`<button type="button" class="${cls}" data-act="${action}" data-id="${esc(id)}" ${hint?'aria-label="'+esc(hint)+'" title="'+esc(hint)+'"':''}>${content}</button>`;
const anchor=(url,text,cls='')=>`<a class="ext ${cls}" href="${esc(url)}" rel="noopener noreferrer" target="_blank">${text}</a>`;
const opt=(value,label,cur)=>`<option value="${esc(value)}" ${String(value)===String(cur)?'selected':''}>${esc(label)}</option>`;
const select=(name,options)=>`<div class="select"><select name="${name}">${options}</select>${icon('ChevronDown',17)}</div>`;
const photo=(p,cls='')=>`<img src="${p.img}" class="${cls}" alt="${esc(p.name)}" loading="lazy">`;
const dialog=$('#dialog');
const slides=[['cover11.jpg','美瑛・四季彩之丘'],['cover0.jpg','美瑛・聖誕樹'],['canal.jpg','小樽・小樽運河'],['bluepond.jpg','美瑛・白金青池']];
const categories={'全部':'LayoutGrid','美食':'Utensils','商場':'ShoppingBag','自然':'Trees','文化':'Landmark','體驗':'Camera','購物':'Bookmark','溫泉':'Waves'};
const keywords={bluepond:'青之池 青い池 biei blue pond',farm:'花田 薰衣草 farm tomita',canal:'運河 otaru canal',shiroi:'餅乾 巧克力 朱古力 shiroi',ice:'冰之教堂 冰城 冰之村 冰村 ice village',rime:'纜車 霧氷 雪景 霧冰 雲海',raft:'雪地 玩雪 香蕉船',gateaux:'酒店 chateraise gateaux kingdom 甜點 溫泉 泳池',royce:'royce 機場 巧克力',shrine:'神社',beer:'beer',zoo:'企鵝 動物園',shikisai:'花海 花田',susukino:'すすきの susukino',moiwa:'夜景',hakodate:'夜景'};
const aliases={'札幌':'sapporo','千歲':'chitose','星野':'tomamu トマム 度假村 星野度假村','小樽':'otaru','旭川':'asahikawa','登別':'noboribetsu','函館':'hakodate','美瑛':'biei','富良野':'furano','洞爺湖':'toya'};
const KEY='tabibiyori.trips.1';
let state;try{state=JSON.parse(localStorage.getItem(KEY))}catch{}
if(!state?.trips?.length){let t=newTrip('','',1);state={trips:[t],key:t.key,day:0,favs:[]}}
let trip=state.trips.find(t=>t.key===state.key)||state.trips[0];
let day=Math.min(state.day||0,trip.days.length-1),slide=0,cat='全部',favorite=false,view='grid',query='',region='',filter={},dragId=-1,toastTimer,map,editIndex,editMode,undoState,currentModal='',activeDetail='';
function persist(){
 state.key=trip.key;state.day=day;
 try{localStorage.setItem(KEY,JSON.stringify(state))}catch{$('#storeNote').textContent='無法自動儲存，請在離開前先下載行程。'}
}
function notify(msg,undo=false,quick=''){
 const el=$('#toast');el.innerHTML=icon('CircleCheck',19)+`<span>${esc(msg)}</span>`+quick+(undo?btn('undo','復原','undo'):'');
 el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),undo?5500:3000);
}
function snapshot(){undoState=JSON.stringify(state)}
function change(msg,quick=''){
 trip.sample=false;persist();renderPlan();renderResults(true);if(msg)notify(msg,true,quick)
}
function setTrip(t){trip=t;day=0;persist();close();showWorkspace()}
function resetFilters(){dish='';zone='all';nearId='';radius=15;cat='全部';region='';query='';filter={};$('#query').value='';$('#region').value=''}
function slideBy(n){
 slide=(slide+n+slides.length)%slides.length;
 $('#hero').style.setProperty('--cover','url("photos/'+slides[slide][0]+'")');
 $('#hero').dataset.slide=String(slide);$('#caption').textContent=slides[slide][1]
}
function nav(){
 $('#nav').innerHTML=btn('home',icon('Compass')+'探索景點',!favorite?'active':'')+btn('overview',icon('CalendarDays')+'我的行程')+btn('favs',icon('Heart')+'我的收藏'+(state.favs.length?' <small>'+state.favs.length+'</small>':''),favorite?'active':'');
 $('#browseTitle').textContent=favorite?'我的收藏':'探索景點'
}
function hearts(p){
 const fav=state.favs.includes(p.id);
 return btn('heart',icon('Heart',19,fav),'heart '+(fav?'fav':''),p.id,(fav?'取消收藏':'收藏')+p.name)
}
function addButton(p,full=false){
 const i=trip.days[day].stops.findIndex(s=>s.id===p.id),done=i!==-1;
 return btn(done?'edit':'add',icon(done?'Check':'Plus',full?19:22)+(full?(done?'已加入 Day '+(day+1)+'，編輯時間':'加入 Day '+(day+1)):''),full?'solid full':('add '+(done?'added':'')),done?i:p.id,done?'編輯已加入的'+p.name:'將'+p.name+'加入 Day '+(day+1));
}
let zone='all',nearId='',radius=15;
const areaOptions=[['all','全部','Compass'],['city','市區','Landmark'],['out','郊區','Mountain'],['near','鄰近景點','Navigation']];
const regionGroups=()=>regions.map(city=>[city,PLACES.filter(p=>p.region===city)]);
let dish='';
function hotelRibbon(){
 const h=hotelNow();if(!h)return '';
 return `<div class="hotelRibbon"><button data-act="hotel" aria-label="更改酒店位置">${bedIcon()}<span>Day ${day+1} · ${esc(localName(h))}附近</span>${icon('Pencil',14)}</button>
 ${btn('nearHotel',icon('Navigation',14)+'酒店附近',nearId==='hotel'?'current':'')}</div>`;
}
function foodBar(){
 if(cat!=='美食')return '';
 const types=['全部美食','人氣餐廳',...new Set(PLACES.filter(isDining).map(p=>p.food))];
 return '<div class="foodBar">'+types.map((name,i)=>btn('dish',name,(dish||'全部美食')===name?'on':'',i?name:'')).join('')+'</div>'
}
function cardLeg(origin,p,leg){
 if(!leg)return '';
 const isHotel=origin.base;
 return anchor(routeMap(origin,p,trip.mode==='drive'),icon(legIcon(leg),16)+'<span>'+(isHotel?'酒店出發 · ':'')+tripDistance(leg)+'<br>'+leg.name+'約 '+duration(leg.minutes)+'</span>'+icon('ExternalLink',14),'legChip')
}
function arrivalNote(sc){
 if(sc.arr===null)return '';
 return clock(sc.arr)+' 到埗'+(sc.entry?' · '+sc.entry.name:'')+(sc.inboundBuffer?' · 預留 '+sc.inboundBuffer+' 分鐘':'')
}
function departNote(sc){
 if(sc.dep===null)return '';
 return clock(sc.dep)+' 離開'+(sc.exit?' · '+sc.exit.name:'')+(sc.leaveBuffer?' · 提早 '+sc.leaveBuffer+' 分鐘抵達':'')
}
function homeRow(sc,live=false){
 if(!sc.hotel)return '';
 return `<div class="startEdge">
 ${sc.arr!==null?'<div class="flightLabel">'+icon('Plane',16)+esc(arrivalNote(sc))+'</div>':''}
 ${sc.inbound?'<div class="baseLeg">'+legAnchor(sc.inbound,'legLink')+'</div>':''}
 <div class="fromHotel">${bedIcon()}<span>酒店 · ${esc(sc.hotel.name)}附近</span>${live?btn('hotel','更改','link'):''}</div>
 <div class="startHint">${clock(sc.start)} 由酒店出發${sc.arr!==null&&sc.entry&&sc.start!==sc.ready?' · 預計 '+clock(sc.ready)+' 到酒店':''}</div></div>`
}
function returnRow(sc){
 if(sc.dep===null)return '';
 return `<div class="endEdge">${sc.returnLeg?legBar(sc.returnLeg):''}
 <div class="flightLabel">${icon('Plane',16)}${esc(departNote(sc))}</div>
 <div class="startHint">最遲 ${timeLabel(sc.latest)} 從${esc(sc.returnLeg?.prev?.name||sc.rows.at(-1)?.name||sc.hotel?.name||'當地')}出發</div></div>`
}
function exportNotes(sc){
 const head=[arrivalNote(sc),sc.inbound?legLine(sc.inbound.leg):'',sc.hotel?clock(sc.start)+' 由酒店出發 · '+sc.hotel.name+'附近':''].filter(Boolean).join('\n');
 const tail=[sc.returnLeg?(sc.returnLeg.viaCustom?'直達參考 ':'')+legLine(sc.returnLeg.leg):'',sc.dep!==null?'最遲 '+timeLabel(sc.latest)+' 出發 · '+departNote(sc):''].filter(Boolean).join('\n');
 return {head,tail}
}
function bookingLink(p){return p.booking?anchor(p.booking,'網上訂座'+icon('ExternalLink',14),'link'):''}
const feeDisplay=(p,value)=>isDining(p)?'餐費另計':shopping(p)?'購物另計':feeTxt(value);
function describeHours(p,h){
 if(h.closed)return isDining(p)?'通常休息':'當日休館或停駛';
 if(h.breakAt)return h.open+'–'+h.breakAt+'、'+h.resume+'–'+h.close;
 return p.hoursText||(h.open&&h.close?h.open+' – '+h.close:h.open?h.open+' 起':h.close?'至 '+h.close:'請查官方資訊')
}


function nearOrigin(){
 const last=trip.days[day].stops.map(s=>byID[s.id]).filter(Boolean).at(-1);
 if(nearId==='hotel'&&hotelNow())return hotelNow();
 return byID[nearId]||last||hotelNow()||PLACES.find(p=>p.region===region)||byID.odori;
}
function compactSelect(id,title,options){
 return `<label class="select smallSelect"><select id="${id}" aria-label="${title}">${options}</select>${icon('ChevronDown',16)}</label>`
}
function areaNav(){
 const base=nearOrigin(),isNear=zone==='near';
 const seg=areaOptions.map(([id,label,ic])=>btn('zone',icon(ic,16)+label,id===zone?'active':'',id)).join('');
 const cities=opt('','全部地區',region)+regions.map(k=>opt(k,k,region)).join('');
 const origins=opt('','自動 · '+(trip.days[day].stops.some(s=>s.id)?'最後一站':'酒店'),'')+(hotelNow()?opt('hotel','酒店 · '+hotelNow().name,nearId):'')+regionGroups().map(([c,list])=>'<optgroup label="'+c+'">'+list.map(p=>opt(p.id,p.name,nearId)).join('')+'</optgroup>').join('');
 const distance=[2,5,15,30,60,120,500].map(n=>opt(n,n===500?'不限距離':n+' 公里內',radius)).join('');
 $('#areaNav').innerHTML=`${hotelRibbon()}<div class="areaMenu"><div class="areaTabs" role="group" aria-label="按位置篩選">${seg}</div>${compactSelect('citySelect','按城市或地區篩選',cities)}</div>
 ${isNear?`<div class="around"><div><span>起點</span>${compactSelect('nearFrom','鄰近景點的起點',origins)}${compactSelect('radius','搜尋距離',distance)}</div><p>${icon('MapPin',15)}由${esc(base.name)}出發，由近至遠排列。${!nearId?'起點隨當日行程更新。':''}</p></div>`:''}`;
 if(isNear)$('#nearFrom').value=nearId;
 $('#areaNav').querySelectorAll('[data-act=zone]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===zone)));
}
function chooseArea(next,id=''){
 zone=next;nearId=id;
 if(zone==='near'){
  radius=15;
  if(!id&&region&&nearOrigin().region!==region)nearId=PLACES.find(p=>p.region===region)?.id||'';
  delete filter.order;region='';$('#region').value='';
  const closest=nearestTo(nearOrigin(),trip.mode)[0]?.leg.meters||0;
  radius=[15,30,60,120,500].find(n=>n*1000>=closest)||500;
 }
 renderResults()
}
function showNearby(id=''){
 close();favorite=false;resetFilters();chooseArea('near',id);goExplore();
}
function compactRating(p){
 const g=p.google;
 if(!g?.rating)return '';
 const count=g.count.toLocaleString('en-US');
 return `<span class="rating" title="${esc(g.scope||p.name)} · Google 地圖評分">${icon('Star',14,true)}<strong>${g.rating.toFixed(1)}</strong><small>Google · ${count}<span class="unit"> 則</span></small></span>`;
}
function card(p,i){
 const origin=zone==='near'?nearOrigin():hotelNow(),leg=journey(origin,p,trip.mode);
 return `<article class="place"><button class="cardphoto" data-act="detail" data-id="${p.id}" aria-label="查看${esc(p.name)}"><img src="${p.img}" alt="${esc(p.name)}" loading="${i<6?'eager':'lazy'}"><span class="areaTag">${icon('MapPin',14)}${p.region} · ${isDining(p)?p.food:shopping(p)?'商場':p.zone}</span></button>${hearts(p)}
 <div class="cardtext"><div class="cardHeading"><button data-act="detail" data-id="${p.id}">${esc(p.name)}</button>${addButton(p)}</div>
 <div class="cardmeta"><button class="reviewJump" data-act="review" data-id="${p.id}" aria-label="查看${esc(p.name)}的 Google 評價">${compactRating(p)}</button><span class="visitLen">${icon('Clock3',14)}${p.mins%60?p.mins+' 分鐘':duration(p.mins)}</span></div>
 <button class="cardinfo" data-act="detail" data-id="${p.id}">
 <span class="intro">${esc(p.desc)}</span>${p.google.scope?'<span class="scope">評分對象 · '+esc(p.google.scope)+'</span>':''}</button>
 ${cardLeg(origin,p,leg)}</div></article>`
}
function resultsGrid(arr){
 const grouped=!region&&zone!=='near'&&(!filter.order||['hotel','region'].includes(filter.order))&&(zone!=='all'||filter.order==='region');
 if(!grouped)return '<div class="cards">'+arr.map(card).join('')+'</div>';
 let offset=0;
 return regions.map(city=>{
  const list=arr.filter(p=>p.region===city);if(!list.length)return '';
  return `<div class="cityResults"><h3>${icon('MapPin',18)}${city}<small>${list.length} 個地點</small></h3><div class="cards">${list.map(p=>card(p,offset++)).join('')}</div></div>`
 }).join('')
}
function reviewPanel(p){
 const g=p.google;
 return `<section class="reviewPanel"><div class="reviewHead"><div><h3>Google 地圖評價</h3><span>${esc(g.scope||p.name)}</span></div>${anchor(reviewMap(p),icon('Star',17,true)+'<b>'+g.rating.toFixed(1)+'</b> / 5'+icon('ExternalLink',14),'reviewScore')}</div>
 <div class="reviewCount">${g.count.toLocaleString('en-US')} 則評價 · ${anchor(g.via,'Wanderlog 收錄','link')} · <span class="collected">2026/12 整理</span></div>
 <div class="reviewText"><strong>實用評論精選</strong><p>${esc(g.review)}</p>
 <blockquote lang="${p.id==='morning'?'ja':'en'}">“${esc(g.quote)}”</blockquote>
 <div class="byline"><span>${esc(g.author)} · ${esc(g.date.replaceAll('-','/'))}</span>${anchor(g.source,'Google 原評'+icon('ExternalLink',14),'link')}</div></div>
 <small>中文為個別旅客的評論摘要。引號內為原文節錄，實際安排或有改變。</small></section>`
}
function nearbyBlock(p){
 const list=nearestTo(p,trip.mode).filter(x=>x.leg.meters<=60000).slice(0,3);
 return `<div class="nearbyHead"><h3>鄰近景點</h3>${btn('around','查看更多','link',p.id)}</div>`+
 (list.map(({p:c,leg})=>btn('detail',photo(c)+'<span><b>'+esc(c.name)+'</b><small>'+legLine(leg)+'</small></span>'+icon('ChevronRight',16),'nearbyRow',c.id)).join('')||'<p class="micro">附近 60 公里內暫無其他已收錄景點。</p>')
}
function legAnchor(r,cls=''){
 const x=r.leg;
 if(!x)return '';
 const copy=icon(legIcon(x),15)+'<span>'+tripDistance(x)+' · '+x.name+'約 '+duration(x.minutes)+'</span>'+icon('ExternalLink',13);
 return anchor(routeMap(r.prev,r.p,trip.mode==='drive'),copy,cls)
}
function legBar(r){
 if(!r.leg)return '';
 return `<div class="legBar">${r.viaCustom?'<span>由'+esc(r.prev.name)+'直達，未計入排程</span>':''}${legAnchor(r,'legLink')}</div>`
}
function legSummary(sc){
 const t=sc.totals;
 if(!t.count)return '';
 return `<div class="legTotal">${icon('Route',16)}<span>${t.count} 段${t.partial?'（直達參考）':''} · 約 ${distanceText(t.meters)} · ${duration(t.minutes)}</span></div>`
}
function legList(routes){
 if(!routes.length)return '<div class="notice">加入景點後，就可以查看酒店出發的路程。</div>';
 return routes.map(r=>{
  const drive=journey(r.prev,r.p,'drive'),transit=journey(r.prev,r.p,'transit');
  return `<section class="routeCard"><h3>${esc(r.prev.name)} 至 ${esc(r.name)}</h3>
  ${r.viaCustom?'<small>中途有自訂項目，以下為直達參考，未計入排程。</small>':''}
  ${(drive.kind===transit.kind?[transit]:[transit,drive]).map(x=>anchor(routeMap(r.prev,r.p,x.kind==='driving'),icon(legIcon(x),18)+'<span>'+legLine(x)+'</span>'+icon('ExternalLink',15),x.kind===r.leg.kind?'routeChoice picked':'routeChoice')).join('')}
  </section>`
 }).join('')
}
function areaName(rows){
 const cities=[...new Set(rows.filter(r=>r.p).map(r=>r.p.region))];
 return cities.length?cities.join('、'):'';
}
function travelModeButtons(){
 return '<div class="travelSwitch" aria-label="整趟旅程的主要交通方式">'+btn('tripMode',icon('TrainFront',16)+'公共交通',trip.mode==='drive'?'':'active','transit')+btn('tripMode',icon('Route',16)+'自駕',trip.mode==='drive'?'active':'','drive')+'</div>'
}


function matches(){
 const normalize=x=>x.toLowerCase().replace(/[\s’']/g,'');
 const base=nearOrigin();
 let arr=PLACES.filter(p=>{
 if(zone==='city'&&p.zone!=='市區'||zone==='out'&&p.zone!=='郊區')return false;
 if(zone==='near'&&(base.id===p.id||radius!==500&&journey(base,p,trip.mode).meters>radius*1000))return false;
 if(favorite&&!state.favs.includes(p.id)||region&&region!==p.region||(cat==='商場'?!shopping(p):cat!=='全部'&&cat!==p.cat))return false;
 if(cat==='美食'&&dish&&(dish==='人氣餐廳'?!isDining(p):dish!==p.food))return false;
 if(filter.free&&(price(p,dateAdd(trip.date,day))!==0||isDining(p))||filter.short&&p.mins>60||filter.hide&&trip.days.some(d=>d.stops.some(s=>s.id===p.id)))return false;
 if(!query)return true;
 return normalize([p.name,p.cat,p.region,p.zone,p.district,p.intro,p.food,p.signature,p.address,isDining(p)?'餐廳 人氣美食':shopping(p)?'商場 百貨 商店':'',keywords[p.id]||'',aliases[p.region]||'',p.desc].join(' ')).includes(normalize(query))
 });
 if(filter.order==='duration')arr.sort((a,b)=>a.mins-b.mins);
 if(filter.order==='fee')arr.sort((a,b)=>(price(a,dateAdd(trip.date,day))??1e6)-(price(b,dateAdd(trip.date,day))??1e6));
 if(filter.order==='region')arr.sort((a,b)=>regions.indexOf(a.region)-regions.indexOf(b.region));
 if((!filter.order||filter.order==='hotel')&&hotelNow()&&zone!=='near')arr.sort((a,b)=>journey(hotelNow(),a,trip.mode).meters-journey(hotelNow(),b,trip.mode).meters);
 if(filter.order==='rating')arr.sort((a,b)=>b.google.rating-a.google.rating||b.google.count-a.google.count);
 if(zone==='near')arr.sort((a,b)=>journey(base,a,trip.mode).meters-journey(base,b,trip.mode).meters);
 return arr
}
function renderResults(keep=false){
 nav();areaNav();
 const el=$('#results'),arr=matches(),extra=filter.free||filter.short||filter.hide||(filter.order&&filter.order!=='hotel');
 $('#count').textContent=arr.length+(cat==='商場'?' 個商場':cat==='美食'&&dish?' 間餐廳':cat==='美食'?' 個美食地點':' 個地點');
 $('.filter').classList.toggle('picked',!!extra);
 $('#modes').innerHTML=btn('grid',icon('Grid2X2',17)+'<span>列表</span>',view==='grid'?'pressed':'','','列表檢視')+btn('map',icon('Map',17)+'<span>地圖</span>',view==='map'?'pressed':'','','地圖檢視');
 const pos=$('#cats').scrollLeft;
 $('#cats').innerHTML=Object.entries(categories).map(([k,v])=>btn('cat',(k==='全部'?'':icon(v,17))+k,k===cat?'picked':'',k)).join('');
 $('#cats').scrollLeft=pos;$('#foodBar').innerHTML=foodBar();
 $('#activeFilters').innerHTML=[['region',region],['query',query],['free',filter.free?'免費入場':''],['short',filter.short?'1 小時內':''],['hide',filter.hide?'未加入行程':''],['order',({duration:'時間較短',fee:'票價較低',region:'按地區',popular:'熱門推薦',rating:'Google 評分最高'})[filter.order]]].filter(x=>x[1]).map(([k,v])=>btn('clear',esc(v)+icon('X',14),'miniChip',k)).join('');
 if(view==='map'&&keep&&map&&arr.length&&zone!=='near'){drawMarkers(arr);return}
 if(map){map.remove();map=null}
 if(!arr.length){
 const noFav=favorite&&!state.favs.length;
 el.innerHTML=`<div class="empty">${icon(noFav?'Heart':'Search',32)}<h3>${noFav?'還未收藏景點':'沒有符合條件的景點'}</h3><p>${noFav?'點選景點相片上的愛心，方便稍後再比較。':'可放寬距離、改選地區，或清除目前的篩選。'}</p>${btn(noFav?'home':'reset',noFav?'探索景點':'清除篩選','outline')}</div>`;
 }else if(view==='grid')el.innerHTML=resultsGrid(arr);
 else {el.innerHTML='<div id="map" aria-label="景點地圖"></div><div id="mapList"></div>';loadMap()}
}
function renderPlan(){
 const sc=schedule(trip,day),{rows,alerts,date,day:d,cost,unknown}=sc;
 const action=alerts[0];
 const body=rows.map(({p,s,i,name,start})=>`${legBar(rows[i])}<div class="stop" data-index="${i}" draggable="true"><span class="grip" aria-hidden="true">${icon('GripVertical',17)}</span>
 <button class="stopmain" data-act="edit" data-id="${i}" aria-label="編輯${esc(name)}">${p?photo(p):'<span class="customPic">'+icon('NotebookPen',21)+'</span>'}<span class="stoptext"><b>${esc(name)}</b><span class="meta">${clock(start)}<em></em>${duration(s.len)}</span></span></button>${btn('remove',icon('X',17),'remove',i,'移除'+name)}</div>`).join('');
 const tip=action?`<button class="tip ${action.level}" data-act="tips"><span>${icon(action.level==='warn'?'TriangleAlert':'Lightbulb',18)}</span><div><b>${action.level==='warn'?'行程提醒':'行程小提示'}${alerts.length>1?'（'+alerts.length+'）':''}</b><div>${esc(action.text)}</div></div>${icon('ChevronRight',16)}</button>`:'';
 const el=$('#plan'),pos=el.scrollTop;
 el.innerHTML=`<div class="paneltop"><h2>${icon('CalendarDays',23)}我的行程</h2>${trip.sample?'<span class="sample">範例</span>':''}<div class="spacer"></div>${btn('manage',icon('Ellipsis',22),'subtle','','切換及管理旅程')+btn('drawerClose',icon('X'),'drawerX','','關閉行程')}</div>
 <button class="daterow" data-act="settings" aria-label="編輯旅程日期及天數">${!trip.sample?'<b>'+esc(trip.name)+'</b>':''}<span>${dateRange(trip)}${icon('Pencil',14)}</span></button>
 <div class="tabs">${trip.days.map((d,i)=>btn('day','Day '+(i+1),i===day?'chosen':'',i,'Day '+(i+1)+' '+showDate(dateAdd(trip.date,i)))).join('')}${trip.days.length<31?btn('dayPlus',icon('Plus',17),'tabplus','','增加一天'):''}</div>
 <div class="dayBar">${btn('start',icon('Clock3',15)+clock(sc.start)+' 出發'+icon('ChevronDown',14),'starttime','','修改出發時間')}<span>${esc(areaName(rows))}${areaName(rows)?' · ':''}${rows.length} 站</span></div>
 ${homeRow(sc,true)}<div class="stops">${body||'<div class="noStops">'+icon('MapPinned',28)+'<b>加入第一站</b><p>按景點、商場或餐廳旁的 ＋</p>'+btn('nearHotel','酒店附近','outline')+'</div>'}</div>
 ${returnRow(sc)}${areaName(rows)||sc.totals.count?'<div class="routeFooter">'+legSummary(sc)+btn('around',icon('Navigation',15)+'找鄰近景點','link')+'</div>':''}
 <div class="extra">${btn('custom',icon('Plus',16)+'自訂行程')+btn('dayRoute',icon('Route',16)+'路線')+btn('tickets',icon('Ticket',16)+'票券')}</div>
 ${tip}
 <div class="panelActions">${btn('overview',icon('BookOpen',18)+'查看行程表','solid')+btn('export',icon('Download',18),'outline','','匯出行程')}</div>`;
 el.scrollTop=pos;
 const tabs=el.querySelector('.tabs'),active=tabs.querySelector('.chosen');
 if(active)tabs.scrollLeft=Math.max(0,active.offsetLeft-(tabs.clientWidth-active.offsetWidth)/2);
 $('#mobilebar').innerHTML=btn('favs',icon('Heart',21,favorite)+'收藏','mobilefav')+btn('drawer',icon('CalendarDays',18)+'我的行程 · Day '+(day+1)+'<span>'+rows.length+' 站</span>'+icon('ChevronUp',18),'solid');
}
function add(id){
 if(!byID[id]||trip.days[day].stops.some(s=>s.id===id))return;
 snapshot();trip.days[day].stops.push(stop(id));close();const p=byID[id];change('已加入 Day '+(day+1)+' · '+p.name,p.fee!==0||p.action==='預約查詢'?official(p):'')
}
function reorder(from,to){
 const items=trip.days[day].stops;
 if(from===to||from<0||to<0||from>=items.length||to>=items.length)return;
 snapshot();items.splice(to,0,items.splice(from,1)[0]);change('已更新次序及時間')
}
function goExplore(){
 close();document.body.classList.remove('drawer');$('#browse').scrollIntoView({behavior:'smooth',block:'start'})
}
function activate(i){day=i;persist();renderPlan();renderResults(true)}
function toggleFav(id){
 const on=state.favs.includes(id);
 state.favs=on?state.favs.filter(x=>x!==id):[...state.favs,id];persist();renderResults(true);
 if(dialog.open&&currentModal==='detail')dialog.querySelector('.heart').outerHTML=hearts(byID[id]);
 else notify(on?'已移除收藏':'已收藏「'+byID[id].name+'」')
}

function openModal(key,title,body,foot='',cls=''){
 currentModal=key;dialog.className=cls;
 dialog.innerHTML=`<div class="modalHead"><h2>${title}</h2>${btn('close',icon('X',22),'close','','關閉')}</div><div class="modalBody">${body}</div>${foot?'<div class="modalFoot">'+foot+'</div>':''}`;
 if(!dialog.open)dialog.showModal();
 document.body.classList.add('dialogOpen');
 dialog.querySelector('.modalBody').scrollTop=0
}
function close(){if(dialog.open)dialog.close();document.body.classList.remove('dialogOpen');currentModal=''}
function submit(label,id='form'){return `<button class="solid" type="submit" form="${id}">${label}</button>`}
function ticketCard(k){
 const [name,url,desc]=transport[k];return anchor(url,icon(['jr','jrinfo'].includes(k)?'TrainFront':k==='buffet'?'Utensils':'Bus',21)+`<span><b>${name}</b><small>${desc}</small></span>`+icon('ExternalLink',17),'ticketCard')
}
const sale={shiroi:['官方購票','https://webket.jp/pc/ticket/index?ac=8015&fc=00453'],zoo:['網上購票','https://www.kkday.com/ja/product/128506-hokkaido-asahiyama-zoo-admission-ticket-japan?cid=13229&ud1=officialsite']};
const official=p=>anchor(sale[p.id]?.[1]||p.url,(sale[p.id]?.[0]||p.action)+icon('ExternalLink',14),'link');
function detail(id){
 const p=byID[id],date=dateAdd(trip.date,day),h=hours(p,date);
 activeDetail=id;
 const txt=describeHours(p,h),hotel=hotelNow();
 openModal('detail',esc(p.name),`<div class="detailphoto">${photo(p)}${hearts(p)}</div>
 <div class="detailLine">${icon('MapPin',17)}${esc(p.district)} · ${p.zone} · ${p.cat}<em></em>${icon('Clock3',17)}${duration(p.mins)}</div>
 <p class="description">${esc(p.desc)}${esc(p.intro)}</p>
 ${hotel?'<div class="hotelLeg"><span>'+bedIcon(17)+' 由'+esc(hotel.name)+'附近酒店出發</span>'+legAnchor(endpoint(hotel,p,trip.mode),'legLink')+'</div>':''}
 ${p.address?'<p class="micro">'+icon('MapPin',15)+' '+esc(p.address)+'</p>':''}
 <div class="detailFacts"><div>${isDining(p)?'用餐費用':shopping(p)?'商場入場':'成人門票參考'}<b>${feeDisplay(p,price(p,date))}</b></div><div>${showDate(date)} 開放時間<b>${txt}</b></div></div>
 <div class="notice">${icon('Lightbulb',19)}<span>${esc((h.season?h.season+' ':'')+p.tip)}</span></div>
 <div class="inlineLinks">${bookingLink(p)}${official(p)}${sale[p.id]?anchor(p.url,'官方資訊'+icon('ExternalLink',14),'link'):''}${anchor(placeMap(p),'Google 地圖'+icon('ExternalLink',14),'link')}</div>
 ${relevant(p).map(ticketCard).join('')}<p class="micro">${isDining(p)?'用餐時間未計輪候。餐廳可能提早截單，落單前請核對營業時間。':'開放安排及票價以官方最新公告為準。'}</p>
 ${reviewPanel(p)}${nearbyBlock(p)}`,`<label class="select chooseDay"><select id="detailDay" aria-label="選擇加入日期">${dayOptions(day)}</select>${icon('ChevronDown',16)}</label>${addButton(p,true)}`,'detail')
}
function dayOptions(n){return trip.days.map((d,i)=>opt(i,'Day '+(i+1)+' · '+showDate(dateAdd(trip.date,i)),n)).join('')}
// Trip basics are required before the planner or a template can be used.
const baseOptions=cur=>opt('','請選擇酒店附近的車站或地區',cur)+regions.map(c=>'<optgroup label="'+c+'">'+BASES.filter(b=>b.region===c).map(b=>opt(b.id,b.name,cur)).join('')+'</optgroup>').join('');
const transferOptions=cur=>opt('local','已在當地，毋須接送',cur)+['b_cts','b_hkd','b_akj','b_sp'].map(x=>opt(x,baseByID[x].name,cur)).join('');
const requiredSelect=(k,opts)=>select(k,opts).replace('<select ','<select required ');
const bedIcon=(size=18)=>`<svg width="${size}" height="${size}" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M5 11V6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v5M3 16h18M12 5v6"/></svg>`;
const hotelNow=()=>hotelAt(trip,day);
let pendingTemplate=null;
function basicsFields(t,mode){
 const fresh=['fresh','new'].includes(mode),editing=['upgrade','settings'].includes(mode);
 const a=fresh?'':t.date,e=fresh?'':dateAdd(t.date,t.days.length-1);
 const modeBtn=(v,txt,ic)=>`<label><input type="radio" name="mode" value="${v}" ${t.mode===v?'checked':''}><span>${icon(ic,17)}${txt}</span></label>`;
 const dateAndTime=(entry,label,when,value)=>`<div class="when"><label><span>${icon('Plane',17)}${label}日期</span><input aria-label="${label}日期" type="date" min="2000-01-01" max="2099-12-31" name="${entry?'date':'until'}" required value="${esc(when)}"></label><label><span>${icon('Clock3',16)}${label}時間</span><input aria-label="${label}時間" type="time" required name="${entry?'arrive':'depart'}" value="${esc(value||'')}"></label></div>`;
 return `${mode==='settings'||mode==='new'?'<label>旅程名稱<input name="name" maxlength="45" placeholder="我的北海道之旅" value="'+esc(t.name)+'"></label>':''}
 ${dateAndTime(true,'到埗',a,t.arrive)}${dateAndTime(false,'離開',e,t.depart)}
 <label><span>${bedIcon()}酒店大概位置</span>${requiredSelect('hotel',baseOptions(t.hotel||''))}</label>
 <div class="switchInfo"><span>日後可按日期更換酒店</span><strong class="tripLength"></strong></div>
 <fieldset class="travelType"><legend>主要交通方式</legend>${modeBtn('transit','公共交通','TrainFront')+modeBtn('drive','自駕','Route')}</fieldset>
 <details class="buffers"><summary>${icon('SlidersHorizontal',16)}<span class="travelHint">機場及預留時間</span>${icon('ChevronDown',15)}</summary>
 <div class="when"><label>到埗地點${select('entry',transferOptions(t.entry||'b_cts'))}</label><label>到埗後預留（分鐘）<input name="arrivalBuffer" type="number" min="0" max="480" value="${t.arrivalBuffer??90}" required></label></div>
 <div class="when"><label>離開地點${select('exit',transferOptions(t.exit||'b_cts'))}</label><label>離開前預留（分鐘）<input name="leaveBuffer" type="number" min="0" max="480" value="${t.leaveBuffer??150}" required></label></div>
 <small>首日先由到埗地點去酒店，再前往第一站。回程由最後一站直接前往離開地點。預留時間可按航班、行李和入境安排更改。</small></details>
 <p class="formError" role="alert"></p>`
}
function formSummary(f){
 const v=k=>f.elements.namedItem(k).value,a=v('date'),e=v('until'),len=nightsBetween(a,e)+1;
 f.querySelector('.tripLength').textContent=Number.isInteger(len)&&len>0?len+' 日 '+(len-1)+' 夜':'';
 f.querySelector('.formError').textContent='';
 const from=baseByID[v('entry')]?.name||'當地',to=baseByID[v('exit')]?.name||'當地';
 const buffers=[];
 for(const [route,k] of [['entry','arrivalBuffer'],['exit','leaveBuffer']]){
  const el=f.elements.namedItem(k);el.disabled=v(route)==='local';
  if(!el.disabled)buffers.push((route==='entry'?'到埗後 ':'離開前 ')+v(k));
 }
 f.querySelector('.travelHint').textContent=(from===to?(from==='當地'?'無機場接送':from+'來回'):from+' → '+to)+(buffers.length?' · '+buffers.join('／')+' 分鐘':'');
 f.elements.namedItem('until').min=a||'2000-01-01';
}
function openLanding(){
 const saved=!!trip.date&&!trip.sample,mode=saved?'upgrade':'fresh';
 document.body.classList.add('startPage');document.body.classList.remove('drawer');
 const target=$('#startPage');target.hidden=false;
 target.innerHTML=`<section class="introShot"><img src="photos/cover11.jpg" alt="美瑛四季彩之丘的花田和山景">
 <div class="welcomeCopy"><div class="seasonText">HOKKAIDO　/　JAPAN</div>
 <h1>北海道自由行</h1><p>由酒店附近出發，串連想去的景點、餐廳和商場。</p></div>
 <div class="shotCaption">${icon('MapPin',16)}美瑛・四季彩之丘</div></section>
 <section class="welcomeForm"><div class="basicsTitle"><h2>${saved?'補充你的旅程資料':'計劃你的旅程'}</h2><span>日本時間</span></div>
 ${saved?'<p class="existing">「'+esc(trip.name)+'」原有行程會保留。</p>':''}
 <form id="setup" class="fields tripFields" data-form="basics" data-mode="${mode}">${basicsFields(saved?trip:newTrip('','',1),mode)}
 <button class="solid startBtn" type="submit">${saved?'繼續規劃':'開始規劃行程'}${icon('ChevronRight',19)}</button></form>
 <div class="privateNote">${icon('Bookmark',14)}行程只儲存在此瀏覽器</div></section>`;
 formSummary($('#setup'));$('#startManage').hidden=state.trips.filter(t=>t.date).length===0;
}
function showWorkspace(){
 if(!configured(trip)){openLanding();return false}
 document.body.classList.remove('startPage');$('#startPage').hidden=true;$('#startPage').innerHTML='';
 resetFilters();favorite=false;view='grid';filter={order:'hotel'};renderPlan();renderResults();return true
}
function settings(mode){
 const t=mode==='new'?newTrip('','',1):mode==='template'?pendingTemplate:trip;
 const adding=['new','template'].includes(mode);
 openModal(mode,mode==='template'?'設定範例旅程':adding?'新增旅程':'編輯旅程',`<p class="micro">請填寫日本當地時間。${mode==='template'?'範例的指定時間會保留，請按實際交通調整。':''}</p>
 <form id="form" class="fields tripFields" data-mode="${mode}" data-form="basics">${basicsFields(t,mode)}</form>
 ${mode==='settings'?'<div class="inlineLinks">'+btn('manage',icon('CalendarRange',17)+'管理所有旅程','link')+'</div>':''}`,btn('close','取消','plain')+submit(adding?'開始規劃行程':'儲存變更'),'wide');
 formSummary($('#form'))
}
function readBasics(f){
 const num=nightsBetween(f.date,f.until)+1;
 if(!Number.isInteger(num)||num<1||num>31)return '請選擇 1 至 31 天內的旅程，離開日期不可早於到埗日期。';
 if(!isClock(f.arrive)||!isClock(f.depart))return '請填寫到埗及離開時間。';
 if(!baseByID[f.hotel])return '請選擇酒店附近的車站或地區。';
 if(num===1&&mins(f.depart)<=mins(f.arrive))return '即日來回的離開時間必須遲過到埗時間。';
 if(num===1&&mins(f.depart)-mins(f.arrive)<=Number(f.arrivalBuffer||0)+Number(f.leaveBuffer||0))return '到埗和離開的預留時間重疊，請調整日期或預留時間。';
 return num
}
function saveBasics(form,f){
 const mode=form.dataset.mode,days=readBasics(f),current=mode==='template'?pendingTemplate:trip;
 if(typeof days==='string'){form.querySelector('.formError').textContent=days;return}
 const fresh=mode==='fresh'||mode==='new',adding=fresh||mode==='template';
 if(!fresh&&days<current.days.length&&current.days.slice(days).some(d=>d.stops.length)&&!window.confirm('縮短旅程將移除第 '+(days+1)+' 天起的行程，確定繼續？'))return;
 const t=fresh?newTrip('',f.date,days):JSON.parse(JSON.stringify(current));
 const modeHotel=t.hotel;
 Object.assign(t,{date:f.date,arrive:f.arrive,depart:f.depart,hotel:f.hotel,mode:f.mode,entry:f.entry,exit:f.exit,arrivalBuffer:+f.arrivalBuffer||0,leaveBuffer:+f.leaveBuffer||0,name:f.name?.trim()||t.name||'我的北海道之旅'});
 while(t.days.length<days)t.days.push({...blankDay(),autoStart:true});
 t.days.length=days;
 if(fresh)t.days.forEach(d=>d.autoStart=true);
 if(!modeHotel||t.hotel!==modeHotel)delete t.days[0].hotel;
 if(days===1){
  const bounds=edges(t,0);
  if(bounds.ready>bounds.leaveBy){form.querySelector('.formError').textContent='按目前預留時間，未能即日往返酒店。請修改交通或時間安排。';return}
 }
 const wasReady=configured(trip);
 if(wasReady)snapshot();else undoState=null;
 if(mode==='fresh'&&!trip.date)state.trips=state.trips.filter(x=>x.key!==trip.key);
 if(adding){state.trips.unshift(t);day=0}
 else{state.trips[state.trips.indexOf(trip)]=t;day=Math.min(day,days-1)}
 trip=t;trip.sample=false;close();persist();showWorkspace();
 if(adding||!wasReady){document.body.classList.remove('drawer');window.scrollTo({top:0});notify('已按酒店距離由近至遠排列',wasReady)}
 else notify('旅程資料已更新',true)
}
function hotelDialog(){
 const hotel=hotelNow(),d=trip.days[day];
 openModal('hotel','酒店與出發地',`<form id="form" data-form="hotel" class="fields">
 <label>由哪一天開始${select('from',dayOptions(day))}</label>
 <label>酒店附近的車站或地區${requiredSelect('place',baseOptions(hotel?.id||''))}</label>
 <label>套用範圍${select('span',opt('one','只限這天','one')+opt('after','這天及之後所有日子','one')+opt('all','整趟旅程','one'))}</label>
 <p class="micro">請選擇當天出發時的酒店位置。轉酒店當日如由舊酒店出發，可由翌日起套用新位置。距離由所選地區的代表位置起計。</p>
 </form>`,btn('settings','到埗及離開時間','outline')+submit('儲存位置'))
}
function setHotel(t,i,id,span){
 if(span==='all'||i===0&&span==='after'){t.hotel=id;t.days.forEach(d=>delete d.hotel);return}
 for(let n=i;n<(span==='one'?i+1:t.days.length);n++)t.days[n].hotel=id;
}
function openTemplate(id){
 pendingTemplate=sample(id==='winter');
 if(configured(trip)){
  const t=pendingTemplate;
  for(const key of ['hotel','date','arrive','depart','entry','exit','arrivalBuffer','leaveBuffer','mode'])t[key]=trip[key];
 }
 settings('template')
}


function template(winter){
 return btn('template',`<img src="photos/${winter?'rime':'cover11'}.jpg" alt=""><span><b>${winter?'冬日札幌與星野七天':'北海道精選五天'}</b><small>${winter?'2027/01/08 – 01/14 · 香甜王國、小樽':'2027/07/12 – 07/16 · 美瑛、富良野'}</small></span>${icon('Plus',18)}`,'template',winter?'winter':'summer')
}
function manage(){
 openModal('manage','我的旅程',`<p class="micro">旅程只儲存在這個瀏覽器。換裝置前請先匯出行程表。</p>${state.trips.map(t=>`<div class="tripRow ${trip.key===t.key?'selected':''}">${btn('switch',`${icon(trip.key===t.key?'CircleCheck':'CalendarDays',21)}<span><b>${esc(t.name)}</b><small>${dateRange(t)} · ${t.days.length} 天</small></span>`,'',t.key)}${btn('delete',icon('Trash2',17),'remove',t.key,'刪除旅程')}</div>`).join('')}<h3 class="subhead">載入新範例</h3>${template(true)+template(false)}`,btn('settings','編輯目前旅程','outline')+btn('new',icon('Plus',18)+'新增旅程','solid'))
}
function editStop(i=-1){
 editIndex=i;
 const row=schedule(trip,day).rows[i],s=row?.s||custom('','',60),p=byID[s.id];
 openModal('edit',i<0?'自訂行程':'編輯行程',`${p?'<div class="editHead">'+photo(p)+'<div><h3>'+esc(p.name)+'</h3>'+official(p)+'</div>'+btn('detail','景點詳情','link',p.id)+'</div>':''}
 <form class="fields" id="form" data-form="stop">
 ${p?'':'<label>行程名稱<input name="name" maxlength="65" value="'+esc(s.name)+'" required placeholder="例如　入住酒店、預約午餐"></label>'}
 <label>安排日期${select('day',dayOptions(day))}</label>
 <div class="fieldRow"><label>指定開始時間<input type="time" name="time" value="${esc(s.time)}"></label><label>停留分鐘<input type="number" name="len" required min="1" max="1440" value="${s.len}"></label></div>
 <div class="autoRow"><span class="micro">留空會自動排程${row?'，目前 '+clock(row.start):''}</span>${btn('autoTime','清除時間','link')}</div>
 <label>備註<textarea name="note" maxlength="600" placeholder="預約時間、餐廳名稱、車次等">${esc(s.note)}</textarea></label>
 ${i>=0?'<label>當日次序'+select('position',trip.days[day].stops.map((item,n)=>opt(n,'第 '+(n+1)+' 站'+(n===i?'（目前）':''),i)).join(''))+'</label>':''}</form>
 ${p?'<p class="micro">'+esc(p.tip)+'</p>'+relevant(p).map(ticketCard).join(''):''}`,(i>=0?btn('remove',icon('Trash2',17)+'移除','danger',i):btn('close','取消','plain'))+submit(i>=0?'儲存變更':'加入行程'))
}
function filterDialog(){
 const cb=(k,text)=>`<label class="check"><input type="checkbox" name="${k}" ${filter[k]?'checked':''}>${text}</label>`;
 openModal('filter','篩選景點',`<form class="fields" id="form" data-form="filter"><label ${zone==='near'?'hidden':''}>排序方式${select('order',[['hotel','距離酒店最近'],['popular','熱門推薦'],['duration','停留時間較短'],['fee','參考票價較低'],['region','按地區排列'],['rating','Google 評分最高']].map(([v,k])=>opt(v,k,filter.order||'hotel')).join(''))}</label>${cb('free','只看免費入場')+cb('short','停留時間 1 小時內')+cb('hide','隱藏已加入旅程的景點')}</form>`,btn('filterReset','重設','plain')+submit('套用篩選'))
}
function tickets(){
 const mine=[...new Set([trip.days[day],...trip.days].flatMap(d=>d.stops.map(s=>s.id)).filter(Boolean))];
 const feeFor=p=>{const d=trip.days.findIndex(x=>x.stops.some(s=>s.id===p.id));return price(p,dateAdd(trip.date||new Date(Date.now()+9*3600000).toISOString().slice(0,10),d<0?day:d))};
 const rows=ps=>ps.map(p=>`<div class="ticketRow">${photo(p)}<span><b>${esc(p.name)}</b><small>${feeDisplay(p,feeFor(p))} · ${p.region}</small></span>${official(p)}</div>`).join('');
 openModal('tickets','票券與交通',`<p class="micro">點選連結前往官方網站查詢或購買。票價以每位成人估算，餘票及班次請以官方網站為準。</p><h3 class="subhead">鐵路及接駁</h3>${Object.keys(transport).slice(0,5).map(ticketCard).join('')}
 <h3 class="subhead">這趟旅程的景點</h3>${mine.length?rows(mine.map(k=>byID[k])):'<p>加入景點後，相關連結會在這裡顯示。</p>'}
 <h3 class="subhead">其他門票與預約</h3>${rows(PLACES.filter(p=>!mine.includes(p.id)&&(p.fee!==0||p.action==='預約查詢')))}${ticketCard('buffet')}`,btn('close','完成','solid'))
}
function notices(sc){
 return sc.alerts.map(a=>`<div class="alertCard ${a.level}">${icon(a.level==='warn'?'TriangleAlert':'Lightbulb',18)}<div>${esc(a.text)}<div class="inlineLinks">${a.p?btn('detail','查看'+esc(a.p.name),'link',a.p.id):''}${a.link?anchor(a.link,'查閱交通'+icon('ExternalLink',14),'link'):a.p?official(a.p):''}</div></div></div>`).join('')
}
function dayInfo(key){
 const sc=schedule(trip,day),routes=fullRoute(sc);
 const tips=key==='tips';
 const keys=[...new Set(sc.rows.flatMap(r=>relevant(r.p)))];
 openModal(key,'Day '+(day+1)+(tips?' · 行程建議':' · 交通路線'),`${tips?'':travelModeButtons()+legSummary(sc)}
 <p class="micro">${showDate(sc.date)} · ${tips?'': '切換交通方式會更新整趟旅程。'}${travelNote}自訂項目請另預留交通時間。</p>
 ${tips?notices(sc):legList(routes)}
 ${keys.map(ticketCard).join('')}${!keys.includes('jr')?ticketCard('jr'):''}`,btn('settings','交通設定','outline')+btn('overview','查看行程表','solid'))
}
function sources(){
 openModal('sources','資料與圖片來源',`<p>北海道試行版收錄 10 個地區的 56 個地點，包括 9 個商場及 11 間精選餐廳。景點資料參考官方及當地觀光網站，整理於 2026 年 12 月。交通為規劃估算，請在出發前核對營業日、票價及實際班次。</p>
 <p>「市區」涵蓋城市中心與主要步行商圈。「郊區」包括外圍地區、山區及度假村，分類供編排行程參考。鄰近景點依當前交通模式估算距離。</p>
 <p>Google 地圖評分、評價數目和旅客留言經 Wanderlog 整理，2026 年 12 月查閱，並非即時同步。詳情頁提供評分對象、原評及收錄頁連結。精選評論按交通、輪候、遊覽時間和季節等實用資訊挑選，並非 Google 排名。</p>
 <p>路線資料 © ${anchor('https://www.openstreetmap.org/copyright','OpenStreetMap contributors（ODbL）','link')}，路徑由 ${anchor('https://project-osrm.org/','OSRM','link')} 計算。${travelNote}</p>
 <p>酒店位置以附近地標代表，距離和車程並非由酒店門口實測。請按航班及交通安排調整到埗後和離開前的預留時間。</p>
 <p>標示 CC BY-SA 的圖片經縮小、壓縮，沿用相同授權。${anchor('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0','link')} · ${anchor('https://creativecommons.org/licenses/by-sa/3.0/','CC BY-SA 3.0','link')} · ${anchor('https://creativecommons.org/publicdomain/zero/1.0/','CC0','link')}</p>
 <p>圖片版權屬原作者或來源網站所有。以下連結可查閱原始出處及授權說明。</p>
 <p>${anchor('https://www.visit-hokkaido.jp/lsc/upfile/courseDetail/0000/0496/496_1_l.jpg','四季彩之丘封面','link')} · ${anchor('https://www.visit-hokkaido.jp/lsc/upfile/courseDetail/0000/0399/399_1_l.jpg','美瑛冬季封面','link')} © HOKKAIDO LOVE!</p>
 ${PLACES.map(p=>`<div class="source">${anchor(p.url,esc(p.name),'link')}${anchor(p.source,esc(p.credit)+icon('ExternalLink',14))}</div>`).join('')}<p class="micro">${anchor('assets/lucide-LICENSE.txt','Lucide','link')} · ${anchor('assets/leaflet-LICENSE.txt','Leaflet','link')} · ${anchor('https://github.com/dataofjapan/land','Data of Japan','link')} · ${anchor('https://www.openstreetmap.org/copyright','OpenStreetMap','link')}</p>`)
}

const renderDay=(sc,interactive=true)=>`<section class="daySummary"><div class="summaryTitle"><h3>Day ${sc.index+1}　${showDate(sc.date)}</h3>${interactive?btn('jump','編輯這天','link',sc.index):''}</div>
${areaName(sc.rows)?'<div class="dayArea">'+esc(areaName(sc.rows))+'</div>':''}${legSummary(sc)}${homeRow(sc)}
${sc.rows.length?sc.rows.map(r=>`${r.leg?'<div class="transit">'+(r.viaCustom?'由'+esc(r.prev.name)+'直達參考 · ':'')+legAnchor(r)+'</div>':''}
<div class="summaryStop"><time>${clock(r.start)}<small>${clock(r.end)}</small></time><div>${interactive?btn('jumpEdit',esc(r.name),'stopLink',sc.index+','+r.i):'<b>'+esc(r.name)+'</b>'}
<small>${r.p?r.p.region+' · '+r.p.zone+' · ':''}${duration(r.s.len)}${r.p?' · '+feeDisplay(r.p,r.fee):''}</small>
${r.s.note?'<p class="note">'+esc(r.s.note)+'</p>':''}
${r.p?'<div class="inlineLinks">'+bookingLink(r.p)+official(r.p)+anchor(placeMap(r.p),'地圖','link')+anchor(r.p.google.source,'Google 原評','link')+'</div>':''}</div></div>`).join(''):'<p>自由活動</p>'}
${returnRow(sc)}${interactive?notices(sc):sc.alerts.map(a=>'<p class="note">'+(a.level==='warn'?'提醒　':'建議　')+esc(a.text)+(a.link?' '+anchor(a.link,'交通資訊','link'):'')+'</p>').join('')}
</section>`;
function report(live){
 const days=trip.days.map((_,i)=>schedule(trip,i)),entries=days.flatMap(d=>d.rows),cost=days.reduce((s,d)=>s+d.cost,0),unknown=days.reduce((s,d)=>s+d.unknown,0);
 const keys=[...new Set(['jr','jrinfo',...entries.flatMap(r=>relevant(r.p))])];
 return `<div class="report"><h2>${esc(trip.name)}</h2><p>${dateRange(trip)}　·　${trip.days.length} 天　·　${entries.length} 站</p><div class="cost">每位成人景點門票小計　<b>${yen(cost)}</b></div><p class="micro">${unknown?'有 '+unknown+' 個景點待查價。':''}不包括食宿、交通或自訂項目。移動時間按${trip.mode==='drive'?'自駕':'公共交通'}估算，自訂項目請自行預留交通時間。${travelNote}時間為日本時間。路線 © ${anchor('https://www.openstreetmap.org/copyright','OpenStreetMap contributors','link')} / OSRM。</p></div>
 ${days.map(sc=>renderDay(sc,live)).join('')}<h3 class="subhead">交通與預約</h3>${keys.map(ticketCard).join('')}`
}
function overview(){
 openModal('overview','我的行程表',report(true),btn('manage','管理旅程','outline')+btn('export',icon('Download',18)+'匯出行程','solid'),'wide')
}
function exportMenu(){
 openModal('export','匯出行程表',`<div class="report"><h3>${esc(trip.name)}</h3><p>${dateRange(trip)} · ${trip.days.length} 天</p></div>
 ${[['html','FileText','下載網頁行程表','含每日時間、備註、交通與官方連結，可轉發給同行旅伴。'],['print','Printer','列印或儲存 PDF','在列印選單選擇「儲存為 PDF」。'],['ical','CalendarPlus','加入手機行事曆','下載 .ics 檔案，匯入 Apple 或 Google 日曆。'],['copy','Copy','複製文字行程','精簡時間表，方便貼到 WhatsApp。']].map(([k,ic,n,d])=>btn(k,icon(ic,22)+'<span><b>'+n+'</b><small>'+d+'</small></span>','exportOption')).join('')}`,btn('overview','查看行程表','outline'))
}
const exportCSS=`.startEdge,.endEdge{background:#f0f7f7;margin:12px 0;padding:10px;border-radius:7px;font-size:14px;break-inside:avoid}.fromHotel,.flightLabel{font-weight:bold}.startHint{color:#456371}.baseLeg{padding:3px 0}.legTotal,.dayArea{color:#126b63;font-size:14px;font-weight:600}.legTotal{margin-bottom:8px}body{font:16px/1.55 system-ui,sans-serif;color:#1c3040;max-width:740px;margin:24px auto;padding:0 16px}svg{width:15px;height:15px;vertical-align:middle;margin-right:4px}h2,h3,b{color:#103844}h2,p,h3{margin:6px 0}.report{background:#e8f8f5;padding:18px;border-radius:13px}.daySummary{margin-top:24px;border-top:1px solid #bfcfcb;padding-top:12px}.summaryStop{display:flex;padding:10px 0;break-inside:avoid}.summaryStop time{flex:0 0 80px;color:#087f72;font-weight:bold}small,.micro{display:block;font-size:14px;color:#4c6469}.ext{color:#077467;font-size:14px;margin-right:15px;text-decoration:none}.ticketCard{display:flex;gap:10px;align-items:center;padding:10px 0}.transit{margin-left:80px}.note{white-space:pre-wrap;font-size:14px;background:#fff6e5;padding:8px}.cost{margin:8px 0}.summaryStop,.report,.note{overflow-wrap:anywhere}@media print{.summaryStop,.ticketCard,.note,h3{break-inside:avoid}h3{break-after:avoid}}`;
function download(ext,txt,mime){
 const blob=new Blob([txt],{type:mime+';charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=trip.name.replace(/[^\p{L}\p{N}_-]/gu,'_')+'.'+ext;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function textTrip(){
 return [trip.name+'　'+dateRange(trip),...trip.days.map((_,i)=>{const sc=schedule(trip,i),{head,tail}=exportNotes(sc);
 return 'Day '+(i+1)+'　'+showDate(sc.date)+'\n'+(head?head+'\n':'')+(sc.rows.map(r=>(r.leg?'　↳ '+(r.viaCustom?'直達參考 ':'')+legLine(r.leg)+'\n':'')+clock(r.start)+'–'+clock(r.end)+'　'+r.name+(r.s.note?'（'+r.s.note+'）':'')).join('\n')||'自由活動')+(tail?'\n'+tail:'')
 })].join('\n\n')+'\n\n日本時間 · 車程為估算｜旅日和'
}
async function copyTrip(){
 const txt=textTrip();try{await navigator.clipboard.writeText(txt);close();notify('已複製行程表')}catch{openModal('copy','複製以下文字','<textarea id="copytext" readonly>'+esc(txt)+'</textarea>',btn('close','完成','solid'));$('#copytext').select()}
}
function ical(){
 const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tabibiyori//Hokkaido//ZH','CALSCALE:GREGORIAN'];
 const iso=d=>d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const clean=x=>String(x).replaceAll('\\','\\\\').replaceAll(';','\\;').replaceAll(',','\\,').replace(/\r?\n/g,'\\n');
 for(let n=0;n<trip.days.length;n++){
 const sc=schedule(trip,n),time=m=>iso(new Date(Date.parse(sc.date+'T00:00:00+09:00')+m*60000));
 const {head,tail}=exportNotes(sc);
 for(const [key,label,m,desc] of [['in','到埗',sc.arr,head],['out','離開',sc.dep,tail]]){
  if(m!==null)rows.push('BEGIN:VEVENT','UID:'+trip.key+'-'+key+'@tabibiyori','DTSTAMP:'+iso(new Date()),'DTSTART:'+time(m),'DTEND:'+time(m+1),'SUMMARY:'+clean(label+' · '+trip.name),'DESCRIPTION:'+clean(desc),'END:VEVENT');
 }
 sc.rows.forEach(r=>rows.push('BEGIN:VEVENT','UID:'+trip.key+'-'+n+'-'+r.i+'@tabibiyori','DTSTAMP:'+iso(new Date()),'DTSTART:'+time(r.start),'DTEND:'+time(r.end),'SUMMARY:'+clean(r.name),'DESCRIPTION:'+clean((r.leg?(r.viaCustom?'直達參考 ':'')+legLine(r.leg)+'\n':'')+r.s.note+(r.p?' '+r.p.url:'')),...(r.p?['LOCATION:'+clean(r.p.region+' '+r.name)]:[]),'END:VEVENT'))
 }
 if(rows.length===4){openModal('empty','尚未安排行程','<p>請先加入景點或自訂行程，才可匯出日曆。</p>',btn('close','返回','solid'));return}
 rows.push('END:VCALENDAR');const bytes=new TextEncoder();
 const folded=rows.map(row=>{let line='',out='';for(const c of row){if(bytes.encode(line+c).length>74){out+=line+'\r\n ';line=''}line+=c}return out+line});
 download('ics',folded.join('\r\n')+'\r\n','text/calendar')
}
let mapReady,pins;
const loadScript=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.appendChild(s)});
async function loadMap(){
 const target=$('#map');
 try{
 mapReady??=Promise.all([loadScript('assets/leaflet.js'),loadScript('assets/coast.js')]);await mapReady;
 if(!target.isConnected)return;
 map=L.map(target,{scrollWheelZoom:false,zoomSnap:.5,minZoom:5,maxZoom:17,attributionControl:false});
 L.control.attribution({prefix:false}).addTo(map);
 L.geoJSON(COAST,{style:{color:'#86b4ae',fillColor:'#e2eddf',weight:1,fillOpacity:1},interactive:false,attribution:'Data of Japan'}).addTo(map);
 map.createPane('base');map.getPane('base').style.zIndex=405;map.getPane('base').style.pointerEvents='none';
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{pane:'base',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:18}).addTo(map);
 pins=L.layerGroup().addTo(map);map.on('zoomend',()=>drawMarkers(matches()));
 const arr=matches();map.fitBounds((zone==='near'?[nearOrigin(),...arr]:arr).map(p=>[p.lat,p.lng]),{padding:[48,48],maxZoom:14});drawMarkers(arr)
 }catch{if(target.isConnected)target.innerHTML='<div class="empty">地圖未能載入，請使用下方景點列表。</div>'}
 if(target.isConnected)mapList(matches())
}
function mapList(arr){
 if(!$('#mapList'))return;
 $('#mapList').innerHTML=arr.map(p=>`<div class="maprow">${btn('focus',photo(p)+'<span><b>'+p.name+'</b><small>'+p.region+' · '+p.zone+' · '+(zone==='near'?legLine(journey(nearOrigin(),p,trip.mode)):hotelNow()?'酒店出發 '+legLine(journey(hotelNow(),p,trip.mode)):duration(p.mins))+'</small></span>','',p.id)}${btn('detail','詳情','link',p.id)}${addButton(p)}</div>`).join('')
}
function drawMarkers(arr){
 if(!map||!pins)return;pins.clearLayers();
 if(zone==='near'){
  const base=nearOrigin();L.circleMarker([base.lat,base.lng],{radius:9,fillColor:'#d05f16',weight:3,fillOpacity:1,color:'#fff'}).addTo(pins).bindTooltip('起點 · '+esc(base.name));
 }
 if(hotelNow()&&zone!=='near'){const h=hotelNow();L.circleMarker([h.lat,h.lng],{radius:9,fillColor:'#d05f16',weight:3,fillOpacity:1,color:'#fff'}).addTo(pins).bindTooltip('酒店 · '+esc(h.name)+'附近')}
 const groups=[];
 for(const p of arr){
 const pt=map.latLngToLayerPoint([p.lat,p.lng]);
 const g=groups.find(g=>Math.abs(pt.x-g.pt.x)<68&&Math.abs(pt.y-g.pt.y)<34);
 if(g)g.ps.push(p);else groups.push({pt,ps:[p]})
 }
 groups.forEach(({ps})=>{
 const p=ps[0],multiple=ps.length>1,mixed=ps.some(x=>x.region!==p.region),label=multiple?(mixed?ps.length+' 個景點':p.region+' '+ps.length):p.name;
 const m=L.marker(mixed?L.latLngBounds(ps.map(x=>[x.lat,x.lng])).getCenter():[p.lat,p.lng],{title:label,icon:L.divIcon({className:'marker',html:'<span>'+esc(label)+'</span>',iconSize:[80,32]})}).addTo(pins);
 if(multiple)m.on('click',()=>{if(map.getZoom()<16)map.fitBounds(ps.map(x=>[x.lat,x.lng]),{maxZoom:16,padding:[32,32]});else openModal('near','附近景點',ps.map(x=>btn('detail',photo(x)+'<b>'+x.name+'</b>','template',x.id)).join(''))});
 else m.on('click',()=>detail(p.id))
 });mapList(arr)
}


function handle(a,id,el){
 const d=trip.days[day],n=Number(id);
 switch(a){
 case 'hotel':hotelDialog();break;
 case 'dish':dish=id;renderResults();break;
 case 'nearHotel':{
  const c=cat,k=dish;
  close();document.body.classList.remove('drawer');favorite=false;resetFilters();
  if(el.closest('#areaNav')){cat=c;dish=k}
  chooseArea('near','hotel');goExplore();break
 }
 case 'home':case 'favs':if(!configured(trip)){close();window.scrollTo({top:0});break}close();document.body.classList.remove('drawer');favorite=a==='favs';resetFilters();renderResults();renderPlan();if(favorite)goExplore();else window.scrollTo({top:0,behavior:'smooth'});break;
 case 'menu':openModal('menu','旅日和', [['home','Compass','探索景點'],['overview','BookOpen','我的行程'],['manage','CalendarRange','切換旅程'],['favs','Heart','我的收藏'],['tickets','Ticket','票券與交通'],['export','Download','匯出行程表']].map(([k,ic,t])=>btn(k,icon(ic)+t,'menuItem')).join(''));break;
 case 'next':case 'prev':slideBy(a==='next'?1:-1);break;
 case 'grid':case 'map':if(a!==view){view=a;renderResults()}break;
 case 'focus':if(map)map.setView([byID[id].lat,byID[id].lng],15);else detail(id);$('#map')?.scrollIntoView({block:'center',behavior:'smooth'});break;
 case 'reset':resetFilters();renderResults();break;
 case 'clear':if(id==='region')region=$('#region').value='';else if(id==='query')query=$('#query').value='';else delete filter[id];renderResults();break;
 case 'filter':filterDialog();break;
 case 'filterReset':filter={};close();renderResults();break;
 case 'zone':chooseArea(id);break;
 case 'around':showNearby(id);break;
 case 'tripMode':if(trip.mode!==id){snapshot();trip.mode=id;change()}dayInfo('dayRoute');break;
 case 'cat':dish=id==='美食'?'人氣餐廳':'';cat=id;renderResults();break;
 case 'heart':toggleFav(id);break;
 case 'detail':detail(id);break;
 case 'review':detail(id);dialog.querySelector('.reviewPanel').scrollIntoView({block:'start'});break;
 case 'add':add(id);break;
 case 'remove':snapshot();d.stops.splice(n,1);close();change('已移除行程');break;
 case 'day':activate(n);break;
 case 'jump':close();activate(n);if(window.matchMedia('(max-width: 900px)').matches)document.body.classList.add('drawer');else $('#plan').scrollIntoView({block:'nearest',behavior:'smooth'});break;
 case 'jumpEdit':{const [dd,ii]=id.split(',').map(Number);activate(dd);editStop(ii);break}
 case 'dayPlus':if(trip.days.length<31){snapshot();trip.days.push({...blankDay(),autoStart:true,hotel:hotelNow()?.id});day=trip.days.length-1;change('已增加一天')}break;
 case 'drawer':document.body.classList.add('drawer');renderPlan();break;
 case 'drawerClose':document.body.classList.remove('drawer');break;
 case 'explore':favorite=false;resetFilters();renderResults();goExplore();break;
 case 'close':close();break;
 case 'overview':overview();break;
 case 'manage':manage();break;
 case 'edit':editStop(n);break;
 case 'custom':editStop();break;
 case 'autoTime':$('#form [name=time]').value='';break;
 case 'start':openModal('start','Day '+(day+1)+' 出發時間',`<form id="form" class="fields" data-form="start"><label>${showDate(dateAdd(trip.date,day))}<input type="time" name="time" value="${clock(schedule(trip,day).start%1440)}" required></label><p class="micro">修改後會重新安排各站時間，已指定的時間則會保留。</p></form>`,submit('重新排程'));break;
 case 'switch':setTrip(state.trips.find(t=>t.key===id));break;
 case 'delete':openModal('confirm','刪除旅程','<p>確定刪除「'+esc(state.trips.find(t=>t.key===id).name)+'」及裡面的每日行程？</p>',btn('manage','取消','plain')+btn('doDelete','確認刪除','danger',id));break;
 case 'doDelete':snapshot();state.trips=state.trips.filter(t=>t.key!==id);if(!state.trips.length)state.trips.push(newTrip('我的北海道之旅',trip.date,3));setTrip(trip.key===id?state.trips[0]:trip);notify('已刪除旅程',true);break;
 case 'template':openTemplate(id);break;
 case 'settings':case 'new':settings(a);break;
 case 'tickets':tickets();break;
 case 'tips':case 'dayRoute':dayInfo(a);break;
 case 'sources':sources();break;
 case 'undo':if(undoState){state=JSON.parse(undoState);trip=state.trips.find(t=>t.key===state.key);day=state.day;undoState=null;persist();showWorkspace();notify('已復原')}break;
 case 'export':exportMenu();break;
 case 'html':download('html','<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(trip.name)+'｜旅日和</title><style>'+exportCSS+'</style><body>'+report(false)+'<p>旅日和 · 北海道自由行</p></body></html>','text/html');break;
 case 'ical':ical();break;
 case 'copy':copyTrip();break;
 case 'print':$('#printView').innerHTML=report(false);close();window.print();break;
 }
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-act]');if(el){handle(el.dataset.act,el.dataset.id||'',el);return}
 if(ev.target===dialog){const b=dialog.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)close()}
});
dialog.addEventListener('cancel',ev=>{ev.preventDefault();close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open)document.body.classList.remove('drawer')});
document.addEventListener('input',e=>{if(e.target.form?.dataset.form==='basics')formSummary(e.target.form)});
document.addEventListener('change',e=>{
 if(e.target.form?.dataset.form==='basics'){
  formSummary(e.target.form);return
 }
 if(e.target.form?.dataset.form==='hotel'&&e.target.name==='from'){e.target.form.elements.namedItem('place').value=hotelAt(trip,+e.target.value).id;return}
 if(e.target.id==='region'||e.target.id==='citySelect'){region=e.target.value;$('#region').value=region;renderResults()}
 if(e.target.id==='nearFrom'){nearId=e.target.value;renderResults()}
 if(e.target.id==='radius'){radius=+e.target.value;renderResults()}
 if(e.target.id==='detailDay'){activate(+e.target.value);detail(activeDetail)}
 if(e.target.name==='day'&&$('#form [name=position]'))$('#form [name=position]').disabled=+e.target.value!==day
});
$('#query').addEventListener('input',e=>{query=e.target.value.trim();renderResults()});
document.addEventListener('submit',ev=>{
 ev.preventDefault();const form=ev.target;
 if(form.id==='search'){query=$('#query').value.trim();renderResults();goExplore();return}
 const f=Object.fromEntries(new FormData(form));
 switch(form.dataset.form){
 case 'filter':filter=f;close();renderResults();break;
 case 'basics':saveBasics(form,f);break;
 case 'hotel':snapshot();day=+f.from;setHotel(trip,day,f.place,f.span);close();favorite=false;resetFilters();filter.order='hotel';change('已按新酒店位置更新路程及時間');break;
 case 'start':snapshot();trip.days[day].autoStart=false;trip.days[day].start=f.time;close();change('已重新安排出發時間');break;
 case 'stop':{
 const target=+f.day,src=trip.days[day].stops,dest=trip.days[target].stops,original=src[editIndex];
 if(!original?.id&&!f.name?.trim()){form.elements.namedItem('name').focus();return}
 if(target!==day&&original?.id&&dest.some(x=>x.id===original.id)){
 const label=form.querySelector('[name=day]');label.setCustomValidity('這一天已有同一景點，請選擇另一天。');label.reportValidity();label.onchange=()=>label.setCustomValidity('');return
 }
 snapshot();const s={...original,id:original?.id||'',name:f.name?.trim()||'',len:+f.len,note:f.note.trim(),time:f.time};
 if(editIndex>=0)src.splice(editIndex,1);if(target===day&&editIndex>=0)dest.splice(+f.position,0,s);else dest.push(s);
 day=target;close();change('已儲存至 Day '+(day+1));break}
 }
});
const panel=$('#plan');
panel.addEventListener('dragstart',e=>{
 if(!e.target.closest('.stop')||e.target.tagName==='IMG'){e.preventDefault();return}
 const row=e.target.closest('.stop');dragId=+row.dataset.index;e.dataTransfer.setData('text/plain',String(dragId));e.dataTransfer.effectAllowed='move';row.classList.add('dragging')
});
panel.addEventListener('dragover',e=>{if(dragId===-1)return;e.preventDefault();const row=e.target.closest('.stop');panel.querySelectorAll('.drop').forEach(x=>x.classList.remove('drop'));row?.classList.add('drop')});
panel.addEventListener('drop',e=>{e.preventDefault();const row=e.target.closest('.stop');if(row&&dragId!==-1)reorder(dragId,+row.dataset.index);dragId=-1});
panel.addEventListener('dragend',()=>{panel.querySelectorAll('.drop,.dragging').forEach(x=>x.classList.remove('drop','dragging'));dragId=-1});
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i,el.parentElement.classList.contains('searchbtn')?23:el.dataset.i==='ChevronDown'?16:20));
$('#region').insertAdjacentHTML('beforeend',regions.map(x=>opt(x,x,'')).join(''));
showWorkspace();

