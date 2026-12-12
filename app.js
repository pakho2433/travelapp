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
const categories={'全部':'LayoutGrid','自然':'Trees','文化':'Landmark','美食':'Utensils','體驗':'Camera','購物':'ShoppingBag','溫泉':'Waves'};
const keywords={bluepond:'青之池 青い池 biei blue pond',farm:'花田 薰衣草 farm tomita',canal:'運河 otaru canal',shiroi:'餅乾 巧克力 朱古力 shiroi',ice:'冰之教堂 冰城 冰之村 冰村 ice village',rime:'纜車 霧氷 雪景 霧冰 雲海',raft:'雪地 玩雪 香蕉船',gateaux:'酒店 chateraise gateaux kingdom 甜點 溫泉 泳池',royce:'royce 機場 巧克力',shrine:'神社',beer:'beer',zoo:'企鵝 動物園',shikisai:'花海 花田',susukino:'すすきの susukino',moiwa:'夜景',hakodate:'夜景'};
const aliases={'札幌':'sapporo','千歲':'chitose','星野':'tomamu トマム 度假村 星野度假村','小樽':'otaru','旭川':'asahikawa','登別':'noboribetsu','函館':'hakodate','美瑛':'biei','富良野':'furano','洞爺湖':'toya'};
const KEY='tabibiyori.trips.1';
let state;try{state=JSON.parse(localStorage.getItem(KEY))}catch{}
if(!state?.trips?.length){let t=sample();state={trips:[t],key:t.key,day:0,favs:[]}}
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
function setTrip(t){trip=t;day=0;persist();close();renderPlan();renderResults(true)}
function create(t){snapshot();state.trips.unshift(t);setTrip(t);notify('已建立「'+t.name+'」',true)}
function resetFilters(){zone='all';nearId='';radius=15;cat='全部';region='';query='';filter={};$('#query').value='';$('#region').value=''}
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
function nearOrigin(){
 const last=trip.days[day].stops.map(s=>byID[s.id]).filter(Boolean).at(-1);
 return byID[nearId]||last||PLACES.find(p=>p.region===region)||byID.odori;
}
function compactSelect(id,title,options){
 return `<label class="select smallSelect"><select id="${id}" aria-label="${title}">${options}</select>${icon('ChevronDown',16)}</label>`
}
function areaNav(){
 const base=nearOrigin(),isNear=zone==='near';
 const seg=areaOptions.map(([id,label,ic])=>btn('zone',icon(ic,16)+label,id===zone?'active':'',id)).join('');
 const cities=opt('','全部地區',region)+regions.map(k=>opt(k,k,region)).join('');
 const origins=opt('','自動 · '+(trip.days[day].stops.some(s=>s.id)?'最後一站':'預設起點'),'')+regionGroups().map(([c,list])=>'<optgroup label="'+c+'">'+list.map(p=>opt(p.id,p.name,nearId)).join('')+'</optgroup>').join('');
 const distance=[2,5,15,30,60,120,500].map(n=>opt(n,n===500?'不限距離':n+' 公里內',radius)).join('');
 $('#areaNav').innerHTML=`<div class="areaMenu"><div class="areaTabs" role="group" aria-label="按位置篩選">${seg}</div>${compactSelect('citySelect','按城市或地區篩選',cities)}</div>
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
 const leg=zone==='near'?journey(nearOrigin(),p,trip.mode):null;
 return `<article class="place"><button class="cardphoto" data-act="detail" data-id="${p.id}" aria-label="查看${esc(p.name)}"><img src="${p.img}" alt="${esc(p.name)}" loading="${i<6?'eager':'lazy'}"><span class="areaTag">${icon('MapPin',14)}${p.region} · ${p.zone}</span></button>${hearts(p)}
 <div class="cardtext"><div class="cardHeading"><button data-act="detail" data-id="${p.id}">${esc(p.name)}</button>${addButton(p)}</div>
 <div class="cardmeta"><button class="reviewJump" data-act="review" data-id="${p.id}" aria-label="查看${esc(p.name)}的 Google 評價">${compactRating(p)}</button><span class="visitLen">${icon('Clock3',14)}${p.mins%60?p.mins+' 分鐘':duration(p.mins)}</span></div>
 <button class="cardinfo" data-act="detail" data-id="${p.id}">
 <span class="intro">${esc(p.desc)}</span>${p.google.scope?'<span class="scope">評分對象 · '+esc(p.google.scope)+'</span>':''}</button>
 ${leg?anchor(routeMap(nearOrigin(),p,trip.mode==='drive'),icon(legIcon(leg),16)+'<span>'+tripDistance(leg)+' · '+leg.name+'約 '+duration(leg.minutes)+'</span>'+icon('ExternalLink',14),'legChip'):''}</div></article>`
}
function resultsGrid(arr){
 const grouped=!region&&zone!=='near'&&(!filter.order||filter.order==='region')&&(zone!=='all'||filter.order==='region');
 if(!grouped)return '<div class="cards">'+arr.map(card).join('')+'</div>';
 let offset=0;
 return regions.map(city=>{
  const list=arr.filter(p=>p.region===city);if(!list.length)return '';
  return `<div class="cityResults"><h3>${icon('MapPin',18)}${city}<small>${list.length} 個景點</small></h3><div class="cards">${list.map(p=>card(p,offset++)).join('')}</div></div>`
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
 if(!routes.length)return '<div class="notice">同一天加入兩個景點後，這裡會顯示兩站之間的距離和交通時間。</div>';
 return routes.map(r=>{
  const drive=journey(r.prev,r.p,'drive'),transit=journey(r.prev,r.p,'transit');
  return `<section class="routeCard"><h3>${esc(r.prev.name)} 至 ${esc(r.name)}</h3>
  ${r.viaCustom?'<small>中途有自訂項目，以下為直達參考，未計入排程。</small>':''}
  ${(drive.kind==='resort'?[transit]:[transit,drive]).map(x=>anchor(routeMap(r.prev,r.p,x.kind==='driving'),icon(legIcon(x),18)+'<span>'+legLine(x)+'</span>'+icon('ExternalLink',15),x.kind===r.leg.kind?'routeChoice picked':'routeChoice')).join('')}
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
 if(favorite&&!state.favs.includes(p.id)||region&&region!==p.region||cat!=='全部'&&cat!==p.cat)return false;
 if(filter.free&&price(p,dateAdd(trip.date,day))!==0||filter.short&&p.mins>60||filter.hide&&trip.days.some(d=>d.stops.some(s=>s.id===p.id)))return false;
 if(!query)return true;
 return normalize([p.name,p.cat,p.region,p.zone,p.district,p.intro,keywords[p.id]||'',aliases[p.region]||'',p.desc].join(' ')).includes(normalize(query))
 });
 if(filter.order==='duration')arr.sort((a,b)=>a.mins-b.mins);
 if(filter.order==='fee')arr.sort((a,b)=>(price(a,dateAdd(trip.date,day))??1e6)-(price(b,dateAdd(trip.date,day))??1e6));
 if(filter.order==='region')arr.sort((a,b)=>regions.indexOf(a.region)-regions.indexOf(b.region));
 if(filter.order==='rating')arr.sort((a,b)=>b.google.rating-a.google.rating||b.google.count-a.google.count);
 if(zone==='near')arr.sort((a,b)=>journey(base,a,trip.mode).meters-journey(base,b,trip.mode).meters);
 return arr
}
function renderResults(keep=false){
 nav();areaNav();
 const el=$('#results'),arr=matches(),extra=filter.free||filter.short||filter.hide||filter.order;
 $('#count').textContent=arr.length+' 個景點';
 $('.filter').classList.toggle('picked',!!extra);
 $('#modes').innerHTML=btn('grid',icon('Grid2X2',17)+'<span>列表</span>',view==='grid'?'pressed':'','','列表檢視')+btn('map',icon('Map',17)+'<span>地圖</span>',view==='map'?'pressed':'','','地圖檢視');
 const pos=$('#cats').scrollLeft;
 $('#cats').innerHTML=Object.entries(categories).map(([k,v])=>btn('cat',(k==='全部'?'':icon(v,17))+k,k===cat?'picked':'',k)).join('');
 $('#cats').scrollLeft=pos;
 $('#activeFilters').innerHTML=[['region',region],['query',query],['free',filter.free?'免費入場':''],['short',filter.short?'1 小時內':''],['hide',filter.hide?'未加入行程':''],['order',({duration:'時間較短',fee:'票價較低',region:'按地區',rating:'Google 評分最高'})[filter.order]]].filter(x=>x[1]).map(([k,v])=>btn('clear',esc(v)+icon('X',14),'miniChip',k)).join('');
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
 <div class="dayBar">${btn('start',icon('Clock3',15)+d.start+' 出發'+icon('ChevronDown',14),'starttime','','修改出發時間')}<span>${esc(areaName(rows))}${areaName(rows)?' · ':''}${rows.length} 站</span></div>
 <div class="stops">${body||'<div class="noStops">'+icon('MapPinned',28)+'<b>Day '+(day+1)+' 從哪裡開始？</b><p>按景點上的 ＋ 加入行程，或自訂住宿和交通。</p>'+btn('explore','選擇景點','outline')+'</div>'}</div>
 ${areaName(rows)?'<div class="routeFooter">'+legSummary(sc)+btn('around',icon('Navigation',15)+'找鄰近景點','link')+'</div>':''}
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
 const txt=h.closed?'當日休館或停駛':h.open&&h.close?h.open+' – '+h.close:h.open?h.open+' 起':h.close?'至 '+h.close:'請查官方資訊';
 openModal('detail',esc(p.name),`<div class="detailphoto">${photo(p)}${hearts(p)}</div>
 <div class="detailLine">${icon('MapPin',17)}${esc(p.district)} · ${p.zone} · ${p.cat}<em></em>${icon('Clock3',17)}${duration(p.mins)}</div>
 <p class="description">${esc(p.desc)}${esc(p.intro)}</p>
 <div class="detailFacts"><div>成人門票參考<b>${feeTxt(price(p,date))}</b></div><div>${showDate(date)} 開放時間<b>${txt}</b></div></div>
 <div class="notice">${icon('Lightbulb',19)}<span>${esc((h.season?h.season+' ':'')+p.tip)}</span></div>
 <div class="inlineLinks">${official(p)}${sale[p.id]?anchor(p.url,'官方資訊'+icon('ExternalLink',14),'link'):''}${anchor(placeMap(p),'Google 地圖'+icon('ExternalLink',14),'link')}</div>
 ${relevant(p).map(ticketCard).join('')}<p class="micro">開放安排及票價以官方最新公告為準。</p>
 ${reviewPanel(p)}${nearbyBlock(p)}`,`<label class="select chooseDay"><select id="detailDay" aria-label="選擇加入日期">${dayOptions(day)}</select>${icon('ChevronDown',16)}</label>${addButton(p,true)}`,'detail')
}
function dayOptions(n){return trip.days.map((d,i)=>opt(i,'Day '+(i+1)+' · '+showDate(dateAdd(trip.date,i)),n)).join('')}
function settings(mode){
 const isNew=mode==='new',t=isNew?newTrip('',dateAdd(new Date(Date.now()+9*3600000).toISOString().slice(0,10),1),5):trip;
 editMode=mode;
 openModal(mode,isNew?'新增旅程':'編輯旅程',`<form id="form" data-form="settings" class="fields">
 <label>旅程名稱<input required name="name" maxlength="45" value="${esc(t.name)}" placeholder="例如　北海道冬日之旅"></label>
 <div class="fieldRow"><label>出發日期<input required type="date" name="date" min="2000-01-01" max="2099-12-31" value="${t.date}"></label><label>旅程天數${select('days',Array.from({length:31},(_,i)=>opt(i+1,i+1+' 天',t.days.length)).join(''))}</label></div>
 <label>主要交通方式${select('mode',opt('transit','公共交通',t.mode)+opt('drive','自駕',t.mode))}</label><p class="micro">交通方式用於估算景點之間的移動時間。</p>
 </form>${isNew?'<h3 class="subhead">或從範例開始</h3>'+template(false)+template(true):'<div class="inlineLinks">'+btn('manage',icon('CalendarRange',17)+'管理所有旅程','link')+'</div>'}`,btn('close','取消','plain')+submit(isNew?'建立空白旅程':'儲存變更'))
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
 openModal('filter','篩選景點',`<form class="fields" id="form" data-form="filter"><label ${zone==='near'?'hidden':''}>排序方式${select('order',[['','熱門推薦'],['duration','停留時間較短'],['fee','參考票價較低'],['region','按地區排列'],['rating','Google 評分最高']].map(([v,k])=>opt(v,k,filter.order||'')).join(''))}</label>${cb('free','只看免費入場')+cb('short','停留時間 1 小時內')+cb('hide','隱藏已加入旅程的景點')}</form>`,btn('filterReset','重設','plain')+submit('套用篩選'))
}
function tickets(){
 const mine=[...new Set([trip.days[day],...trip.days].flatMap(d=>d.stops.map(s=>s.id)).filter(Boolean))];
 const feeFor=p=>{const d=trip.days.findIndex(x=>x.stops.some(s=>s.id===p.id));return price(p,dateAdd(trip.date,d<0?day:d))};
 const rows=ps=>ps.map(p=>`<div class="ticketRow">${photo(p)}<span><b>${esc(p.name)}</b><small>${feeTxt(feeFor(p))} · ${p.region}</small></span>${official(p)}</div>`).join('');
 openModal('tickets','票券與交通',`<p class="micro">點選連結前往官方網站查詢或購買。票價以每位成人估算，餘票及班次請以官方網站為準。</p><h3 class="subhead">鐵路及接駁</h3>${Object.keys(transport).slice(0,5).map(ticketCard).join('')}
 <h3 class="subhead">這趟旅程的景點</h3>${mine.length?rows(mine.map(k=>byID[k])):'<p>加入景點後，相關連結會在這裡顯示。</p>'}
 <h3 class="subhead">其他門票與預約</h3>${rows(PLACES.filter(p=>!mine.includes(p.id)&&(p.fee!==0||p.action==='預約查詢')))}${ticketCard('buffet')}`,btn('close','完成','solid'))
}
function notices(sc){
 return sc.alerts.map(a=>`<div class="alertCard ${a.level}">${icon(a.level==='warn'?'TriangleAlert':'Lightbulb',18)}<div>${esc(a.text)}<div class="inlineLinks">${a.p?btn('detail','查看'+esc(a.p.name),'link',a.p.id):''}${a.link?anchor(a.link,'查閱交通'+icon('ExternalLink',14),'link'):a.p?official(a.p):''}</div></div></div>`).join('')
}
function dayInfo(key){
 const sc=schedule(trip,day),routes=sc.rows.filter(r=>r.leg);
 const tips=key==='tips';
 const keys=[...new Set(sc.rows.flatMap(r=>relevant(r.p)))];
 openModal(key,'Day '+(day+1)+(tips?' · 行程建議':' · 交通路線'),`${tips?'':travelModeButtons()+legSummary(sc)}
 <p class="micro">${showDate(sc.date)} · ${tips?'': '切換交通方式會更新整趟旅程。'}${travelNote}自訂項目請另預留交通時間。</p>
 ${tips?notices(sc):legList(routes)}
 ${keys.map(ticketCard).join('')}${!keys.includes('jr')?ticketCard('jr'):''}`,btn('settings','交通設定','outline')+btn('overview','查看行程表','solid'))
}
function sources(){
 openModal('sources','資料與圖片來源',`<p>北海道試行版收錄 10 個地區的 36 個景點。景點資料參考官方及當地觀光網站，整理於 2026 年 12 月。交通為規劃估算，請在出發前核對營業日、票價及實際班次。</p>
 <p>「市區」涵蓋城市中心與主要步行商圈。「郊區」包括外圍地區、山區及度假村，分類供編排行程參考。鄰近景點依當前交通模式估算距離。</p>
 <p>Google 地圖評分、評價數目和旅客留言經 Wanderlog 整理，2026 年 12 月查閱，並非即時同步。詳情頁提供評分對象、原評及收錄頁連結。精選評論按交通、輪候、遊覽時間和季節等實用資訊挑選，並非 Google 排名。</p>
 <p>路線資料 © ${anchor('https://www.openstreetmap.org/copyright','OpenStreetMap contributors（ODbL）','link')}，路徑由 ${anchor('https://project-osrm.org/','OSRM','link')} 計算。${travelNote}</p>
 <p>圖片版權屬原作者或來源網站所有。以下連結可查閱原始出處及授權說明。</p>
 <p>${anchor('https://www.visit-hokkaido.jp/lsc/upfile/courseDetail/0000/0496/496_1_l.jpg','四季彩之丘封面','link')} · ${anchor('https://www.visit-hokkaido.jp/lsc/upfile/courseDetail/0000/0399/399_1_l.jpg','美瑛冬季封面','link')} © HOKKAIDO LOVE!</p>
 ${PLACES.map(p=>`<div class="source">${anchor(p.url,esc(p.name),'link')}${anchor(p.source,esc(p.credit)+icon('ExternalLink',14))}</div>`).join('')}<p class="micro">${anchor('assets/lucide-LICENSE.txt','Lucide','link')} · ${anchor('assets/leaflet-LICENSE.txt','Leaflet','link')} · ${anchor('https://github.com/dataofjapan/land','Data of Japan','link')} · ${anchor('https://www.openstreetmap.org/copyright','OpenStreetMap','link')}</p>`)
}

const renderDay=(sc,interactive=true)=>`<section class="daySummary"><div class="summaryTitle"><h3>Day ${sc.index+1}　${showDate(sc.date)}</h3>${interactive?btn('jump','編輯這天','link',sc.index):''}</div>
${areaName(sc.rows)?'<div class="dayArea">'+esc(areaName(sc.rows))+'</div>':''}${legSummary(sc)}
${sc.rows.length?sc.rows.map(r=>`${r.leg?'<div class="transit">'+(r.viaCustom?'由'+esc(r.prev.name)+'直達參考 · ':'')+legAnchor(r)+'</div>':''}
<div class="summaryStop"><time>${clock(r.start)}<small>${clock(r.end)}</small></time><div>${interactive?btn('jumpEdit',esc(r.name),'stopLink',sc.index+','+r.i):'<b>'+esc(r.name)+'</b>'}
<small>${r.p?r.p.region+' · '+r.p.zone+' · ':''}${duration(r.s.len)}${r.p?' · '+feeTxt(r.fee):''}</small>
${r.s.note?'<p class="note">'+esc(r.s.note)+'</p>':''}
${r.p?'<div class="inlineLinks">'+official(r.p)+anchor(placeMap(r.p),'地圖','link')+anchor(r.p.google.source,'Google 原評','link')+'</div>':''}</div></div>`).join(''):'<p>自由活動</p>'}
${interactive?notices(sc):sc.alerts.map(a=>'<p class="note">'+(a.level==='warn'?'提醒　':'建議　')+esc(a.text)+(a.link?' '+anchor(a.link,'交通資訊','link'):'')+'</p>').join('')}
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
const exportCSS=`.legTotal,.dayArea{color:#126b63;font-size:14px;font-weight:600}.legTotal{margin-bottom:8px}body{font:16px/1.55 system-ui,sans-serif;color:#1c3040;max-width:740px;margin:24px auto;padding:0 16px}svg{width:15px;height:15px;vertical-align:middle;margin-right:4px}h2,h3,b{color:#103844}h2,p,h3{margin:6px 0}.report{background:#e8f8f5;padding:18px;border-radius:13px}.daySummary{margin-top:24px;border-top:1px solid #bfcfcb;padding-top:12px}.summaryStop{display:flex;padding:10px 0;break-inside:avoid}.summaryStop time{flex:0 0 80px;color:#087f72;font-weight:bold}small,.micro{display:block;font-size:14px;color:#4c6469}.ext{color:#077467;font-size:14px;margin-right:15px;text-decoration:none}.ticketCard{display:flex;gap:10px;align-items:center;padding:10px 0}.transit{margin-left:80px}.note{white-space:pre-wrap;font-size:14px;background:#fff6e5;padding:8px}.cost{margin:8px 0}.summaryStop,.report,.note{overflow-wrap:anywhere}@media print{.summaryStop,.ticketCard,.note,h3{break-inside:avoid}h3{break-after:avoid}}`;
function download(ext,txt,mime){
 const blob=new Blob([txt],{type:mime+';charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=trip.name.replace(/[^\p{L}\p{N}_-]/gu,'_')+'.'+ext;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function textTrip(){
 return [trip.name+'　'+dateRange(trip),...trip.days.map((_,i)=>{const sc=schedule(trip,i);
 return 'Day '+(i+1)+'　'+showDate(sc.date)+'\n'+(sc.rows.map(r=>(r.leg?'　↳ '+(r.viaCustom?'直達參考 ':'')+legLine(r.leg)+'\n':'')+clock(r.start)+'–'+clock(r.end)+'　'+r.name+(r.s.note?'（'+r.s.note+'）':'')).join('\n')||'自由活動')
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
 $('#mapList').innerHTML=arr.map(p=>`<div class="maprow">${btn('focus',photo(p)+'<span><b>'+p.name+'</b><small>'+p.region+' · '+p.zone+' · '+(zone==='near'?legLine(journey(nearOrigin(),p,trip.mode)):duration(p.mins))+'</small></span>','',p.id)}${btn('detail','詳情','link',p.id)}${addButton(p)}</div>`).join('')
}
function drawMarkers(arr){
 if(!map||!pins)return;pins.clearLayers();
 if(zone==='near'){
  const base=nearOrigin();L.circleMarker([base.lat,base.lng],{radius:9,fillColor:'#d05f16',weight:3,fillOpacity:1,color:'#fff'}).addTo(pins).bindTooltip('起點 · '+esc(base.name));
 }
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
 case 'home':case 'favs':close();document.body.classList.remove('drawer');favorite=a==='favs';resetFilters();renderResults();renderPlan();if(favorite)goExplore();else window.scrollTo({top:0,behavior:'smooth'});break;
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
 case 'cat':cat=id;renderResults();break;
 case 'heart':toggleFav(id);break;
 case 'detail':detail(id);break;
 case 'review':detail(id);dialog.querySelector('.reviewPanel').scrollIntoView({block:'start'});break;
 case 'add':add(id);break;
 case 'remove':snapshot();d.stops.splice(n,1);close();change('已移除行程');break;
 case 'day':activate(n);break;
 case 'jump':close();activate(n);if(window.matchMedia('(max-width: 900px)').matches)document.body.classList.add('drawer');else $('#plan').scrollIntoView({block:'nearest',behavior:'smooth'});break;
 case 'jumpEdit':{const [dd,ii]=id.split(',').map(Number);activate(dd);editStop(ii);break}
 case 'dayPlus':if(trip.days.length<31){snapshot();trip.days.push(blankDay());day=trip.days.length-1;change('已增加一天')}break;
 case 'drawer':document.body.classList.add('drawer');renderPlan();break;
 case 'drawerClose':document.body.classList.remove('drawer');break;
 case 'explore':favorite=false;resetFilters();renderResults();goExplore();break;
 case 'close':close();break;
 case 'overview':overview();break;
 case 'manage':manage();break;
 case 'edit':editStop(n);break;
 case 'custom':editStop();break;
 case 'autoTime':$('#form [name=time]').value='';break;
 case 'start':openModal('start','Day '+(day+1)+' 出發時間',`<form id="form" class="fields" data-form="start"><label>${showDate(dateAdd(trip.date,day))}<input type="time" name="time" value="${d.start}" required></label><p class="micro">修改後會重新安排各站時間，已指定的時間則會保留。</p></form>`,submit('重新排程'));break;
 case 'switch':setTrip(state.trips.find(t=>t.key===id));break;
 case 'delete':openModal('confirm','刪除旅程','<p>確定刪除「'+esc(state.trips.find(t=>t.key===id).name)+'」及裡面的每日行程？</p>',btn('manage','取消','plain')+btn('doDelete','確認刪除','danger',id));break;
 case 'doDelete':snapshot();state.trips=state.trips.filter(t=>t.key!==id);if(!state.trips.length)state.trips.push(newTrip('我的北海道之旅',trip.date,3));setTrip(trip.key===id?state.trips[0]:trip);notify('已刪除旅程',true);break;
 case 'template':create(sample(id==='winter'));break;
 case 'settings':case 'new':settings(a);break;
 case 'tickets':tickets();break;
 case 'tips':case 'dayRoute':dayInfo(a);break;
 case 'sources':sources();break;
 case 'undo':if(undoState){state=JSON.parse(undoState);trip=state.trips.find(t=>t.key===state.key);day=state.day;undoState=null;persist();renderPlan();renderResults();notify('已復原')}break;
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
document.addEventListener('change',e=>{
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
 case 'settings':{
 const name=f.name.trim(),days=+f.days;
 if(!name){form.elements.namedItem('name').focus();return}
 if(editMode==='new'){create(newTrip(name,f.date,days,f.mode));break}
 if(days<trip.days.length&&trip.days.slice(days).some(d=>d.stops.length)&&!window.confirm('縮短旅程會同時移除第 '+(days+1)+' 天起的所有項目。確定繼續？'))return;
 snapshot();trip.name=name;trip.date=f.date;trip.mode=f.mode;while(trip.days.length<days)trip.days.push(blankDay());trip.days.length=days;day=Math.min(day,days-1);close();change('旅程資料已更新');break}
 case 'start':snapshot();trip.days[day].start=f.time;close();change('已重新安排出發時間');break;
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
persist();renderResults();renderPlan();

