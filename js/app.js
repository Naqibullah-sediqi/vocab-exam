(function(){
var app=document.getElementById('app');
var sel={}; UNITS.forEach(function(u){sel[u.n]=false});
var cfg={count:'u5',mode:'mixed',phrases:true,name:''};
var Q=[],cur=0,tab='wrongfirst';

function sh(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function speak(t){try{var u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
window.__speak=speak;

// all items
var ALL=[];
UNITS.forEach(function(u){
  u.w.forEach(function(x){ALL.push({en:x[0],zh:x[1],u:u.n,k:'w'})});
  u.p.forEach(function(x){ALL.push({en:x[0],zh:x[1],u:u.n,k:'p'})});
});

function distractors(item,dir){
  var key=dir==='zh2en'?'en':'zh';
  var pool=ALL.filter(function(o){return o!==item&&o.k===item.k&&o.en!==item.en&&o.zh!==item.zh});
  var near=sh(pool).sort(function(a,b){return Math.abs(a.u-item.u)-Math.abs(b.u-item.u)});
  var out=[],seen={};seen[item[key]]=1;
  // prefer same unit, then nearby units (within 2), then anything
  var tiers=[0,2,99];
  tiers.forEach(function(maxd){
    sh(near.filter(function(o){return Math.abs(o.u-item.u)<=maxd})).forEach(function(o){
      if(out.length<3&&!seen[o[key]]){seen[o[key]]=1;out.push(o)}
    });
  });
  return out.map(function(o){return o[key]});
}

function build(){
  var units=Object.keys(sel).filter(function(k){return sel[k]}).map(Number);
  var pool=ALL.filter(function(i){return units.indexOf(i.u)>=0&&(cfg.phrases||i.k==='w')});
  var by={};units.forEach(function(u){by[u]=sh(pool.filter(function(i){return i.u===u}))});
  var picked=[],c=String(cfg.count);
  if(c.charAt(0)==='u'){
    // questions per unit: every selected unit gets the same number
    var per=c==='uall'?999:+c.slice(1);
    units.forEach(function(u){picked=picked.concat(by[u].slice(0,per))});
  }else{
    // fixed total, spread evenly (round-robin); every unit gets at least one
    var n=c==='tall'?pool.length:Math.max(+c.slice(1),units.length);
    n=Math.min(n,pool.length);var order=sh(units);
    while(picked.length<n){var added=false;
      order.forEach(function(u){if(picked.length<n&&by[u].length){picked.push(by[u].pop());added=true}});
      if(!added)break}
  }
  Q=sh(picked).map(function(it){
    var dir=cfg.mode==='mixed'?(Math.random()<.5?'zh2en':'en2zh'):cfg.mode;
    var ans=dir==='zh2en'?it.en:it.zh;
    return {it:it,dir:dir,answer:ans,opts:sh([ans].concat(distractors(it,dir))),pick:null};
  });
  cur=0;
}

function setup(){
  var h='<div class="card"><h2>1. Choose units 选择单元</h2><div class="noprint">'+
  '<button class="sec" id="all">Select all 全选</button><button class="sec" id="none">Clear 清除</button></div><div class="units">';
  UNITS.forEach(function(u){h+='<div class="unit'+(sel[u.n]?' on':'')+'" data-n="'+u.n+'">Unit '+u.n+'<small>'+esc(u.t)+'</small></div>'});
  h+='</div></div><div class="card"><h2>2. Options 设置</h2>'+
  '<p>Student name 姓名: <input type="text" id="nm" value="'+esc(cfg.name)+'" placeholder="(optional)"></p>'+
  '<p>Questions 题目数量: <select id="cnt">'+[['u5','5 per unit 每单元5题'],['u10','10 per unit 每单元10题'],['u15','15 per unit 每单元15题'],['uall','All words in each unit 每单元全部'],['t10','Fixed total: 10'],['t20','Fixed total: 20'],['t30','Fixed total: 30'],['t50','Fixed total: 50']].map(function(v){return '<option value="'+v[0]+'"'+(cfg.count===v[0]?' selected':'')+'>'+v[1]+'</option>'}).join('')+'</select></p>'+
  '<p>Question type 题型: <select id="mode"><option value="mixed">Mixed 混合</option><option value="zh2en">中文 → English</option><option value="en2zh">English → 中文</option></select></p>'+
  '<label class="opt"><input type="checkbox" id="ph"'+(cfg.phrases?' checked':'')+'> Include key phrases 包含常用句子</label>'+
  '<div id="info" class="small"></div><p><button class="go" id="start">Start! 开始 ▶</button><button class="sec" id="sheetU">📄 Answer sheet 答案表</button></p></div>';
  app.innerHTML=h;
  document.getElementById('mode').value=cfg.mode;
  function info(){
    var us=Object.keys(sel).filter(function(k){return sel[k]}).map(Number);
    var av=ALL.filter(function(i){return sel[i.u]&&(cfg.phrases||i.k==='w')});
    var c=String(cfg.count),tot,txt;
    if(c.charAt(0)==='u'){tot=0;us.forEach(function(u){var a=av.filter(function(i){return i.u===u}).length;tot+=c==='uall'?a:Math.min(a,+c.slice(1))});
      txt=us.length+' units → '+tot+' questions'+(c==='uall'?'':' ('+us.length+' × '+c.slice(1)+')')}
    else{tot=Math.min(Math.max(+c.slice(1),us.length),av.length);txt=us.length+' units → '+tot+' questions (spread evenly)'}
    document.getElementById('info').innerHTML='<b>'+txt+'</b>';
    document.getElementById('start').disabled=av.length<4;
  }
  [].forEach.call(document.querySelectorAll('.unit'),function(el){el.onclick=function(){var n=el.dataset.n;sel[n]=!sel[n];el.classList.toggle('on');info()}});
  document.getElementById('all').onclick=function(){UNITS.forEach(function(u){sel[u.n]=true});setup()};
  document.getElementById('none').onclick=function(){UNITS.forEach(function(u){sel[u.n]=false});setup()};
  document.getElementById('cnt').onchange=function(e){cfg.count=e.target.value;info()};
  document.getElementById('mode').onchange=function(e){cfg.mode=e.target.value};
  document.getElementById('ph').onchange=function(e){cfg.phrases=e.target.checked;info()};
  document.getElementById('nm').oninput=function(e){cfg.name=e.target.value};
  document.getElementById('start').onclick=function(){build();quiz()};
  document.getElementById('sheetU').onclick=function(){sheetUnits(setup)};
  info();
}

function quiz(){
  var q=Q[cur],done=Q.filter(function(x){return x.pick!==null}).length;
  var show=q.dir==='zh2en'?q.it.zh:q.it.en;
  var long=show.length>22;
  var h='<div class="card"><div class="bar"><i style="width:'+(done/Q.length*100)+'%"></i></div>'+
  '<span class="tag">Unit '+q.it.u+'</span> <span class="small">Question '+(cur+1)+' / '+Q.length+' · '+(q.dir==='zh2en'?'选择英文 Choose the English':'选择中文 Choose the Chinese')+'</span>'+
  '<div class="q'+(long?' sm':'')+'">'+esc(show)+(q.dir==='en2zh'?'<button class="spk" onclick="__speak(\''+show.replace(/'/g,"\\'")+'\')">🔊</button>':'')+'</div>';
  q.opts.forEach(function(o,i){h+='<button class="choice'+(q.pick===i?' sel':'')+'" data-i="'+i+'">'+'ABCD'[i]+'. '+esc(o)+'</button>'});
  h+='<div><button class="sec" id="prev"'+(cur===0?' disabled':'')+'>◀ Back</button>';
  if(cur<Q.length-1)h+='<button id="next">Next ▶</button>';
  h+='<button class="go" id="sub">Submit 提交 ✔</button></div><div class="dots">';
  Q.forEach(function(x,i){h+='<b class="'+(x.pick!==null?'done ':'')+(i===cur?'cur':'')+'" data-j="'+i+'">'+(i+1)+'</b>'});
  h+='</div></div>';
  app.innerHTML=h;
  [].forEach.call(document.querySelectorAll('.choice'),function(el){el.onclick=function(){q.pick=+el.dataset.i;quiz()}});
  [].forEach.call(document.querySelectorAll('.dots b'),function(el){el.onclick=function(){cur=+el.dataset.j;quiz()}});
  document.getElementById('prev').onclick=function(){cur--;quiz()};
  var nx=document.getElementById('next');if(nx)nx.onclick=function(){cur++;quiz()};
  document.getElementById('sub').onclick=function(){
    var un=Q.length-done;
    if(un>0&&!confirm('You have '+un+' unanswered question(s). Submit anyway? 还有 '+un+' 题没答，确定提交吗？'))return;
    tab='wrongfirst';result();
  };
}

function ok(q){return q.pick!==null&&q.opts[q.pick]===q.answer}
function result(){
  var right=Q.filter(ok).length,tot=Q.length,pct=Math.round(right/tot*100);
  var star=pct>=90?'🌟🌟🌟':pct>=70?'🌟🌟':pct>=50?'🌟':'💪';
  var h='<div class="card score"><div>'+(cfg.name?esc(cfg.name)+' · ':'')+new Date().toLocaleDateString()+'</div>'+
  '<div class="big">'+right+' / '+tot+'</div><div>'+pct+'% '+star+'</div>'+
  '<div>✅ Right 正确: '+right+' &nbsp; ❌ Wrong 错误: '+(tot-right)+'</div></div>'+
  '<div class="card"><div class="tabs noprint">';
  [['wrongfirst','Wrong first 错题优先'],['wrong','Wrong only 只看错题'],['right','Right only 只看正确'],['all','All 全部']].forEach(function(t){
    h+='<button class="'+(tab===t[0]?'act':'')+'" data-t="'+t[0]+'">'+t[1]+'</button>'});
  h+='</div>';
  var list=Q.map(function(q,i){return{q:q,i:i}});
  if(tab==='wrong')list=list.filter(function(x){return!ok(x.q)});
  if(tab==='right')list=list.filter(function(x){return ok(x.q)});
  if(tab==='wrongfirst')list=list.filter(function(x){return!ok(x.q)}).concat(list.filter(function(x){return ok(x.q)}));
  if(!list.length)h+='<p>Nothing here. 没有题目。</p>';
  list.forEach(function(x){
    var q=x.q,good=ok(q),show=q.dir==='zh2en'?q.it.zh:q.it.en;
    h+='<div class="rev '+(good?'ok':'bad')+'"><div><span class="mark">'+(good?'✅ Right 正确':'❌ Wrong 错误')+'</span> · #'+(x.i+1)+' · <span class="tag">Unit '+q.it.u+'</span></div>'+
    '<div class="qt">'+esc(show)+'</div>'+
    '<div>Student answer 学生答案: <b>'+(q.pick===null?'(no answer 未作答)':esc(q.opts[q.pick]))+'</b></div>'+
    (good?'':'<div>Correct answer 正确答案: <b>'+esc(q.answer)+'</b></div>')+
    '<div class="small">'+esc(q.it.en)+' = '+esc(q.it.zh)+'</div></div>';
  });
  h+='</div><div class="noprint"><button id="again">Try again, new questions 再来一次</button><button class="sec" id="menu">Choose units 选择单元</button><button class="sec" id="print">Print 打印</button><button class="sec" id="sheetE">📄 Answer sheet 答案表</button></div>';
  app.innerHTML=h;window.scrollTo(0,0);
  [].forEach.call(document.querySelectorAll('.tabs button'),function(el){el.onclick=function(){tab=el.dataset.t;result()}});
  document.getElementById('again').onclick=function(){build();quiz()};
  document.getElementById('menu').onclick=setup;
  document.getElementById('print').onclick=function(){window.print()};
  document.getElementById('sheetE').onclick=function(){sheetExam()};
}
function sheetHead(title,back){
  return '<div class="noprint"><button class="sec" id="back">◀ Back 返回</button><button id="pr">🖨 Print 打印</button></div>'+
  '<div class="card sheet"><h2>William\'s Academy · '+title+'</h2><div class="small">Oxford Discover 2 · '+new Date().toLocaleDateString()+'</div>';
}
function sheetEnd(back){
  app.innerHTML=app.innerHTML;
}
function sheetUnits(back){
  var us=UNITS.filter(function(u){return sel[u.n]});if(!us.length)us=UNITS;
  var h=sheetHead('Answer Sheet 答案表');
  us.forEach(function(u){
    h+='<h3>Unit '+u.n+' · '+esc(u.t)+'</h3><table><tr><th>English</th><th>中文</th></tr>';
    u.w.forEach(function(x){h+='<tr><td>'+esc(x[0])+'</td><td>'+esc(x[1])+'</td></tr>'});
    u.p.forEach(function(x){h+='<tr class="ph"><td>'+esc(x[0])+'</td><td>'+esc(x[1])+'</td></tr>'});
    h+='</table>';
  });
  app.innerHTML=h+'</div>';window.scrollTo(0,0);
  document.getElementById('back').onclick=back;document.getElementById('pr').onclick=function(){window.print()};
}
function sheetExam(){
  var h=sheetHead('Exam Answer Sheet 试卷答案')+'<table><tr><th>#</th><th>Unit</th><th>Question 题目</th><th>Correct answer 正确答案</th></tr>';
  Q.forEach(function(q,i){
    h+='<tr><td>'+(i+1)+'</td><td>'+q.it.u+'</td><td>'+esc(q.dir==='zh2en'?q.it.zh:q.it.en)+'</td><td><b>'+esc(q.answer)+'</b></td></tr>'});
  app.innerHTML=h+'</table></div>';window.scrollTo(0,0);
  document.getElementById('back').onclick=result;document.getElementById('pr').onclick=function(){window.print()};
}
window.__t={get Q(){return Q},sel:sel,cfg:cfg,ALL:ALL};
setup();
})();
