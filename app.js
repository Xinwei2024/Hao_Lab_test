function uid(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)}
const titles={C:'识字量测验',I:'声母意识',V:'韵母意识',H:'同音词识别',O:'正字法意识'},
rules={C:'请选出你认识的汉字。不认识的字请留空。请根据自己的实际情况作答。',I:'请选出声母为 b 的汉字。例如“播、补”应选，“怕、风”不选。',V:'请选出属于本测验 u 韵的汉字。例如“主、过、多”应选，“站、平”不选。',H:'请找出用错同音字的词。例如“平果”应写作“苹果”，需要选中。“白菜”写法正确，不选。<br>Click words with a wrong character that sounds like the intended one.',O:'逐个判断屏幕上的字。真字按 F，假字按 J。每次按键后松开，下一字会在左、中、右三个位置依次出现。请使用英文输入法。'}
const $=id=>document.getElementById(id),app=$('app'),pop=$('pop'),prefix='han_v1_',sum=a=>a.reduce((x,y)=>x+y,0)
let r,active=false,timer,pid='',practice,stageStart,feedback='',records={}
try{for(let k of Object.keys(localStorage))if(k.startsWith(prefix)){let v=JSON.parse(localStorage[k]);if(v.version==="1.1")records[v.id]=v}}catch{warning()}
function warning(){$('warn').innerText='浏览器无法保存本地记录。请在交卷后立即下载文件，刷新可能丢失数据。'}
function save(){if(practice)return;records[r.id]=r;try{localStorage.setItem(prefix+r.id,JSON.stringify(r))}catch{warning()}}
function home(){
 app.innerHTML='<section><h1>选择一项测验</h1><p>被试编号　<input id="pid" maxlength="32" placeholder="留空自动生成编号" value="'+pid+'"></p><small>建议使用电脑全屏作答。每项独立计分，记录保存在本机浏览器。</small></section><article>'+Object.keys(titles).map((k,i)=>`<button onclick="intro('${k}')"><small>0${i+1}　/　${k=='C'?'不限时':'40 秒'}</small>${titles[k]}<small>${bank[k].testWords.length} 题　　进入 →</small></button>`).join('')+'</article><details><summary>本机记录与导出（'+Object.keys(records).length+'）</summary><p>共用电脑请由主试管理。中断记录可导出，不自动续时。</p>'+Object.values(records).reverse().map(v=>`<p>${v.pid} · ${titles[v.k]} · ${new Date(v.start).toLocaleString()} · ${v.end?'已交卷':'中断'} <button onclick="result(records['${v.id}'])">查看与下载</button></p>`).join('')+'</details>'
}
function intro(k){
 let id=$('pid').value.trim()
 if(id&&!/^[a-zA-Z0-9_\u4e00-\u9fff][a-zA-Z0-9_\u4e00-\u9fff-]*$/.test(id))return alert('编号请使用汉字、字母、数字、下划线或中间的短横线')
 pid=id||'P'+uid().slice(0,8)
 app.innerHTML=`<section><small>${pid}　 /　 作答说明</small><h1>${titles[k]}</h1><p>${rules[k]}</p><p>${k=='O'?'请尽快、准确地判断。按键后不能返回修改。':'从左到右、逐行查看。单击选中，变为绿色。再次单击可取消。'}</p><p>${k=='C'?'本项不限时，直接开始。':'先做不限时练习。正式测验限时 40 秒，到时自动交卷。'}提前完成可点击「交卷」并确认。回车键无效。</p><nav><button onclick="home()">返回选择</button><button class="go" onclick="begin('${k}',${k!='C'})">${k=='C'?'开始正式测验':'进入练习'}</button></nav></section>`
}
function begin(k,p){
 if(active)return
 practice=p;let phase=p?'practice':'test',w=bank[k][phase+'Words']
 if(p||k=='C')feedback='';r={version:'1.1',id:uid(),pid,k,title:titles[k],w,key:bank[k][phase+'CorrectAnswers'],a:Array(w.length).fill(k=='O'?null:0),events:[],i:0,limit:p||k=='C'?0:40000,start:Date.now(),practiceReview:feedback}
 app.innerHTML=`<nav><b>${titles[k]}　·　${p?'练习':'正式'} </b><time id="clock">${r.limit?'40 s':'不限时'}</time><button onclick="ask()">${p?'结束练习':'交卷'}</button></nav><div>${{C:'选出认识的字',I:'选出声母为 b 的字',V:'选出属于本测验 u 韵的字',H:'选出含同音错字的词',O:'F 真字　　J 假字'}[k]}　<small id="counter"></small></div>`+(k=='O'?'<div class="stage" id="word"></div>':`<div class="grid ${k}">${w.map((x,i)=>`<button aria-pressed="false" onclick="pick(${i},this)">${k=='C'?`<span class="pinyin">${bank.C.testPinyin[i]}</span><span class="hanzi">${x}</span>`:x}</button>`).join('')}</div>`)
 window.scrollTo(0,0);active=true;r.start=Date.now();stageStart=performance.now();if(k=='O')show();save();timer=setInterval(tick,80)
}
function show(){
 $('counter').innerText=(r.i+1)+' / '+r.w.length
 $('word').style.justifyContent=['flex-start','center','flex-end'][r.i%3]
 $('word').innerHTML=glyph[r.w[r.i]];stageStart=performance.now();r.events.push(['show',r.i,Date.now()-r.start])
}
function tick(){
 if(!active)return false
 if(r.limit){let left=r.start+r.limit-Date.now();if(left<=0){finish('timeout');return false}$('clock').innerText=Math.ceil(left/1000)+' s'}
 return true
}
function pick(i,el){
 if(!tick()||pop.open)return
 r.a[i]=1-r.a[i];el.classList.toggle('on',!!r.a[i]);el.setAttribute('aria-pressed',!!r.a[i]);r.events.push(['click',i,Date.now()-r.start,r.a[i]]);save()
}
document.addEventListener('keydown',e=>{
 if(e.key=='Enter'||(active&&e.code=='Space')){e.preventDefault();return}
 if(!active||pop.open||r.k!='O'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||!['KeyF','KeyJ'].includes(e.code)||!tick())return
 let i=r.i++;r.a[i]=Number(e.code=='KeyF');r.events.push(['answer',i,Date.now()-r.start,r.a[i],Math.round(performance.now()-stageStart),e.code])
 if(r.i==r.w.length)finish('complete');else{show();save()}
},true)
function ask(){
 if(!tick())return
 if(practice)return finish('practice')
 $('msg').innerText=(r.k=='O'?'已判断 '+r.i:'已选中 '+sum(r.a))+' 项。交卷后无法修改。'+(r.limit?'确认期间计时继续。':'')
 r.events.push(['confirm',r.i,Date.now()-r.start]);pop.showModal()
}
document.addEventListener('visibilitychange',()=>{if(active&&tick()){r.events.push([document.visibilityState,r.i,Date.now()-r.start]);save()}})
window.onbeforeunload=e=>{if(active&&!practice){e.preventDefault();e.returnValue=true}}
function score(v,key=v.key){
 let h=0,f=0,m=0,n=0,u=0
 v.a.forEach((a,i)=>{if(a===null)u++;else if(a)key[i]?h++:f++;else key[i]?m++:n++})
 return {hit:h,falseAlarm:f,miss:m,reject:n,unanswered:u,correct:h+n,incorrect:f+m,score:h+n}
}
function finish(reason){
 if(!active)return
 active=false;clearInterval(timer);pop.close();r.end=Date.now();r.exportStamp=new Date(r.end).toLocaleString('sv-SE').replace(/[\s:]/g,'').replace('T','_');r.reason=r.limit&&r.end-r.start>=r.limit?'timeout':reason
 r.elapsed=Math.min(r.end-r.start,r.limit||Infinity);r.stats=score(r)
 if(practice){
 feedback=r.k=='O'?'判断正确 '+r.stats.correct+' / 5。真字按 F，假字按 J。':'应选的项目为 '+r.w.filter((x,i)=>r.key[i]).join('、')+'。'
 app.innerHTML=`<section><h1>练习结束</h1><p>${feedback}</p><p>${rules[r.k]}</p><p>正式测验 40 秒，点击开始后立即计时。练习不计分。</p><nav><button onclick="home()">返回</button><button onclick="begin(r.k,true)">再练一次</button><button class="go" onclick="begin(r.k,false)">开始正式测验</button></nav></section>`;return
 }
 save();result(r,true)
}
function result(v,autoExport=false){
 r=v;let s=score(v),k=v.k
 app.innerHTML=`<section><small>${v.pid}　 /　 ${titles[k]}　 /　 ${({timeout:'时间到',manual:'主动交卷',complete:'全部完成'})[v.reason]||'中断，以下仅为快照'}</small><h1>${k=='C'?'自报认识':'得分'}　${s.score} / ${v.w.length}</h1><p>${k=='C'?'未选 '+s.miss+' 字。此结果仅反映本表自报情况。':k=='O'?'错误 '+(s.falseAlarm+s.miss)+'　未答 '+s.unanswered:'误选 '+s.falseAlarm+'　未选目标 '+s.miss+'　命中 '+s.hit+'　正确未选 '+s.reject}</p><nav><button class="go" onclick="download(false)">重新下载 CSV</button><button onclick="download(true)">重新下载 JSON</button><button onclick="feedback='';home()">返回选择</button></nav><p><small>${autoExport?'CSV 和 JSON 数据文件已自动导出。':'可重新下载本场测验数据。'}下一位被试请清空首页编号。</small></p></section>`
 if(autoExport){download(false);setTimeout(()=>download(true),350)}
}
function download(json){
 let s=score(r),rows=[['pid','session','test','start_UTC','reason','elapsed_ms','item','stimulus','unicode','key','response','match','RT_ms','position',...Object.keys(s)]]
 r.w.forEach((x,i)=>{let e=r.events.find(e=>e[0]=='answer'&&e[1]==i);rows.push([r.pid,r.id,r.title,new Date(r.start).toISOString(),r.reason||'interrupted',r.elapsed,i+1,x,Array.from(x,c=>'U+'+c.codePointAt(0).toString(16)).join(' '),r.key[i],r.a[i],r.a[i]===null?'':Number(r.a[i]==r.key[i]),e?.[4],r.k=='O'&&r.events.some(e=>e[0]=='show'&&e[1]==i)?['L','C','R'][i%3]:'',...Object.values(s)])})
 let stamp=r.exportStamp||new Date(r.end||r.start).toLocaleString('sv-SE').replace(/[\s:]/g,'').replace('T','_')
 let safe=x=>String(x).replace(/[\\/:*?"<>|]/g,'-').replace(/\s+/g,'_')
 let filename=safe(r.pid)+'_'+safe(r.title)+'_'+stamp
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json?JSON.stringify(r,null,2):'\ufeff'+rows.map(row=>row.map(x=>String(x??'').includes(',')||String(x??'').includes('"')||String(x??'').includes('\n')?'"'+String(x??'').replace(/"/g,'""')+'"':x).join(',')).join('\r\n')],{type:json?'application/json':'text/csv;charset=utf-8'}));a.download=filename+(json?'.json':'.csv');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
home()
