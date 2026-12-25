"use strict";
importScripts("vendor/opencc.js","core.js");
const H=HanSearch;
chrome.runtime.onInstalled.addListener(()=>{
  chrome.contextMenus.removeAll(()=>chrome.contextMenus.create({id:"hansearch-selection",title:"HanSearch selected text",contexts:["selection"]}));
});
async function search(text){
  const {settings}=await chrome.storage.local.get("settings");
  const s={...H.defaults,...settings};
  const variants=H.expand(text,s);
  let plan;
  try{plan=H.makePlan(variants,s);}catch(_){return;}
  for(let i=0;i<plan.length;i++) await chrome.tabs.create({url:plan[i].url,active:i===0});
}
chrome.contextMenus.onClicked.addListener(info=>{if(info.menuItemId==="hansearch-selection"&&info.selectionText) search(info.selectionText);});
chrome.omnibox.setDefaultSuggestion({description:"Search this query across Chinese writing systems"});
chrome.omnibox.onInputEntered.addListener(text=>search(text));
