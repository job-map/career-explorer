'use strict';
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
 const courseCounts=new Map();jobs.forEach(j=>new Set(jobCourses(j)).forEach(c=>courseCounts.set(c,(courseCounts.get(c)||0)+1)));const commons={tags:commonFor(jobs,'tags'),fields:commonFor(jobs,'fields'),faculties:commonFor(jobs,'faculties'),courses:new Set([...courseCounts].filter(x=>x[1]>1).map(x=>x[0]))};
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
   ['文理区分（目安）',j=>compareParagraph(j.track)],
   ['高校の関連科目',j=>compareChips(jobCourses(j),commons.courses)],
   ['関連する学問系統',j=>compareChips(compareTerms(j.fields),commons.fields)],
   ['具体的な学問の例',j=>compareChips(hasSpecificExample(j,'originalFields','fields')?compareTerms(j.originalFields):[],new Set())],
   ['関連する学部・学科系統',j=>j.id==='460'?compareParagraph('専門分野によって異なります。'):compareChips(compareTerms(j.faculties),commons.faculties)],
   ['具体的な学部・学科の例',j=>compareChips(hasSpecificExample(j,'originalFaculties','faculties')?compareTerms(j.originalFaculties):[],new Set())],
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
 $('compareContent').innerHTML=`<table class="compare-table"><thead><tr><th scope="col" class="compare-rowhead">比較項目</th>${jobs.map(j=>`<th scope="col"><div class="compare-job-heading" style="${categoryStyle(j.category)}">${imageMarkup(j,'compare-headimg',true,true)}<strong>${esc(j.name)}</strong><span class="compare-meta">${esc(j.category)}</span></div></th>`).join('')}</tr></thead><tbody>${sections.map(section=>`<tr class="compare-section-row"><th scope="rowgroup" colspan="${jobs.length+1}">${section.name}</th></tr>${section.rows.map(([label,render])=>`<tr><th class="compare-rowhead" scope="row">${label}</th>${jobs.map(j=>`<td>${render(j)}</td>`).join('')}</tr>`).join('')}`).join('')}</tbody></table>`;
}
