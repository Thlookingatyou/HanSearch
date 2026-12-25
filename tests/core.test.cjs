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
