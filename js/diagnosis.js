'use strict';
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
function renderQuestions(){const labels=['まったく当てはまらない','あまり当てはまらない','どちらともいえない','やや当てはまる','とても当てはまる'];$('questions').innerHTML=QUESTIONS.map((q,i)=>`<div class="question"><strong>${i+1}. ${esc(q[0])}</strong><div class="scale">${labels.map((t,k)=>`<label><input type="radio" name="q${i}" value="${k+1}" ${state.diagnosis[i]===k+1?'checked':''}><span>${t}</span></label>`).join('')}</div></div>`).join('');$('questions').addEventListener('change',e=>{if(e.target.matches('input[type="radio"]')){const i=Number(e.target.name.slice(1));state.diagnosis[i]=Number(e.target.value);$('answeredLabel').textContent=`回答 ${state.diagnosis.filter(Boolean).length} / 12問`;}})}
// Strict, token-based academic filters: 「情報学」と「情報工学」は別の学問として扱う。
function diagnosisResult(){if(QUESTIONS.some((_,i)=>!state.diagnosis[i])){const idx=QUESTIONS.findIndex((_,i)=>!state.diagnosis[i]);alert(`${idx+1}問目が未回答です。`);return}const ranks=QUESTIONS.map((q,i)=>({label:q[1],value:state.diagnosis[i],keywords:q[2],i})).sort((a,b)=>b.value-a.value||a.i-b.i).slice(0,4);const counts=new Map;for(const j of JOBS)for(const t of j.tags)counts.set(t,(counts.get(t)||0)+1);const score=new Map;for(const [i,r] of ranks.entries()){const weight=Math.max(0,r.value-2)*(4-i);if(!weight)continue;for(const tag of counts.keys())for(const word of r.keywords)if(normal(tag).includes(normal(word)))score.set(tag,(score.get(tag)||0)+weight)}const tags=[...score.entries()].sort((a,b)=>b[1]-a[1]||(counts.get(b[0])-counts.get(a[0]))).slice(0,8).map(x=>x[0]);$('diagnosisOutput').innerHTML=`<div class="rank-grid">${ranks.map((r,i)=>`<div class="rank-item"><strong>${i+1}位　${esc(r.label)}</strong><p>興味の強さ：${['','とても低い','やや低い','どちらともいえない','やや高い','とても高い'][r.value]}</p></div>`).join('')}</div><h3>このタグから職業を探してみよう</h3><div class="tag-suggestions">${tags.map(t=>`<button type="button" data-suggest="${esc(t)}">#${esc(t)} ↗</button>`).join('')||'<p class="muted">興味に合うタグが見つからない場合も、職業一覧から自由に探せます。</p>'}</div>`;openModal('diagnosisModal')}
