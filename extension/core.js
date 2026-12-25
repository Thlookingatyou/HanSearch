/* HanSearch — local query expansion and search adapters. */
(function (root) {
  "use strict";
  const engines = {
    google: {name:"Google", url:"https://www.google.com/search?q={query}", combined:true, param:"q", host:/^www\.google\.[a-z.]+$/},
    bing: {name:"Bing", url:"https://www.bing.com/search?q={query}", combined:true, param:"q", host:/^(www\.|cn\.)?bing\.com$/},
    duckduckgo: {name:"DuckDuckGo", url:"https://duckduckgo.com/?q={query}", combined:false, param:"q", host:/^(www\.)?duckduckgo\.com$/},
    baidu: {name:"Baidu", url:"https://www.baidu.com/s?wd={query}", combined:false, param:"wd", host:/^www\.baidu\.com$/},
    youtube: {name:"YouTube", url:"https://www.youtube.com/results?search_query={query}", combined:false, param:"search_query", host:/^www\.youtube\.com$/},
    bilibili: {name:"Bilibili", url:"https://search.bilibili.com/all?keyword={query}", combined:false, param:"keyword", host:/^search\.bilibili\.com$/},
    zhihu: {name:"Zhihu", url:"https://www.zhihu.com/search?type=content&q={query}", combined:false, param:"q", host:/^www\.zhihu\.com$/},
    github: {name:"GitHub", url:"https://github.com/search?q={query}&type=repositories", combined:false, param:"q", host:/^github\.com$/},
    scholar: {name:"Google Scholar", url:"https://scholar.google.com/scholar?q={query}", combined:false, param:"q", host:/^scholar\.google\.com$/},
    custom: {name:"Custom website", combined:false}
  };
  const defaults = {engine:"google", mode:"combined", regional:true, autoNative:true, custom:""};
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
  const nativeHosts=new Set([
    "www.google.com","www.google.com.hk","www.google.com.tw","www.google.co.uk",
    "www.google.ca","www.google.com.au","www.google.co.jp","www.google.com.sg",
    "www.google.de","www.google.fr","www.bing.com","cn.bing.com"
  ]);
  const han=/\p{Script=Han}/u;
  // Conservative normalization: use a fixed regional-to-Mainland pipeline,
  // then generate variants in a fixed order, independent of the original script.
  function canonicalize(text,{regional=true}={}) {
    let value=String(text||"").normalize("NFC").trim().replace(/\s+/g," ");
    if(!han.test(value)) return value;
    if(regional) {
      value=convert("twp","cn",value);
      value=convert("hkp","cn",value);
    }
    return convert("t","cn",value);
  }
  function canonicalVariants(text,{regional=true}={}) {
    const base=canonicalize(text,{regional});
    if(!base) return [];
    if(!han.test(base)) return [base];
    const variants=[base,convert("cn","tw",base),convert("cn","hk",base)];
    if(regional) variants.push(convert("cn","twp",base),convert("cn","hkp",base));
    return [...new Set(variants)];
  }
  // Do not reinterpret search operators, already-expanded queries, quoted
  // phrases, or advanced input. Retain space-separated non-Han terms as-is.
  function isPlainQuery(text) {
    return typeof text==="string" && text.length<=500 && han.test(text) &&
      !/["“”()（）:：]|(?:^|\s)[+\-]|(?:^|\s)(?:OR|AND|NOT)(?:\s|$)/i.test(text);
  }
  function automaticQuery(text,settings={}) {
    const s={...defaults,...settings};
    if(!isPlainQuery(text)) return null;
    const tokens=String(text).trim().split(/\s+/);
    const parts=tokens.map(token=>{
      if(!han.test(token)) return token;
      const variants=canonicalVariants(token,s);
      if(variants.length<2) return variants[0]||token;
      return "("+variants.map(v=>'"'+v+'"').join(" OR ")+")";
    });
    const query=parts.join(" ");
    // Avoid impractically large URLs and never rewrite an unchanged search.
    return query===text.trim()||query.length>2000?null:query;
  }
  function rewriteNativeUrl(url,settings={}) {
    if(settings.autoNative===false) return null;
    let u;try{u=new URL(url);}catch(_){return null;}
    if(u.protocol!=="https:"||!nativeHosts.has(u.hostname)||u.pathname!=="/search")return null;
    const q=u.searchParams.get("q");
    const expanded=automaticQuery(q,settings);
    if(!expanded)return null;
    u.searchParams.set("q",expanded);
    // The old original-query and pagination fields should not be reused for
    // the new search, but filters such as language and vertical are retained.
    for(const k of ["oq","start","first"])u.searchParams.delete(k);
    return u.href;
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
  root.HanSearch={engines,defaults,expand,makePlan,detect,validateTemplate,canonicalize,canonicalVariants,automaticQuery,rewriteNativeUrl,nativeHosts};
})(globalThis);
