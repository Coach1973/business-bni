(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const mark=s=>esc(s).replace(/【[^】]*】/g,m=>`<mark>${m}</mark>`);
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- toast + copy ---------------- */
const toast=$("#toast"); let tt;
function showToast(t){toast.textContent=t||"已複製 ✓";toast.classList.add("show");clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove("show"),1600)}
async function copyText(text,btn){
  try{await navigator.clipboard.writeText(text)}catch(e){const ta=document.createElement("textarea");ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove()}
  showToast(); if(btn){const o=btn.textContent;btn.classList.add("ok");btn.textContent="已複製 ✓";setTimeout(()=>{btn.classList.remove("ok");btn.textContent=o},1500)}
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-copy-text],[data-copy-from],[data-copy-tpl]"); if(!b) return;
  if(b.dataset.copyText) copyText(b.dataset.copyText,b);
  else if(b.dataset.copyFrom) copyText($("#"+b.dataset.copyFrom).innerText,b);
  else if(b.dataset.copyTpl){const t=TPLS.find(x=>x.code===b.dataset.copyTpl); copyText(t._text||t.text,b)}
});

/* ---------------- images (⑭ 防跳版 + 自動回填) ---------------- */
const IMG=Object.fromEntries((window.BNI_IMAGES||[]).map(i=>[i.id,i]));
function fillPh(el){
  const id=el.dataset.img, meta=IMG[id]||{};
  el.innerHTML=`<div class="ph-label"><b>${id} · 圖片待回填</b><span>${esc(meta.zh||"")}</span></div>`;
  el.setAttribute("role","img"); el.setAttribute("aria-label",meta.zh||id);
  const exts=["jpg","webp","png"]; let k=0;
  const img=new Image(); img.alt=meta.zh||""; img.decoding="async"; img.loading="lazy";
  img.onload=()=>{el.appendChild(img);requestAnimationFrame(()=>el.classList.add("loaded"))};
  img.onerror=()=>{k++; if(k<exts.length) img.src=`images/${id}.${exts[k]}`};
  img.src=`images/${id}.${exts[0]}`;
}
$$(".ph[data-img]").forEach(fillPh);

/* ---------------- count-up (③) ---------------- */
function countUp(el){
  if(el.dataset.done) return; el.dataset.done=1;
  const to=+el.dataset.count, sep=el.dataset.sep, dur=reduce?0:1400, t0=performance.now();
  const fmt=n=>sep?n.toLocaleString("en-US"):String(n);
  (function f(t){const p=dur?Math.min(1,(t-t0)/dur):1; const v=Math.round(to*(1-Math.pow(1-p,3))); el.textContent=fmt(v); if(p<1) requestAnimationFrame(f)})(t0);
}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){
  if(e.target.dataset.count) countUp(e.target);
  if(e.target.classList.contains("rise")) e.target.classList.add("in");
}}),{threshold:.35});
function observe(root=document){$$("[data-count]",root).forEach(n=>io.observe(n));$$(".rise",root).forEach(n=>io.observe(n))}
observe();

/* ---------------- views + curtain (⑫) ---------------- */
const views={sop:"冷卻期 SOP",invite:"邀約技巧",follow:"來賓回訪",assume:"你的假設前提對了嗎？",media:"影音資源"};
const sectionToView={};
$$(".view").forEach(v=>{const vid=v.id.replace("view-","");$$("[id]",v).forEach(n=>sectionToView[n.id]=vid)});
let current="sop", busy=false;
function showView(v,anchor,animate=true){
  if(!views[v]) v="sop";
  const doSwap=()=>{
    $$(".view").forEach(x=>x.classList.toggle("on",x.id==="view-"+v));
    $$(".tab").forEach(t=>t.setAttribute("aria-selected",t.dataset.view===v));
    current=v; document.title=views[v]+"｜BNI 冷卻期標準話術 SOP";
    const target=anchor&&document.getElementById(anchor);
    if(target) target.scrollIntoView({behavior:"auto"}); else window.scrollTo(0,0);
    observe($("#view-"+v)); updatePres();
  };
  if(!animate||reduce||v===current){doSwap();return}
  if(busy) return; busy=true;
  const c=$(".curtain"); $("#curtainText").textContent=views[v];
  c.classList.remove("out"); void c.offsetWidth; c.classList.add("up");
  setTimeout(()=>{doSwap(); c.classList.add("out"); c.classList.remove("up");
    setTimeout(()=>{c.classList.remove("out");busy=false},520)},440);
}
$$(".tab").forEach(t=>t.addEventListener("click",()=>{history.pushState(null,"","#"+t.dataset.view);showView(t.dataset.view)}));
function route(animate){
  const h=decodeURIComponent(location.hash.slice(1));
  if(views[h]) showView(h,null,animate);
  else if(sectionToView[h]) showView(sectionToView[h],h,animate);
  else showView("sop",null,false);
}
window.addEventListener("popstate",()=>route(true));
document.addEventListener("click",e=>{
  const a=e.target.closest('a[href^="#"]'); if(!a) return;
  const id=a.getAttribute("href").slice(1); const v=views[id]?id:sectionToView[id];
  if(v&&v!==current){e.preventDefault();history.pushState(null,"","#"+id);showView(v,views[id]?null:id)}
});

/* ---------------- presentation mode (⑤) ---------------- */
const presBtn=$("#presentBtn"); let presIdx=0;
function stations(){return $$("#view-"+current+" section.station")}
function updatePres(){const s=stations();presIdx=Math.max(0,s.findIndex(x=>x.getBoundingClientRect().bottom>90));$("#presCount").textContent=`${presIdx+1} / ${s.length}`}
function go(d){const s=stations();presIdx=Math.min(s.length-1,Math.max(0,presIdx+d));s[presIdx].scrollIntoView({behavior:reduce?"auto":"smooth"});$("#presCount").textContent=`${presIdx+1} / ${s.length}`}
presBtn.addEventListener("click",()=>{const on=!document.body.classList.contains("presenting");document.body.classList.toggle("presenting",on);presBtn.setAttribute("aria-pressed",on);if(on){updatePres();showToast("簡報模式：用 ← → 或 空白鍵 切換")}});
$("#presNext").onclick=()=>go(1); $("#presPrev").onclick=()=>go(-1);
document.addEventListener("keydown",e=>{
  if(!document.body.classList.contains("presenting")||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if(["ArrowRight","ArrowDown","PageDown"," "].includes(e.key)){e.preventDefault();go(1)}
  if(["ArrowLeft","ArrowUp","PageUp"].includes(e.key)){e.preventDefault();go(-1)}
  if(e.key==="Escape") presBtn.click();
});
let st; window.addEventListener("scroll",()=>{clearTimeout(st);st=setTimeout(()=>{if(document.body.classList.contains("presenting"))updatePres()},150)},{passive:true});

/* =====================================================================
   VIEW 1 — 冷卻期 SOP
===================================================================== */
/* ---- cooling calculator + odometer (⑨) ---- */
const odo=$("#odo");
function setOdo(n){
  const s=String(n).padStart(3,"0");
  if(odo.children.length!==s.length){odo.innerHTML=s.split("").map(()=>`<span class="d"><span>${[0,1,2,3,4,5,6,7,8,9].map(d=>`<i>${d}</i>`).join("")}</span></span>`).join("")}
  [...odo.children].forEach((d,i)=>d.firstElementChild.style.transform=`translateY(-${+s[i]}em)`);
  odo.setAttribute("aria-label",n+" 天");
}
function addMonths(d,m){const r=new Date(d);const day=r.getDate();r.setMonth(r.getMonth()+m);if(r.getDate()<day)r.setDate(0);return r}
const fmtD=d=>`${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}`;
function calc(){
  const v=$("#leaveDate").value; if(!v) return;
  const leave=new Date(v+"T00:00:00"), end=addMonths(leave,6), today=new Date(); today.setHours(0,0,0,0);
  const total=Math.round((end-leave)/864e5), left=Math.max(0,Math.ceil((end-today)/864e5)), past=Math.min(total,Math.max(0,total-left));
  const arc=$("#ringArc"), C=540.35; arc.style.strokeDashoffset=String(C*(past/total));
  setOdo(left);
  const box=$("#calcStatus");
  if(today<leave){box.className="status cool";$("#ringTop").textContent="冷卻期還剩";box.innerHTML=`<h3>離會日期還沒到</h3><p>冷卻期將從 <span class="when">${fmtD(leave)}</span> 開始，到 <span class="when">${fmtD(end)}</span> 結束。</p>`;setOdo(total);arc.style.strokeDashoffset="0";return}
  if(left>0){
    box.className="status cool"; $("#ringTop").textContent="冷卻期還剩"; arc.style.stroke="";
    box.innerHTML=`<h3>冷卻中 · 已過 ${past} / ${total} 天</h3><p>冷卻期到 <span class="when">${fmtD(end)}</span> 結束。在這之前：</p><ul class="clean x" style="font-size:20px"><li>不當來賓、不當代理人、不加入或掛名任何籌備會</li><li>不參加任何 BNI 活動</li></ul><ul class="clean v" style="font-size:20px"><li>照常做生意、聯絡老朋友，參加協會與講座</li></ul><p style="margin-top:12px"><a href="#tpl" data-fill="${fmtD(end)}">看離會未滿半年可用的範本 →</a></p>`;
  }else{
    box.className="status free"; $("#ringTop").textContent="冷卻期已滿"; arc.style.stroke="var(--red)"; arc.style.strokeDashoffset="0";
    box.innerHTML=`<h3>解開封印 ✓ 自由之身</h3><p>冷卻期已在 <span class="when">${fmtD(end)}</span> 結束。想加入哪個分會、哪個籌備會，都是你的自由，光明正大回到 BNI 的行列。</p><p><a href="#tpl">看歸隊範本 →</a></p>`;
  }
  FILL_DATE=fmtD(end); renderTpls();
}
let FILL_DATE=null;
const ld=$("#leaveDate"); const d0=new Date(); d0.setDate(d0.getDate()-60); ld.value=d0.toISOString().slice(0,10);
ld.addEventListener("change",calc); ld.addEventListener("input",calc);

/* ---- sorter quiz ---- */
const SORT=[
 ["到任何一個 BNI 分會當來賓",false,"冷卻期內不當任何分會的來賓，這是鐵律。"],
 ["朋友請假，請你幫忙當代理人出席例會",false,"代理人也是參加 BNI 活動，半年內一律不行。"],
 ["把自己的名字掛進新籌備會名單",false,"創始人的紅線：未滿半年，名字不進任何 BNI 正式組織。"],
 ["參加 BNI 的區域培訓或聯誼活動",false,"任何 BNI 活動都不參加，才不會落人口實。"],
 ["聯絡以前在 BNI 認識的老闆談生意",true,"可以。人脈是共有共享的，商務往來是你的自由。"],
 ["參加扶輪社、獅子會或各類協會的活動",true,"可以。非 BNI 的場合，誰也無權干涉。"],
 ["在籍會員邀你去一場協會辦的講座",true,"可以。只要不是 BNI 的活動，完全合情合理。"],
 ["加入協會，參加協會的一對一咖啡會議",true,"可以。協會不是 BNI 組織，是我們的正面做法。"],
 ["私下和朋友聊組團隊、找人才、談合作（不提 BNI）",true,"成立。這是一般商業行為，關鍵是拿掉「BNI」三個字。"],
 ["私下用「BNI 籌備會」的名義幫忙找人",false,"不行。一提到 BNI 名義，就像剛離會就另起爐灶。"],
 ["自我介紹時說「我是某某分會的會員」",false,"離會後只能說「我曾經是某某分會的夥伴」。"],
 ["回覆別分會「謝謝邀請，半年後再聊」",true,"可以。對方遞橄欖枝、歡迎半年後加入，在商業上完全合理。"]
];
let sortRight=0,sortDone=0;
function renderSort(){
  sortRight=0;sortDone=0; $("#sortTotal").textContent=SORT.length; $("#sortScore").textContent=0; $("#sortBadge").classList.remove("show");
  $("#sorter").innerHTML=SORT.map((s,i)=>`<div class="sort-item" data-i="${i}"><div class="q">${esc(s[0])}</div><div class="ans"><button data-a="1">可以 ✓</button><button data-a="0">不行 ✕</button></div><div class="fb"></div></div>`).join("");
}
$("#sorter").addEventListener("click",e=>{
  const b=e.target.closest("button[data-a]"); if(!b) return; const it=b.closest(".sort-item"); if(it.classList.contains("done")) return;
  const s=SORT[+it.dataset.i], ok=(b.dataset.a==="1")===s[1];
  it.classList.add("done",ok?"right":"wrong"); b.classList.add("pick");
  $(".fb",it).innerHTML=`<b>${ok?"答對了":"再想想"}：${s[1]?"可以":"不行"}。</b>${esc(s[2])}`;
  sortDone++; if(ok) sortRight++; $("#sortScore").textContent=sortRight;
  if(sortDone===SORT.length){ if(sortRight>=10) $("#sortBadge").classList.add("show"); else showToast(`答對 ${sortRight} 題，再試一次吧`)}
});
$("#sortReset").onclick=renderSort; renderSort();

/* ---- identity switch (⑥ content/layout separated) ---- */
const IDS={
 cool:{tag:"身分 A",name:"離會未滿半年",color:"var(--ice)",verdict:"冷卻中：半年內不參加任何 BNI 活動。生意照做，人脈照聯絡。",
  rows:[["可以加入籌備會或分會嗎？","不行。半年內不加入、不掛名任何籌備會或分會。"],["可以當來賓、代理人嗎？","不行。一律回覆第一條鐵律。"],["對外自我介紹怎麼說？","「我曾經是【原分會名稱】的夥伴。」"],["想繼續組團隊怎麼辦？","加入協會，在代號分會（第一、第二、第三分會）裡找隊員，過程中不提 BNI。"],["推薦範本","A 被邀當來賓 · B 代理人 · C 籌備會 · D 被質疑 · E 私下組團隊 · L 自我介紹"]]},
 free:{tag:"身分 B",name:"離會超過半年",color:"var(--ok)",verdict:"自由之身：想加入哪個分會、哪個籌備會，都是你的自由。",
  rows:[["可以加入籌備會或分會嗎？","可以。填寫入會申請書，光明正大成為籌備會或分會會員。"],["可以當來賓、代理人嗎？","可以，按一般會員與來賓規範即可。"],["對外自我介紹怎麼說？","「我是大台南南區【籌備會名稱】的籌備會會員。」"],["被問「是誰邀請你的？」","一律回答該分會的董事顧問（例如【陳佩君】或【陳宜璟】董事顧問）。"],["推薦範本","J 誰邀請你 · K 自我介紹 · M 正式歸隊"]]},
 new:{tag:"身分 C",name:"完全新人（小白）",color:"var(--warn)",verdict:"沒有冷卻期：本來就能正當加入籌備會，對外說明所屬籌備會。",
  rows:[["可以加入籌備會或分會嗎？","可以。合法填寫入會申請書，成為籌備會會員。"],["可以參加協會活動嗎？","可以。協會與 BNI 籌備會都能參加。"],["對外自我介紹怎麼說？","「我是大台南南區【籌備會名稱】的籌備會會員。」"],["被問「是誰邀請你的？」","一律回答該分會的董事顧問。不要說出離會未滿半年的夥伴名字。"],["推薦範本","J 誰邀請你 · K 自我介紹"]]}
};
function renderId(k){
  const d=IDS[k], p=$("#idPanel"); p.classList.add("fade");
  setTimeout(()=>{p.innerHTML=`<div class="id-hero" style="background:${d.color}"><div><div class="tag">${d.tag}</div><h3>${d.name}</h3></div><p class="verdict">${esc(d.verdict)}</p></div><dl class="id-rows" style="margin:0">${d.rows.map(r=>`<div class="id-row"><dt>${esc(r[0])}</dt><dd>${mark(r[1])}</dd></div>`).join("")}</dl>`;p.classList.remove("fade")},reduce?0:200);
}
$$("#identity .seg button").forEach(b=>b.addEventListener("click",()=>{$$("#identity .seg button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderId(b.dataset.id)}));
renderId("cool");

/* ---- pathway hotspots (④) ---- */
const STOPS=[
 ["第 1 站 · 離會，加入協會",["一位有經驗、曾擔任幹部的 BNI 會員離會後，想籌組自己的團隊，先加入我們的協會。","協會不是 BNI 組織，不受冷卻期限制，可以正常聯誼與商務交流。","從今天起算 6 個月冷卻期，期間不接觸任何 BNI 活動。"]],
 ["第 2 站 · 進入代號分會",["在協會裡隸屬第一、第二或第三等代號分會，用數字代號做區隔。","協會裡有幾位領頭羊（創始人）：資深董事顧問、大使或資深會員，目標清楚。","內部照樣組產業服務鏈與協力團隊（PT 團隊）。"]],
 ["第 3 站 · 一對一找隊員",["不定時、不定點，線上或實體的一對一咖啡會議。","標準邀請話術：「我目前在組一個團隊，覺得彼此很有合作空間，想邀請你一起來。」","全程拿掉「BNI」字眼。組建團隊大約需要半年，剛好和冷卻期重疊。"]],
 ["第 4 站 · 隊員可以先掛籌備會",["找來的隊員如果是完全新人，或離會已超過半年，可以直接填寫入會申請書，掛為 BNI 籌備會會員。","他們被問「誰邀請你？」時，一律回答董事顧問（正式邀請與面談由董事顧問完成）。","創始人本人的名字，在冷卻期內絕不掛進任何與 BNI 相關的正式組織。"]],
 ["第 5 站 · 期滿，正式歸隊",["創始人離會滿半年、度過冷卻期，自然能合規地加入 BNI 正式籌備會或分會。","團隊從協會獨立，成立正式運作的線上商務分會，固定在週二至週五其中一個早上開會。","對外名正言順：「我是大台南南區【真功夫】分會的夥伴。」"]]
];
$("#pathLine").addEventListener("click",e=>{
  const b=e.target.closest(".dot"); if(!b) return; const i=+b.dataset.stop, open=b.getAttribute("aria-expanded")!=="true";
  $$(".dot").forEach(x=>x.setAttribute("aria-expanded","false")); const L=$("#laser");
  if(!open){L.classList.remove("show");return}
  b.setAttribute("aria-expanded","true"); L.innerHTML=`<h4>${esc(STOPS[i][0])}</h4><ul>${STOPS[i][1].map(x=>`<li>${mark(x)}</li>`).join("")}</ul>`;
  L.classList.remove("show"); void L.offsetWidth; L.classList.add("show");
});

/* ---- who-invited-you dialogue ---- */
function whoChat(){
  const c=$("#whoChat");
  c.innerHTML=`<div class="msg them"><span class="who">朋友</span>你最近加入哪個分會啊？</div><div class="msg me"><span class="who">新人小王</span>我是大台南南區真功夫籌備會的會員！</div><div class="msg them"><span class="who">朋友</span>不錯耶！那是誰約你去的？</div><p style="font:700 21px var(--serif);margin:16px 0 0">你是小王，你會怎麼回答？</p><div class="choices"><button data-w="0">「是陳小明找我的啦！」</button><button data-w="1">「是我們籌備會的董事顧問陳佩君邀請我、也跟我做了入會面談。」</button></div><div id="whoV"></div>`;
}
$("#whoChat").addEventListener("click",e=>{
  const b=e.target.closest("button[data-w]"); if(!b) return;
  if(b.dataset.w==="re"){whoChat();return}
  const good=b.dataset.w==="1"; $(".choices",$("#whoChat")).remove();
  $("#whoV").innerHTML=`<div class="msg me ${good?"":"bad"}"><span class="who">新人小王</span>${esc(b.textContent.replace(/[「」]/g,""))}</div>`+
   (good?`<div class="verdict-box good"><b>✓ 標準答法。</b>合情合理，而且是事實：正式邀請與入會面談由董事顧問完成。這句話只有完全新人或離會滿半年的人會用到。</div>`
        :`<div class="msg them"><span class="who">朋友</span>咦？陳小明不是才離會兩個月？他怎麼能找你籌備新分會？</div><div class="verdict-box bad"><b>✕ 落人口實了。</b>一句無心的話，就讓剛離會的夥伴被質疑偷跑。標準 SOP：一律回答該分會的董事顧問。</div>`)+
   `<button class="btn sm" data-w="re" style="margin-top:14px">再演練一次</button>`;
});
whoChat();

/* ---- templates ---- */
const W={cool:"離會未滿半年",new:"新人・滿半年",member:"在籍會員",assoc:"協會幹部"};
const TPLS=[
 {code:"A",who:["cool"],title:"被邀請去 BNI 當來賓",scene:"LINE 文字回覆｜最常遇到",tip:"重點：前會員身分＋半年規範＋生意照常。",
  text:"【稱呼】您好，謝謝您想到我，真的很感謝！\n不好意思，我是【原分會名稱】的前會員，離會還不滿半年。\n依照台灣 BNI 的規範，離會有半年的冷卻期，這半年內我不參加任何 BNI 活動，包含當來賓、當代理人，也不會加入任何籌備會或分會。\n等冷卻期滿（【冷卻期滿日】之後），我們再好好聊！平常生意上的往來，隨時歡迎找我 🙏"},
 {code:"A2",who:["cool"],title:"口頭版：一句話回覆",scene:"當面或電話被邀請時",tip:"不需要多解釋，語氣保持感謝。",
  text:"謝謝你的邀請！我離會還不滿半年，根據台灣 BNI 的規範，離會半年內不參加任何 BNI 活動，包含籌備會、當來賓或當代理人。等半年後我們再約！"},
 {code:"B",who:["cool"],title:"被請託當代理人",scene:"以前的夥伴請你幫忙代理",tip:"拒絕代理，但主動提供其他幫忙。",
  text:"【稱呼】謝謝你信任我！\n不過我離開【原分會名稱】還不滿半年，依照台灣 BNI 的冷卻期規範，這半年內不能擔任任何分會的代理人，也不出席例會。\n建議你找分會裡其他夥伴或你的協力團隊幫忙代理喔。生意上需要我的地方，一樣隨時說！"},
 {code:"C",who:["cool"],title:"被邀請加入籌備會／新分會",scene:"有人找你一起籌備或加入分會",tip:"表達感謝與意願，但時間點放在冷卻期滿之後。",
  text:"謝謝你看得起我，這份心意我記下了 🙏\n我目前離會還不滿半年，依照台灣 BNI 的規範，冷卻期內不加入任何籌備會、不掛名，也不參加籌備活動。\n我希望未來如果再回到 BNI，是光明正大、不落人口實的。冷卻期滿後（【冷卻期滿日】），我們再正式談！"},
 {code:"D",who:["cool"],title:"對方說「根本沒人在遵守」",scene:"面對質疑：其他區域都在邀未滿半年的人",tip:"不評論別人，只講自己的原則。",
  text:"別人、別的區域怎麼做，我管不著。\n我只希望未來如果有機會再加入 BNI，是光明正大、不落人口實的，不會讓人覺得我偷跑或投機取巧。\n我們一切按照政策與規範來，時間到了，光明正大重新回到 BNI 的行列。"},
 {code:"E",who:["cool"],title:"對方提議「先私下組團隊」",scene:"這半年私底下找人、籌備，期滿再正式加入",tip:"邏輯成立，但要拿掉「BNI」字眼，改用協會名義。",
  text:"這個想法我很認同！找對的人、組好團隊本來就需要時間。\n只是這半年我不參加任何 BNI 活動，所以我們聊的就是一般的商業合作和組團隊，不用掛 BNI 的名義。\n我目前在【協會名稱】交流，那裡平常有一對一咖啡會議，每週也有固定的早晨線上交流，歡迎你一起來認識更多老闆，我們邊做生意、邊找志同道合的夥伴。"},
 {code:"G",who:["cool"],title:"其他分會遞出橄欖枝",scene:"對方說「半年後歡迎你來我們分會」",tip:"商業上完全合理，感謝並記下時間即可。",
  text:"謝謝你的邀請，也謝謝你對我的肯定！\n我離會還不滿半年，依照規範這段時間不參加任何 BNI 活動。冷卻期滿後（【冷卻期滿日】），我很樂意再跟你聊聊。\n這段時間生意上有需要彼此的地方，隨時聯絡！"},
 {code:"L",who:["cool"],title:"自我介紹（離會未滿半年）",scene:"講座、協會、商務場合自我介紹",tip:"只能說「曾經」，不能說現在所屬。",
  text:"大家好，我是【姓名】，從事【產業】，曾經是【原分會名稱】的夥伴。"},
 {code:"F",who:["member"],title:"在籍會員邀請離會夥伴參加非 BNI 活動",scene:"協會講座、課程、外部聚會",tip:"清楚說明「這不是 BNI 的活動」。",
  text:"【稱呼】好久不見！\n【日期】在【協會名稱／講座名稱】有一場【主題】，是協會辦的交流活動，不是 BNI 的活動，現場有不少各行業的老闆，覺得你會很有收穫。\n方便的話一起來，我幫你留位置 😊"},
 {code:"H",who:["assoc","cool"],title:"協會邀約：一起組團隊",scene:"邀請朋友加入協會、一起組隊",tip:"協會版標準邀請話術，全程不提 BNI。",
  text:"【稱呼】您好！我目前在【協會名稱】組一個商務團隊，覺得我們彼此很有合作空間，想邀請您一起來。\n協會平時會用線上或實體的方式約一對一咖啡會議，每週也有固定的早晨線上交流，都是認識各行業老闆的好機會。\n這週方便找個時間跟您喝杯咖啡（線上也可以），跟您聊聊嗎？"},
 {code:"I",who:["assoc","cool","member"],title:"一對一咖啡會議邀約",scene:"約時間｜給選項，請對方回數字",tip:"不問「哪天有空」，給 2–3 個時段選數字。",
  text:"【稱呼】早安！想跟您約一場 30 分鐘的一對一咖啡會議，互相了解彼此的事業，以及目前在找什麼樣的客戶與合作夥伴。\n以下時段請直接回數字就好：\n1️⃣ 【11/10（二）08:00–08:30】\n2️⃣ 【11/11（三）20:00–20:30】\n3️⃣ 【11/12（四）08:00–08:30】\n線上或約咖啡廳都可以，看您方便 ☕"},
 {code:"N",who:["assoc"],title:"協會早晨線上例會通知",scene:"每週固定發布",tip:"註明是協會活動，用代號分會名稱。",
  text:"【協會名稱】｜【第一分會】早晨線上交流\n📅 每週【二】早上【07:00–08:30】\n💻 線上會議室：【會議連結】\n\n歡迎帶朋友一起來認識各行業的老闆（本活動為協會交流活動）。"},
 {code:"J",who:["new"],title:"被問「是誰邀請你加入籌備會的？」",scene:"僅限完全新人、離會滿半年者",tip:"正式邀請與入會面談請由董事顧問實際完成，這句話才是事實。",
  text:"是我們【籌備會名稱】的董事顧問【陳佩君／陳宜璟】正式邀請我，也跟我做了入會面談。"},
 {code:"K",who:["new"],title:"自我介紹（新人／離會滿半年）",scene:"對外說明所屬籌備會",tip:"可以正當說出所屬籌備會。",
  text:"大家好，我是【姓名】，從事【產業】，目前是大台南南區【籌備會名稱】的籌備會會員。"},
 {code:"M",who:["new","cool"],title:"冷卻期滿，正式歸隊",scene:"在新籌備會／分會群組自我介紹",tip:"強調「按照規範、光明正大」。",
  text:"各位夥伴好！我是【姓名】，從事【產業】。\n我離開【原分會名稱】已滿半年，冷卻期在【冷卻期滿日】結束。\n今天起正式加入【籌備會／分會名稱】，一切按照規範、光明正大回到 BNI 的行列，接下來請大家多多指教 🙏"}
];
let tplFilter="all";
function renderTpls(){
  $("#tplCountChip").textContent=TPLS.length+" 則 LINE 範本";
  $("#tpls").innerHTML=TPLS.map(t=>{
    const text=FILL_DATE?t.text.replaceAll("【冷卻期滿日】",FILL_DATE):t.text;
    const hide=tplFilter!=="all"&&!t.who.includes(tplFilter);
    return `<article class="tpl${hide?" hide":""}"><header><div class="code">${t.code}</div><div><h3>${esc(t.title)}</h3><div class="scene">${esc(t.scene)}</div></div></header><div class="who">${t.who.map(w=>`<span class="${w}">${W[w]}</span>`).join("")}</div><pre>${mark(text)}</pre><footer><span class="tip">${esc(t.tip)}</span><button class="copy" data-copy-tpl="${t.code}">複製</button></footer></article>`}).join("");
  TPLS.forEach(t=>{t._text=FILL_DATE?t.text.replaceAll("【冷卻期滿日】",FILL_DATE):t.text});
}
$("#tplFilter").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;tplFilter=b.dataset.f;$$("#tplFilter button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderTpls()});

/* ---- FAQ + bot rules ---- */
const FAQ=[
 ["冷卻期從哪一天開始算？","從離會生效日起算 6 個月。確切日期請以所屬區域執行董事的確認為準，上面的計算器可以幫你先抓出日期。"],
 ["冷卻期內，可以聯絡以前分會的夥伴嗎？","可以。那些老闆不是任何人的資產，人脈是共有共享的。正常往來、談生意都是你的自由，只是不參加任何 BNI 活動。"],
 ["在籍會員可以邀請離會夥伴參加活動嗎？","可以，只要是非 BNI 的活動：協會聚會、講座、課程、扶輪社或獅子會的場合都沒問題。邀請時清楚說明「這不是 BNI 的活動」。"],
 ["私下聊組團隊，算不算違規？","不算。兩個人本來就可能合作，組團隊、找人、商業合作是一般商業行為。關鍵是拿掉「BNI」字眼，不涉及任何 BNI 名詞，也不用 BNI 名義找人。"],
 ["為什麼要成立協會？","協會不是 BNI 的組織，不受冷卻期限制。組建團隊本來就需要約半年，剛好和冷卻期重疊：期滿後，團隊從協會獨立成正式的線上分會，創始人也能合規加入。"],
 ["我招募的隊員可以先加入籌備會嗎？","如果他是完全新人，或離會已超過半年，可以直接填寫入會申請書成為籌備會會員。只有離會未滿半年的創始人本人不能掛名。"],
 ["新人被問「誰邀請你的」，為什麼要回答董事顧問？","避免說出離會未滿半年的夥伴名字而落人口實。請由董事顧問實際完成正式邀請與入會面談，這樣的回答才是事實。只有新人或離會滿半年的人會用到這句話。"],
 ["之後的正式分會會在什麼時間開會？","協會獨立出去的每一個 BNI 正式分會都是線上分會，固定在週二、週三、週四或週五其中一個早上開會。"]
];
$("#faqList").innerHTML=FAQ.map(f=>`<details class="acc"><summary>${esc(f[0])}</summary><div class="body">${esc(f[1])}</div></details>`).join("");
$("#botRules").textContent=`【BNI 冷卻期・標準回應邏輯】
一、先判斷對方身分
1. 離會未滿半年 → 套用「第一條鐵律」。
2. 離會超過半年 → 自由之身，可加入任何分會或籌備會。
3. 完全新人（從未加入）→ 沒有冷卻期，可填寫入會申請書加入籌備會。

二、第一條鐵律（離會未滿半年，一字不差）
「根據台灣 BNI 的規範，離會半年內不參加任何 BNI 活動，包含籌備會、當來賓或當代理人。」

三、離會未滿半年：可以 / 不可以
不可以：當來賓、當代理人、加入或掛名籌備會與分會、參加任何 BNI 活動、用 BNI 名義私下找人、自稱現任會員。
可以：聯絡舊人脈談生意、參加扶輪社／獅子會／協會／講座、加入協會與一對一咖啡會議、私下談組團隊（不提 BNI）。
自我介紹只能說：「我曾經是【原分會名稱】的夥伴。」

四、被質疑「沒人在遵守」
回答：「別人區域怎麼做我管不著。我希望未來如果有機會再加入 BNI，是光明正大、不落人口實的。我們一切按照政策與規範來，光明正大重新回到 BNI 的行列。」

五、被提議「先私下組團隊」
邏輯成立。半年內不參加任何 BNI 活動；私下談組團隊屬一般商業行為，必須拿掉「BNI」字眼，建議以協會名義進行。

六、新人／離會滿半年者被問「誰邀請你加入籌備會」
一律回答該分會的董事顧問（正式邀請與面談由董事顧問完成）。離會未滿半年者不適用。

七、協會規則
平時不定時、不定點的線上或實體咖啡會議皆可；正式例會固定每週一個早晨線上進行；獨立後的 BNI 正式分會皆為線上分會，固定週二至週五其中一個早上。`;

/* =====================================================================
   VIEW 2 — 邀約技巧
===================================================================== */
const SCRIPTS=[
 {k:"bad",t:"「陳總，我們公司推出新方案，想跟您匯報一下。」",hr:128,os:"又是壞消息，想推銷！找個理由掛電話……"},
 {k:"bad",t:"「陳總，我這個月業績還差一點，可以幫我一下嗎？」",hr:121,os:"你缺業績，想掏走我口袋裡的錢。"},
 {k:"bad",t:"「陳總，請問您現在有沒有空？我想跟您介紹我們的產品。」",hr:116,os:"沒空。而且我知道你要推銷什麼。"},
 {k:"good",t:"「陳總，我身邊有位冷氣大廠老闆正急需優質裝潢師傅，我第一時間就想到您。」",hr:76,os:"咦？有人要介紹生意給我？快說快說！"},
 {k:"good",t:"「陳總，想不想一次認識幾十位不同行業的老闆，讓您的品牌有更多曝光機會？」",hr:80,os:"這聽起來對我的事業有幫助，可以聽聽看。"},
 {k:"good",t:"「我沒有要推銷任何產品，也沒有要您加入任何組織，我只是想為您介紹生意與曝光。」",hr:74,os:"他什麼都不要，只想幫我？那我願意聊。"}
];
$("#scriptList").innerHTML=SCRIPTS.map((s,i)=>`<button class="${s.k}" data-s="${i}" aria-pressed="false"><b style="display:block;font-size:20px;color:${s.k==="bad"?"var(--red)":"var(--ok)"}">${s.k==="bad"?"壞消息話術":"好消息話術"}</b>${esc(s.t)}</button>`).join("");
let hrTimer;
$("#scriptList").addEventListener("click",e=>{
  const b=e.target.closest("button[data-s]"); if(!b) return; const s=SCRIPTS[+b.dataset.s];
  $$("#scriptList button").forEach(x=>x.setAttribute("aria-pressed",x===b));
  const sc=$("#screen"); sc.classList.remove("good","bad"); sc.classList.add(s.k);
  $("#os").textContent="內心 OS：「"+s.os+"」";
  const el=$("#hr"); let v=+el.textContent; clearInterval(hrTimer);
  hrTimer=setInterval(()=>{v+=Math.sign(s.hr-v)*Math.max(1,Math.round(Math.abs(s.hr-v)/6)); el.textContent=v; if(v===s.hr) clearInterval(hrTimer)},40);
});

const STEPS=[
 {n:"試探需求",h:"步驟一：試探需求與引導意願",say:"「某某老闆，最近事業發展順利嗎？想不想讓你的品牌有更多曝光機會，或者一次結識幾十位不同行業的老闆人脈？」",p:"在日常聊天裡自然拋出問句。90% 以上的創業者都會給正向回應。"},
 {n:"秀軍火庫",h:"步驟二：展現團隊肌肉",say:"「太好了！我目前在一個高規格的商務團隊，裡面有超過 60 種不同產業的企業主。我找個機會帶你去認識這群優秀的老闆。」",p:"舉出團隊裡具體、有分量的產業代表，讓對方看見你背後的資源。",img:"IMG-015"},
 {n:"敲定日期",h:"步驟三：順暢敲定聚會日期",say:"「我們團隊固定在每週【二】舉行商務交流。下週【二】早上你有空嗎？我幫你安排專屬引見。」",p:"先定星期，再談具體時段，避免對方因為突然聽到「早起」而本能抗拒。"},
 {n:"化解顧慮",h:"步驟四：化解時間顧慮並說明準備事項",say:"「不只是你，現場有七八十位很有實力的企業家都準時早起出席，這就是這個圈子的氣場。你不用有負擔，我只是邀請你來參訪體驗一次；未來要不要每週早起，等你參訪後自己評估決定。」",p:"接著給清楚的準備指令：名片（一般分會 30–50 張、大型分會 80–90 張）、1 分鐘自我介紹、正式商務服裝，並誠懇預告場地與餐費（約 350–600 元）。線上分會則改為電子名片，並提前上線測試設備。"},
 {n:"會前提醒",h:"步驟五：會前提醒與提前半小時抵達",say:"「既然特地撥空出席，建議你 6 點半提前到，我會親自陪你一對一認識夥伴，讓你在正式開會前先建立連結。」",p:"會議前兩天、前一天各做一次溫馨確認。"}
];
$("#stepTabs").innerHTML=STEPS.map((s,i)=>`<button role="tab" aria-selected="${i===0}" data-st="${i}"><i>${i+1}</i>${s.n}</button>`).join("");
function renderStep(i){
  const s=STEPS[i]; $("#stepBody").innerHTML=`<div class="card"><h3 style="font-size:30px">${s.h}</h3><div class="say">${mark(s.say)}</div><p>${esc(s.p)}</p>${s.img?`<figure style="margin:16px 0 0"><div class="ph" data-img="${s.img}" style="--ar:16/9;--c:#6f5a45"></div></figure>`:""}<div class="out-bar"><button class="copy" data-copy-text="${esc(s.say.replace(/[「」]/g,""))}">複製話術</button>${i<STEPS.length-1?`<button class="btn sm" style="margin-left:10px" data-next="${i+1}">下一步 →</button>`:""}</div></div>`;
  $$("#stepBody .ph[data-img]").forEach(fillPh);
  $$("#stepTabs button").forEach(b=>b.setAttribute("aria-selected",+b.dataset.st===i));
}
$("#stepTabs").addEventListener("click",e=>{const b=e.target.closest("button");if(b)renderStep(+b.dataset.st)});
$("#stepBody").addEventListener("click",e=>{const b=e.target.closest("[data-next]");if(b)renderStep(+b.dataset.next)});
renderStep(0);

function genScript(){
  const f=Object.fromEntries(new FormData($("#genForm"))), assoc=f.mode==="assoc";
  const org=assoc?"我們協會裡的商務團隊":"我們 BNI 分會";
  const open={biz:`${f.name}您好！`,strong:`${f.name}，有件事我第一個就想到您！`,thanks:`${f.name}，一直很感謝您過去的支持！`}[f.tone];
  const body=`${open}\n${f.asset}。\n他特別交代：要找在${f.area}、從業${f.years}、真正有實力的${f.job}，而且每個產業只找一位。\n我心裡第一個浮現的就是您。\n`;
  const close=assoc
    ?`這不是推銷，也不是要您加入任何組織。我想約您來一場一對一咖啡會議（線上也可以），先讓您認識他，也認識${org}其他各行業的老闆。\n下週二早上或週三晚上，哪個時段比較方便？`
    :`我沒有要推銷任何東西，只是想為您介紹生意。${org}每週【二】早上固定開商務交流，現場有六十多位各行業的老闆。\n下週【二】早上我幫您安排專屬引見，您方便嗎？`;
  const extra=f.tone==="thanks"?"\n也算是我一點小小的回饋 🙏":"";
  $("#genOut").textContent=body+close+extra;
}
$("#genForm").addEventListener("input",genScript); genScript();

const TEN=[
 ["「不要最大」哲學","滿腦子想成交，對話充滿壓迫感。","「我沒有要推銷，也沒有要你加入任何組織，只想為你介紹生意與曝光。」拋棄索取心態，便立於不敗之地。"],
 ["專屬條件篩選","宣稱「適合所有人」，結果面目模糊。","刻意設定三、四個門檻（年資、證照、區域），讓對方自覺是萬中選一。"],
 ["越忙的老闆越需要來","「他太忙了，不可能早起開會。」","忙到分身乏術，正是缺乏系統與幹部的徵兆，他最需要學會授權與借力。"],
 ["送出好消息","打電話時想著自己的業績。","每通電話的目的，是為對方引薦客戶或資源。你來電等於帶來生意。"],
 ["圈子決定身價","靠學歷、證照、口才說服客戶。","客戶看的是你平常跟誰在一起。背後站著數十位企業主，格局瞬間升級。"],
 ["無需事前協調的底氣","轉介要反覆喬時間，熱情被消磨。","每週固定、全員出席的紀律，讓你可以直接承諾「某天早上帶你見到他」。"],
 ["價值前置","直接向陌生店家推銷自己。","先在會內找好配套夥伴，帶著成熟方案去為店家賦能，翻轉談判位階。"],
 ["迪士尼樂園比喻","執著來賓有沒有當場入會。","你只是帶朋友進樂園，他會自己探索；就算自己不適合，也可能引薦家人、客戶或夥伴。"],
 ["敢問「為什麼沒申請」","沒簽單就擱置，怕被說死纏爛打。","48 小時內誠懇回訪，挖出誤解制度等假性障礙，並累積成分會的大數據。"],
 ["邀約力是元能力","邀約是基層業務的工作。","邀約是企業家凝聚人才、吸引資源的最高級能力，能邀數百人者在任何產業都如魚得水。"]
];
$("#tenFlips").innerHTML=TEN.map((t,i)=>`<button class="flip" aria-pressed="false"><div class="inner"><div class="face"><div class="n">${String(i+1).padStart(2,"0")}</div><h4>${esc(t[0])}</h4><p class="muted">傳統盲點：${esc(t[1])}</p><span class="hint">翻開看反直覺邏輯 →</span></div><div class="face back"><h4>${esc(t[0])}</h4><p>${esc(t[2])}</p><span class="hint">← 翻回來</span></div></div></button>`).join("");
document.addEventListener("click",e=>{const f=e.target.closest(".flip");if(!f)return;const on=f.getAttribute("aria-pressed")!=="true";f.setAttribute("aria-pressed",on);if(f.closest("#sevenFlips")){f.dataset.seen=1;$("#sevenCount").textContent=$$("#sevenFlips .flip[data-seen]").length}});

/* ---- 6-week kanban + roster (localStorage) ---- */
const KB=[
 ["W-6","戰略定位",["確立專講主題與核心引薦訴求","列出三大邀約名冊：感恩客戶、協力廠商、VIP"]],
 ["W-5","內部暖身",["和秘書、行銷組完成演講 EDM 與宣傳海報","在例會預告，請夥伴協助鏈結外部產業"]],
 ["W-4","感恩客戶",["親自拜訪核心客戶，保留 VIP 席位","確認出席並發送正式邀請函"]],
 ["W-3","協力廠商",["拜訪供應商與合作夥伴，邀請見證合作","確認廠商出席名單"]],
 ["W-2","VIP 攻堅",["聯繫長期想合作的大客戶，以專講為正式邀請","化解推銷抗拒，鎖定出席"]],
 ["W-1","席位鎖定",["逐一電話確認名單、名片、服裝與 6:30 抵達","提交 VIP 名冊給來賓接待組，安排對口大使"]],
 ["當日","極致綻放",["展現專業演講，逐一引見來賓","會後啟動 48 小時回訪"]]
];
const LS="bni-sop-v1"; let store={}; try{store=JSON.parse(localStorage.getItem(LS))||{}}catch(e){}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(store))}catch(e){}};
store.kb=store.kb||{}; store.roster=store.roster||[{n:"王總（感恩客戶）",c:"A",s:"invited"},{n:"李經理（冷氣廠商）",c:"B",s:"confirmed"},{n:"張董（VIP）",c:"C",s:"identified"}];
$("#kanban").innerHTML=KB.map((c,ci)=>`<div class="col"><div class="wk">${c[0]}</div><h4>${c[1]}</h4>${c[2].map((t,ti)=>`<label><input type="checkbox" data-k="${ci}-${ti}" ${store.kb[ci+"-"+ti]?"checked":""}>${esc(t)}</label>`).join("")}</div>`).join("");
function kbUpdate(){const all=$$("#kanban input"),d=all.filter(x=>x.checked).length;$("#kbDone").textContent=d;$("#kbTotal").textContent=all.length;$("#kbBar").style.width=(d/all.length*100)+"%"}
$("#kanban").addEventListener("change",e=>{store.kb[e.target.dataset.k]=e.target.checked;save();kbUpdate()}); kbUpdate();
const ST={identified:"已列入名冊",invited:"已發正式邀請",confirmed:"已確認 6:30 抵達",attended:"已出席"};
function renderRoster(){
  $("#roster").innerHTML=store.roster.map((g,i)=>`<div class="roster-row" data-i="${i}"><input aria-label="來賓姓名" data-f="n" value="${esc(g.n)}"><select aria-label="類別" data-f="c">${["A","B","C"].map(c=>`<option value="${c}" ${g.c===c?"selected":""}>${c} 類</option>`).join("")}</select><select aria-label="狀態" data-f="s">${Object.entries(ST).map(([k,v])=>`<option value="${k}" ${g.s===k?"selected":""}>${v}</option>`).join("")}</select><button aria-label="刪除">刪除</button></div>`).join("");
  const n=store.roster.length, ok=store.roster.filter(g=>g.s==="confirmed"||g.s==="attended").length;
  $("#rate").textContent=n?Math.round(ok/n*100)+"%":"0%";
}
$("#roster").addEventListener("input",e=>{const r=e.target.closest(".roster-row");if(!r||!e.target.dataset.f)return;store.roster[+r.dataset.i][e.target.dataset.f]=e.target.value;save();if(e.target.tagName==="SELECT")renderRoster()});
$("#roster").addEventListener("click",e=>{if(e.target.tagName!=="BUTTON")return;const r=e.target.closest(".roster-row");store.roster.splice(+r.dataset.i,1);save();renderRoster()});
$("#addGuest").onclick=()=>{store.roster.push({n:"",c:"A",s:"identified"});save();renderRoster();$("#roster .roster-row:last-child input").focus()};
renderRoster();

/* =====================================================================
   VIEW 3 — 來賓回訪
===================================================================== */
const WD=["週日","週一","週二","週三","週四","週五","週六"];
function win(){
  const d=+$("#mDay").value, t=$("#mTime").value||"07:00";
  $("#window").innerHTML=`<div class="hot"><b>${WD[d]}</b>例會 ${t} 後當天：記憶最鮮明</div><div class="hot"><b>${WD[(d+1)%7]}</b>全天：黃金時段</div><div class="edge"><b>${WD[(d+2)%7]} 08:30 前</b>48 小時最後期限</div><div class="cold"><b>之後</b>熱情冷卻，對話回到高摩擦</div>`;
}
$("#mDay").addEventListener("change",win); $("#mTime").addEventListener("input",win); win();

$("#qs").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return; const on=b.getAttribute("aria-pressed")!=="true";
  $$("#qs button").forEach(x=>x.setAttribute("aria-pressed",on&&x===b)); const L=$("#lines");
  L.classList.toggle("focus",on); $$("p",L).forEach(p=>p.classList.toggle("lit",on&&p.dataset.a.split(" ").includes(b.dataset.q)));
});

const OBJ=[
 {tag:"太忙，無法每週出席",diag:"誤以為「絕對不能請假」，怕出差或突發狀況違規。",say:"陳總，非常感謝您坦誠相告，這代表您是一位極具責任感的老闆！我們可能在現場沒有為您說明清楚——組織並非要求鋼鐵般的絕對全勤，創業過程中難免會遇到出差、緊急狀況、家人照料。在制度設計上，每六個月的週期內，允許至多三次的突發缺席。現場您看到的數十位老闆，每一位都曾請過假；正因為這個合理的出勤規範，這個圈子才有極高的互信。如果規範允許半年請假三次，以您的時間規劃，是否就完全具備申請資格了呢？"},
 {tag:"已經參加太多社團",diag:"把商務引薦組織和傳統聯誼社團混為一談，怕應酬、捐款、選舉。",say:"陳總，太敬佩您在各大社團的貢獻了！正因為您參與過許多社團，我更想說明：我們不是傳統社團，兩者是互補的。在傳統社團裡大談生意往往不合時宜；在我們這裡，不談生意才奇怪。我們沒有繁冗的應酬、不需飲酒、不推捐款攀比，也沒有爭奪會長的紛擾，只聚焦每週固定的早晨，用專業互助引薦具體商機。我們很多夥伴同時是扶輪社或獅子會的幹部，在這裡拓展業務後，反而更有餘裕投入公益。這不是增加您的社交負擔，而是為您的事業打造專屬的引薦引擎。"},
 {tag:"有人私下拉我聽說明會",diag:"遇到其他訪客私下推廣別的項目，誤以為整個平台是傳直銷。",say:"陳總，非常感謝您及時告訴我這件事！我們是嚴格規範商業行為的專業機構，會員之間引薦合作，絕對不涉及任何上下線抽成或佣金制度。請問那位人士的大名是？……陳總，經查證，此人當天和您一樣是受邀參訪的外部訪客，並不是我們正式審核通過的會員。我們分會最重視誠信商譽，任何不當推銷都是嚴格禁止的。若因為一位未經審核的訪客而誤解了整個團隊，那真的太可惜了。誠摯邀請您再以 VIP 身分深入了解我們的文化。"},
 {tag:"會費加餐費，划算嗎？",diag:"把費用當成純消費，沒看到跨產業團隊的長期槓桿。",say:"陳總，精打細算每一筆投資報酬率，是完全正確的思維！我們一起算這筆帳：一整年的總支出，放在行銷端大概只夠刊登幾天網路廣告或印傳單。在這裡，它換到的是六十位各產業老闆整整一年、每週固定為您的事業找引薦。就算一整年只成功對接一件中大型專案，毛利往往就足以覆蓋數倍的年費；更何況您還能和律師、會計師、行銷顧問日常交流。這不是成本支出，而是性價比最高的人脈槓桿投資。"},
 {tag:"剛拆夥／轉型，沒有合適產業",diag:"事業處於動盪期，覺得沒有成熟產品可推廣。",say:"陳總，非常感謝您的信任，願意跟我分享這段經歷。做事業難免經歷合夥調整或轉型，越是重新出發的關鍵時刻，越不能讓自己孤立無援。我們這裡有數十位身經百戰的創業夥伴，大家看重的是您的誠信人品與專業能力，而不是一時的企業規模。即使目前暫時沒有獨立公司，您也能以專業顧問或新項目的身分和夥伴合作。此時融入一個正向的高能量圈子，正是重整資源、快速再起的最佳跳板。"},
 {tag:"去過別的分會，體驗不好",diag:"在管理不良的分會有過不好的參訪經驗，以偏概全。",say:"陳總，我非常理解您的感受，換作是我也會失望！不過就像不同加盟店的服務品質有差異，分會的氛圍完全取決於領導團隊的文化與把關標準。我們分會多年來貫徹「說真話、重承諾、重品質」，若有人做出傷害分會聲譽的行為，團隊會立即輔導。誠懇邀請您放下過去在別處的不愉快，給彼此一次機會，親自看看一個有格局的團隊是怎麼運作的。"}
];
$("#objList").innerHTML=OBJ.map((o,i)=>`<details class="acc"><summary>異議 ${i+1}：「${esc(o.tag)}」</summary><div class="body"><div class="diag"><b>心理診斷：</b>${esc(o.diag)}</div><div class="say">${esc(o.say)}</div><button class="copy" data-copy-text="${esc(o.say)}">複製拆招話術</button></div></details>`).join("");

/* ---- branching follow-up game ---- */
const OPEN=[
 ["「陳總您好，最近天氣變好多喔，您那邊生意還好嗎？我們那天……嗯……就是想說……」",false,"支支吾吾寒暄太久，陳總不耐煩：「不好意思，我在忙。」掛斷了。"],
 ["「陳總，請問您考慮得怎麼樣？要不要加入我們？」",false,"一開口就逼決定，陳總啟動防禦：「我再想想。」掛斷了。"],
 ["「陳總您好，我是週二在【分會名稱】陪伴您的接待專員【姓名】。您在問卷中提到想對接裝潢設計人脈，依規定我想向您做一通三分鐘的參訪回饋，請問現在方便嗎？」",true,"身分、原因、問卷內容、三分鐘，一次說清楚。陳總：「好啊，你說。」"],
 ["「喂？陳總嗎？您有空嗎？」",false,"對方完全不知道你是誰，也不知道要聊多久：「你哪位？」……掛斷了。"]
];
const ASK=[
 ["「那您覺得我們分會怎麼樣？」",false,"太籠統，陳總客氣地說「都不錯啊」，你拿不到任何真實資訊。"],
 ["「陳總，您在問卷中提到希望事業更上層樓，也想對接相關資源；我很好奇，究竟是什麼原因，讓您當天沒有想要提交入會申請呢？」",true,"誠懇、好奇、引用對方的話。陳總願意說出真實原因。"],
 ["「是不是我們哪裡做得不好？」",false,"把焦點放在自己，對方只好安慰你，真正的障礙還是藏著。"]
];
function tree(stage,data){
  const c=$("#treeChat");
  if(stage===0){c.innerHTML=`<div class="kicker">第一關 · 通話前 10 秒</div><div class="msg them"><span class="who">陳總</span>喂，您好？</div><div class="choices">${OPEN.map((o,i)=>`<button data-t="o${i}">${esc(o[0])}</button>`).join("")}</div>`;return}
  if(stage===1){c.innerHTML=`<div class="kicker">第二關 · 敢問為什麼</div><div class="msg them"><span class="who">陳總</span>好啊，你說。</div><div class="msg them"><span class="who">陳總</span>那天感覺還不錯，大家都很早起。</div><div class="choices">${ASK.map((o,i)=>`<button data-t="a${i}">${esc(o[0])}</button>`).join("")}</div>`;return}
  if(stage===2){const o=OBJ[data];c.innerHTML=`<div class="kicker">第三關 · 拆招</div><div class="msg them"><span class="who">陳總</span>老實說，我是覺得……「${esc(o.tag)}」。</div><p style="font:700 21px var(--serif);margin:12px 0 0">他心裡真正的障礙是什麼？</p><div class="choices">${shuffle(OBJ.map((x,i)=>i)).slice(0,3).concat(data).filter((v,i,a)=>a.indexOf(v)===i).sort(()=>Math.random()-.5).map(i=>`<button data-t="d${i}" data-ans="${data}">${esc(OBJ[i].diag)}</button>`).join("")}</div>`;return}
}
function shuffle(a){return a.sort(()=>Math.random()-.5)}
$("#treeChat").addEventListener("click",e=>{
  const b=e.target.closest("button[data-t]"); if(!b) return; const t=b.dataset.t, k=t[0], i=+t.slice(1), c=$("#treeChat");
  if(t==="re"){tree(0);return}
  if(k==="o"){const o=OPEN[i]; if(o[1]){c.insertAdjacentHTML("beforeend",`<div class="verdict-box good">✓ ${esc(o[2])}</div><button class="btn sm primary" data-t="n1" style="margin-top:12px">進入第二關 →</button>`);$$(".choices button",c).forEach(x=>x.disabled=true)} else {c.insertAdjacentHTML("beforeend",`<div class="verdict-box bad">✕ ${esc(o[2])}</div>`);b.disabled=true}}
  if(t==="n1") tree(1);
  if(k==="a"){const o=ASK[i]; if(o[1]){c.insertAdjacentHTML("beforeend",`<div class="verdict-box good">✓ ${esc(o[2])}</div><button class="btn sm primary" data-t="n2" style="margin-top:12px">進入第三關 →</button>`);$$(".choices button",c).forEach(x=>x.disabled=true)} else {c.insertAdjacentHTML("beforeend",`<div class="verdict-box bad">✕ ${esc(o[2])}</div>`);b.disabled=true}}
  if(t==="n2") tree(2,Math.floor(Math.random()*OBJ.length));
  if(k==="d"){const ans=+b.dataset.ans, o=OBJ[ans]; if(i===ans){$$(".choices button",c).forEach(x=>x.disabled=true);c.insertAdjacentHTML("beforeend",`<div class="verdict-box good">✓ 診斷正確！拆招話術：<div class="say" style="margin-bottom:0">${esc(o.say)}</div></div><p style="margin-top:12px"><span class="badge show">徽章：回訪終結者</span></p><button class="btn sm" data-t="re" style="margin-top:8px">再演練一次</button>`)} else {b.disabled=true;c.insertAdjacentHTML("beforeend",`<div class="verdict-box bad">✕ 不太對，再聽一次陳總說的話。</div>`)}}
});
tree(0);

/* =====================================================================
   VIEW 4 — 假設前提
===================================================================== */
const ABR=[
 {k:"他很忙",a:["「他很忙，應該不會來。」","不邀請、不追問、不爭取","優秀的人去了別的分會"],b:["「忙，正是他需要團隊與系統的理由。」","主動邀請，說明能幫他授權與借力","他來了，找到解決忙碌的方法"]},
 {k:"他不需要",a:["「他事業做這麼大，不需要人脈平台。」","不開口，憑外表替他下結論","錯過一位想做大卻沒人手的老闆"],b:["「不夠熟就先問，讓他自己決定。」","用問句試探需求","發現他正缺人才與系統"]},
 {k:"他比我厲害",a:["「他比我厲害，我不敢開口。」","退縮、說得含糊","對方感受不到你的底氣"],b:["「我是在送好消息，不是在求他。」","泰然自若地介紹團隊資源","對話位階對等，他願意來看看"]}
];
let abrI=0, abrFlip=false;
$("#abrCase").innerHTML=ABR.map((c,i)=>`<button data-c="${i}" aria-pressed="${i===0}">${c.k}</button>`).join("");
function renderAbr(){const c=ABR[abrI], v=abrFlip?c.b:c.a; $("#abrA").textContent=v[0];$("#abrB").textContent=v[1];$("#abrR").textContent=v[2];$("#abrBox").classList.toggle("flipped",abrFlip);$("#abrFlip").textContent=abrFlip?"換回原本的假設":"換一個假設"}
$("#abrCase").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;abrI=+b.dataset.c;abrFlip=false;$$("#abrCase button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderAbr()});
$("#abrFlip").onclick=()=>{abrFlip=!abrFlip;renderAbr()}; renderAbr();

$("#teslaFlips").innerHTML=[["愛迪生的假設","「無解」","既然無解，就不會再找方法。問題在那個維度上永遠無解。"],["特斯拉的假設","「有解」","相信有解，才會動手找出解法。符合真理的假設，萬物皆有解。"]].map(t=>`<button class="flip" aria-pressed="false"><div class="inner"><div class="face"><small class="muted" style="font-size:20px">${t[0]}</small><div class="n" style="font-size:52px">${t[1]}</div><span class="hint">點一下看結果 →</span></div><div class="face back"><h4>${t[1]}</h4><p>${t[2]}</p><span class="hint">← 翻回來</span></div></div></button>`).join("");

const SEVEN=[["他不需要。","不夠熟就先問，讓他自己決定。"],["他很忙，不會來。","忙，正是他需要團隊與系統的理由。"],["他只缺生意。","他來，是為了環境、人脈與傳承。"],["他比我厲害，我不敢。","先把自己該做的做到位。"],["他會不會加入，先算算。","只管把接待流程做到位。"],["他想加入，自己會說。","你不開口，他不好意思申請。"],["他要再看看，就算了。","敢問「為什麼」，先理解他。"]];
$("#sevenFlips").innerHTML=SEVEN.map((s,i)=>`<button class="flip" aria-pressed="false"><div class="inner"><div class="face"><small class="muted" style="font-size:20px">常見的假設 · 0${i+1}</small><h4 style="font-size:28px">「${s[0]}」</h4><span class="hint">換個角度想 →</span></div><div class="face back"><small style="font-size:20px;color:#ffcf6b">換個角度想 · 0${i+1}</small><h4 style="font-size:26px">${s[1]}</h4><span class="hint">← 翻回來</span></div></div></button>`).join("");

const EYES=[["業務的眼光","你只看到：他要不要更多生意？","對話停在「要不要買」，對方只覺得你在推銷。"],["經理的眼光","你看到：他在管理、帶人上的需要。","你開始聊人才、授權與團隊——他最頭痛的事。"],["董事長的眼光","你看到：公司文化、系統、接班與傳承。","你們談的是企業的未來，這是他最在乎、也最少人能聊的話題。"]];
function renderEyes(i){const e=EYES[i],o=$("#eyesOut");o.classList.add("fade");setTimeout(()=>{o.innerHTML=`<h3>${e[0]}</h3><p style="font:700 23px/1.5 var(--serif)">${e[1]}</p><p class="muted" style="margin:0">${e[2]}</p>`;o.classList.remove("fade")},reduce?0:180)}
$("#eyesBtns").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;$$("#eyesBtns button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderEyes(+b.dataset.e)}); renderEyes(0);

const SL=[["日常營運",40],["前線作業",30],["客戶處理",20],["休閒睡眠",76],["談人才",2]];
$("#sliders").innerHTML=SL.map((s,i)=>`<div class="sl"><span>${s[0]}</span><input type="range" min="0" max="120" value="${s[1]}" data-i="${i}" aria-label="${s[0]}（小時）"><output id="o${i}">${s[1]}</output></div>`).join("");
function audit(){
  const v=$$("#sliders input").map(x=>+x.value); v.forEach((n,i)=>$("#o"+i).textContent=n);
  const sum=v.reduce((a,b)=>a+b,0), tal=v[4], tot=$("#tot"), L=$("#light"), T=$("#lightTxt");
  tot.textContent=sum; tot.classList.toggle("bad",sum!==168);
  if(sum!==168){L.className="light";T.innerHTML=`一週只有 168 小時，你現在${sum>168?"多":"少"}了 <b>${Math.abs(sum-168)}</b> 小時。時間無法管理，只能分配。`;return}
  if(tal<3){L.className="light red";T.innerHTML=`<b>紅燈：游擊作戰模式</b><br>談人才只有 ${tal} 小時——身兼多職、缺乏系統支援。`}
  else if(tal<10){L.className="light yellow";T.innerHTML=`<b>黃燈：正在轉型</b><br>談人才 ${tal} 小時，再多撥一點時間，就能看見組織的改變。`}
  else{L.className="light green";T.innerHTML=`<b>綠燈：正規軍指揮官</b><br>談人才 ${tal} 小時，具備規模擴張的潛力。`}
}
$("#sliders").addEventListener("input",audit); audit();

/* =====================================================================
   VIEW 5 — media (click-to-load YouTube)
===================================================================== */
$("#mediaGrid").addEventListener("click",e=>{
  const b=e.target.closest("button[data-yt]"); if(!b) return;
  const f=document.createElement("iframe"); f.src=`https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
  f.allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"; f.allowFullscreen=true; f.title=b.getAttribute("aria-label");
  b.replaceWith(f);
});

/* ---------- boot ---------- */
calc(); route(false);
})();
