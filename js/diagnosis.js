'use strict';
// 探究の入口として使う独自の興味整理。適性検査として標準化したものではありません。
const INTEREST_AXES = [
 {id:'practical',label:'つくる・動かす',description:'道具や設備を使い、形や仕組みをつくる活動',
  tags:['ものづくり','機械・設備','建築・まちづくり','屋外・現場','運転・交通','農林水産'],
  questions:['模型や道具を組み立てて、実際に動く形にすることに興味がある。','機械や設備を点検し、使いやすい状態に整えることに興味がある。']},
 {id:'investigate',label:'調べる・分析する',description:'疑問を調べ、根拠をもとに仕組みを考える活動',
  tags:['研究・探究','データ・分析','IT・デジタル','自然・環境'],
  questions:['身近な疑問について資料やデータを集め、理由を考えることに興味がある。','予想を立てて実験や調査を行い、結果を確かめることに興味がある。']},
 {id:'create',label:'表現する・生み出す',description:'文章やデザインなどで新しい表現を生み出す活動',
  tags:['表現・クリエイティブ','企画・アイデア','食・料理'],
  questions:['文章や絵、音楽などを使って、自分の考えを作品にすることに興味がある。','見た人に伝わるように、映像やデザインの表現を工夫することに興味がある。']},
 {id:'support',label:'教える・支える',description:'人の学びや生活を支え、対話する活動',
  tags:['教える','人を支える','人と関わる','医療・健康','子ども','動物','接客・サービス'],
  questions:['相手が理解できるように、難しいことを分かりやすく説明することに興味がある。','困っている人の話を聞き、その人に合った支え方を考えることに興味がある。']},
 {id:'lead',label:'企画する・働きかける',description:'提案や話し合いを通して、人や社会に働きかける活動',
  tags:['企画・アイデア','ビジネス・経営','販売・提案','法律・公共','国際・語学','安全・防災','スポーツ'],
  questions:['みんなの希望を聞きながら、新しい企画を立てて実行することに興味がある。','意見の違う人と話し合い、納得できる案を提案することに興味がある。']},
 {id:'organize',label:'整える・確かめる',description:'情報や手順を整理し、正確さを確かめる活動',
  tags:['事務・正確さ','データ・分析','法律・公共','ビジネス・経営','安全・防災'],
  questions:['資料や数字を整理し、間違いがないか一つずつ確かめることに興味がある。','作業の手順を整理し、誰でも進めやすいように整えることに興味がある。']}
];
// 各分野に2問ずつ。質問順を分野ごとに固めず、回答の重複を避ける。
const QUESTIONS=[0,1].flatMap(n=>INTEREST_AXES.map(a=>({axis:a.id,text:a.questions[n]})));
const INTEREST_LABELS=['','興味は低い','やや低い','どちらともいえない','やや高い','興味は高い'];
const INTEREST_SHORT_LABELS=['','低い','やや低い','中間','やや高い','高い'];
function renderQuestions(){
 bindInterestEvents();
 $('questions').innerHTML=QUESTIONS.map((q,i)=>`<fieldset class="interest-card">
   <legend class="interest-sr-only">${i+1}問目　${esc(q.text)}</legend>
   <div class="interest-card-title" aria-hidden="true"><span class="interest-number">${String(i+1).padStart(2,'0')}</span><span>${esc(q.text)}</span></div>
   <div class="interest-options">${[1,2,3,4,5].map(v=>`<label class="interest-option"><input type="radio" name="interest-q${i}" value="${v}" ${state.diagnosis[i]===v?'checked':''} aria-label="${v}、${esc(INTEREST_LABELS[v])}"><span class="interest-option-face"><b>${v}</b><small>${esc(INTEREST_SHORT_LABELS[v])}</small></span></label>`).join('')}</div>
 </fieldset>`).join('');
 updateInterestProgress();
}
function updateInterestProgress(){
 const count=QUESTIONS.filter((_,i)=>Number.isInteger(state.diagnosis[i])&&state.diagnosis[i]>=1&&state.diagnosis[i]<=5).length;
 $('answeredLabel').textContent=`回答 ${count} / ${QUESTIONS.length}問`;
 const progress=$('interestProgress');
 progress.setAttribute('aria-valuemax',String(QUESTIONS.length));
 progress.setAttribute('aria-valuenow',String(count));
 progress.style.setProperty('--progress',`${count/QUESTIONS.length*100}%`);
}
function interestScores(answers){
 return INTEREST_AXES.map(a=>{
  const values=QUESTIONS.map((q,i)=>q.axis===a.id?answers[i]:null).filter(v=>Number.isInteger(v)&&v>=1&&v<=5);
  const mean=values.length===a.questions.length?values.reduce((s,v)=>s+v,0)/values.length:null;
  return {...a,mean,percent:mean===null?null:(mean-1)*25};
 }).sort((a,b)=>(b.mean??0)-(a.mean??0));
}
function interestSuggestions(ranks){
 const available=new Set(JOBS.flatMap(j=>j.tags||[]));
 const positive=ranks.filter(r=>r.mean!==null&&r.mean>3);
 const candidates=new Map();
 for(const r of positive)for(const t of r.tags)if(available.has(t)){
  const prev=candidates.get(t)||0;candidates.set(t,prev+(r.mean-3));
 }
 return [...candidates].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ja')).slice(0,8).map(([t])=>t);
}
function diagnosisResult(){
 const missing=QUESTIONS.findIndex((_,i)=>!Number.isInteger(state.diagnosis[i])||state.diagnosis[i]<1||state.diagnosis[i]>5);
 if(missing>=0){
  alert(`${missing+1}問目が未回答です。`);
  $('questions').querySelector(`input[name="interest-q${missing}"]`)?.focus();
  return;
 }
 const ranks=interestScores(state.diagnosis),tags=interestSuggestions(ranks);
 const top=ranks.filter(r=>r.mean>3);
 const cutoff=top.length>3?top[2].mean:0;
 const highlights=top.filter(r=>r.mean>=cutoff);
 const headline=highlights.length===0?'今回は強い興味の方向がまだ見えていません。気になる活動を自由に探してみましょう。':
  highlights.length===6?'どの活動にも興味がある傾向です。気になるタグから探してみましょう。':
  `興味が比較的高かった活動は「${highlights.map(r=>r.label).join('」「')}」です。`;
 $('diagnosisOutput').innerHTML=`<p class="interest-summary">${esc(headline)}</p><div class="interest-results">${ranks.map(r=>`<div class="interest-result"><div class="interest-result-label"><strong>${esc(r.label)}</strong><span>平均 ${r.mean.toFixed(1)} / 5</span></div><div class="interest-meter" role="img" aria-label="${esc(r.label)} 平均5段階中${r.mean.toFixed(1)}"><span style="width:${r.percent}%"></span></div><p>${esc(r.description)}</p></div>`).join('')}</div><p class="muted">各分野2問の平均です。同点の分野は同じ値で表示します。回答時点の興味を整理する目安です。</p><h3>このタグから職業を探してみよう</h3><div class="tag-suggestions">${tags.length?tags.map(t=>`<button type="button" data-suggest="${esc(t)}">#${esc(t)} ↗</button>`).join(''):'<p class="muted">興味が高めの回答に対応するタグがありません。職業一覧から自由に探せます。</p>'}</div><button type="button" class="text-btn" data-interest-reset>回答をリセット</button>`;
 openModal('diagnosisModal');
}
// Bind after app.js has initialized the shared DOM helpers and state.
let interestEventsBound=false;
function bindInterestEvents(){
 if(interestEventsBound)return;
 interestEventsBound=true;
$('questions').addEventListener('change',e=>{
 if(e.target.matches('input[type="radio"]')&&e.target.name.startsWith('interest-q')){
  const i=Number(e.target.name.slice('interest-q'.length));
  if(i>=0&&i<QUESTIONS.length){state.diagnosis[i]=Number(e.target.value);updateInterestProgress();}
 }
});
$('diagnosisOutput').addEventListener('click',e=>{
 if(!e.target.closest('[data-interest-reset]'))return;
 state.diagnosis=[];closeModal('diagnosisModal');renderQuestions();
});
}
