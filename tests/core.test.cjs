const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict"),test=require("node:test");
const ctx=vm.createContext({URL,Map,Set,console});
for(const source of ["vendor/opencc.js","core.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname,"../extension",source),"utf8"),ctx);
const H=ctx.HanSearch;
const texts=(q,opts)=>Array.from(H.expand(q,opts),x=>x.text);
test("OpenCC expands characters and vocabulary",()=>{
  const v=texts("软件开发");for(const x of ["软件开发","軟件開發","軟體開發"])assert.ok(v.includes(x),x);
  const reverse=texts("人工智慧");assert.ok(reverse.includes("人工智能"));assert.equal(reverse[0],"人工智慧");
});
test("original and deduplication",()=>{const v=texts("鼠標");assert.equal(v[0],"鼠標");assert.equal(v.length,new Set(v).size);assert.ok(v.includes("鼠标"));assert.ok(v.includes("滑鼠"));});
test("character-only mode",()=>{assert.ok(!texts("软件开发",{regional:false}).includes("軟體開發"));});
test("non-Chinese and empty text",()=>{assert.deepEqual(texts("Python"),["Python"]);assert.deepEqual(texts("  "),[]);});
test("phrase disambiguation",()=>{assert.ok(texts("头发发展").includes("頭髮發展"));});
test("combined URL and separate fallback",()=>{const v=H.expand("人工智能");const p=H.makePlan(v,{engine:"google",mode:"combined"});assert.equal(p.length,1);assert.ok(new URL(p[0].url).searchParams.get("q").includes(" OR "));const separate=H.makePlan(v,{engine:"youtube",mode:"combined"});assert.equal(separate.length,v.length);assert.equal(new URL(separate[0].url).searchParams.get("search_query"),v[0].text);});
test("custom URL validation and encoding",()=>{const p=H.makePlan(["漢字 & test"],{engine:"custom",custom:"https://example.org/search?q={query}"});assert.equal(new URL(p[0].url).searchParams.get("q"),"漢字 & test");for(const t of ["javascript:{query}","https://{query}.org","https://example.org/path","https://u:p@example.org/?q={query}"])assert.throws(()=>H.validateTemplate(t));});
test("detect existing search query",()=>{assert.equal(H.detect("https://www.youtube.com/results?search_query=%E6%BC%A2").query,"漢");assert.equal(H.detect("https://example.org/?q=test"),null);});

test("native query equivalence across scripts and regional words",()=>{
  for(const group of [
    ["机器学习","機器學習"],["人工智能","人工智慧"],
    ["软件开发","軟件開發","軟體開發"],["鼠标","鼠標","滑鼠"],
    ["网络安全","網絡安全","網路安全"],["头发发展","頭髮發展"],
    ["机器学习 finance","機器學習 finance"],
    ["机器学习 风险","機器學習 風險"]
  ]) {
    const q=H.automaticQuery(group[0]);
    assert.ok(q,group[0]);assert.ok(q.includes(" OR "));
    for(const v of group.slice(1))assert.equal(H.automaticQuery(v),q,v);
  }
});
test("native rewrite retains website and filters, resets pagination",()=>{
  const a=H.rewriteNativeUrl("https://www.google.com/search?q="+encodeURIComponent("软件开发")+"&hl=en&tbm=isch&start=10&oq=abc");
  const b=H.rewriteNativeUrl("https://www.google.com/search?q="+encodeURIComponent("軟體開發")+"&hl=en&tbm=isch&start=20");
  assert.equal(a,b);
  const u=new URL(a);
  assert.equal(u.searchParams.get("hl"),"en");
  assert.equal(u.searchParams.get("tbm"),"isch");
  assert.equal(u.searchParams.get("start"),null);
  assert.equal(u.searchParams.get("oq"),null);
  assert.match(u.searchParams.get("q"),/软件开发.*軟件開發.*軟體開發/);
  assert.equal(H.rewriteNativeUrl(a),null); // no redirect loop
  assert.ok(H.rewriteNativeUrl("https://www.bing.com/search?q=机器学习"));
  assert.ok(H.rewriteNativeUrl("https://cn.bing.com/search?q=机器学习"));
});
test("native rewrite avoids advanced queries, unsupported sites and disabled setting",()=>{
  for(const q of ["site:example.com 机器学习",'"机器学习"',"机器学习 OR 機器學習","机器学习 -广告","Python","机器学习 (金融)"]) {
    assert.equal(H.automaticQuery(q),null,q);
  }
  assert.equal(H.rewriteNativeUrl("https://www.google.com/search?q=机器学习",{autoNative:false}),null);
  assert.equal(H.rewriteNativeUrl("https://example.com/search?q=机器学习"),null);
  assert.equal(H.rewriteNativeUrl("https://www.google.com/maps?q=机器学习"),null);
  assert.equal(H.rewriteNativeUrl("http://www.google.com/search?q=机器学习"),null);
});
test("manifest automatic search paths match core allowlist",()=>{
  const m=JSON.parse(fs.readFileSync(path.join(__dirname,"../extension/manifest.json"),"utf8"));
  assert.equal(m.version,"0.2.0");
  const script=m.content_scripts[0];
  assert.equal(script.run_at,"document_start");
  assert.deepEqual(script.matches.map(x=>new URL(x).hostname).sort(),Array.from(H.nativeHosts).sort());
  for(const f of script.js)assert.ok(fs.existsSync(path.join(__dirname,"../extension",f)));
});
test("native script redirects once, respects settings, handles same-document navigation",async()=>{
  const targets=[],listeners={},timers=[];
  let current="https://www.google.com/search?q=机器学习";
  const c=vm.createContext({
    HanSearch:H,
    location:{get href(){return current;},replace(url){targets.push(url);current=url;}},
    chrome:{storage:{local:{get:async()=>({settings:{autoNative:true}})},onChanged:{addListener(fn){listeners.storage=fn;}}}},
    window:{addEventListener(name,fn){listeners[name]=fn;}},
    setInterval(fn){timers.push(fn);}
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname,"../extension/native-search.js"),"utf8"),c);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(targets.length,1);timers[0]();assert.equal(targets.length,1);
  current="https://www.google.com/search?q=機器學習";timers[0]();assert.equal(targets.length,2);assert.equal(targets[0],targets[1]);
  listeners.storage({settings:{newValue:{autoNative:false}}},"local");
  current="https://www.google.com/search?q=软件开发";timers[0]();assert.equal(targets.length,2);
});
