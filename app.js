'use strict';
let D,people,documents,by,docBy,view='home',currentBranch='',query='',status='',rootId='mark',depth=window.matchMedia('(max-width: 720px)').matches?2:3,dialogHistory=[];
const app=document.getElementById('app'),dialog=document.getElementById('detail'),dc=document.getElementById('detail-content');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statName={documented:'Документ',probable:'Гипотеза',family:'Со слов семьи',other:'Смежные сведения',candidate:'Кандидат'};
const chip=s=>'<span class="tag '+esc(s||'other')+'">'+esc(statName[s]||'Уточняется')+'</span>';
const initials=p=>p.name.split(/[\s(]+/).slice(0,2).map(x=>x[0]||'').join('');
const ava=p=>'<span class="avatar '+(p.sex==='f'?'f':'')+'">'+esc(initials(p))+'</span>';
const branch=p=>D.branches[p.branch]||'Другая ветка';
const dates=p=>[p.birth,p.death].filter(Boolean).join(' — ')||'Даты уточняются';
const year=s=>{let m=String(s||'').match(/(?:17|18|19|20)\d{2}/);return m?Number(m[0]):0};
const safeURL=u=>{try{let v=new URL(u);return ['https:','http:'].includes(v.protocol)?v.href:null}catch{return null}};
function link(u,label='Открыть источник'){let a=safeURL(u);return a?'<a class="source" href="'+esc(a)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':''}
function toast(t){let x=document.getElementById('toast');x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),2500)}
function go(v,b=''){view=v;currentBranch=b;query='';status='';render();window.scrollTo({top:0,behavior:'instant'})}
function pageHead(k,title,sub,extra=''){return '<div class="page-head"><div><div class="eyebrow">'+esc(k)+'</div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div>'+extra+'</div>'}
function filters(placeholder,showStatus=true){return '<div class="filters"><input id="q" type="search" placeholder="'+esc(placeholder)+'" aria-label="Поиск" value="'+esc(query)+'"><select id="branch" aria-label="Ветка"><option value="">Все ветви</option>'+Object.entries(D.branches).map(([id,n])=>'<option value="'+esc(id)+'" '+(currentBranch===id?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>'+(showStatus?'<select id="state" aria-label="Статус"><option value="">Все статусы</option>'+Object.entries(statName).map(([id,n])=>'<option value="'+id+'" '+(status===id?'selected':'')+'>'+n+'</option>').join('')+'</select>':'')+'</div><div id="results"></div>'}
function personCard(p){return '<button class="card" data-person="'+esc(p.id)+'"><div class="top">'+ava(p)+chip(p.status)+'</div><div class="title">'+esc(p.name)+'</div><div class="meta">'+esc(dates(p))+'</div><div class="subtle">'+esc(branch(p))+'</div><div class="desc">'+esc(p.birthPlace||p.lifePlaces?.join(' · ')||p.note||'Место уточняется')+'</div></button>'}
function docCard(d){return '<button class="card" data-doc="'+esc(d.id)+'"><div class="top"><span class="meta">'+esc(d.yearLabel||'Без даты')+'</span>'+chip(d.status)+'</div><div class="title">'+esc(d.title)+'</div><div class="subtle">'+esc(d.citation)+'</div><div class="desc">'+esc(d.summary)+'</div><div class="meta">'+(d.new?'Новая находка':'Исходный архив')+'</div></button>'}
function match(q,values){return q.split(/\s+/).every(w=>!w||values.join(' ').toLowerCase().replaceAll('ё','е').includes(w))}
function results(){let q=query.toLowerCase().replaceAll('ё','е').trim();let r=document.getElementById('results');if(!r)return;
if(view==='people'){let a=people.filter(p=>(!currentBranch||p.branch===currentBranch)&&(!status||p.status===status)&&match(q,[p.name,p.shortName,p.note,p.birth,p.death,p.birthPlace,p.lifePlaces,p.altNames,p.maidenName,branch(p)]));r.innerHTML='<div class="counter">Найдено: '+a.length+' из '+people.length+'</div><div class="grid">'+(a.length?a.map(personCard).join(''):'<div class="empty">Ничего не найдено</div>')+'</div>'}
if(view==='docs'||view==='timeline'){let a=documents.filter(d=>(!currentBranch||d.branches?.includes(currentBranch))&&(!status||d.status===status)&&match(q,[d.title,d.citation,d.yearLabel,d.summary,d.transcription,...(d.personIds||[]).map(id=>by[id]?.name)]));if(view==='docs'){a.sort((a,b)=>Number(!!b.new)-Number(!!a.new)||year(b.yearLabel)-year(a.yearLabel));r.innerHTML='<div class="counter">Найдено: '+a.length+' из '+documents.length+'</div><div class="grid docs-grid">'+(a.length?a.map(docCard).join(''):'<div class="empty">Ничего не найдено</div>')+'</div>'}else{a=a.filter(d=>year(d.yearLabel)).sort((a,b)=>year(a.yearLabel)-year(b.yearLabel)||a.yearLabel.localeCompare(b.yearLabel));r.innerHTML='<div class="counter">'+a.length+' датированных документов</div><div class="timeline">'+a.map(d=>'<article class="event"><div class="date">'+esc(d.yearLabel)+'</div><button data-doc="'+esc(d.id)+'"><div class="event-title">'+esc(d.title)+'</div><p>'+esc(d.summary)+'</p>'+chip(d.status)+'</button></article>').join('')+'</div>'}}
if(view==='research'){let a=D.research.filter(x=>(!currentBranch||x.branch===currentBranch)&&match(q,[x.title,x.done,x.gap,x.next,D.branches[x.branch]]));r.innerHTML='<div class="counter">'+a.length+' направления</div><div class="research-grid">'+a.map(x=>'<article class="research-card"><div class="eyebrow">'+esc(D.branches[x.branch])+'</div><h3>'+esc(x.title)+'</h3><div class="label">✓ Проверено</div><p>'+esc(x.done)+'</p><div class="label gap">Границы и пробелы</div><p>'+esc(x.gap)+'</p><div class="label">Следующий шаг</div><p>'+esc(x.next)+'</p>'+link(x.url,'Открыть источник')+'</article>').join('')+'</div>'}}
function bindFilters(){document.getElementById('q')?.addEventListener('input',e=>{query=e.target.value;results()});document.getElementById('branch')?.addEventListener('change',e=>{currentBranch=e.target.value;results()});document.getElementById('state')?.addEventListener('change',e=>{status=e.target.value;results()});results()}
// A single, evidence-aware family graph supports three layouts.
const treeMetrics={width:218,height:86,columnGap:60,rowGap:20,pad:24};
let mobileSettings=false,treeMode='vertical',treeZoom=window.matchMedia('(max-width: 720px)').matches?.75:1,treeFit=false,showSideBranches=false,currentTreeLayout=null;
const sideGroups=[['anton-dvi','antonina-dvi','marta-dvi','brigida-dvi']];
const groupColors=['#e3cfb4','#d4e4cb','#d0dfeb','#e9cbd0'];
function relativesSiblings(p){
 let found=new Map(),add=(q,kind,reason)=>{if(q&&q.id!==p.id&&!found.has(q.id))found.set(q.id,{p:q,kind,reason})};
 for(const q of people){
  if(q.id===p.id)continue;
  const sameFather=p.fatherId&&p.fatherId===q.fatherId, sameMother=p.motherId&&p.motherId===q.motherId;
  if(!sameFather&&!sameMother)continue;
  let links=[...(sameFather?[p.fatherLink,q.fatherLink]:[]),...(sameMother?[p.motherLink,q.motherLink]:[])];
  let kind=links.includes('probable')?'probable':links.every(k=>k==='documented')?'documented':'family';
  add(q,kind,sameFather&&sameMother?'Общие родители':sameFather?'Общий отец':'Общая мать');
 }
 for(const ids of sideGroups)if(ids.includes(p.id))for(const id of ids)add(by[id],'documented','Сведения о партии № 61, 1865 г.');
 return [...found.values()].sort((a,b)=>(year(a.p.birth)||9999)-(year(b.p.birth)||9999)||a.p.name.localeCompare(b.p.name,'ru'));
}
function pedigree(id,remaining,seen=new Set(),col=0,path='',edge=null){
 let p=by[id];if(!p||seen.has(id))return null;
 let next=new Set(seen);next.add(id);
 let node={p,id,col,path,edge,siblings:relativesSiblings(p),parents:[]};
 if(remaining>0){
  for(const [pid,kind,slot] of [[p.fatherId,p.fatherLink,'0'],[p.motherId,p.motherLink,'1']]){
   const parent=pedigree(pid,remaining-1,next,col+1,path+slot,kind||'family');if(parent)node.parents.push(parent)
  }
 }
 return node;
}
function collectPedigree(root){let nodes=[],connectors=[];
 function walk(n){if(!n)return;nodes.push(n);for(const parent of n.parents){connectors.push({from:n,to:parent,kind:parent.edge});walk(parent)}}
 walk(root);return {nodes,connectors}
}
const edgeClass=kind=>kind==='probable'?'uncertain':kind==='family'?'family-line':'confirmed';
const branchColor=n=>n.path?groupColors[parseInt(n.path.padEnd(2,'0').slice(0,2),2)]:'#f4f1e7';
function ancestorLayout(id,level,mode=treeMode,side=showSideBranches){
 const {width:w,height:h,columnGap:cg,rowGap:rg,pad}=treeMetrics;
 let root=pedigree(id,level);if(!root)return {mode,nodes:[],connectors:[],root:null,width:w+pad*2,height:h+pad*2};
 let {nodes,connectors}=collectPedigree(root),maxCol=Math.max(...nodes.map(n=>n.col));
 if(mode==='fan'){
  const outer=82+Math.max(1,maxCol)*104,cx=outer+24,cy=outer+26;
  for(const n of nodes){let count=2**n.col,slot=n.path?parseInt(n.path,2):0;n.a=-180+slot*180/count;n.b=-180+(slot+1)*180/count;n.inner=n.col?82+(n.col-1)*104:0;n.outer=n.col?82+n.col*104:78;n.x=cx;n.y=cy}
  return {mode,nodes,connectors,root,width:cx*2,height:cy+94,cx,cy,outer}
 }
 if(mode==='horizontal'){
  let row=0;
  function place(n){n.x=pad+n.col*(w+cg);n.parents.forEach(place);n.y=n.parents.length?n.parents.reduce((sum,p)=>sum+p.y,0)/n.parents.length:pad+(row++)*(h+rg)+h/2;n.left=n.x;n.top=n.y-h/2;n.cx=n.x+w/2;n.cy=n.y}
  place(root);
  return {mode,root,nodes,connectors,width:pad*2+maxCol*(w+cg)+w,height:pad*2+Math.max(1,row)*(h+rg)-rg}
 }
 // Vertical ancestors occupy disjoint subtrees. Side branches are grouped
 // next to a person rather than mistaken for their children or parents.
 const sideW=168,sideGap=12,sibH=48,verticalGap=52;
 const levelHeights=Array(maxCol+1).fill(h);
 for(const n of nodes){
  n.side=side?n.siblings:[];n.groupW=w+(n.side.length?sideW+sideGap:0);n.groupH=Math.max(h,n.side.length*(sibH+5)-5);levelHeights[n.col]=Math.max(levelHeights[n.col],n.groupH)
 }
 function measure(n){n.parents.forEach(measure);let parentsW=n.parents.reduce((sum,p)=>sum+p.span,0)+Math.max(0,n.parents.length-1)*rg;n.span=Math.max(n.groupW,parentsW);n.parentsW=parentsW}
 measure(root);
 let tops=[],total=pad;for(let i=maxCol;i>=0;i--){tops[i]=total;total+=levelHeights[i]+(i?verticalGap:0)}
 function place(n,x){
  n.left=x+(n.span-n.groupW)/2;n.top=tops[n.col]+(levelHeights[n.col]-h)/2;n.cx=n.left+w/2;n.cy=n.top+h/2;
  n.x=n.left;n.y=n.cy;
  n.sidePositions=n.side.map((s,i)=>({...s,x:n.left+w+sideGap,y:tops[n.col]+(levelHeights[n.col]-n.groupH)/2+i*(sibH+5)}));
  let next=x+(n.span-n.parentsW)/2;for(let a of n.parents){place(a,next);next+=a.span+rg}
 }
 place(root,pad);
 return {mode,root,nodes,connectors,width:root.span+2*pad,height:total+pad,sideW,sibH}
}
function nameLines(p){let parts=(p.shortName||p.name).replace(/\s*\([^)]*\)/g,'').trim().split(/\s+/);return [parts.slice(0,-1).join(' '),parts.at(-1)||''].filter(Boolean)}
function fanMarkup(layout){
 const {cx,cy}=layout,rad=a=>a*Math.PI/180,pt=(r,a)=>[cx+r*Math.cos(rad(a)),cy+r*Math.sin(rad(a))],xy=arr=>arr.map(x=>x.toFixed(2)).join(' ');
 let cells=layout.nodes.filter(n=>n.col).map(n=>{
  const [a,b]=[n.a,n.b],mid=(a+b)/2,smallGap=Math.min(.35,(b-a)*.06),lo=a+smallGap,hi=b-smallGap,ri=n.inner+1,ro=n.outer-1;
  let d='M '+xy(pt(ro,lo))+' A '+ro+' '+ro+' 0 0 1 '+xy(pt(ro,hi))+' L '+xy(pt(ri,hi))+' A '+ri+' '+ri+' 0 0 0 '+xy(pt(ri,lo))+' Z';
  let r=(ri+ro)/2,[tx,ty]=pt(r,mid),arc=r*rad(b-a),rot=mid<-90?mid+180:mid,lines=nameLines(n.p),fs=arc>40?12:10;
  let title=n.p.name+' · '+dates(n.p)+(n.siblings.length?' · Братья и сёстры: '+n.siblings.length:'');
  let label=arc>12?'<g transform="translate('+tx+' '+ty+') rotate('+rot+')" class="fan-label"><text text-anchor="middle" font-size="'+fs+'" y="'+(lines.length>1?-2:3)+'">'+esc(lines[0].slice(0,15))+'</text>'+(lines.length>1?'<text text-anchor="middle" font-size="'+fs+'" font-weight="650" y="12">'+esc(lines[1].slice(0,16))+'</text>':'')+(arc>38&&year(n.p.birth)?'<text text-anchor="middle" font-size="9" y="25">'+year(n.p.birth)+'</text>':'')+'</g>':'';
  return '<g class="fan-cell '+edgeClass(n.edge)+'" tabindex="0" role="button" aria-label="'+esc(title)+'" data-fan-person="'+esc(n.id)+'"><title>'+esc(title)+'</title><path d="'+d+'" fill="'+branchColor(n)+'"/>'+label+'</g>';
 }).join('');
 const p=layout.root.p;
 return '<svg class="fan-chart" viewBox="0 0 '+layout.width+' '+layout.height+'" width="'+layout.width+'" height="'+layout.height+'" aria-label="Веер поколений">'+cells+'<g class="fan-root" tabindex="0" role="button" data-fan-person="'+esc(p.id)+'" aria-label="'+esc(p.name)+'"><circle cx="'+cx+'" cy="'+cy+'" r="60"/><text x="'+cx+'" y="'+(cy-12)+'" text-anchor="middle" class="fan-initial">'+esc(initials(p))+'</text><text x="'+cx+'" y="'+(cy+13)+'" text-anchor="middle" class="fan-root-name">'+esc(p.shortName||p.name)+'</text><text x="'+cx+'" y="'+(cy+31)+'" text-anchor="middle" class="fan-root-date">'+esc(dates(p))+'</text></g></svg>';
}
function treeMarkup(layout){
 const {width:w,height:h,columnGap:cg}=treeMetrics;
 let content;
 if(layout.mode==='fan')content=fanMarkup(layout);
 else{
 let paths=layout.connectors.map(({from,to,kind})=>{
  let d;if(layout.mode==='vertical'){let a=from.top,b=to.top+h,mid=(a+b)/2;d='M '+from.cx+' '+a+' V '+mid+' H '+to.cx+' V '+b}
  else {let start=from.left+w,mid=start+cg/2;d='M '+start+' '+from.cy+' H '+mid+' V '+to.cy+' H '+to.left}
  return '<path class="tree-line '+edgeClass(kind)+'" d="'+d+'"/>';
 }).join('');
 let cards=layout.nodes.map(n=>{
  let count=n.siblings.length,foot=count?'<button class="sibling-badge" data-sibs="'+esc(n.id)+'" aria-label="Братья и сёстры: '+count+'">'+count+' бр./сест.</button>':'';
  let card='<div class="tree-node-wrap" style="left:'+n.left+'px;top:'+n.top+'px;--branch:'+branchColor(n)+'"><button class="tree-card '+(n.edge==='probable'?'probable-edge':n.edge==='family'?'family-edge':'')+'" data-person="'+esc(n.id)+'" title="'+esc(n.p.name)+'">'+ava(n.p)+'<span><span class="tree-name">'+esc(n.p.shortName||n.p.name)+'</span><span class="tree-date">'+esc(dates(n.p))+'</span></span></button>'+foot+'</div>';
  if(n.sidePositions?.length)card+=n.sidePositions.map(q=>'<button class="tree-sibling '+edgeClass(q.kind)+'" style="left:'+q.x+'px;top:'+q.y+'px" data-person="'+esc(q.p.id)+'" title="'+esc(q.reason)+'"><span>'+esc(q.p.shortName||q.p.name)+'</span><small>'+esc(q.p.sex==='f'?'Сестра':'Брат')+' · '+esc(dates(q.p))+'</small></button>').join('');
  return card;
 }).join('');
 content='<svg class="tree-connections" width="'+layout.width+'" height="'+layout.height+'" aria-hidden="true" focusable="false">'+paths+'</svg>'+cards;
 }
 return '<div class="tree-surface" style="width:'+(layout.width*treeZoom)+'px;height:'+(layout.height*treeZoom)+'px"><div class="tree-layout" style="width:'+layout.width+'px;height:'+layout.height+'px;transform:scale('+treeZoom+')">'+content+'</div></div>';
}
function centerTree(){
 const el=document.getElementById('tree-content'),l=currentTreeLayout;if(!el||!l||!l.root)return;
 if(l.mode==='horizontal'){el.scrollLeft=0;el.scrollTop=l.root.cy*treeZoom-el.clientHeight/2}
 else if(l.mode==='vertical'){el.scrollLeft=l.root.cx*treeZoom-el.clientWidth/2;el.scrollTop=l.height*treeZoom-el.clientHeight}
 else {el.scrollLeft=l.cx*treeZoom-el.clientWidth/2;el.scrollTop=l.cy*treeZoom-el.clientHeight*.65}
}
function sideBranchList(layout){
 let groups=layout.nodes.filter(n=>n.siblings.length),seen=new Set();groups=groups.filter(n=>!seen.has(n.id)&&seen.add(n.id));
 const section=document.getElementById('side-branches');if(!section)return;
 section.innerHTML='<div class="sectionhead"><h2>Братья и сёстры</h2><span class="small">'+groups.length+' семейных групп</span></div>'+(groups.length?'<div class="siblings-grid">'+groups.map(n=>'<article class="sibling-group"><button class="text-btn" data-person="'+esc(n.id)+'">'+esc(n.p.name)+'</button><div class="sibling-list">'+n.siblings.map(q=>'<button data-person="'+esc(q.p.id)+'" class="sibling-person">'+ava(q.p)+'<span><b>'+esc(q.p.shortName||q.p.name)+'</b><small>'+esc(q.p.sex==='f'?'Сестра':'Брат')+' · '+esc(dates(q.p))+' '+(q.kind==='probable'?' · гипотеза':'')+'</small></span></button>').join('')+'</div></article>').join('')+'</div>':'<p class="subtle">В выбранных поколениях братья и сёстры пока не установлены.</p>');
}
function setZoomUI(){for(const id of ['zoom-value','mobile-zoom-value']){let out=document.getElementById(id);if(out)out.textContent=Math.round(treeZoom*100)+'%'}}
function renderTree(reset=true,fit=treeFit){
 let el=document.getElementById('tree-content');if(!el)return;
 let prevX=el.scrollLeft,prevY=el.scrollTop,previousScale=Number(el.dataset.scale)||treeZoom;
 currentTreeLayout=ancestorLayout(rootId,depth);treeFit=fit;
 if(fit)treeZoom=Math.min(1.25,Math.max(.06,Math.min((el.clientWidth-10)/currentTreeLayout.width,(el.clientHeight-10)/currentTreeLayout.height)));
 el.innerHTML=treeMarkup(currentTreeLayout);el.dataset.scale=String(treeZoom);setZoomUI();
 el.classList.toggle('tree-fitted',fit);
 if(reset||fit)centerTree();
 else{el.scrollLeft=(prevX+el.clientWidth/2)*treeZoom/previousScale-el.clientWidth/2;el.scrollTop=(prevY+el.clientHeight/2)*treeZoom/previousScale-el.clientHeight/2}
 sideBranchList(currentTreeLayout);
}
function changeZoom(factor){treeFit=false;treeZoom=Math.max(.06,Math.min(2.5,treeZoom*factor));renderTree(false,false)}
function setupPan(el){
 let drag=null;
 el.onpointerdown=e=>{if(e.pointerType==='touch'||e.button!==0||e.target.closest('button,[data-fan-person]'))return;drag={x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};el.setPointerCapture(e.pointerId);el.classList.add('panning')};
 el.onpointermove=e=>{if(drag){el.scrollLeft=drag.left+drag.x-e.clientX;el.scrollTop=drag.top+drag.y-e.clientY}};
 el.onpointerup=el.onpointercancel=()=>{drag=null;el.classList.remove('panning')};
}
function openSiblings(id){
 showPerson(id);
 requestAnimationFrame(()=>document.getElementById('person-siblings')?.scrollIntoView({block:'start',behavior:'smooth'}))
}
let selectedPlace='',selectedMapBranch='';
function renderPlaces(){
 const points=(D.places||[]).filter(p=>!selectedMapBranch||p.branches?.includes(selectedMapBranch));
 const placeBy=Object.fromEntries((D.places||[]).map(p=>[p.id,p]));
 const routes=(D.routes||[]).filter(r=>!selectedMapBranch||r.branch===selectedMapBranch);
 const relevant=[...points,...routes.flatMap(r=>r.placeIds.map(id=>placeBy[id]).filter(Boolean))];
 let minLon=Math.min(...relevant.map(p=>p.lng),21)-2,maxLon=Math.max(...relevant.map(p=>p.lng),22)+2,minLat=Math.min(...relevant.map(p=>p.lat),47)-2,maxLat=Math.max(...relevant.map(p=>p.lat),59)+2;
 if(selectedMapBranch&&relevant.length){minLon=Math.min(...relevant.map(p=>p.lng))-1;maxLon=Math.max(...relevant.map(p=>p.lng))+1;minLat=Math.min(...relevant.map(p=>p.lat))-.7;maxLat=Math.max(...relevant.map(p=>p.lat))+.7}
 const W=1000,H=500,project=(p)=>[55+(p.lng-minLon)/(maxLon-minLon)*890,40+(maxLat-p.lat)/(maxLat-minLat)*420];
 const grid=Array.from({length:7},(_,i)=>'<path d="M '+(55+i*148.3)+' 30 V 470 M 40 '+(40+i*70)+' H 960"/>').join('');
 const routeMarkup=routes.map((r,i)=>'<polyline points="'+r.placeIds.map(id=>placeBy[id]).filter(Boolean).map(p=>project(p).map(n=>n.toFixed(1)).join(',')).join(' ')+'" fill="none" stroke="'+['#a57552','#38836c','#688ca8','#bd6e76','#9b8959','#8279a2'][i%6]+'" stroke-width="2.7" stroke-dasharray="'+(r.id==='route-mik'?'8 5':'none')+'" opacity=".65"/>').join('');
 const pointMarkup=points.map(p=>{let [x,y]=project(p),active=selectedPlace===p.id;return '<g class="map-point '+(active?'active':'')+'" role="button" tabindex="0" data-map-place="'+esc(p.id)+'" aria-label="'+esc(p.name)+'"><title>'+esc(p.name)+'</title><circle cx="'+x+'" cy="'+y+'" r="'+(active?9:5.5)+'"/>'+(active?'<text x="'+(x+12)+'" y="'+(y-12)+'">'+esc(p.name)+'</text>':'')+'</g>'}).join('');
 const p=placeBy[selectedPlace];
 document.getElementById('places-result').innerHTML='<div class="places-layout"><div class="map-canvas"><svg viewBox="0 0 '+W+' '+H+'" aria-label="Схема мест и путей переселения"><rect width="'+W+'" height="'+H+'" fill="#f3f5ef"/><g stroke="#d7ded6" stroke-width="1">'+grid+'</g>'+routeMarkup+pointMarkup+'</svg><p class="small">Географическая схема · выберите точку или ветку</p></div><aside class="map-detail">'+(p?'<div class="eyebrow">'+esc(p.region||'Места рода')+'</div><h2>'+esc(p.name)+'</h2><p>'+esc(p.historical||'')+'</p><p>'+esc(p.note||'')+'</p><h3>Документы</h3>'+documents.filter(d=>d.placeIds?.includes(p.id)).map(d=>'<button class="relative" data-doc="'+esc(d.id)+'">'+esc(d.title)+'</button>').join(''):'<h2>Места семьи</h2><p>Выберите населённый пункт, чтобы увидеть его роль в истории семьи.</p>')+'<div class="map-place-list">'+points.map(q=>'<button class="place-option '+(selectedPlace===q.id?'selected':'')+'" data-place="'+esc(q.id)+'">'+esc(q.name)+'</button>').join('')+'</div></aside></div><section class="panel map-routes"><h2>Пути переселения</h2>'+routes.map(r=>'<details><summary>'+esc(r.name)+'</summary><p>'+esc(r.note)+'</p></details>').join('')+'</section>';
}
function render(){
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===view));location.hash=view;
 if(view==='home'){
 let recent=documents.filter(d=>d.new).slice(0,9), direct=people.filter(p=>p.role==='direct').length, confirmed=people.filter(p=>p.status==='documented').length;
 app.innerHTML='<section class="hero"><div><div class="eyebrow">История семьи · XVIII–XXI века</div><h1>Наши корни.<br>Наши истории.</h1><p>Единый архив Бряковых, Микитюков и родственных ветвей. От семейных воспоминаний до метрических книг, ревизий и переселенческих списков. Каждая связь сопровождается источником или отмечена как гипотеза.</p><div class="actions"><button class="btn" data-view="tree">Открыть древо</button><button class="btn secondary" data-view="docs">Архив документов</button></div></div><div class="hero-art" aria-hidden="true"><svg viewBox="0 0 350 280"><g stroke="#c5a77c" fill="none" stroke-width="1.5"><path d="M175 240V197M175 197H91V153M175 197H259V153M91 153H44V94M91 153H137V94M259 153H213V94M259 153H307V94M44 94V42M137 94V42M213 94V42M307 94V42"/><path d="M175 197L175 240"/></g><g fill="#e5ca9f" stroke="#23483d" stroke-width="4">'+[[175,240],[91,153],[259,153],[44,94],[137,94],[213,94],[307,94],[44,42],[137,42],[213,42],[307,42]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="'+(y===240?17:10)+'"/>').join('')+'</g><g fill="#bdd0be" opacity=".8" font-size="12" font-family="Georgia"><text x="175" y="270" text-anchor="middle">ПОКОЛЕНИЯ</text><text x="175" y="18" text-anchor="middle">1941 · 1865 · 1837 · XVIII век</text></g></svg></div></section><section class="stats"><div class="stat"><b>'+people.length+'</b><span>Людей в архиве</span></div><div class="stat"><b>'+direct+'</b><span>Прямая линия, включая гипотезы</span></div><div class="stat"><b>'+documents.length+'</b><span>Записей и источников</span></div><div class="stat"><b>'+confirmed+'</b><span>Карточек со статусом «Документ»</span></div></section><div class="split"><section class="panel"><div class="sectionhead"><h2>Последние находки</h2><button class="text-btn" data-view="docs">Все документы</button></div>'+recent.map(d=>'<button class="recent" data-doc="'+esc(d.id)+'"><span class="small">'+esc(d.yearLabel)+' · '+esc(D.branches[d.branches[0]])+'</span><strong>'+esc(d.title)+'</strong><span class="small">'+esc(d.citation)+'</span></button>').join('')+'</section><section class="panel"><h2>Что важно проверить</h2><div class="notice">Доказанная родословная отличается от предположительной. Не соединяем однофамильцев до подтверждающего документа.</div>'+D.research.filter(x=>['mik','dvi','mya','dut','bry'].includes(x.branch)).slice(0,6).map(x=>'<button class="recent" data-research="'+esc(x.branch)+'"><strong>'+esc(x.title)+'</strong><span class="small">'+esc(x.next)+'</span></button>').join('')+'</section></div><section class="branch-grid"><div class="sectionhead"><h2>Ветви рода</h2><span class="small">'+Object.keys(D.branches).length+' направлений</span></div><div class="grid">'+Object.entries(D.branches).map(([id,n])=>'<button class="branch" data-branch="'+esc(id)+'"><div><b>'+esc(n)+'</b><div class="small">Люди и предки</div></div><span class="count">'+people.filter(p=>p.branch===id).length+'</span></button>').join('')+'</div></section>';
 }else if(view==='tree'){
 app.innerHTML='<section class="tree-heading"><div><div class="eyebrow">История поколений</div><h1>Семейное древо</h1><p>Предки, родные братья и сёстры, источники. Нажмите на имя, чтобы открыть карточку.</p></div><button class="btn secondary" data-view="people">Все люди</button></section><div class="mobile-tree-actions"><button id="mobile-zoom-out" aria-label="Уменьшить масштаб">−</button><span id="mobile-zoom-value">75%</span><button id="mobile-zoom-in" aria-label="Увеличить масштаб">+</button><button id="mobile-fit">Весь вид</button><button id="mobile-settings" aria-expanded="'+(mobileSettings?'true':'false')+'">Настройки</button></div><div class="tree-toolbar '+(mobileSettings?'expanded':'')+'"><div class="tree-tool root-tool"><label for="tree-root">Начать от</label><select id="tree-root">'+people.map(p=>'<option value="'+esc(p.id)+'" '+(rootId===p.id?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></div><div class="tree-tool"><label for="depth">Глубина</label><select id="depth">'+[1,2,3,4,5,6,7,8,9,10,11,12].map(n=>'<option '+(depth===n?'selected':'')+' value="'+n+'">'+n+' пок.</option>').join('')+'</select></div><div class="tree-tool mode-tool"><label for="tree-mode">Вид дерева</label><select id="tree-mode">'+[['vertical','Вертикальный'],['fan','Веер'],['horizontal','Горизонтальный']].map(([id,t])=>'<option value="'+id+'" '+(treeMode===id?'selected':'')+'>'+t+'</option>').join('')+'</select></div><div class="tree-tool zoom-tool"><label>Масштаб</label><div class="zoom-buttons"><button id="zoom-out" aria-label="Уменьшить">−</button><span id="zoom-value">100%</span><button id="zoom-in" aria-label="Увеличить">+</button></div></div><div class="tree-controls"><button id="fit-tree" class="btn secondary">Весь вид</button><button id="center-tree" class="btn secondary">К человеку</button><button id="reset-tree" class="btn secondary">К корню</button></div></div><div class="tree-options"><label class="sibling-toggle"><input type="checkbox" id="show-side" '+(showSideBranches?'checked':'')+' '+(treeMode==='vertical'?'':'disabled')+'> Боковые ветви в дереве</label><div class="tree-legend"><span><i class="legend-line confirmed"></i> Документ</span><span><i class="legend-line family-line"></i> Семейные сведения</span><span><i class="legend-line uncertain"></i> Гипотеза</span></div></div><div id="tree-content" class="view-tree" tabindex="0" aria-label="Прокручиваемое семейное дерево"></div><p class="tree-hint">Перетаскивайте дерево мышью или прокручивайте касанием. Нажмите на счётчик братьев и сестёр для просмотра родни.</p><section id="side-branches" class="side-branches panel"></section>';
 document.getElementById('tree-root').onchange=e=>{rootId=e.target.value;renderTree()};
 document.getElementById('depth').onchange=e=>{depth=Number(e.target.value);renderTree()};
 document.getElementById('tree-mode').onchange=e=>{treeMode=e.target.value;treeFit=treeMode==='fan';treeZoom=window.matchMedia('(max-width: 720px)').matches?.75:1;render()};
 document.getElementById('show-side').onchange=e=>{showSideBranches=e.target.checked;renderTree()};
 document.getElementById('zoom-out').onclick=()=>changeZoom(.8);document.getElementById('zoom-in').onclick=()=>changeZoom(1.25);
 document.getElementById('fit-tree').onclick=()=>renderTree(true,true);document.getElementById('center-tree').onclick=centerTree;
 document.getElementById('reset-tree').onclick=()=>{rootId='mark';depth=window.matchMedia('(max-width: 720px)').matches?2:3;treeFit=treeMode==='fan';treeZoom=window.matchMedia('(max-width: 720px)').matches?.75:1;render()};
 document.getElementById('mobile-zoom-out').onclick=()=>changeZoom(.8);document.getElementById('mobile-zoom-in').onclick=()=>changeZoom(1.25);document.getElementById('mobile-fit').onclick=()=>renderTree(true,true);document.getElementById('mobile-settings').onclick=e=>{mobileSettings=!mobileSettings;document.querySelector('.tree-toolbar').classList.toggle('expanded',mobileSettings);e.target.setAttribute('aria-expanded',String(mobileSettings))};setupPan(document.getElementById('tree-content'));renderTree();
 }else if(view==='people'){app.innerHTML=pageHead('Алфавит и ветви','Люди','Полные имена, годы жизни, места, родственники и доказательства. Исходные карточки сохранены; новые добавлены с архивными ссылками.')+filters('Фамилия, имя, место или год');bindFilters()
 }else if(view==='docs'){app.innerHTML=pageHead('Архивные свидетельства','Документы','Метрики, ревизии, свидетельства и исследовательские расшифровки. Новые находки показаны первыми; открывайте первоисточник по ссылке.')+filters('Шифр, DGS, фамилия или год');bindFilters()
 }else if(view==='timeline'){app.innerHTML=pageHead('История во времени','Хронология','Датированные документы от ранних поколений до семейных свидетельств. События упорядочены по году источника.')+filters('Событие, фамилия или год');bindFilters()
 }else if(view==='places'){app.innerHTML=pageHead('География семьи','Места и маршруты',D.mapNote||'Места рождения, жизни и переселения.')+'<div class="map-filter"><label for="map-branch">Ветка</label><select id="map-branch"><option value="">Все ветви</option>'+Object.entries(D.branches).map(([id,n])=>'<option value="'+esc(id)+'" '+(selectedMapBranch===id?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></div><div id="places-result"></div>';document.getElementById('map-branch').onchange=e=>{selectedMapBranch=e.target.value;selectedPlace='';renderPlaces()};renderPlaces();
 }else if(view==='research'){app.innerHTML=pageHead('Дневник поиска','Исследование','Полностью проверенные источники, отсутствующие годы, спорные гипотезы и следующие шаги по каждой ветке.')+filters('Приход, архив или задача',false);bindFilters()}
}
function showPerson(id,push=true){let p=by[id];if(!p)return;dialog.classList.add('person-sheet');if(push)dialogHistory.push({type:'person',id});let relatives=[];for(let [f,l,k] of [[p.fatherId,'Отец',p.fatherLink],[p.motherId,'Мать',p.motherLink]])if(by[f])relatives.push([f,l+(k==='probable'?' · гипотеза':'')]);for(let s of p.spouseIds||[])if(by[s])relatives.push([s,'Супруг / супруга']);for(let c of people.filter(c=>c.fatherId===id||c.motherId===id))relatives.push([c.id,'Ребёнок'+((c.fatherId===id?c.fatherLink:c.motherLink)==='probable'?' · гипотеза':'')]);let siblings=relativesSiblings(p);let unique=new Set();let sources=(p.sources||[]).filter(s=>{let key=s.documentId||s.label;if(unique.has(key))return false;unique.add(key);return true});
 dc.innerHTML=(dialogHistory.length>1?'<button class="text-btn" data-back>К предыдущей карточке</button>':'')+'<div class="eyebrow">'+esc(branch(p))+'</div><h2 class="dialog-title">'+esc(p.name)+'</h2><div class="dialog-sub">'+esc(dates(p))+' · '+esc(p.birthPlace||p.lifePlaces?.join(' · ')||'Место уточняется')+'</div><div class="evidence">'+chip(p.status)+'<span class="tag other">'+esc(p.role==='direct'?'Прямая линия':p.role==='candidate'?'Кандидат':'Родственник / связанное лицо')+'</span></div><p>'+esc(p.note||'Биография уточняется.')+'</p>'+(p.altNames?.length?'<div class="subtle">Варианты имени: '+esc(p.altNames.join(', '))+'</div>':'')+'<div class="actions"><button class="btn" data-treeperson="'+esc(id)+'">Древо от этого человека</button><button class="btn secondary" data-persondocs="'+esc(id)+'">Связанные документы</button></div><section class="dialog-section"><h3>Родственные связи</h3>'+(relatives.length?relatives.map(([id,l])=>'<button class="relative" data-person="'+esc(id)+'"><span class="rel-label">'+esc(l)+'</span>'+esc(by[id].name)+'</button>').join(''):'<p class="subtle">Связи пока не установлены.</p>')+'</section><section id="person-siblings" class="dialog-section"><h3>Братья и сёстры · '+siblings.length+'</h3>'+(siblings.length?siblings.map(q=>'<button class="relative" data-person="'+esc(q.p.id)+'"><span class="rel-label">'+esc((q.p.sex==='f'?'Сестра':'Брат')+' · '+q.reason+(q.kind==='probable'?' · гипотеза':''))+'</span>'+esc(q.p.name)+' · '+esc(dates(q.p))+'</button>').join(''):'<p class="subtle">Пока не установлены.</p>')+'</section><section class="dialog-section"><h3>Источники</h3>'+(sources.length?sources.map(s=>s.documentId&&docBy[s.documentId]?'<button class="source" data-doc="'+esc(s.documentId)+'">'+esc(s.label)+'</button>':s.url?link(s.url,s.label):'<div class="source">'+esc(s.label)+'</div>').join(''):'<p class="subtle">Источник уточняется.</p>')+'</section>';
 if(!dialog.open)dialog.showModal();document.querySelector('.dialog-shell').scrollTop=0
}
function showDoc(id,push=true){let d=docBy[id];if(!d)return;dialog.classList.remove('person-sheet');if(push)dialogHistory.push({type:'doc',id});
 dc.innerHTML=(dialogHistory.length>1?'<button class="text-btn" data-back>К предыдущей карточке</button>':'')+'<div class="eyebrow">'+esc(d.branches?.map(x=>D.branches[x]).join(' · '))+'</div><h2 class="dialog-title">'+esc(d.title)+'</h2><div class="dialog-sub">'+esc(d.yearLabel)+' · '+esc(d.archive)+'</div><div class="evidence">'+chip(d.status)+(d.new?'<span class="tag other">Новая находка</span>':'<span class="tag other">Исходная сводка</span>')+'</div><section class="dialog-section"><h3>Архивный шифр</h3><div class="source">'+esc(d.citation)+'</div>'+(d.links||[]).map(x=>link(x.url,x.label)).join('')+'</section><section class="dialog-section"><h3>Содержание записи</h3><div class="transcript">'+esc(d.transcription||d.summary)+'</div></section><section class="dialog-section"><h3>Связанные люди</h3>'+(d.personIds||[]).filter(id=>by[id]).map(id=>'<button class="relative" data-person="'+esc(id)+'">'+esc(by[id].name)+'</button>').join('')+'</section>';if(!dialog.open)dialog.showModal();document.querySelector('.dialog-shell').scrollTop=0
}
document.addEventListener('click',e=>{let place=e.target.closest('[data-map-place]');if(place){selectedPlace=place.dataset.mapPlace;renderPlaces();return}let fan=e.target.closest('[data-fan-person]');if(fan){showPerson(fan.dataset.fanPerson);return}let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.place){selectedPlace=d.place;renderPlaces();return}if(d.sibs){openSiblings(d.sibs);return}
if(d.view){go(d.view);return}if(d.branch){go('people',d.branch);return}if(d.research){go('research',d.research);return}if(d.person){showPerson(d.person);return}if(d.doc){showDoc(d.doc);return}if(d.treeperson){rootId=d.treeperson;dialog.close();go('tree');return}if(d.persondocs){let id=d.persondocs;dc.innerHTML='<button class="text-btn" data-back>К карточке человека</button><h2 class="dialog-title">Документы · '+esc(by[id].name)+'</h2>'+documents.filter(d=>d.personIds?.includes(id)).map(docCard).join('');dialogHistory.push({type:'list',id});return}if('back'in d){dialogHistory.pop();let x=dialogHistory.at(-1);if(x?.type==='person')showPerson(x.id,false);else if(x?.type==='doc')showDoc(x.id,false);else dialog.close();return}
});
document.addEventListener('keydown',e=>{let mp=e.target.closest('[data-map-place]');if(mp&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectedPlace=mp.dataset.mapPlace;renderPlaces();return}let f=e.target.closest('[data-fan-person]');if(f&&(e.key==='Enter'||e.key===' ')){e.preventDefault();showPerson(f.dataset.fanPerson)}});
document.getElementById('close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialogHistory=[]);dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
document.getElementById('export').onclick=()=>{let b=new Blob([JSON.stringify(D,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='семейный-архив.json';a.click();URL.revokeObjectURL(a.href);toast('Данные архива скачаны')};
fetch('data.json').then(r=>{if(!r.ok)throw Error('Не удалось загрузить данные');return r.json()}).then(data=>{D=data;people=D.people;documents=D.docs;by=Object.fromEntries(people.map(p=>[p.id,p]));docBy=Object.fromEntries(documents.map(d=>[d.id,d]));document.getElementById('updated').textContent='Обновлено: '+D.updated;let h=location.hash.slice(1);if(['home','tree','people','docs','timeline','places','research'].includes(h))view=h;render()}).catch(e=>{app.innerHTML='<div class="notice">Не удалось загрузить архив. Обновите страницу.</div>';console.error(e)});
