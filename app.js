/* 七上历史 · 材料问答题库（期末考试版） */
(function(){
'use strict';

var $ = function(id){ return document.getElementById(id); };
var esc = function(s){
  return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
};

/* ===================== 数据 ===================== */
var ALL = [];
var META = window.MMETA || {total:0,subs:0};
var ML = window.MLESSON || {lessonNames:{},unitNames:{},lessons:{},points:{},units:{},l2u:{}};

function loadAll(){
  if(ALL.length) return ALL;
  for(var i=0;i<8;i++){                    /* 片段数动态探测，不写死 3 */
    var arr = window['MD_'+i];
    if(!arr) break;
    if(arr.length) ALL = ALL.concat(arr);
  }
  return ALL;
}

/* ===================== 路由 ===================== */
var _hist = [];
function go(name, push){
  var pages = document.querySelectorAll('.page');
  for(var i=0;i<pages.length;i++) pages[i].classList.remove('on');
  var p = $('page-'+name);
  if(p) p.classList.add('on');
  var nvs = document.querySelectorAll('.nv');
  for(var j=0;j<nvs.length;j++) nvs[j].classList.remove('on');
  var map = {home:'nv-home', points:'nv-points', search:'nv-search', handbook:'nv-hb'};
  if(map[name] && $(map[name])) $(map[name]).classList.add('on');
  if(name==='home') renderHome();
  if(push !== false && name!=='quiz'){ _hist.push(name); }
  window.scrollTo(0,0);
  if(name==='points') renderPoints();
  if(name==='handbook') renderHandbook();
  if(name==='schools') renderSchools();
  if(name==='marks') renderMarks();
  if(name==='cities') renderCities();
}
function goBack(){
  _hist.pop();
  var prev = _hist.pop() || 'home';
  go(prev, false);
}
function openSearch(){ go('search'); var e=$('searchInput'); if(e) e.focus(); }

/* ===================== 首页 ===================== */
function renderHome(){
  var data = loadAll();
  var subs = data.reduce(function(a,r){ return a + (r.subs?r.subs.length:0); }, 0);
  var papers = {};
  data.forEach(function(r){ papers[r.year+'|'+r.stage+'|'+r.paper]=1; });
  var np = Object.keys(papers).length;
  var npts = Object.keys(ML.points||{}).length;
  var yrs = (META.years||[]).filter(Boolean);

  $('heroSub').innerHTML =
    '以 <b>深圳各区统考与名校校卷</b> 为主（'+META.local+' 组），附广东省内 '+META.cities+' 市对照卷（'+META.external+' 组），共覆盖 <b>'+(yrs[0]||'2020')+'—'+(yrs[yrs.length-1]||'2027')+'</b> 学年的<b>全部非选择题</b>：'+
    '材料题、问答题按单元、课时、考点逐题练习，材料、配图、表格完整呈现，参考答案与逐问解析一题不漏；'+
    '覆盖部编版全册 <b>1—20 课</b>（期末考试版）。';

  $('heroStats').innerHTML =
    '<div class="st"><div class="n">'+data.length+'<small>组</small></div><div class="l">材料题</div></div>'+
    '<div class="st"><div class="n">'+subs+'<small>问</small></div><div class="l">非选择题设问</div></div>'+
    '<div class="st"><div class="n">'+np+'<small>套</small></div><div class="l">独立试卷</div></div>'+
    '<div class="st"><div class="n">20<small>课</small></div><div class="l">全册覆盖</div></div>';

  var byLesson={},byStage={},bySchool={},mark=loadStore().marks||{};
  data.forEach(function(r){
    (r.lessons||[]).forEach(function(l){ byLesson[l]=(byLesson[l]||0)+1; });
    byStage[r.stage]=(byStage[r.stage]||0)+1;
    if(r.school) bySchool[r.school]=(bySchool[r.school]||0)+1;
  });
  function set(id,v){ var e=$(id); if(e) e.textContent=v; }
  set('m1l', Object.keys(byLesson).length+' 课');
  set('m1p', npts+' 考点');
  set('m2n', data.length+' 组');
  /* 高频冲刺：TOP10 考点去重后的实际题组数（不是各考点计数相加） */
  (function(){
    var hot=hotPoints(data,10).map(function(x){return x.name;});
    var ids={};
    data.forEach(function(r){
      if((r.points||[]).some(function(p){ return hot.indexOf(p)>=0; })) ids[r.id]=1;
    });
    set('m3q', Object.keys(ids).length+' 组');
  })();
  set('m4n', (byStage['期末']||0)+' 组');
  (function(){
    var sch={};
    data.forEach(function(r){
      if(r.isLocal===false) return;
      if(r.city && r.city!=='深圳') return;
      if(r.isSchool===false) return;
      if(r.school) sch[r.school]=1;
    });
    set('m5n', Object.keys(sch).length+' 所');
  })();
  set('m6n', data.length+' 组');
  set('m7n', Object.keys(mark).length+' 组');

  renderSchoolGrid();
  renderUnitList();
  renderRanks();
  renderHbPreview();
  /* 外地计数 */
  (function(){
    var ext=data.filter(function(r){ return r.isLocal===false || (r.city&&r.city!=='深圳'); });
    var cs={}; ext.forEach(function(r){ cs[r.city]=(cs[r.city]||0)+1; });
    set('m8n', Object.keys(cs).length+' 市');
    set('m8q', ext.length+' 组');
  })();
}

function hotPoints(data, topN){
  var cnt = {};
  (data||loadAll()).forEach(function(r){
    var seen={};
    (r.points||[r.point]).forEach(function(p){
      if(!p || seen[p]) return;
      seen[p]=1; cnt[p]=(cnt[p]||0)+1;
    });
  });
  var arr = Object.keys(cnt).map(function(k){ return {name:k, count:cnt[k]}; });
  arr.sort(function(a,b){ return b.count-a.count; });
  return arr.slice(0, topN||10);
}

function renderSchoolGrid(){
  var box=$('schoolGrid'); if(!box) return;
  var cnt={};
  loadAll().forEach(function(r){
    if(!r.school) return;
    if(r.isLocal===false) return;        /* 只取深圳本地卷 */
    if(r.city && r.city!=='深圳') return;
    if(r.isSchool===false) return;       /* 区统考/市级模拟不进"名校精选" */
    cnt[r.school]=(cnt[r.school]||0)+1;
  });
  var arr=Object.keys(cnt).map(function(k){return {n:k,c:cnt[k]};}).sort(function(a,b){return b.c-a.c;}).slice(0,12);
  if(!arr.length){ box.innerHTML='<div class="noimg">暂无学校信息。</div>'; return; }
  box.innerHTML = arr.map(function(x){
    return '<button class="tile" onclick="startSchool(\''+esc(x.n).replace(/'/g,"\\'")+'\')">'+
      '<b>'+esc(x.n)+'</b><span>'+x.c+' 组</span></button>';
  }).join('');
}

function renderUnitList(){
  var box=$('unitList'); if(!box) return;
  var byUnit=unitIndex();
  var ukeys=Object.keys(byUnit).map(Number).sort(function(a,b){return a-b;});
  if(!ukeys.length){ box.innerHTML='<div class="noimg">暂无数据。</div>'; return; }
  box.innerHTML = ukeys.map(function(u,idx){
    var info=byUnit[u];
    var ls=Object.keys(info.lessons).map(Number).sort(function(a,b){return a-b;});
    var uname=(ML.unitNames||{})[String(u)]||'';
    var h='<div class="ub'+(idx===0?' open':'')+'"><button class="uh" onclick="this.parentElement.classList.toggle(\'open\')">'+
      '<span class="ui"><b>第'+u+'单元</b><span>'+esc(uname)+'</span></span>'+
      '<span class="uc"><b>'+info.n+'</b>次</span>'+
      '<span class="expbtn"><span class="etxt">展开课时</span><span class="car">▾</span></span></button><div class="ls">';
    ls.forEach(function(l){
      h+='<button class="lr" onclick="startLesson('+l+')"><span class="ln">第 '+l+' 课</span>'+
        '<span class="lt">'+esc((ML.lessonNames||{})[String(l)]||'')+'</span>'+
        '<span class="lc">'+info.lessons[l]+' 组</span></button>';
    });
    h+='</div></div>';
    return h;
  }).join('');
}

/* 单元索引：按每一课自己的单元归属归类 */
function unitIndex(){
  var L2U=ML.l2u||{}, byUnit={};
  loadAll().forEach(function(r){
    var seen={};
    (r.lessons||[]).forEach(function(l){
      var u=L2U[String(l)]; if(!u) return;
      byUnit[u]=byUnit[u]||{n:0,lessons:{},points:{}};
      if(!seen[u]){ byUnit[u].n++; seen[u]=1; }
      byUnit[u].lessons[l]=(byUnit[u].lessons[l]||0)+1;
      (r.points||[]).forEach(function(p){ if(p) byUnit[u].points[p]=(byUnit[u].points[p]||0)+1; });
    });
  });
  return byUnit;
}

function renderRanks(){
  var box=$('rankList'); if(!box) return;
  var arr=hotPoints(loadAll(),10);
  if(!arr.length){ box.innerHTML='<div class="noimg">暂无数据。</div>'; return; }
  var mx=arr[0].count||1;
  box.innerHTML = arr.map(function(x,i){
    return '<button class="rk" onclick="startPoint(\''+esc(x.name).replace(/'/g,"\\'")+'\')">'+
      '<span class="r">'+String(i+1).padStart(2,'0')+'</span>'+
      '<span class="t">'+esc(x.name)+'</span>'+
      '<span class="bar"><i style="width:'+Math.round(x.count/mx*100)+'%"></i></span>'+
      '<span class="c">'+x.count+' 组</span></button>';
  }).join('');
}

function renderHbPreview(){
  var box=$('hbPreview'); if(!box) return;
  var HB=window.MHB; if(!HB){ box.innerHTML='<div class="noimg">手册未载入。</div>'; return; }
  var pick=['2','4','6','7'];
  box.innerHTML = pick.map(function(no){
    var c=HB.chapters.filter(function(x){ return String(x.no)===no; })[0];
    if(!c) return '';
    return '<button class="mode" style="min-height:0" onclick="hbFromHome(\''+no+'\')">'+
      '<span class="idx">第'+no+'章</span>'+
      '<h3 style="font-size:16px">'+esc(c.title)+'</h3>'+
      '<p>'+esc(String(c.lead).slice(0,76))+'…</p>'+
      '<span class="go">去看这一章 →</span></button>';
  }).join('');
}
function hbFromHome(no){
  go('handbook');
  setTimeout(function(){ hbJump(no); },280);
}

/* ===================== 题目卡片 ===================== */
function cardHTML(q, opt){
  opt=opt||{};
  var h='<div class="mcard" id="card-'+q.id+'">';

  h+='<div class="mhead">';
  if(q.lesson) h+='<span class="chip u'+q.unit+'">第'+q.lesson+'课 '+esc(q.lessonName||'')+'</span>';
  if(q.point) h+='<span class="chip">'+esc(q.point)+'</span>';
  if(q.level) h+='<span class="chip'+(q.level==='提高'?' hard':'')+'">'+q.level+'</span>';
  if(q.stage) h+='<span class="chip mock">'+esc(q.year)+' · '+esc(q.stage)+'</span>';
  h+='<span class="qid" onclick="copyQid(\''+esc(q.qid)+'\',this)" title="点击复制 QID">'+esc(q.qid)+'</span>';
  h+='</div>';

  if(q.stem) h+='<div class="mstem">'+paragraphs(q.stem)+'</div>';

  /* 材料：文本为空时不渲染空框；已挂到材料的表格在材料内渲染 */
  var renderedTbl={};
  (q.mats||[]).forEach(function(m,i){
    var hasText=!!(m.text||'').trim();
    var hasImg=m.imgs&&m.imgs.length;
    var hasTbl=m.tables&&m.tables.length;
    if(!hasText && !hasImg && !hasTbl) return;
    h+='<div class="mat"><span class="mtag">材料'+matsNum(i)+'</span>';
    if(hasText) h+='<div class="mtext">'+splitSrc(m.text)+'</div>';
    if(hasImg){
      h+='<div class="mimgs">'+m.imgs.map(function(u){
        return '<img src="'+u+'" alt="材料'+(i+1)+'配图" loading="lazy">';
      }).join('')+'</div>';
    }
    if(hasTbl){
      (m.tables||[]).forEach(function(ti){
        var t=(q.tables||[])[ti];
        if(t){ h+='<div class="tblwrap">'+t+'</div>'; renderedTbl[ti]=1; }
      });
    }
    h+='</div>';
  });

  /* 未归属材料的表格，单独渲染（避免重复） */
  (q.tables||[]).forEach(function(t,i){
    if(renderedTbl[i]) return;
    h+='<div class="tblwrap">'+t+'</div>';
  });

  var used={};
  (q.mats||[]).forEach(function(m){ (m.imgs||[]).forEach(function(u){ used[u]=1; }); });
  var rest=(q.imgs||[]).filter(function(u){ return !used[u]; });
  if(rest.length){
    h+='<div class="qimgs">'+rest.map(function(u){
      return '<img src="'+u+'" alt="题目配图" loading="lazy">';
    }).join('')+'</div>';
  }

  if(q.noimg) h+='<div class="noimg">'+esc(q.noimg)+'</div>';

  if(q.subs&&q.subs.length){
    h+='<div class="subs">';
    q.subs.forEach(function(s){
      h+='<div class="sub"><span class="sno">'+s.no+'</span><span class="stx">'+esc(s.text)+'</span></div>';
    });
    h+='</div>';
  }

  if(!opt.preview){
    h+='<div class="ansarea"><div class="alab">我的答案（先写自己的，再对答案）</div>'+
       '<textarea id="ta-'+q.id+'" placeholder="按设问序号分点写，如：(1)……(2)……"></textarea></div>';
  }

  if(!opt.preview){
    var hd=(q.ansWarn||q.expNote||q.stemWarn)
      ? '<div class="mansw"><div class="noimg" style="margin:0 0 10px">'+esc(q.ansWarn||q.expNote||q.stemWarn)+'</div>'
      : '<div class="mansw">';
    h+=hd+
      '<div class="ahd"><span class="lb">参考答案与逐问解析</span>'+
      '<span class="rt">'+((q.subs||[]).length)+' 问</span>'+
      '<button class="btn gho sm" style="margin-left:auto" id="btnReveal-'+q.id+'" onclick="revealAns('+q.id+')">查看答案</button></div>'+
      '<div id="ansBox-'+q.id+'" class="masked">'+ansHTML(q)+'</div></div>';
  }else{
    h+='<div class="mansw"><div class="ahd"><span class="lb">参考答案与逐问解析</span>'+
      '<span class="rt">点「开始练习」可完整作答</span></div>'+
      '<div id="ansBox-'+q.id+'">'+ansHTML(q)+'</div></div>';
  }

  if(q.srcLine) h+='<div class="srcfoot">'+esc(q.srcLine)+'</div>';

  h+='</div>';
  return h;
}

function copyQid(t,node){
  try{
    navigator.clipboard.writeText(t);
    var old=node.textContent; node.textContent='已复制';
    setTimeout(function(){ node.textContent=old; },900);
  }catch(e){}
}
function matsNum(i){
  var cn=['一','二','三','四','五','六','七','八','九','十','十一','十二'];
  return cn[i]||(i+1);
}
function paragraphs(t){
  return String(t||'').split(/\n+/).filter(Boolean)
    .map(function(x){ return '<p>'+esc(x)+'</p>'; }).join('');
}
function splitSrc(t){
  return String(t||'').split(/\n/).map(function(x){
    x=x.trim(); if(!x) return '';
    if(/^[—–\-]{1,2}\s*(摘编自|据|引自|摘自|整理自|选自)/.test(x)||/^——/.test(x))
      return '<span class="msrc">'+esc(x)+'</span>';
    return '<p>'+esc(x)+'</p>';
  }).join('');
}

/* 答案 + 解析：按小问一一配对 */
function ansHTML(q){
  var ans=String(q.ans||'').trim(), exp=String(q.exp||'').trim();
  var aParts=splitBySub(ans);
  var eParts=splitBySub(exp);
  var subs=q.subs||[];
  var h='';

  /* 优先用数据层已拆分好的 subs[].exp（最准） */
  if(aParts.length>1 && subs.length && subs.some(function(s){ return (s.exp||'').trim(); })){
    aParts.forEach(function(p){
      h+='<div class="qblock">'+
         '<div class="qans"><div class="qn">第 '+p.no+' 问 答案</div><div class="qt">'+esc(p.text)+'</div></div>';
      var sp=subs.filter(function(x){ return x.no===p.no; })[0];
      var e=sp&&(sp.exp||'').trim();
      if(e) h+='<div class="mexp"><span class="eh">第 '+p.no+' 问 解析</span><div class="eb">'+esc(e)+'</div></div>';
      h+='</div>';
    });
    return h;
  }

  /* 其次：按解析里的 (N) 编号配 */
  if(aParts.length>1){
    var eMap={};
    eParts.forEach(function(p){ eMap[p.no]=p.text; });
    aParts.forEach(function(p){
      h+='<div class="qblock">'+
         '<div class="qans"><div class="qn">第 '+p.no+' 问 答案</div><div class="qt">'+esc(p.text)+'</div></div>';
      var e=eMap[p.no];
      if(e) h+='<div class="mexp"><span class="eh">第 '+p.no+' 问 解析</span><div class="eb">'+esc(e)+'</div></div>';
      h+='</div>';
    });
    /* 解析里有、答案里没有的（如总评），单独放在最后 */
    var extra=eParts.filter(function(p){ return !aParts.some(function(x){return x.no===p.no;}); });
    if(extra.length){
      h+='<div class="mexp"><span class="eh">补充解析</span><div class="eb">'+
        extra.map(function(p){ return '('+p.no+')'+esc(p.text); }).join('\n')+'</div></div>';
    }
    return h;
  }

  /* 只有一段答案 */
  if(ans){
    h+='<div class="qans"><div class="qn">参考答案</div><div class="qt">'+esc(ans)+'</div></div>';
  }else{
    h+='<div class="noimg">本题原卷未提供参考答案。</div>';
  }
  if(exp){
    if(eParts.length>1){
      eParts.forEach(function(p){
        h+='<div class="mexp"><span class="eh">第 '+p.no+' 问 解析</span><div class="eb">'+esc(p.text)+'</div></div>';
      });
    }else{
      h+='<div class="mexp"><span class="eh">逐问解析</span><div class="eb">'+esc(exp)+'</div></div>';
    }
  }
  return h;
}

function splitBySub(text){
  var re=/[（(]\s*(\d{1,2})\s*[）)]/g,m,pos=[],out=[];
  while((m=re.exec(text))) pos.push({s:m.index,no:+m[1],e:m.index+m[0].length});
  if(!pos.length) return [];
  for(var i=0;i<pos.length;i++){
    var end=(i+1<pos.length)?pos[i+1].s:text.length;
    var seg=text.slice(pos[i].e,end).trim();
    if(seg) out.push({no:pos[i].no,text:seg});
  }
  return out;
}

/* ===================== 答题 ===================== */
var QZ={list:[],i:0,mode:'',answers:{},revealed:{},marks:{}};

function startQuiz(list,mode){
  if(!list||!list.length){ alert('该范围没有题目'); return; }
  QZ.list=list; QZ.i=0; QZ.mode=mode||'';
  go('quiz'); renderQ();
}
function startSeq(){
  var d=loadAll().slice().sort(function(a,b){
    var la=a.lesson||99,lb=b.lesson||99;
    return la!==lb?la-lb:a.id-b.id;
  });
  startQuiz(d,'全库顺序');
}
function startRandom(){
  var d=loadAll().slice();
  for(var i=d.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)),t=d[i];d[i]=d[j];d[j]=t; }
  startQuiz(d.slice(0,Math.min(30,d.length)),'随机练习');
}
function startPoint(p){
  var d=loadAll().filter(function(r){ return (r.points||[]).indexOf(p)>=0||r.point===p; });
  startQuiz(d,'考点：'+p);
}
function startLesson(k){
  var d=loadAll().filter(function(r){ return (r.lessons||[]).indexOf(k)>=0||r.lesson===k; });
  startQuiz(d,'第 '+k+' 课');
}
function startStage(s){
  startQuiz(loadAll().filter(function(r){ return r.stage===s; }), s+'卷专场');
}
function startSchool(s){
  startQuiz(loadAll().filter(function(r){ return r.school===s; }), s);
}
function startHot(){
  var hot=hotPoints(loadAll(),10).map(function(x){ return x.name; });
  var d=loadAll().filter(function(r){
    return (r.points||[]).some(function(p){ return hot.indexOf(p)>=0; });
  }).sort(function(a,b){ return (a.lesson||99)-(b.lesson||99); });
  startQuiz(d,'高频冲刺 TOP10');
}
function startOne(id){
  var q=loadAll().filter(function(r){ return r.id===id; })[0];
  if(q) startQuiz([q],'单题练习');
}

function renderQ(){
  var q=QZ.list[QZ.i];
  if(!q){ quitQuiz(); return; }
  if($('qzProg')) $('qzProg').textContent=(QZ.i+1)+' / '+QZ.list.length;
  if($('qzBar')) $('qzBar').style.width=((QZ.i)/QZ.list.length*100)+'%';
  if($('qzMode')) $('qzMode').textContent=QZ.mode;
  if($('btnPrev')) $('btnPrev').disabled=QZ.i<=0;
  if($('btnNext')) $('btnNext').textContent=(QZ.i>=QZ.list.length-1)?'完成练习':'下一题 →';
  syncMarkBtn();

  $('qzContent').innerHTML=cardHTML(q,{});

  var ta=$('ta-'+q.id);
  if(ta){
    if(QZ.answers[q.id]) ta.value=QZ.answers[q.id];
    ta.addEventListener('input',function(){ QZ.answers[q.id]=ta.value; });
  }
  if(QZ.revealed[q.id]) revealAns(q.id,true);

  document.querySelectorAll('#qzContent img').forEach(function(im){
    var fit=function(){
      var nw=im.naturalWidth; if(!nw) return;
      if(nw>=140){ im.style.width=''; im.style.height=''; return; }
      var box=im.parentElement?im.parentElement.getBoundingClientRect().width:0;
      var want=Math.min(150,Math.max(nw,box?box*0.5:120));
      im.style.width=Math.round(want)+'px'; im.style.height='auto';
    };
    if(im.complete&&im.naturalWidth) fit(); else im.addEventListener('load',fit,{once:true});
  });
  window.scrollTo(0,0);
}

function revealAns(id,silent){
  var box=$('ansBox-'+id); if(!box) return;
  box.classList.remove('masked');
  var btn=$('btnReveal-'+id);
  if(btn){ btn.textContent='已展开'; btn.disabled=true; }
  QZ.revealed[id]=1;
  if(silent) return;
  var host=box.parentElement;
  if(host&&!host.querySelector('.selfrate')){
    var d=document.createElement('div');
    d.className='selfrate';
    d.innerHTML='<span class="rl">自评这道题：</span>'+
      '<button class="rtbtn" onclick="rate('+id+',1,this)">基本全对</button>'+
      '<button class="rtbtn" onclick="rate('+id+',2,this)">部分会</button>'+
      '<button class="rtbtn bad" onclick="rate('+id+',0,this)">还不会</button>';
    host.appendChild(d);
  }
}
function rate(id,v,node){
  node.parentElement.querySelectorAll('.rtbtn').forEach(function(b){ b.classList.remove('on'); });
  node.classList.add('on');
  var st=loadStore(); st.rate=st.rate||{}; st.rate[id]=v;
  st.done=Object.keys(st.rate).length; saveStore(st); hudUpdate();
}
function toggleMark(){
  var q=QZ.list[QZ.i]; if(!q) return;
  var on=!QZ.marks[q.id];
  if(on) QZ.marks[q.id]=true; else delete QZ.marks[q.id];   /* 取消时删除键，避免计数不减 */
  $('btnMark').classList.toggle('on',on);
  $('btnMark').textContent=on?'已标记待复习':'标记待复习';
  var st=loadStore(); st.marks=QZ.marks; saveStore(st);
}

/* 标记按钮文案跟随当前题（切题时恢复） */
function syncMarkBtn(){
  var q=QZ.list[QZ.i]; if(!q||!$('btnMark')) return;
  var on=!!QZ.marks[q.id];
  $('btnMark').classList.toggle('on',on);
  $('btnMark').textContent=on?'已标记待复习':'标记待复习';
}
function prevQ(){ if(QZ.i>0){ QZ.i--; renderQ(); } }
function nextQ(){
  if(QZ.i>=QZ.list.length-1){
    var n=Object.keys(QZ.answers).length;
    alert('这组练完了，共 '+QZ.list.length+' 组材料题。\n已作答 '+n+' 组。');
    quitQuiz(); return;
  }
  QZ.i++; renderQ();
}
function quitQuiz(){ go('home'); renderHome(); }

/* ===================== 存储 ===================== */
function loadStore(){
  try{ return JSON.parse(localStorage.getItem('sz7h_mat')||'{}'); }catch(e){ return {}; }
}
function saveStore(o){ try{ localStorage.setItem('sz7h_mat',JSON.stringify(o)); }catch(e){} }
function hudUpdate(){
  var st=loadStore(), rate=st.rate||{}, good=0,tot=0;
  Object.keys(rate).forEach(function(k){ tot++; if(rate[k]===1) good++; });
  if($('hudDone')) $('hudDone').textContent=st.done||0;
  if($('hudAcc')) $('hudAcc').textContent=tot?Math.round(good/tot*100)+'%':'–';
  QZ.marks=st.marks||{};
}

/* ===================== 按课时页 ===================== */
function renderPoints(){
  var data=loadAll(), byUnit=unitIndex();
  $('ptTotal').textContent=data.length+' 组 · '+Object.keys(ML.points||{}).length+' 考点';
  var uk=Object.keys(byUnit).map(Number).sort(function(a,b){return a-b;});
  $('unitFilter').innerHTML=uk.map(function(u,k){
    return '<button class="fb'+(k===0?' on':'')+'" onclick="showUnit('+u+',this)">第'+u+'单元<em>'+byUnit[u].n+'</em></button>';
  }).join('');
  window._BYUNIT=byUnit;
  if(uk.length) showUnit(uk[0]);
}

function showUnit(u,node){
  if(node){ node.parentElement.querySelectorAll('.fb').forEach(function(b){ b.classList.remove('on'); }); node.classList.add('on'); }
  var byUnit=window._BYUNIT||{}, info=byUnit[u];
  if(!info){ $('pointList').innerHTML=''; return; }
  var name=(ML.unitNames||{})[String(u)]||'';
  var lessons=Object.keys(info.lessons).map(Number).sort(function(a,b){return a-b;});

  var h='<div class="sec" style="margin-top:22px">'+
    '<div class="sh"><span class="sn">'+String(u).padStart(2,'0')+'</span><h2>第'+u+'单元 '+esc(name)+'</h2>'+
    '<span class="rt">'+info.n+' 次（含跨课重复）</span></div>'+
    '<p class="ssub">'+lessons.length+' 课 · '+Object.keys(info.points).length+' 考点。点课时进入该课全部材料题。</p>';

  h+='<div class="ub open"><button class="uh" onclick="this.parentElement.classList.toggle(\'open\')">'+
    '<span class="ui"><b>第'+u+'单元</b><span>'+esc(name)+'</span></span>'+
    '<span class="uc"><b>'+info.n+'</b>次</span>'+
    '<span class="expbtn"><span class="etxt">展开课时</span><span class="car">▾</span></span></button><div class="ls">';
  lessons.forEach(function(k){
    h+='<button class="lr" onclick="startLesson('+k+')"><span class="ln">第 '+k+' 课</span>'+
      '<span class="lt">'+esc((ML.lessonNames||{})[String(k)]||'')+'</span>'+
      '<span class="lc">'+info.lessons[k]+' 组</span></button>';
  });
  h+='</div></div>';

  var pts=Object.keys(info.points).map(function(k){ return {n:k,c:info.points[k]}; })
    .sort(function(a,b){return b.c-a.c;});
  if(pts.length){
    h+='<div class="sec" style="margin-top:24px"><div class="sh"><h2 style="font-size:17px">本单元考点</h2>'+
      '<span class="rt">按考查组数</span></div><div class="g3">';
    pts.forEach(function(p){
      h+='<button class="mode mini" onclick="startPoint(\''+esc(p.n).replace(/'/g,"\\'")+'\')">'+
        '<h3>'+esc(p.n)+'</h3><div class="mt"><i>考查 '+p.c+' 组</i></div></button>';
    });
    h+='</div></div>';
  }
  h+='</div>';
  $('pointList').innerHTML=h;
}

/* ===================== 名校页 ===================== */
function openSchoolList(){ go('schools'); }
function renderSchools(){
  var box=$('schoolAll'); if(!box) return;
  var data=loadAll().filter(function(r){ return r.isLocal!==false && (!r.city||r.city==='深圳'); });
  var sch={}, dist={};
  data.forEach(function(r){
    if(!r.school) return;
    if(r.isSchool===false){ dist[r.school]=(dist[r.school]||0)+1; }
    else { sch[r.school]=(sch[r.school]||0)+1; }
  });
  function mk(obj){
    return Object.keys(obj).map(function(k){return {n:k,c:obj[k]};})
      .sort(function(a,b){return b.c-a.c;})
      .map(function(x){
        return '<button class="mode mini" onclick="startSchool(\''+esc(x.n).replace(/'/g,"\\'")+'\')">'+
          '<h3>'+esc(x.n)+'</h3><div class="mt"><i>'+x.c+' 组</i></div></button>';
      }).join('');
  }
  var ns=Object.keys(sch).length, nd=Object.keys(dist).length;
  if($('schoolTotal')) $('schoolTotal').textContent=ns+' 所 · '+nd+' 个区统考 · '+data.length+' 组';
  var h='';
  if(ns) h+='<div class="sh" style="margin:6px 0 10px"><h2 style="font-size:16px">学校卷</h2><span class="rt">'+ns+' 所</span></div><div class="modes">'+mk(sch)+'</div>';
  if(nd) h+='<div class="sh" style="margin:24px 0 10px"><h2 style="font-size:16px">区统考 / 市级模拟卷</h2><span class="rt">'+nd+' 个</span></div><div class="modes">'+mk(dist)+'</div>';
  box.innerHTML=h||'<div class="noimg">暂无学校信息。</div>';
}


/* ===================== 外地真题 ===================== */
function openCityList(){ go('cities'); }
function renderCities(){
  var box=$('cityAll'); if(!box) return;
  var data=loadAll().filter(function(r){ return r.isLocal===false || (r.city&&r.city!=='深圳'); });
  var cnt={};
  data.forEach(function(r){
    var c=r.city||'外地';
    cnt[c]=(cnt[c]||0)+1;
  });
  var arr=Object.keys(cnt).map(function(k){ return {n:k,c:cnt[k]}; }).sort(function(a,b){return b.c-a.c;});
  if($('cityTotal')) $('cityTotal').textContent=arr.length+' 市 · '+data.length+' 组';
  if(!arr.length){ box.innerHTML='<div class="noimg">暂无外地卷。</div>'; return; }
  box.innerHTML=arr.map(function(x){
    return '<button class="mode mini" onclick="startCity(\''+esc(x.n)+'\')">'+
      '<h3>'+esc(x.n)+'</h3><div class="mt"><i>'+x.c+' 组</i></div></button>';
  }).join('');
  /* 顶部计数 */
  var m8n=$('m8n'), m8q=$('m8q');
  if(m8n) m8n.textContent=arr.length+' 市';
  if(m8q) m8q.textContent=data.length+' 组';
}
function startCity(c){
  var d=loadAll().filter(function(r){ return (r.city||'外地')===c; });
  startQuiz(d, c+'卷');
}

/* ===================== 待复习本 ===================== */
function openMarkPage(){ go('marks'); }
function renderMarks(){
  var box=$('markList'); if(!box) return;
  var st=loadStore(), marks=st.marks||{};
  var ids=Object.keys(marks).filter(function(k){ return marks[k]; }).map(Number);
  if($('markTotal')) $('markTotal').textContent=ids.length+' 组';
  if(!ids.length){
    box.innerHTML='<div class="noimg">还没有标记的题目。做题时点「标记待复习」，题目就会自动进本子。</div>';
    return;
  }
  var d=loadAll().filter(function(r){ return ids.indexOf(r.id)>=0; });
  box.innerHTML='<div class="modes">'+d.map(function(r){
    return '<button class="mode" style="min-height:0" onclick="startOne('+r.id+')">'+
      '<span class="idx">'+esc(r.qid)+'</span>'+
      '<h3 style="font-size:15px">'+esc(r.point||'材料题')+'</h3>'+
      '<p>'+esc((r.stem||'').slice(0,60)||'（见材料）')+'…</p>'+
      '<div class="mt"><i>第'+r.num+'题</i><i>'+esc(r.year)+' '+esc(r.stage)+'</i></div>'+
      '<span class="go">重做 →</span></button>';
  }).join('')+'</div>';
}

/* ===================== 搜索 ===================== */
/* 搜索索引：题干/设问/材料/表格纯文本/答案/解析（逐问+组级）/考点/校名 */
function tblText(html){
  return String(html||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
}
function searchBlob(r){
  var parts=[
    r.stem||'', r.point||'', r.paper||'', r.school||'',
    (r.points||[]).join(' '),
    (r.mats||[]).map(function(m){
      return (m.text||'')+' '+(m.tables||[]).map(function(i){ return tblText((r.tables||[])[i]); }).join(' ');
    }).join(' '),
    (r.tables||[]).map(tblText).join(' '),          /* 表格内容可搜 */
    (r.subs||[]).map(function(s){ return (s.text||'')+' '+(s.exp||''); }).join(' '),
    r.ans||'', r.exp||''                             /* 解析可搜 */
  ];
  return parts.join(' ');
}
/* 命中片段 + 高亮 */
function hitSnippet(r,kw){
  var fields=[
    ['题干',r.stem],['设问',(r.subs||[]).map(function(s){return s.text;}).join(' ')],
    ['材料',(r.mats||[]).map(function(m){return m.text;}).join(' ')],
    ['表格',(r.tables||[]).map(tblText).join(' ')],['答案',r.ans],['解析',r.exp]
  ];
  for(var i=0;i<fields.length;i++){
    var t=fields[i][1]||'', p=t.indexOf(kw);
    if(p>=0){
      var a=Math.max(0,p-30), b=Math.min(t.length,p+kw.length+40);
      return {f:fields[i][0], s:(a>0?'…':'')+t.slice(a,b)+(b<t.length?'…':'')};
    }
  }
  return {f:'', s:(r.stem||'').slice(0,66)};
}
function markify(t,kw){
  if(!kw) return esc(t);
  var s=esc(t), k=esc(kw), re=new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g');
  return s.replace(re,function(m){ return '<mark>'+m+'</mark>'; });
}
function doSearch(){
  var kw=($('searchInput').value||'').trim();
  if(!kw){ $('searchResult').innerHTML='<div class="noimg">输入关键词再搜。</div>'; return; }
  var up=kw.toUpperCase();
  var res=loadAll().filter(function(r){
    if((r.qid||'').toUpperCase().indexOf(up)>=0) return true;
    return searchBlob(r).indexOf(kw)>=0;
  });
  if(!res.length){ $('searchResult').innerHTML='<div class="noimg">没找到含「'+esc(kw)+'」的题目，换个关键词试试。</div>'; return; }
  var h='<div class="sec" style="margin-top:20px"><div class="sh"><h2>找到 '+res.length+' 组</h2>'+
    '<span class="rt">点题进入练习</span></div>';
  var LIMIT=60;
  res.slice(0,LIMIT).forEach(function(r){
    var sn=hitSnippet(r,kw);
    h+='<button class="lr" style="width:100%;margin-bottom:8px;align-items:flex-start" onclick="startOne('+r.id+')">'+
      '<span class="ln">'+esc(r.qid)+'</span>'+
      '<span class="lt" style="white-space:normal;line-height:1.7">'+
        (sn.f?'<b style="color:var(--green);font-size:11.5px">【'+sn.f+'】</b>':'')+markify(sn.s,kw)+'</span>'+
      '<span class="lc">'+esc(r.year+' '+r.stage)+'</span></button>';
  });
  if(res.length>LIMIT){
    h+='<div style="text-align:center;margin-top:8px"><button class="btn gho sm" onclick="searchMore()">加载更多（已显示 '+LIMIT+' / '+res.length+'）</button></div>';
    window._searchRes=res; window._searchKw=kw; window._searchShown=LIMIT;
  }
  h+='</div>';
  $('searchResult').innerHTML=h;
}

/* ===================== 手册 ===================== */
function renderHandbook(){
  if($('hbBody').dataset.done){ hbHot(); return; }
  var HB=window.MHB;
  if(!HB){ $('hbBody').innerHTML='<div class="noimg">手册数据未载入。</div>'; return; }
  var h='<div class="sec" style="margin-top:4px">'+
    '<div class="sh"><span class="sn">HB</span><h2>'+esc(HB.title)+'</h2><span class="rt">期末考试版</span></div>'+
    '<p class="ssub">'+esc(HB.sub)+'</p>'+
    '<div class="stats">'+HB.stats.map(function(s){
      return '<div class="st"><div class="n">'+esc(s.n)+'</div><div class="l">'+esc(s.l)+'</div></div>';
    }).join('')+'</div></div>';
  h+='<div class="hbtoc">'+HB.toc.map(function(t){
    return '<a href="javascript:void(0)" onclick="hbJump(\''+t[0]+'\')"><span class="n">第'+t[0]+'章</span><span>'+esc(t[1])+'</span></a>';
  }).join('')+'</div>';
  h+='<div class="hb">';
  HB.chapters.forEach(function(c){
    h+='<div class="hbch" id="hbch-'+c.no+'"><h3><span class="no">第'+c.no+'章</span>'+esc(c.title)+'</h3>'+
      '<p class="lead">'+esc(c.lead)+'</p>'+c.html+'</div>';
  });
  h+='</div>';
  $('hbBody').innerHTML=h;
  $('hbBody').dataset.done='1';
  hbHot();
}
function hbJump(no){
  var e=$('hbch-'+no);
  if(e) e.scrollIntoView({behavior:'smooth',block:'start'});
}
function hbHot(){
  var e=$('hbHotList'); if(!e) return;
  var pts=hotPoints(loadAll(),15);
  e.innerHTML=pts.map(function(x,i){
    return '<span class="kbd" style="margin:3px 4px 3px 0;padding:3px 9px">'+(i+1)+'. '+esc(x.name)+'（'+x.count+'组）</span>';
  }).join('');
}
function exportHandbookPDF(){
  go('handbook');
  setTimeout(function(){ window.print(); },350);
}

/* ===================== 初始化 ===================== */
window.addEventListener('DOMContentLoaded',function(){
  loadAll();
  hudUpdate();
  renderHome();
});
window.go=go; window.goBack=goBack; window.openSearch=openSearch;
window.startSeq=startSeq; window.startRandom=startRandom; window.startPoint=startPoint;
window.startLesson=startLesson; window.startStage=startStage; window.startSchool=startSchool;
window.startHot=startHot; window.startOne=startOne; window.showUnit=showUnit;
window.doSearch=doSearch; window.revealAns=revealAns; window.rate=rate;
window.toggleMark=toggleMark; window.prevQ=prevQ; window.nextQ=nextQ;
window.quitQuiz=quitQuiz; window.hbJump=hbJump; window.exportHandbookPDF=exportHandbookPDF;
window.openSchoolList=openSchoolList; window.openMarkPage=openMarkPage;
function searchMore(){
  var res=window._searchRes||[], kw=window._searchKw||'', shown=window._searchShown||60;
  var box=$('searchResult'), more=res.slice(shown,shown+60);
  if(!more.length) return;
  if(box.querySelector('div[style*="text-align:center"]')) box.lastElementChild.remove();
  var html='';
  more.forEach(function(r){
    var sn=hitSnippet(r,kw);
    html+='<button class="lr" style="width:100%;margin-bottom:8px;align-items:flex-start" onclick="startOne('+r.id+')">'+
      '<span class="ln">'+esc(r.qid)+'</span>'+
      '<span class="lt" style="white-space:normal;line-height:1.7">'+
        (sn.f?'<b style="color:var(--green);font-size:11.5px">【'+sn.f+'】</b>':'')+markify(sn.s,kw)+'</span>'+
      '<span class="lc">'+esc(r.year+' '+r.stage)+'</span></button>';
  });
  var n=shown+more.length;
  if(n<res.length) html+='<div style="text-align:center;margin-top:8px"><button class="btn gho sm" onclick="searchMore()">加载更多（已显示 '+n+' / '+res.length+'）</button></div>';
  box.insertAdjacentHTML('beforeend',html);
  window._searchShown=n;
}
window.searchMore=searchMore;
window.openCityList=openCityList; window.startCity=startCity; window.renderCities=renderCities;
window.copyQid=copyQid; window.hbFromHome=hbFromHome;

})();