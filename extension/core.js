/* HanSearch — local query expansion and search adapters. */
(function (root) {
  "use strict";
  const engines = {
    google: {name:"Google", url:"https://www.google.com/search?q={query}", combined:true, param:"q", host:/^www\.google\.[a-z.]+$/},
    bing: {name:"Bing", url:"https://www.bing.com/search?q={query}", combined:true, param:"q", host:/^(www\.)?bing\.com$/},
    duckduckgo: {name:"DuckDuckGo", url:"https://duckduckgo.com/?q={query}", combined:false, param:"q", host:/^(www\.)?duckduckgo\.com$/},
    baidu: {name:"Baidu", url:"https://www.baidu.com/s?wd={query}", combined:false, param:"wd", host:/^www\.baidu\.com$/},
    youtube: {name:"YouTube", url:"https://www.youtube.com/results?search_query={query}", combined:false, param:"search_query", host:/^www\.youtube\.com$/},
    bilibili: {name:"Bilibili", url:"https://search.bilibili.com/all?keyword={query}", combined:false, param:"keyword", host:/^search\.bilibili\.com$/},
    zhihu: {name:"Zhihu", url:"https://www.zhihu.com/search?type=content&q={query}", combined:false, param:"q", host:/^www\.zhihu\.com$/},
    github: {name:"GitHub", url:"https://github.com/search?q={query}&type=repositories", combined:false, param:"q", host:/^github\.com$/},
    scholar: {name:"Google Scholar", url:"https://scholar.google.com/scholar?q={query}", combined:false, param:"q", host:/^scholar\.google\.com$/},
    custom: {name:"Custom website", combined:false}
  };
  const defaults = {engine:"google", mode:"combined", regional:true, custom:""};
  const cache = new Map();
  function convert(from,to,text) {
    const key=from+":"+to;
    if(!cache.has(key)) cache.set(key,root.OpenCC.Converter({from,to}));
    return cache.get(key)(text);
  }
  function expand(text,{regional=true}={}) {
    const input=String(text||"").trim();
    if(!input) return [];
    const found=new Map();
    const add=(value,label)=>{
      if (!value) return;
      if (!found.has(value)) found.set(value,{text:value,labels:[]});
      if (!found.get(value).labels.includes(label)) found.get(value).labels.push(label);
    };
    add(input,"Original");
    if(!/\p{Script=Han}/u.test(input)) return [...found.values()];
    const literal=convert("t","cn",input);
    add(literal,"Simplified");
    add(convert("cn","tw",literal),"Traditional · Taiwan");
    add(convert("cn","hk",literal),"Traditional · Hong Kong");
    if(regional) {
      // Infer possible regional source variants without dropping the typed wording.
      const bases=[...new Set([convert("twp","cn",input),convert("hkp","cn",input)])];
      for(const base of bases) {
        add(base,"Mainland vocabulary");
        add(convert("cn","twp",base),"Taiwan vocabulary");
        add(convert("cn","hkp",base),"Hong Kong vocabulary");
        add(convert("cn","tw",base),"Traditional · Taiwan");
        add(convert("cn","hk",base),"Traditional · Hong Kong");
      }
    }
    return [...found.values()];
  }
  function validateTemplate(template) {
    const value=String(template||"").trim();
    if((value.match(/\{query\}/g)||[]).length!==1) throw Error("Use exactly one {query} placeholder.");
    const u=new URL(value.replace("{query}","HANSEARCH_PLACEHOLDER"));
    if(!["https:","http:"].includes(u.protocol)||u.username||u.password||u.hostname.toUpperCase().includes("HANSEARCH_PLACEHOLDER")||(!u.pathname.includes("HANSEARCH_PLACEHOLDER")&&!u.search.includes("HANSEARCH_PLACEHOLDER"))) {
      throw Error("Use an HTTP(S) search URL with {query} in its path or query string.");
    }
    return value;
  }
  function makePlan(variants,settings={}) {
    const s={...defaults,...settings};
    const engine=engines[s.engine];
    if(!engine) throw Error("Choose a search website.");
    const words=[...new Set(variants.map(v=>typeof v==="string"?v:v.text).map(s=>s.trim()).filter(Boolean))];
    if(!words.length) return [];
    const template=s.engine==="custom"?validateTemplate(s.custom):engine.url;
    const url=q=>template.replace("{query}",encodeURIComponent(q));
    // For Boolean mode, quote each variant as an exact phrase, avoiding nested quotes.
    if(s.mode==="combined"&&engine.combined&&words.length>1) {
      const q=words.map(w=>'"'+w.replace(/["\r\n]/g," ").trim()+'"').join(" OR ");
      return [{query:q,url:url(q)}];
    }
    return words.map(query=>({query,url:url(query)}));
  }
  function detect(url) {
    try {
      const u=new URL(url);
      for(const [key,e] of Object.entries(engines)) {
        if(e.host?.test(u.hostname)&&u.searchParams.has(e.param)) return {engine:key,query:u.searchParams.get(e.param)};
      }
    } catch (_) {}
    return null;
  }
  root.HanSearch={engines,defaults,expand,makePlan,detect,validateTemplate};
})(globalThis);
