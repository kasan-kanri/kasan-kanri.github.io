'use strict';
const $=id=>document.getElementById(id), e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), norm=s=>s.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/\s/g,'');
const sym=['口渇','便秘','排尿困難・尿閉','ふらつき・転倒','眠気・認知機能変化','せん妄・意識変容','緑内障の既往','腎・肝機能低下'];
let selected=[], serial=0;
const score=(r,k)=>k==='j'&&r.excluded?null:r[k]??null;
const badge=n=>n===null?' <span class="badge" title="原著未掲載または対象外">—</span>':'<span class="badge s'+n+'">'+n+'</span>';
let limit=15;
const already=name=>selected.some(x=>norm(x.name)===norm(name));
const hitMatch=(target,terms)=>terms.every(t=>norm(target).includes(t));
function results(){
 const raw=$('query').value.trim(), q=norm(raw), terms=raw.split(/\s+/).filter(Boolean).map(norm);
 const route=$('routeFilter').value;
 const hits=DRUGS.filter(r=>!q||hitMatch(r.name+' '+r.alias,terms)).sort((a,b)=>q?(norm(a.name)===q||a.alias.split(' ').some(v=>norm(v)===q)?-1:0)-(norm(b.name)===q||b.alias.split(' ').some(v=>norm(v)===q)?-1:0):0);
 const ph=q?PRODUCTS.map((p,i)=>({...p,idx:i})).filter(p=>(!route||p.r===route)&&hitMatch(p.n+' '+p.i+' '+p.m,terms)).sort((a,b)=>rank(a,q)-rank(b,q)||a.n.localeCompare(b.n,'ja')):[];
 const generic=r=>'<div class="result"><div><strong>'+e(r.name)+'</strong><small>'+e(r.alias?'参考商品名：'+r.alias:r.group)+(r.otc?' ・ OTC'+(r.otc==='○'?'のみ':'もあり'):'')+'</small></div><div style="white-space:nowrap">J '+badge(r.j??null)+' Y '+badge(r.y??null)+' <button data-add="'+DRUGS.indexOf(r)+'" '+(already(r.name)?'disabled':'')+'>'+ (already(r.name)?'済':'追加')+'</button></div></div>';
 const product=p=>{
   const ns=p.d.map(i=>DRUGS[i]), combo=ns.length+p.u.length>1, all=ns.map(r=>r.name).concat(p.u);
   const done=all.every(already);
   const chips=ns.map(r=>'<span class="component-chip">'+e(r.name)+'　J '+badge(p.x?null:r.j??null)+' Y '+badge(r.y??null)+'</span>').join('')+p.u.map(u=>'<span class="component-chip">'+e(u)+'　未確認</span>').join('');
   return '<div class="product-result"><strong>'+e(p.n)+'</strong><small>'+e(p.r)+(p.m?' ・ '+e(p.m):'')+'　｜　'+e(p.i)+'</small><div>'+chips+'</div><div class="product-foot"><small class="product-warning">'+(p.x?'JARS対象外剤形（初期設定）　':'')+(combo?'配合剤：全成分を確認。原著未掲載の成分も未確認として記録します。':'成分・規格を確認してください。')+'</small><button data-product="'+p.idx+'" '+(done?'disabled':'')+'>'+(done?'追加済み':combo?'全成分を追加':'追加')+'</button></div></div>';
 };
 $('searchCount').textContent=q?(ph.length+'製品候補 / '+hits.length+'成分候補'):'';
 if(!q){$('results').innerHTML='<div class="result-heading">成分候補</div>'+hits.slice(0,7).map(generic).join('')+'<div class="mini muted" style="padding:8px 12px">商品名または成分名を入力</div>';return}
 let html='';
 if(ph.length)html+='<div class="result-heading">薬価収載品目（'+ph.length+'件）</div>'+ph.slice(0,limit).map(product).join('')+(ph.length>limit?'<button class="showmore" data-more>さらに'+Math.min(15,ph.length-limit)+'件表示</button>':'');
 if(hits.length)html+='<div class="result-heading">成分・参考商品名（'+hits.length+'件）</div>'+hits.slice(0,30).map(generic).join('');
 $('results').innerHTML=html||'<div class="empty">該当なし。一般名で検索するか未確認薬として追加してください。</div>';
}
function rank(p,q){const n=norm(p.n);return n===q?0:n.startsWith(q)?1:n.includes(q)?2:norm(p.i).startsWith(q)?3:4}
function add(r,opts={}){if(already(r.name))return;selected.push({...r,...opts,id:++serial,keep:true,excluded:opts.excluded??false});if(!opts.batch){$('query').value='';limit=15;render()}}
function addProduct(p){
 const meta={product:p.n,productRoute:p.r,excluded:p.x,batch:true};
 p.d.forEach(i=>add(DRUGS[i],meta));
 p.u.forEach(name=>add({name,group:'配合剤・原著未確認'},meta));
 $('query').value='';limit=15;render();
}
function totals(rows,k){let known=rows.map(r=>score(r,k)).filter(x=>x!==null);return {sum:known.reduce((a,b)=>a+b,0),unknown:rows.length-known.length,known:known.length,parts:[3,2,1].map(s=>known.filter(x=>x===s).length)}}
function card(k,name,t){let colors=['#ba4a51','#d2a14d','#779eae'];let n=t.known?String(t.sum):'—';return '<div class="scorecard '+(k==='y'?'y':'')+'"><div class="label">'+name+'</div><span class="num">'+n+(t.known?'<span>点</span>':'')+'</span><div class="status">評価 '+t.known+' / '+selected.length+'成分</div><div class="bars">'+t.parts.map((x,i)=>'<i style="width:'+(t.known?100*x/t.known:0)+'%;background:'+colors[i]+'"></i>').join('')+'</div><div class="status">未確認・対象外 '+t.unknown+'成分</div></div>'}
function render(){
 $('count').textContent=selected.length+'成分';
 $('list').innerHTML=selected.length?'<div class="tablewrap"><table><thead><tr><th>成分</th><th>JARS</th><th>Yamada</th><th>見直し後<br>継続</th><th>削除</th></tr></thead><tbody>'+[...selected].sort((a,b)=>Math.max(b.j||0,b.y||0)-Math.max(a.j||0,a.y||0)).map(r=>'<tr><td><strong>'+e(r.name)+'</strong><small>'+e(r.product?r.product+'（'+r.productRoute+'）':r.alias||r.group||'未確認')+'</small><label class="mini" style="font-size:11px;display:flex;gap:3px;align-items:center"><input style="width:15px;height:15px" type="checkbox" data-exclude="'+r.id+'" '+(r.excluded?'checked':'')+'>JARS対象外剤形</label></td><td>'+badge(score(r,'j'))+'</td><td>'+badge(score(r,'y'))+'</td><td><input type="checkbox" aria-label="'+e(r.name)+'を見直し後も継続" data-keep="'+r.id+'" '+(r.keep?'checked':'')+'></td><td><button data-remove="'+r.id+'" aria-label="'+e(r.name)+'を削除">×</button></td></tr>').join('')+'</tbody></table></div>':'<div class="empty">まだ薬剤がありません。上の検索欄から追加してください。</div>';
 let j=totals(selected,'j'),y=totals(selected,'y'),kj=totals(selected.filter(x=>x.keep),'j'),ky=totals(selected.filter(x=>x.keep),'y');
 $('scores').innerHTML=card('j','JARS 日本版',j)+card('y','Yamada-ABS',y);
 let warnings=[];if(!selected.length)warnings.push('薬剤を追加すると参考合計を表示します。');else{if(j.unknown||y.unknown)warnings.push('未確認・対象外の成分があります。合計は確認済み分のみで、未確認は0点に置換していません。');if(selected.some(r=>score(r,'j')===3||score(r,'y')===3))warnings.push('3点の成分があります。適応、症状、投与経路、処方見直しの必要性を確認してください。');if(!warnings.length)warnings.push('総点数にかかわらず、患者背景・症状・用量を確認してください。');if(selected.some(r=>r.j!=null&&r.y!=null&&r.j!==r.y&&!r.excluded))warnings.push('尺度によって点数が異なる成分があります。指標を合算せず別々に解釈してください。')}
 $('warning').textContent=warnings.join(' ');
 const cmp=(a,b,label)=>'<div><span class="muted">'+label+'</span><strong>'+(a.known?a.sum:'—')+' → '+(b.known?b.sum:(b.unknown?'—':selected.length?'0':'—'))+'</strong><span class="delta">'+(a.known&&(b.known||!b.unknown)?'確認済み分 '+(b.sum-a.sum)+'点':'算出対象なし')+'</span><div class="mini muted">未確認・対象外 '+b.unknown+'成分</div></div>';
 $('compare').innerHTML=cmp(j,kj,'JARS')+cmp(y,ky,'Yamada-ABS');
 const checked=[...$('checks').querySelectorAll('input:checked')].map(x=>x.value);
 $('report').value='【抗コリン薬負荷評価（参考）】\nJARS：'+(j.known?j.sum+'点':'算出対象なし')+'（未確認・対象外 '+j.unknown+'成分）\nYamada-ABS：'+(y.known?y.sum+'点':'算出対象なし')+'（未確認 '+y.unknown+'成分）\n'+selected.map(r=>r.name+(r.product?' ['+r.product+'・'+r.productRoute+']':'')+'：JARS '+(score(r,'j')??'未確認/対象外')+' / Yamada '+(score(r,'y')??'未確認')+(r.keep?'':'（見直し仮除外）')).join('\n')+'\n確認項目：'+(checked.join('、')||'未選択')+'\n見直し後（確認済み分）：JARS '+(kj.known?kj.sum+'点':kj.unknown?'算出対象なし':selected.length?'0点':'算出対象なし')+' / Yamada '+(ky.known?ky.sum+'点':ky.unknown?'算出対象なし':selected.length?'0点':'算出対象なし')+'（未確認・対象外 '+kj.unknown+' / '+ky.unknown+'成分）\n※未確認は0点とみなさない。処方の変更を指示するものではない。出典：JARS 2024 / Yamada-ABS 2023。';
 results();
}
$('checks').innerHTML=sym.map(s=>'<label><input type="checkbox" value="'+e(s)+'">'+e(s)+'</label>').join('');
$('checks').addEventListener('change',render);$('query').addEventListener('input',()=>{limit=15;results()});$('routeFilter').addEventListener('change',()=>{limit=15;results()});
$('results').addEventListener('click',ev=>{const b=ev.target.closest('[data-add]'),p=ev.target.closest('[data-product]'),m=ev.target.closest('[data-more]');if(b)add(DRUGS[+b.dataset.add]);else if(p)addProduct(PRODUCTS[+p.dataset.product]);else if(m){const scroll=$('results').scrollTop;limit+=15;results();$('results').scrollTop=scroll}});
$('list').addEventListener('click',ev=>{const b=ev.target.closest('[data-remove]');if(b){selected=selected.filter(r=>r.id!==+b.dataset.remove);render()}});
$('list').addEventListener('change',ev=>{const t=ev.target;if(t.dataset.keep){selected.find(r=>r.id===+t.dataset.keep).keep=t.checked;render()}else if(t.dataset.exclude){selected.find(r=>r.id===+t.dataset.exclude).excluded=t.checked;render()}});
$('addUnknown').onclick=()=>{let n=$('unknown').value.trim();if(!n)return;let existing=DRUGS.find(r=>norm(r.name)===norm(n));if(existing)add(existing);else add({name:n,group:'未確認薬'});$('unknown').value=''};
$('demo').onclick=()=>{if(selected.length&&!confirm('現在のリストをサンプル処方に置き換えますか？'))return;selected=[];['ソリフェナシン','クエチアピン','ボノプラザン','フェキソフェナジン'].forEach(n=>add(DRUGS.find(r=>r.name===n)));};
$('reset').onclick=()=>{if(selected.length&&!confirm('現在の入力をすべて消去しますか？'))return;selected=[];$('query').value='';$('routeFilter').value='';limit=15;$('unknown').value='';$('checks').querySelectorAll('input').forEach(x=>x.checked=false);$('toast').textContent='';render()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('report').value);$('toast').textContent='評価メモをコピーしました。'}catch{$('report').select();$('toast').textContent=document.execCommand('copy')?'コピーしました。':'選択された文章をコピーしてください。'}};
$('print').onclick=()=>window.print();render();
