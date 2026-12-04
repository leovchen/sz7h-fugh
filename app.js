/* 七上历史 · 材料问答题库（期末考试版） */
(function(){
'use strict';

var K = ['A','B','C','D'];
var $ = function(id){ return document.getElementById(id); };
var esc = function(s){
  return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
};

/* ===================== 数据加载 ===================== */
var ALL = [];
var META = window.MMETA || {total:0,subs:0};
var ML = window.MLESSON || {lessonNames:{},unitNames:{},lessons:{},points:{},units:{}};

function loadAll(){
  if(ALL.length) return ALL;
  for(var i=0;i<3;i++){
    var arr = window['MD_'+i];
    if(arr && arr.length) ALL = ALL.concat(arr);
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
  if(push !== false && name!=='quiz'){ _hist.push(name); }
  window.scrollTo(0,0);
  if(name==='points') renderPoints();
  if(name==='handbook') renderHandbook();
}
function goBack(){
  _hist.pop();
  var prev = _hist.pop() || 'home';
  go(prev, false);
}
function openSearch(){ go('search'); var el=$('searchInput'); if(el){ el.focus(); } }

/* ===================== 首页 ===================== */
function renderHome(){
  var data = loadAll();
  var subs = data.reduce(function(a,r){ return a + (r.subs?r.subs.length:0); }, 0);
  var papers = {};
  data.forEach(function(r){ papers[r.year+'|'+r.stage+'|'+r.paper]=1; });
  var np = Object.keys(papers).length;
  var npts = Object.keys(ML.points||{}).length;

  $('heroSub').innerHTML =
    '覆盖 <b>'+META.years[0]+'—'+META.years[META.years.length-1]+'</b> 学年深圳各区及名校联考真题卷的<b>全部非选择题</b>：'+
    '材料题、问答题按单元、课时、考点逐题练习，材料、配图、表格完整呈现，参考答案与逐问解析一题不漏；'+
    '覆盖部编版全册 <b>1—20 课</b>（期末考试版）。';

  $('heroStats').innerHTML =
    '<div class="st"><div class="n">'+data.length+'<small>组</small></div><div class="l">材料题</div></div>'+
    '<div class="st"><div class="n">'+subs+'<small>问</small></div><div class="l">非选择题设问</div></div>'+
    '<div class="st"><div class="n">'+np+'<small>套</small></div><div class="l">独立试卷</div></div>'+
    '<div class="st"><div class="n">20<small>课</small></div><div class="l">全册覆盖</div></div>';

  var m1n=$('m1n'), m1s=$('m1s'), m3l=$('m3l'), m3p=$('m3p');
  if(m1n) m1n.textContent = data.length+' 组';
  if(m1s) m1s.textContent = subs+' 问';
  if(m3l) m3l.textContent = Object.keys(ML.lessons||{}).length+' 课';
  if(m3p) m3p.textContent = npts+' 考点';

  // 封面固定用部编版教材封面（与选择题题库一致），不再用题目配图覆盖

  // 演示卡：挑一道有图有表的
  var demo = data.filter(function(r){ return r.imgs && r.imgs.length && r.stage==='期末'; })[0]
          || data.filter(function(r){ return r.imgs && r.imgs.length; })[0]
          || data[0];
  if(demo){
    $('demoBox').innerHTML = cardHTML(demo, {preview:true});
  }

  // 高频考点
  var pts = Object.entries(ML.points||{}).slice(0,12);
  $('topPoints').innerHTML = pts.map(function(x,idx){
    return '<button class="mode" onclick="startPoint(\''+esc(x[0]).replace(/'/g,"\\'")+'\')">'+
      '<span class="ser">'+String(idx+1).padStart(2,'0')+'</span>'+
      '<span class="idx">高频考点</span>'+
      '<h3>'+esc(x[0])+'</h3>'+
      '<div class="mt"><i>考查 '+x[1]+' 次</i></div>'+
      '<span class="go">进入练习 →</span></button>';
  }).join('');

  // 年份筛选
  var yc = {};
  data.forEach(function(r){ if(r.year) yc[r.year]=(yc[r.year]||0)+1; });
  var ykeys = Object.keys(yc).sort().reverse();
  $('yearFilter').innerHTML = ykeys.map(function(y){
    return '<button class="fb" onclick="startYear(\''+y+'\')">'+y+'<em>'+yc[y]+'</em></button>';
  }).join('');
  if($('yearTotal')) $('yearTotal').textContent = ykeys.length+' 个学年';
}

/* ===================== 卡片渲染 ===================== */
function cardHTML(q, opt){
  opt = opt || {};
  var h = '<div class="mcard" id="card-'+q.id+'">';

  // 头部
  h += '<div class="mhead">';
  if(q.lesson) h += '<span class="chip u'+q.unit+'">第'+q.lesson+'课 '+esc(q.lessonName||'')+'</span>';
  if(q.point) h += '<span class="chip">'+esc(q.point)+'</span>';
  if(q.level) h += '<span class="chip'+(q.level==='提高'?' hard':'')+'">'+q.level+'</span>';
  if(q.stage) h += '<span class="chip mock">'+esc(q.year)+' · '+esc(q.stage)+'</span>';
  h += '<span class="qid" title="'+esc(q.paper)+'">'+esc(q.year)+' '+esc(q.stage)+' · 第'+q.num+'题</span>';
  h += '</div>';

  // 题干引入语
  if(q.stem){
    h += '<div class="mstem">'+paragraphs(q.stem)+'</div>';
  }

  // 材料
  (q.mats||[]).forEach(function(m, i){
    h += '<div class="mat">';
    h += '<span class="mtag">材料'+(matsNum(i))+'</span>';
    h += '<div class="mtext">'+splitSrc(m.text)+'</div>';
    // 材料配图
    if(m.imgs && m.imgs.length){
      h += '<div class="mimgs">'+m.imgs.map(function(u){
        return '<img src="'+u+'" alt="材料'+(i+1)+'配图" loading="lazy">';
      }).join('')+'</div>';
    }
    h += '</div>';
  });

  // 表格（题干/材料区）
  (q.tables||[]).forEach(function(t){
    h += '<div class="tblwrap">'+t+'</div>';
  });

  // 题内其余配图（已在材料里出现的不重复）
  var used = {};
  (q.mats||[]).forEach(function(m){ (m.imgs||[]).forEach(function(u){ used[u]=1; }); });
  var rest = (q.imgs||[]).filter(function(u){ return !used[u]; });
  if(rest.length){
    h += '<div class="qimgs">'+rest.map(function(u){
      return '<img src="'+u+'" alt="题目配图" loading="lazy">';
    }).join('')+'</div>';
  }

  // 无图说明
  if(q.noimg) h += '<div class="noimg">'+esc(q.noimg)+'</div>';

  // 设问
  if(q.subs && q.subs.length){
    h += '<div class="subs">';
    q.subs.forEach(function(s){
      h += '<div class="sub"><span class="sno">'+s.no+'</span><span class="stx">'+esc(s.text)+'</span></div>';
    });
    h += '</div>';
  }

  // 作答区
  if(!opt.preview){
    h += '<div class="ansarea"><div class="alab">我的答案（先写自己的，再对答案）</div>'+
         '<textarea id="ta-'+q.id+'" placeholder="按设问序号分点写，如：(1)……(2)……"></textarea></div>';
  }

  // 答案区（默认折叠）
  if(!opt.preview){
    h += '<div class="mansw">'+
      '<div class="ahd"><span class="lb">参考答案</span>'+
      '<span class="rt">'+((q.subs||[]).length)+' 问 · '+((q.ans||'').length)+' 字</span>'+
      '<button class="btn gho sm" style="margin-left:auto" id="btnReveal-'+q.id+'" onclick="revealAns('+q.id+')">查看答案</button></div>'+
      '<div id="ansBox-'+q.id+'" class="masked">'+ansHTML(q)+'</div></div>';
  }else{
    h += '<div class="mansw"><div class="ahd"><span class="lb">参考答案</span>'+
      '<span class="rt">点「开始练习」可完整作答</span></div>'+
      '<div id="ansBox-'+q.id+'">'+ansHTML(q)+'</div></div>';
  }

  h += '</div>';
  return h;
}

function matsNum(i){
  var cn = ['一','二','三','四','五','六','七','八','九','十','十一','十二'];
  return cn[i] || (i+1);
}

function paragraphs(t){
  return String(t||'').split(/\n+/).filter(Boolean)
    .map(function(x){ return '<p>'+esc(x)+'</p>'; }).join('');
}

/* 出处行右对齐 */
function splitSrc(t){
  var lines = String(t||'').split(/\n/);
  return lines.map(function(x){
    x = x.trim();
    if(!x) return '';
    if(/^[—–\-]{1,2}\s*(摘编自|据|引自|摘自|整理自|选自)/.test(x) || /^——/.test(x)){
      return '<span class="msrc">'+esc(x)+'</span>';
    }
    return '<p>'+esc(x)+'</p>';
  }).join('');
}

/* 答案：按 (1)(2)(3) 拆分 */
function ansHTML(q){
  var ans = String(q.ans||'').trim();
  var exp = String(q.exp||'').trim();
  var h = '';
  if(ans){
    var parts = splitBySub(ans);
    if(parts.length>1){
      parts.forEach(function(p){
        h += '<div class="qans"><div class="qn">第 '+p.no+' 问</div><div class="qt">'+esc(p.text)+'</div></div>';
      });
    }else{
      h += '<div class="qans"><div class="qn">参考答案</div><div class="qt">'+esc(ans)+'</div></div>';
    }
  }else{
    h += '<div class="noimg">本题原卷未提供参考答案。</div>';
  }
  if(exp){
    h += '<div class="mexp"><span class="eh">逐问解析</span><div class="eb">'+esc(exp)+'</div></div>';
  }
  return h;
}

function splitBySub(text){
  var re = /[（(]\s*(\d{1,2})\s*[）)]/g, m, pos = [], out = [];
  while((m = re.exec(text))){ pos.push({s:m.index, no:+m[1], e:m.index+m[0].length}); }
  if(!pos.length) return [];
  for(var i=0;i<pos.length;i++){
    var end = (i+1<pos.length) ? pos[i+1].s : text.length;
    var seg = text.slice(pos[i].e, end).trim();
    if(seg) out.push({no:pos[i].no, text:seg});
  }
  return out;
}

/* ===================== 答题流程 ===================== */
var QZ = {list:[], i:0, mode:'', answers:{}, revealed:{}, marks:{}};

function startQuiz(list, mode){
  if(!list || !list.length){ alert('该范围没有题目'); return; }
  QZ.list = list; QZ.i = 0; QZ.mode = mode || '';
  go('quiz');
  renderQ();
}

function startSeq(){
  var d = loadAll().slice().sort(function(a,b){
    var la=a.lesson||99, lb=b.lesson||99;
    if(la!==lb) return la-lb;
    return a.id-b.id;
  });
  startQuiz(d, '全题库顺序');
}
function startRandom(){
  var d = loadAll().slice();
  for(var i=d.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=d[i]; d[i]=d[j]; d[j]=t; }
  startQuiz(d.slice(0, Math.min(30, d.length)), '随机练习');
}
function startPoint(p){
  var d = loadAll().filter(function(r){
    return (r.points||[]).indexOf(p)>=0 || r.point===p;
  });
  startQuiz(d, '考点：'+p);
}
function startLesson(k){
  var d = loadAll().filter(function(r){
    return (r.lessons||[]).indexOf(k)>=0 || r.lesson===k;
  });
  startQuiz(d, '第 '+k+' 课');
}
function startYear(y){
  var d = loadAll().filter(function(r){ return r.year===y; });
  startQuiz(d, y);
}

function renderQ(){
  var q = QZ.list[QZ.i];
  if(!q){ quitQuiz(); return; }
  if($('qzProg')) $('qzProg').textContent = (QZ.i+1)+' / '+QZ.list.length;
  if($('qzBar')) $('qzBar').style.width = ((QZ.i)/QZ.list.length*100)+'%';
  if($('qzMode')) $('qzMode').textContent = QZ.mode;
  if($('btnPrev')) $('btnPrev').disabled = QZ.i<=0;
  if($('btnNext')) $('btnNext').textContent = (QZ.i>=QZ.list.length-1) ? '完成练习' : '下一题 →';
  if($('btnMark')) $('btnMark').classList.toggle('on', !!QZ.marks[q.id]);

  $('qzContent').innerHTML = cardHTML(q, {});

  // 恢复已写答案
  var ta = $('ta-'+q.id);
  if(ta){
    if(QZ.answers[q.id]) ta.value = QZ.answers[q.id];
    ta.addEventListener('input', function(){ QZ.answers[q.id]=ta.value; });
  }
  // 已展开过答案的，直接显示
  if(QZ.revealed[q.id]) revealAns(q.id, true);

  // 小图放大（复用选择题题库的规则：只放大 <140px 的小图）
  document.querySelectorAll('#qzContent img').forEach(function(im){
    var fit = function(){
      var nw = im.naturalWidth; if(!nw) return;
      if(nw >= 140){ im.style.width=''; im.style.height=''; return; }
      var box = im.parentElement ? im.parentElement.getBoundingClientRect().width : 0;
      var want = Math.min(150, Math.max(nw, box ? box*0.5 : 120));
      im.style.width = Math.round(want)+'px';
      im.style.height = 'auto';
    };
    if(im.complete && im.naturalWidth) fit(); else im.addEventListener('load', fit, {once:true});
  });

  window.scrollTo(0,0);
}

function revealAns(id, silent){
  var box = $('ansBox-'+id);
  if(!box) return;
  box.classList.remove('masked');
  var btn = $('btnReveal-'+id);
  if(btn){ btn.textContent = '已展开'; btn.disabled = true; }
  QZ.revealed[id] = 1;
  if(silent) return;
  // 展开后附自评（挂在答案区之后）
  var host = box.parentElement;          // .mansw
  if(host && !host.querySelector('.selfrate')){
    var d = document.createElement('div');
    d.className = 'selfrate';
    d.innerHTML = '<span class="rl">自评这道题：</span>'+
      '<button class="rtbtn" onclick="rate('+id+',1,this)">基本全对</button>'+
      '<button class="rtbtn" onclick="rate('+id+',2,this)">部分会</button>'+
      '<button class="rtbtn bad" onclick="rate('+id+',0,this)">还不会</button>';
    host.appendChild(d);
  }
}

function rate(id, v, el){
  el.parentElement.querySelectorAll('.rtbtn').forEach(function(b){ b.classList.remove('on'); });
  el.classList.add('on');
  var st = loadStore();
  st.rate = st.rate || {};
  st.rate[id] = v;
  if(v===1) st.good = (st.good||0)+1;
  st.done = Object.keys(st.rate).length;
  saveStore(st);
  hudUpdate();
}
function toggleMark(){
  var q = QZ.list[QZ.i]; if(!q) return;
  QZ.marks[q.id] = !QZ.marks[q.id];
  $('btnMark').classList.toggle('on', !!QZ.marks[q.id]);
  var st = loadStore(); st.marks = QZ.marks; saveStore(st);
  $('btnMark').textContent = QZ.marks[q.id] ? '已标记待复习' : '标记待复习';
}
function prevQ(){ if(QZ.i>0){ QZ.i--; renderQ(); } }
function nextQ(){
  if(QZ.i>=QZ.list.length-1){
    var n = Object.keys(QZ.answers).length;
    alert('这组练完了，共 '+QZ.list.length+' 组材料题。\n已作答 '+n+' 组。');
    quitQuiz(); return;
  }
  QZ.i++; renderQ();
}
function quitQuiz(){ go('home'); }

/* ===================== 本地存储 ===================== */
function loadStore(){
  try{ return JSON.parse(localStorage.getItem('sz7h_mat')||'{}'); }catch(e){ return {}; }
}
function saveStore(o){
  try{ localStorage.setItem('sz7h_mat', JSON.stringify(o)); }catch(e){}
}
function hudUpdate(){
  var st = loadStore();
  var done = st.done||0;
  var rate = st.rate||{};
  var good = 0, tot = 0;
  Object.keys(rate).forEach(function(k){ tot++; if(rate[k]===1) good++; });
  if($('hudDone')) $('hudDone').textContent = done;
  if($('hudAcc')) $('hudAcc').textContent = tot ? Math.round(good/tot*100)+'%' : '–';
  QZ.marks = st.marks || {};
}

/* ===================== 按课时 ===================== */
function renderPoints(){
  var data = loadAll();
  /* 课时 → 单元 的权威归属表（部编版七上：1-3 / 4-8 / 9-15 / 16-20） */
  var L2U = (window.MLESSON && window.MLESSON.l2u) || window.ML_L2U || {};
  function unitOfLesson(l){ return L2U[l] || 0; }

  var byUnit = {};
  data.forEach(function(r){
    /* 一道题可能跨课/跨单元：按"每一课自己的单元"归类，
       绝不能把该题涉及的全部课时都塞进每一个单元（那样第19课会跑到第一单元去）。 */
    var seen = {};                       // 本题已计入的单元，避免同题在同单元重复计数
    (r.lessons && r.lessons.length ? r.lessons : (r.lesson?[r.lesson]:[])).forEach(function(l){
      if(!l) return;
      var u = unitOfLesson(l);
      if(!u) return;
      byUnit[u] = byUnit[u] || {n:0, lessons:{}, points:{}};
      if(!seen[u]){ byUnit[u].n++; seen[u]=1; }
      byUnit[u].lessons[l] = (byUnit[u].lessons[l]||0) + 1;
    });
    /* 考点也归到"其所在课时"的单元 */
    (r.lessons && r.lessons.length ? r.lessons : (r.lesson?[r.lesson]:[])).forEach(function(l){
      var u = unitOfLesson(l); if(!u) return;
      (r.points||[]).forEach(function(p){
        if(!p) return;
        byUnit[u].points[p] = (byUnit[u].points[p]||0) + 1;
      });
    });
  });

  $('ptTotal').textContent = data.length+' 组 · '+Object.keys(ML.points||{}).length+' 考点';

  var uk = Object.keys(byUnit).sort();
  $('unitFilter').innerHTML = uk.map(function(u,k){
    return '<button class="fb'+(k===0?' on':'')+'" onclick="showUnit('+u+',this)">第'+u+'单元<em>'+byUnit[u].n+'</em></button>';
  }).join('');

  window._BYUNIT = byUnit;
  if(uk.length) showUnit(+uk[0]);
}

function showUnit(u, el){
  if(el){ el.parentElement.querySelectorAll('.fb').forEach(function(b){ b.classList.remove('on'); }); el.classList.add('on'); }
  var byUnit = window._BYUNIT||{};
  var info = byUnit[u]; if(!info) return;
  var name = (ML.unitNames||{})[String(u)] || '';
  var lessons = Object.keys(info.lessons).map(Number).sort(function(a,b){return a-b;});

  var h = '<div class="sec" style="margin-top:22px">'+
    '<div class="sh"><span class="sn">'+String(u).padStart(2,'0')+'</span><h2>第'+u+'单元 '+esc(name)+'</h2>'+
    '<span class="rt">'+info.n+' 组材料题</span></div>'+
    '<p class="ssub">'+lessons.length+' 课 · '+Object.keys(info.points).length+' 考点。点课时进入该课全部材料题。</p>';

  h += '<div class="ub open"><button class="uh" onclick="this.parentElement.classList.toggle(\'open\')">'+
    '<span class="ui"><b>第'+u+'单元</b><span>'+esc(name)+'</span></span>'+
    '<span class="uc"><b>'+info.n+'</b>组</span>'+
    '<span class="expbtn"><span class="etxt">展开课时</span><span class="car">▾</span></span></button><div class="ls">';
  lessons.forEach(function(k){
    h += '<button class="lr" onclick="startLesson('+k+')"><span class="ln">第 '+k+' 课</span>'+
      '<span class="lt">'+esc((ML.lessonNames||{})[String(k)]||'')+'</span>'+
      '<span class="lc">'+info.lessons[k]+' 组</span></button>';
  });
  h += '</div></div>';

  // 考点
  var pts = Object.entries(info.points).sort(function(a,b){ return b[1]-a[1]; });
  if(pts.length){
    h += '<div class="sec" style="margin-top:24px"><div class="sh"><h2 style="font-size:17px">本单元考点</h2>'+
      '<span class="rt">按考查次数</span></div><div class="g3">';
    pts.forEach(function(p){
      h += '<button class="mode mini" onclick="startPoint(\''+esc(p[0]).replace(/'/g,"\\'")+'\')">'+
        '<h3>'+esc(p[0])+'</h3>'+
        '<div class="mt"><i>考查 '+p[1]+' 次</i></div></button>';
    });
    h += '</div></div>';
  }
  h += '</div>';
  $('pointList').innerHTML = h;
}

/* ===================== 搜索 ===================== */
function doSearch(){
  var kw = ($('searchInput').value||'').trim();
  if(!kw){ $('searchResult').innerHTML = '<div class="noimg">输入关键词再搜。</div>'; return; }
  var data = loadAll();
  var res = data.filter(function(r){
    var blob = [r.stem, r.point, r.paper, r.school, (r.mats||[]).map(function(m){return m.text;}).join(' '),
      (r.subs||[]).map(function(s){return s.text;}).join(' '), r.ans, (r.points||[]).join(' ')].join(' ');
    return blob.indexOf(kw)>=0;
  });
  if(!res.length){ $('searchResult').innerHTML = '<div class="noimg">没找到含「'+esc(kw)+'」的题目，换个关键词试试。</div>'; return; }
  var h = '<div class="sec" style="margin-top:20px"><div class="sh"><h2>找到 '+res.length+' 组</h2>'+
    '<span class="rt">点题进入练习</span></div>';
  res.slice(0,60).forEach(function(r){
    var stem = (r.stem||'').slice(0,70);
    h += '<button class="lr" style="width:100%;margin-bottom:8px" onclick="startOne('+r.id+')">'+
      '<span class="ln">第'+r.num+'题</span>'+
      '<span class="lt">'+esc(stem || ((r.mats||[])[0]||{}).text||'')+'</span>'+
      '<span class="lc">'+esc(r.year+' '+r.stage)+'</span></button>';
  });
  if(res.length>60) h += '<div class="noimg">仅显示前 60 组，请加更精确的关键词。</div>';
  h += '</div>';
  $('searchResult').innerHTML = h;
}
function startOne(id){
  var q = loadAll().filter(function(r){ return r.id===id; })[0];
  if(q) startQuiz([q], '单题练习');
}

/* ===================== 手册 ===================== */
function renderHandbook(){
  if($('hbBody').dataset.done) { hbHot(); return; }
  var HB = window.MHB; if(!HB){ $('hbBody').innerHTML='<div class="noimg">手册数据未载入。</div>'; return; }

  var h = '<div class="sec" style="margin-top:4px">'+
    '<div class="sh"><span class="sn">HB</span><h2>'+esc(HB.title)+'</h2><span class="rt">期末考试版</span></div>'+
    '<p class="ssub">'+esc(HB.sub)+'</p>'+
    '<div class="stats">'+HB.stats.map(function(s){
      return '<div class="st"><div class="n">'+esc(s.n)+'</div><div class="l">'+esc(s.l)+'</div></div>';
    }).join('')+'</div></div>';

  h += '<div class="hbtoc">'+HB.toc.map(function(t){
    return '<a href="javascript:void(0)" onclick="hbJump(\''+t[0]+'\')"><span class="n">第'+t[0]+'章</span><span>'+esc(t[1])+'</span></a>';
  }).join('')+'</div>';

  h += '<div class="hb">';
  HB.chapters.forEach(function(c){
    h += '<div class="hbch" id="hbch-'+c.no+'"><h3><span class="no">第'+c.no+'章</span>'+esc(c.title)+'</h3>'+
      '<p class="lead">'+esc(c.lead)+'</p>'+ c.html +'</div>';
  });
  h += '</div>';

  $('hbBody').innerHTML = h;
  $('hbBody').dataset.done = '1';
  hbHot();
}
function hbJump(no){
  var el = $('hbch-'+no);
  if(el){ el.scrollIntoView({behavior:'smooth', block:'start'}); }
}
function hbHot(){
  var el = $('hbHotList'); if(!el) return;
  var pts = Object.entries(ML.points||{}).slice(0,15);
  el.innerHTML = pts.map(function(x,i){
    return '<span class="kbd" style="margin:3px 4px 3px 0;padding:3px 9px">'+(i+1)+'. '+esc(x[0])+'（'+x[1]+'次）</span>';
  }).join('');
}

/* ===================== 初始化 ===================== */
window.addEventListener('DOMContentLoaded', function(){
  loadAll();
  hudUpdate();
  renderHome();
});
// 暴露给 inline onclick
window.go=go; window.goBack=goBack; window.openSearch=openSearch;
window.startSeq=startSeq; window.startRandom=startRandom; window.startPoint=startPoint;
window.startLesson=startLesson; window.startYear=startYear; window.startOne=startOne;
window.showUnit=showUnit; window.doSearch=doSearch; window.revealAns=revealAns;
window.rate=rate; window.toggleMark=toggleMark; window.prevQ=prevQ; window.nextQ=nextQ;
window.quitQuiz=quitQuiz; window.hbJump=hbJump; window.exportHandbookPDF=exportHandbookPDF;

/* 导出 PDF：确保手册已渲染 → 打印。浏览器「目标」选「另存为 PDF」 */
function exportHandbookPDF(){
  go('handbook');
  setTimeout(function(){
    window.print();
  }, 350);
}

})();