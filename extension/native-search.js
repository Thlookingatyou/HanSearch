/* Automatically reissue plain Chinese queries on supported search pages. */
(function () {
  "use strict";
  let settings=null;
  let observedUrl="";
  function check() {
    if(!settings)return;
    const href=location.href;
    if(href===observedUrl)return;
    observedUrl=href;
    const expanded=HanSearch.rewriteNativeUrl(href,settings);
    if(expanded) location.replace(expanded);
  }
  // No DOM scraping, network API calls or query logging. Guarding the URL
  // also handles same-document navigation on search pages.
  chrome.storage.local.get("settings").then(({settings:s})=>{
    settings={...HanSearch.defaults,...s};
    check();
  }).catch(()=>{});
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=="local"||!changes.settings)return;
    settings={...HanSearch.defaults,...changes.settings.newValue};
    observedUrl="";
    check();
  });
  window.addEventListener("popstate",check);
  window.addEventListener("pageshow",check);
  setInterval(check,500);
})();
