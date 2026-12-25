"use strict";
const H=HanSearch, $=id=>document.getElementById(id);
let selected=new Set(), lastInput="", items=[];
const settings=()=>({engine:$("engine").value, mode:$("mode").value,regional:$("regional").checked,autoNative:$("autoNative").checked,custom:$("custom").value});
for(const [id,e] of Object.entries(H.engines)) {
  const o=document.createElement("option");o.value=id;o.textContent=e.name;$("engine").append(o);
}
function updatePlan(){
  const s=settings(),e=H.engines[s.engine];
  $("customwrap").hidden=s.engine!=="custom";
  $("mode").disabled=!e.combined;
  $("mode").options[0].disabled=!e.combined;
  if(!e.combined) $("mode").value="separate";
  $("count").textContent=selected.size+" selected";
  try{
    const plan=H.makePlan(items.filter(v=>selected.has(v.text)),settings());
    $("search").disabled=!plan.length;
    $("search").textContent=plan.length>1?"Open "+plan.length+" search tabs":"Search";
    $("hint").textContent=plan.length&&settings().mode==="combined"&&selected.size>1?"One search using OR between exact phrases.":plan.length>1?"Search each selected variant independently.":"Choose the variants you want to search.";
    $("error").textContent="";
  }catch(e){$("search").disabled=true;$("error").textContent=e.message;}
}
function render(reset=false){
  const query=$("query").value.trim();
  const previous=new Set(items.map(x=>x.text));
  items=H.expand(query,settings());
  if(reset||query!==lastInput) selected=new Set(items.map(v=>v.text));
  else selected=new Set(items.filter(v=>selected.has(v.text)||!previous.has(v.text)).map(v=>v.text));
  lastInput=query;
  $("variants").replaceChildren();
  if(!items.length){const p=document.createElement("p");p.className="empty";p.textContent="No query yet";$("variants").append(p);}
  for(const v of items){
    const l=document.createElement("label");l.className="variant";
    const cb=document.createElement("input");cb.type="checkbox";cb.checked=selected.has(v.text);
    cb.addEventListener("change",()=>{cb.checked?selected.add(v.text):selected.delete(v.text);updatePlan();});
    const block=document.createElement("span"),name=document.createElement("span"),note=document.createElement("span");
    name.className="vtext";name.textContent=v.text;note.className="vlabel";note.textContent=v.labels.join(" / ");
    block.append(name,note);l.append(cb,block);$("variants").append(l);
  }
  updatePlan();
}
async function save(){await chrome.storage.local.set({settings:settings()});}
$("query").addEventListener("input",()=>render(true));
$("query").addEventListener("keydown",e=>{if(e.key==="Enter"&&!$("search").disabled){e.preventDefault();$("search").click();}});
$("regional").addEventListener("change",()=>{render();save();});
$("autoNative").addEventListener("change",()=>save());
for(const id of ["engine","mode","custom"]) $(id).addEventListener(id==="custom"?"input":"change",()=>{updatePlan();save();});
$("search").addEventListener("click",async()=>{
  try {
    const plan=H.makePlan(items.filter(v=>selected.has(v.text)),settings());
    if(!plan.length)return;
    await save();
    for(let i=0;i<plan.length;i++) await chrome.tabs.create({url:plan[i].url,active:i===0});
    window.close();
  }catch(e){$("error").textContent=e.message;}
});
(async()=>{
  const {settings:s}=await chrome.storage.local.get("settings");
  const stored={...H.defaults,...s};
  $("engine").value=H.engines[stored.engine]?stored.engine:"google";
  $("mode").value=stored.mode==="separate"?"separate":"combined";
  $("regional").checked=!!stored.regional;$("autoNative").checked=stored.autoNative!==false;$("custom").value=stored.custom||"";
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    const detected=H.detect(tab?.url);
    if(detected){$("engine").value=detected.engine;if(!/\bOR\b/.test(detected.query))$("query").value=detected.query;}
  }catch(_){}
  render(true);$("query").focus();
})();
