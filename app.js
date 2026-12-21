'use strict';
const JOBS=Array.isArray(window.CAREER_JOBS)?window.CAREER_JOBS:[];
const BY_ID=new Map(JOBS.map(j=>[j.id,j]));
const QUESTIONS=[
 ['人と話したり、相手の話を聞いたりすることが好きだ。','人と関わる',['接客','人と関わる','営業','相談']],
 ['困っている人を支えたり、誰かの成長を手助けしたりすることに魅力を感じる。','人を支える',['人を支える','相談','福祉','支援']],
 ['人に何かを教えたり、分かりやすく説明したりすることが好きだ。','教える・育てる',['教える','教育','保育','指導']],
 ['数字やデータを見て、規則性や理由を考えることが好きだ。','データを分析する',['データ・分析','調査','研究','IT・デジタル']],
 ['答えがすぐ出ないことでも、調べたり試したりして原因や仕組みを明らかにしたい。','調べる・研究する',['研究','調査','科学','データ・分析']],
 ['絵・文章・映像・音楽などを使って、自分なりに表現することが好きだ。','表現する・デザインする',['デザイン','表現','映像','音楽','企画・アイデア']],
 ['機械やPC、道具などが、どのような仕組みで動いているのか気になる。','機械・ITを扱う',['IT・デジタル','機械・設備','ものづくり']],
 ['手を動かして、ものを作ったり組み立てたりすることが好きだ。','ものをつくる',['ものづくり','製造','デザイン','建築・まちづくり']],
 ['生き物、健康、食、自然、環境などに関心がある。','生命・自然に関わる',['生き物','医療','環境','自然','食']],
 ['ニュースや社会問題を見て、「どうすれば社会がよくなるか」を考えることがある。','社会をよりよくする',['法律・公共','社会','国際','まちづくり']],
 ['新しい企画やサービスを考えたり、人を巻き込んで実行したりすることが好きだ。','企画する・挑戦する',['企画・アイデア','ビジネス・経営','販売・提案']],
 ['手順を整理し、正確さを意識しながらコツコツ進めることは苦にならない。','整える・着実に進める',['事務・正確さ','資格・専門職','品質・管理']]
];
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normal=x=>String(x||'').normalize('NFKC').toLocaleLowerCase('ja').replace(/\s+/g,'');
function readSaved(){try{const r=JSON.parse(localStorage.getItem('careerCompareSavedV1')||'[]');return Array.isArray(r)?[...new Set(r.filter(id=>BY_ID.has(id)))]:[]}catch{return []}}
const state={page:'entry',selected:null,view:'card',pageNumber:1,category:'',query:'',field:'',faculty:'',tags:[],favoriteOnly:false,favorites:readSaved(),tab:'work',compare:[],diagnosis:[]};
let PAGE_SIZE=24;
let columns=3;
function updatePageSize(preserve=false){
 if(state.page!=='explore')return;
 const width=$('jobList').clientWidth||$('jobScroll').clientWidth||window.innerWidth-44;
 const gap=10;
 const min=window.innerWidth<=600?135:195;
 const nextCols=Math.max(1,Math.min(9,Math.floor((width+gap)/(min+gap))));
 const cardWidth=(width-gap*(nextCols-1))/nextCols;
 const available=Math.max(0,window.innerHeight-($('jobScroll').getBoundingClientRect().top+(window.scrollY||0))-64);
 const estimate=cardWidth*(window.innerWidth<=600?.75:.625)+148;
 const rows=Math.max(2,Math.min(5,Math.floor((available+gap)/(estimate+gap))));
 const nextSize=state.view==='card'?nextCols*rows:Math.max(12,Math.min(40,Math.floor(available/48)));
 if(preserve&&nextSize!==PAGE_SIZE)state.pageNumber=Math.floor((state.pageNumber-1)*PAGE_SIZE/nextSize)+1;
 PAGE_SIZE=nextSize;columns=nextCols;$('jobList').style.setProperty('--job-cols',columns);
}
let resizeFrame=0;
function onResize(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{if(state.page==='explore')renderJobs(true,true)})}

function saveFavorites(){try{localStorage.setItem('careerCompareSavedV1',JSON.stringify(state.favorites))}catch(e){console.warn('お気に入りを保存できません',e)}$('savedCount').textContent=String(state.favorites.length)}
const detailTrail=[];
let listOriginId=null;
function showPage(page){if(!$('jobModal').classList.contains('hidden')&&page!=='explore')closeModal('jobModal');state.page=page;['entry','diagnosis','explore'].forEach(name=>$(name==='entry'?'entryPage':name==='diagnosis'?'diagnosisPage':'explorePage').classList.toggle('hidden',name!==page));if(page==='explore'){updateTags();renderJobs()}window.scrollTo(0,0)}
function renderQuestions(){const labels=['まったく当てはまらない','あまり当てはまらない','どちらともいえない','やや当てはまる','とても当てはまる'];$('questions').innerHTML=QUESTIONS.map((q,i)=>`<div class="question"><strong>${i+1}. ${esc(q[0])}</strong><div class="scale">${labels.map((t,k)=>`<label><input type="radio" name="q${i}" value="${k+1}" ${state.diagnosis[i]===k+1?'checked':''}><span>${t}</span></label>`).join('')}</div></div>`).join('');$('questions').addEventListener('change',e=>{if(e.target.matches('input[type="radio"]')){const i=Number(e.target.name.slice(1));state.diagnosis[i]=Number(e.target.value);$('answeredLabel').textContent=`回答 ${state.diagnosis.filter(Boolean).length} / 12問`;}})}
// Strict, token-based academic filters: 「情報学」と「情報工学」は別の学問として扱う。
function academicTerms(value){return String(value||'').split(/[、,，;；\n]+/).map(x=>x.trim()).filter(Boolean)}
function academicOptions(key, selectId, blankLabel){
 const counts=new Map();
 JOBS.forEach(j=>new Set(academicTerms(j[key])).forEach(v=>counts.set(v,(counts.get(v)||0)+1)));
 const sorted=[...counts.entries()].sort((a,b)=>a[0].localeCompare(b[0],'ja'));
 $(selectId).innerHTML=`<option value="">${blankLabel}</option>`+sorted.map(([name,n])=>`<option value="${esc(name)}">${esc(name)}（${n}職種）</option>`).join('');
}
function makeOptions(){const cats=[...new Set(JOBS.map(j=>j.category))].sort((a,b)=>a.localeCompare(b,'ja'));$('categorySelect').innerHTML='<option value="">すべてのカテゴリ</option>'+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');const tags=[...new Set(JOBS.flatMap(j=>j.tags))].sort((a,b)=>a.localeCompare(b,'ja'));$('tagSelect').innerHTML='<option value="">タグを追加</option>'+tags.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('');academicOptions('fields','fieldSelect','すべての学問系統');academicOptions('faculties','facultySelect','すべての学部・学科系統');$('jobTotal').textContent=JOBS.length+'職種を掲載';}
function filtered(){const q=normal(state.query);return JOBS.filter(j=>(!state.category||j.category===state.category)&&(!state.field||academicTerms(j.fields).includes(state.field))&&(!state.faculty||academicTerms(j.faculties).includes(state.faculty))&&(!state.favoriteOnly||state.favorites.includes(j.id))&&state.tags.every(t=>j.tags.includes(t))&&(!q||[j.name,j.intro,j.overview].some(v=>normal(v).includes(q))))}
function updateTags(){const active=$('activeTags');active.innerHTML=[...(state.field?[`<button class="active-tag academic-active" type="button" data-clear-academic="field">学問：${esc(state.field)} ×</button>`]:[]),...(state.faculty?[`<button class="active-tag academic-active" type="button" data-clear-academic="faculty">学部：${esc(state.faculty)} ×</button>`]:[]),...state.tags.map(t=>`<button class="active-tag" data-remove-tag="${esc(t)}" type="button">#${esc(t)} ×</button>`)].join('')||'<span class="muted">選択中のタグ・学問・学部はありません。</span>';}
function setFilters(reset=true){if(reset)state.pageNumber=1;updateTags();renderJobs()}
function toggleTagFilter(tag){if(!tag)return;if(!$('jobModal').classList.contains('hidden'))closeModal('jobModal');const index=state.tags.indexOf(tag);if(index>=0)state.tags.splice(index,1);else state.tags.push(tag);state.pageNumber=1;state.favoriteOnly=false;$('onlyFavorites').checked=false;showPage('explore');setFilters();}
function toggleFavorite(id){const idx=state.favorites.indexOf(id);if(idx>=0)state.favorites.splice(idx,1);else state.favorites.push(id);saveFavorites();renderJobs(true);if(state.selected===id)renderDetail();}
function starButton(j){return `<button class="star ${state.favorites.includes(j.id)?'on':''}" type="button" data-fav="${j.id}" aria-label="${state.favorites.includes(j.id)?'気になる職業から外す':'気になる職業に追加'}">${state.favorites.includes(j.id)?'★':'☆'}</button>`}
function card(j){return `<div class="job-card ${state.selected===j.id?'selected':''}" data-job="${j.id}" role="button" tabindex="0" aria-label="${esc(j.name)}の詳細を見る"><img class="job-image" loading="lazy" src="${esc(j.image)}" alt="" onerror="this.style.visibility='hidden'"><div class="card-body"><div class="job-category">${esc(j.category)} · ${j.id}</div><div class="job-name">${esc(j.name)}</div><div class="job-tags">${j.tags.slice(0,4).map(t=>`<button type="button" class="job-tag ${state.tags.includes(t)?'active':''}" data-filter-tag="${esc(t)}" aria-label="タグ『${esc(t)}』で職業を絞り込む" aria-pressed="${state.tags.includes(t)}">#${esc(t)}</button>`).join('')}</div><div class="card-star">${starButton(j)}</div></div></div>`}
function listRow(j){return `<div class="job-row ${state.selected===j.id?'selected':''}" data-job="${j.id}" role="button" tabindex="0" aria-label="${esc(j.name)}の詳細を見る">${starButton(j)}<span class="id-num">${j.id}</span><span class="job-name">${esc(j.name)}</span><span class="job-category">${esc(j.category)}</span></div>`}
function renderJobs(keepScroll=false,preserveSize=false){updatePageSize(preserveSize);const arr=filtered(),pages=Math.max(1,Math.ceil(arr.length/PAGE_SIZE));state.pageNumber=Math.max(1,Math.min(state.pageNumber,pages));$('resultCount').textContent=`${arr.length}件の職業が見つかりました（${state.pageNumber}/${pages}ページ）`;$('cardMode').classList.toggle('active',state.view==='card');$('listMode').classList.toggle('active',state.view==='list');$('cardMode').setAttribute('aria-pressed',state.view==='card');$('listMode').setAttribute('aria-pressed',state.view==='list');const jobs=arr.slice((state.pageNumber-1)*PAGE_SIZE,state.pageNumber*PAGE_SIZE);$('jobList').className=state.view==='list'?'jobgrid joblist-view':'jobgrid';$('jobList').innerHTML=jobs.length?jobs.map(j=>state.view==='card'?card(j):listRow(j)).join(''):'<p class="notice">該当する職業がありません。検索条件を変更してください。</p>';$('pager').innerHTML=`<button type="button" data-page="prev" ${state.pageNumber===1?'disabled':''}>← 前へ</button><span>${state.pageNumber} / ${pages}</span><button type="button" data-page="next" ${state.pageNumber===pages?'disabled':''}>次へ →</button><label>ページ <input type="number" min="1" max="${pages}" id="pageInput" aria-label="移動先ページ"></label><button type="button" data-page="jump">移動</button>`;if(!keepScroll)$('jobScroll').scrollTop=0}
function line(title,value){return `<div class="info-item"><strong>${esc(title)}</strong><p>${esc(value||'情報を準備中です。')}</p></div>`}
function renderDetail(){
 const j=BY_ID.get(state.selected);
 if(!j){$('detail').innerHTML='<div class="placeholder-detail"><span>⌕</span><h2>気になる職業を選んでください</h2><p>職業を選ぶと詳細を表示します。</p></div>';return}
 const status=state.favorites.includes(j.id);
 const detailed=Boolean(j.workDescription);
 const work=
   line('どんな仕事？',j.intro)+
   (detailed && j.workDescription!==j.intro?line('仕事内容の詳しい説明',j.workDescription):'<div class="info-item source-note"><strong>仕事内容について</strong><p>この職業固有の紹介文を掲載しています。より詳しい作業内容は、参考資料や職業情報サイトで確認できます。</p></div>')+
   (j.dailyTasks?line('仕事内容に含まれる業務・活動',j.dailyTasks):'')+
   (j.socialRole?line('社会の中での役割',j.socialRole):'')+
   (j.requiredSkills?line('役立つ力を考えるヒント',j.requiredSkills):'')+
   (j.dailyTasks?'':line('仕事に関係するキーワード',j.workFocus))+
   `<div class="info-item inquiry-note"><strong>調べてみよう</strong><p>この仕事では、具体的にどのような業務を担当するのだろう？ 仕事の一日の流れも調べてみよう。</p></div>`;
 const study=
   line('関連する学問の系統（検索用）',j.fields)+
   line('関連する学部・学科の系統（検索用）',j.faculties)+
   `<div class="info-item academic-original"><strong>具体的な学問の例</strong><p>${esc(j.originalFields)}</p></div>`+
   `<div class="info-item academic-original"><strong>具体的な学部・学科の例</strong><p>${esc(j.originalFaculties)}</p></div>`+
   line('大学・専門学校などで学ぶ意味',j.studyConnection||j.studyValue)+
   `<p class="academic-disclaimer">学問25系統・学部19系統は、進路探究用に作成した暫定分類です。具体的な大学・学部名や進学可能性を限定するものではありません。</p>`;
 const route=
   line('主な進路ルート',j.routeDetails||j.pathway)+
   line(j.qualificationDetail?'資格・免許の位置づけ':'資格・免許について（原データの概要）',j.qualificationDetail||j.qualification)+
   line('進学と専門性',j.studyConnection||j.studyValue)+
   `<div class="info-item inquiry-note"><strong>進路選択のチェックポイント</strong><p>資格は法令上の必須条件？ それとも取得すると有利になるもの？ 志望する進路ごとに募集要項・資格制度を確認しよう。</p></div>`+
   line('参照情報',j.source||'職業データ・校内編集資料')+
   (j.sourceUrl?`<div class="info-item"><a href="${esc(j.sourceUrl)}" target="_blank" rel="noopener noreferrer">参照元のページを開く ↗</a></div>`:'');
 const tabs={work,study,route};
 $('detail').innerHTML=`<div class="detail-hero"><img class="detail-cover" src="${esc(j.image)}" alt="${esc(j.name)}の職業イメージ" onerror="this.style.visibility='hidden'"><div class="detail-heading"><span class="detail-category">${esc(j.category)}</span><h2 class="detail-title">${esc(j.name)}</h2><div class="detail-tags">${j.tags.map(t=>`<button type="button" class="detail-tag ${state.tags.includes(t)?'active':''}" data-filter-tag="${esc(t)}" aria-pressed="${state.tags.includes(t)}">#${esc(t)}</button>`).join('')}</div></div></div><div class="detail-content"><div class="detail-tabs">${[['work','仕事内容'],['study','学問・学部'],['route','進路・資格']].map(([id,t])=>`<button type="button" data-detail-tab="${id}" class="${state.tab===id?'active':''}">${t}</button>`).join('')}</div><div class="detail-info">${tabs[state.tab]||work}</div></div><div class="detail-action"><button type="button" data-detail-fav="${j.id}" class="${status?'saved':''}">${status?'★ 気になる職業に登録済み':'☆ 気になる職業に追加'}</button><button class="compare-action" type="button" id="detailCompare">候補を比較する (${state.favorites.length})</button></div>`;
}

// Similarity uses only stored classifications, not an assessment of a student's aptitude.
const termSet=(j,key)=>new Set(key==='tags'?j.tags:academicTerms(j[key]));
const matchTerms=(a,b,key)=>[...termSet(a,key)].filter(t=>termSet(b,key).has(t));
const tagFrequency=new Map();
JOBS.forEach(j=>new Set(j.tags).forEach(t=>tagFrequency.set(t,(tagFrequency.get(t)||0)+1)));
function workTokens(j){
 const str=normal([j.name,j.intro,j.overview].join('')).replace(/[^\p{L}\p{N}]/gu,'');
 const tokens=new Set();for(let i=0;i<str.length-1;i++)tokens.add(str.slice(i,i+2));return tokens;
}
const workTokenMap=new Map(JOBS.map(j=>[j.id,workTokens(j)]));
function workSimilarity(a,b){
 const x=workTokenMap.get(a.id),y=workTokenMap.get(b.id);
 let n=0;for(const t of x)if(y.has(t))n++;
 return n/Math.sqrt(Math.max(1,x.size*y.size));
}
function relatedFor(j){
 return JOBS.filter(k=>k.id!==j.id).map(k=>{
  const tags=matchTerms(j,k,'tags'), fields=matchTerms(j,k,'fields'), faculties=matchTerms(j,k,'faculties'), concrete=matchTerms(j,k,'originalFields');
  const sameCategory=j.category===k.category;
  const score=tags.reduce((v,t)=>v+3+Math.log(JOBS.length/(tagFrequency.get(t)||1)),0)+fields.length*3+faculties.length*1.5+concrete.length*2+Number(sameCategory)*3+workSimilarity(j,k)*75;
  const reasons=[...tags.slice(0,2),...fields.slice(0,1),...concrete.slice(0,1),...(sameCategory?['同じカテゴリ']:[]),...faculties.slice(0,1)].slice(0,3);
  return {job:k,score,reasons:reasons.length?reasons:['仕事内容の共通語']};
 }).filter(x=>x.score>=3).sort((a,b)=>b.score-a.score||a.job.id.localeCompare(b.job.id)).slice(0,6);
}
function renderRelated(j){
 const rows=relatedFor(j);
 $('relatedJobs').innerHTML='<h3 id="relatedTitle">関連する職業・似ている職業</h3><p class="related-note">共通するタグ・学問・カテゴリなどから表示しています。</p>'+(rows.length?'<div class="related-grid">'+rows.map(({job:k,reasons})=>`<button type="button" class="related-card" data-related-job="${k.id}"><img src="${esc(k.image)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span class="related-name">${esc(k.name)}</span><span class="related-reason">${esc(reasons.join('・'))}</span></button>`).join('')+'</div>':'<p class="muted">関連する職業は見つかりませんでした。</p>');
}
function selectJob(id,fromRelated=false){
 if(!BY_ID.has(id))return;
 if(fromRelated&&state.selected)detailTrail.push(state.selected);
 else {detailTrail.length=0;listOriginId=id;}
 state.selected=id;state.tab='work';renderDetail();renderRelated(BY_ID.get(id));
 $('previousJob').hidden=!detailTrail.length;
 $('jobModalScroll').scrollTop=0;
 if($('jobModal').classList.contains('hidden'))openModal('jobModal');
 else $('jobModal').querySelector('[data-close]').focus({preventScroll:true});
}
$('previousJob').addEventListener('click',()=>{
 const id=detailTrail.pop();if(!id)return;
 state.selected=id;state.tab='work';renderDetail();renderRelated(BY_ID.get(id));$('previousJob').hidden=!detailTrail.length;$('jobModalScroll').scrollTop=0;$('jobModal').querySelector('[data-close]').focus({preventScroll:true});
});
$('relatedJobs').addEventListener('click',e=>{const b=e.target.closest('[data-related-job]');if(b)selectJob(b.dataset.relatedJob,true)});
const modalStack=[];
function syncModals(){
 const top=modalStack.at(-1);
 document.querySelector('.shell').inert=Boolean(top);
 document.querySelectorAll('.modal').forEach(m=>{m.inert=m.id!==top?.id; m.style.zIndex=m.id===top?.id?'30':'20'});
 document.body.style.overflow=top?'hidden':'';
}
function openModal(id){if(modalStack.some(x=>x.id===id))return;modalStack.push({id,focus:document.activeElement});$(id).classList.remove('hidden');syncModals();$(id).querySelector('[data-close]')?.focus({preventScroll:true})}
function closeModal(id){
 const i=modalStack.findIndex(x=>x.id===id);if(i<0)return;
 const entry=modalStack.splice(i,1)[0];$(id).classList.add('hidden');syncModals();
 if(id==='jobModal'){state.selected=null;detailTrail.length=0;const origin=document.querySelector(`#jobList [data-job="${listOriginId}"]`);(origin||$('cardMode')).focus({preventScroll:true});}
 else if(entry.focus?.isConnected)entry.focus.focus({preventScroll:true});else modalStack.at(-1)&&$(modalStack.at(-1).id).querySelector('[data-close]')?.focus({preventScroll:true});
}
function diagnosisResult(){if(QUESTIONS.some((_,i)=>!state.diagnosis[i])){const idx=QUESTIONS.findIndex((_,i)=>!state.diagnosis[i]);alert(`${idx+1}問目が未回答です。`);return}const ranks=QUESTIONS.map((q,i)=>({label:q[1],value:state.diagnosis[i],keywords:q[2],i})).sort((a,b)=>b.value-a.value||a.i-b.i).slice(0,4);const counts=new Map;for(const j of JOBS)for(const t of j.tags)counts.set(t,(counts.get(t)||0)+1);const score=new Map;for(const [i,r] of ranks.entries()){const weight=Math.max(0,r.value-2)*(4-i);if(!weight)continue;for(const tag of counts.keys())for(const word of r.keywords)if(normal(tag).includes(normal(word)))score.set(tag,(score.get(tag)||0)+weight)}const tags=[...score.entries()].sort((a,b)=>b[1]-a[1]||(counts.get(b[0])-counts.get(a[0]))).slice(0,8).map(x=>x[0]);$('diagnosisOutput').innerHTML=`<div class="rank-grid">${ranks.map((r,i)=>`<div class="rank-item"><strong>${i+1}位　${esc(r.label)}</strong><p>興味の強さ：${['','とても低い','やや低い','どちらともいえない','やや高い','とても高い'][r.value]}</p></div>`).join('')}</div><h3>このタグから職業を探してみよう</h3><div class="tag-suggestions">${tags.map(t=>`<button type="button" data-suggest="${esc(t)}">#${esc(t)} ↗</button>`).join('')||'<p class="muted">興味に合うタグが見つからない場合も、職業一覧から自由に探せます。</p>'}</div>`;openModal('diagnosisModal')}
// No.16: Separate factual matches (tags and academic classifications) from prose.
function compareTerms(value){
 return String(value||'').split(/[、,，;；\n]+/).map(v=>v.trim()).filter(Boolean);
}
function commonFor(jobs,key){
 const freq=new Map();
 jobs.forEach(j=>{
  const values=key==='tags'?(Array.isArray(j.tags)?j.tags:[]):compareTerms(j[key]);
  new Set(values).forEach(v=>freq.set(v,(freq.get(v)||0)+1));
 });
 return new Set([...freq].filter(([v,n])=>n>=2).map(([v])=>v));
}
function compareChips(values,common){
 if(!values.length)return '<span class="compare-empty">記載なし</span>';
 return `<div class="compare-chips">${[...new Set(values)].map(v=>`<span class="compare-chip ${common.has(v)?'is-shared':''}" ${common.has(v)?'title="2職種以上に共通する項目"':''}>${esc(v)}</span>`).join('')}</div>`;
}
function compareParagraph(value){
 const text=String(value||'').trim();
 return text?`<p class="compare-paragraph">${esc(text)}</p>`:'<span class="compare-empty">掲載情報なし</span>';
}
function openCompare(){
 if(state.favorites.length<2){
  if(state.page!=='explore')showPage('explore');
  alert('職業を2つ以上、☆ 気になる職業に登録してください。');return;
 }
 state.compare=state.compare.filter(id=>state.favorites.includes(id)).slice(0,3);
 for(const id of state.favorites)if(state.compare.length<3&&!state.compare.includes(id))state.compare.push(id);
 renderCompare();openModal('compareModal');
}
function renderCompare(){
 const opts='<option value="">選択しない</option>'+state.favorites.map(id=>`<option value="${esc(id)}">${esc(id)} ${esc(BY_ID.get(id)?.name||'')}</option>`).join('');
 $('comparePickers').innerHTML=[0,1,2].map(i=>`<label class="field">比較する職業 ${i+1}<select data-compare="${i}" aria-label="比較する職業 ${i+1}">${opts}</select></label>`).join('');
 document.querySelectorAll('[data-compare]').forEach(select=>{select.value=state.compare[Number(select.dataset.compare)]||''});
 const chosen=state.compare.filter(Boolean), unique=[...new Set(chosen)];
 if(unique.length!==chosen.length){$('compareMessage').textContent='同じ職業は複数選べません。選び直してください。';$('compareInsights').innerHTML='';$('compareContent').innerHTML='';return}
 if(unique.length<2){$('compareMessage').textContent='2職種以上選択してください。';$('compareInsights').innerHTML='';$('compareContent').innerHTML='';return}
 const jobs=unique.map(id=>BY_ID.get(id)).filter(Boolean);
 $('compareMessage').textContent=`${jobs.length}職種を比較中。緑色の項目は2職種以上で共通する分類・タグです。`; 
 const commons={tags:commonFor(jobs,'tags'),fields:commonFor(jobs,'fields'),faculties:commonFor(jobs,'faculties')};
 const summary=[['共通する検索タグ',commons.tags],['共通する学問系統',commons.fields],['共通する学部・学科系統',commons.faculties]];
 $('compareInsights').innerHTML=`<div class="compare-insights-head"><strong>共通点を見つけよう</strong><span>登録データ上の一致を表示</span></div><div class="compare-insights-grid">${summary.map(([title,items])=>`<div class="compare-insight"><strong>${title}</strong>${items.size?compareChips([...items],items):'<span class="compare-empty">全体で共通する項目なし</span>'}</div>`).join('')}</div><p class="compare-caution">※ 共通点は登録された分類・タグの一致に基づきます。仕事の適性や実際の就職条件を判定するものではありません。</p>`;
 const sections=[
  {name:'仕事を比べる',rows:[
   ['どんな仕事？',j=>compareParagraph(j.intro)],
   ['仕事内容の詳細',j=>compareParagraph(j.workDescription&&j.workDescription!==j.intro?j.workDescription:'')],
   ['具体的な業務・活動',j=>compareParagraph(j.dailyTasks)],
   ['社会の中での役割',j=>compareParagraph(j.socialRole)],
   ['役立つ知識・技能',j=>compareParagraph(j.requiredSkills)]
  ]},
  {name:'学問・学部を比べる',rows:[
   ['関連する学問系統',j=>compareChips(compareTerms(j.fields),commons.fields)],
   ['具体的な学問の例',j=>compareChips(compareTerms(j.originalFields),new Set())],
   ['関連する学部・学科系統',j=>compareChips(compareTerms(j.faculties),commons.faculties)],
   ['具体的な学部・学科の例',j=>compareChips(compareTerms(j.originalFaculties),new Set())],
   ['大学などで学ぶ意味',j=>compareParagraph(j.studyConnection||j.studyValue)]
  ]},
  {name:'進路・資格を比べる',rows:[
   ['主な進路ルート',j=>compareParagraph(j.routeDetails||j.pathway)],
   ['資格・免許の位置づけ',j=>compareParagraph(j.qualificationDetail||j.qualification)]
  ]},
  {name:'その他の特徴',rows:[
   ['仕事に関係するタグ',j=>compareChips(j.tags||[],commons.tags)]
  ]}
 ];
 $('compareContent').innerHTML=`<table class="compare-table"><thead><tr><th scope="col" class="compare-rowhead">比較項目</th>${jobs.map(j=>`<th scope="col"><div class="compare-job-heading"><img class="compare-headimg" src="${esc(j.image)}" alt="${esc(j.name)}の職業イメージ" loading="lazy" onerror="this.style.visibility='hidden'"><strong>${esc(j.name)}</strong><span class="compare-meta">${esc(j.category)}</span></div></th>`).join('')}</tr></thead><tbody>${sections.map(section=>`<tr class="compare-section-row"><th scope="rowgroup" colspan="${jobs.length+1}">${section.name}</th></tr>${section.rows.map(([label,render])=>`<tr><th class="compare-rowhead" scope="row">${label}</th>${jobs.map(j=>`<td>${render(j)}</td>`).join('')}</tr>`).join('')}`).join('')}</tbody></table>`;
}
window.addEventListener('resize',onResize);$('homeBtn').addEventListener('click',()=>showPage('entry'));document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>showPage('entry')));$('toDiagnosis').addEventListener('click',()=>showPage('diagnosis'));$('toExplore').addEventListener('click',()=>showPage('explore'));$('topCompare').addEventListener('click',openCompare);$('searchInput').addEventListener('input',e=>{state.query=e.target.value;setFilters()});$('categorySelect').addEventListener('change',e=>{state.category=e.target.value;setFilters()});$('tagSelect').addEventListener('change',e=>{if(e.target.value&&!state.tags.includes(e.target.value))state.tags.push(e.target.value);e.target.value='';setFilters()});$('fieldSelect').addEventListener('change',e=>{state.field=e.target.value;setFilters()});$('facultySelect').addEventListener('change',e=>{state.faculty=e.target.value;setFilters()});$('onlyFavorites').addEventListener('change',e=>{state.favoriteOnly=e.target.checked;setFilters()});$('activeTags').addEventListener('click',e=>{const a=e.target.closest('[data-clear-academic]');if(a){const type=a.dataset.clearAcademic;state[type]='';$(type==='field'?'fieldSelect':'facultySelect').value='';setFilters();return}const b=e.target.closest('[data-remove-tag]');if(b){state.tags=state.tags.filter(t=>t!==b.dataset.removeTag);setFilters()}});$('clearFilters').addEventListener('click',()=>{state.query='';state.category='';state.field='';state.faculty='';state.tags=[];state.favoriteOnly=false;$('searchInput').value='';$('categorySelect').value='';$('fieldSelect').value='';$('facultySelect').value='';$('tagSelect').value='';$('onlyFavorites').checked=false;setFilters()});$('cardMode').addEventListener('click',()=>{state.view='card';state.pageNumber=1;renderJobs()});$('listMode').addEventListener('click',()=>{state.view='list';state.pageNumber=1;renderJobs()});$('jobList').addEventListener('click',e=>{const tag=e.target.closest('[data-filter-tag]');if(tag){e.stopPropagation();toggleTagFilter(tag.dataset.filterTag);return}const fav=e.target.closest('[data-fav]');if(fav){toggleFavorite(fav.dataset.fav);return}const item=e.target.closest('[data-job]');if(item)selectJob(item.dataset.job)});$('jobList').addEventListener('keydown',e=>{if(e.target.matches('[data-job]')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectJob(e.target.dataset.job)}});$('pager').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(!b)return;const max=Math.max(1,Math.ceil(filtered().length/PAGE_SIZE));if(b.dataset.page==='prev')state.pageNumber=Math.max(1,state.pageNumber-1);else if(b.dataset.page==='next')state.pageNumber=Math.min(max,state.pageNumber+1);else{const n=Number($('pageInput')?.value);if(!Number.isInteger(n)||n<1||n>max){alert(`1〜${max}のページ番号を入力してください。`);return}state.pageNumber=n}renderJobs();$('jobScroll').scrollIntoView({block:'start',behavior:'instant'})});$('detail').addEventListener('click',e=>{const tag=e.target.closest('[data-filter-tag]');if(tag){toggleTagFilter(tag.dataset.filterTag);return}const t=e.target.closest('[data-detail-tab]');if(t){state.tab=t.dataset.detailTab;renderDetail();return}const f=e.target.closest('[data-detail-fav]');if(f){toggleFavorite(f.dataset.detailFav);return}if(e.target.closest('#detailCompare'))openCompare()});$('showDiagnosisResult').addEventListener('click',diagnosisResult);$('diagnosisOutput').addEventListener('click',e=>{const b=e.target.closest('[data-suggest]');if(!b)return;state.tags=[b.dataset.suggest];state.category='';state.query='';state.favoriteOnly=false;$('searchInput').value='';$('categorySelect').value='';$('onlyFavorites').checked=false;state.pageNumber=1;closeModal('diagnosisModal');showPage('explore')});$('comparePickers').addEventListener('change',e=>{const s=e.target.closest('[data-compare]');if(!s)return;const n=Number(s.dataset.compare);state.compare[n]=s.value;renderCompare()});document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));document.querySelectorAll('.modal').forEach(el=>el.addEventListener('click',e=>{if(e.target===el)closeModal(el.id)}));document.addEventListener('keydown',e=>{const top=modalStack.at(-1);if(!top)return;if(e.key==='Escape'){e.preventDefault();closeModal(top.id)}else if(e.key==='Tab'){const items=[...$(top.id).querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex="0"]')].filter(x=>x.getClientRects().length&&!x.hidden);if(!items.length)return;const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
makeOptions();renderQuestions();saveFavorites();renderJobs();showPage('entry');
