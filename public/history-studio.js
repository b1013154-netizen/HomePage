import {profiles,hash,dice,shuffled} from './history-engine.js';
import {createSets,members,activeSets} from './history-sets.js';
import {modes,play} from './history-play.js';
import {poster,saveImage,movie} from './history-media.js';

const $=id=>document.getElementById(id);
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const options=list=>list.map((s,i)=>'<option value="'+i+'">'+safe(s)+'</option>').join('');
const sign=n=>(n>0?'+':'')+n;
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tokyo'});
const key='asobiba.historia.titles.v1';
export function initStudio(raw,album,grades){
  const people=profiles(raw), sets=createSets(people), person=id=>people[id-1];
  const all=people.map(p=>p.id);
  const owned=()=>people.filter(p=>album[p.name]).map(p=>p.id);
  let unlocked=activeSets(sets,owned().map(person)),latest=[],seed,pool,picks,mode,friend,source,choice,serial=0;
  let badges=new Set();
  try{badges=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}
  function earn(...titles){
    const added=titles.filter(t=>t&&!badges.has(t));
    added.forEach(t=>badges.add(t));
    try{localStorage.setItem(key,JSON.stringify([...badges]))}catch{}
    return added.length?'<p class="prize">称号獲得　'+added.join(' ／ ')+'</p>':'';
  }
  const panel=$('studio');
  function show(content){
    serial++;
    panel.hidden=false;
    panel.innerHTML='<div class="row"><b>HISTORIA　／　遊戯室</b><button id="fold">閉じる ×</button></div>'+content;
    $('fold').onclick=()=>{panel.hidden=true;$('hnav').scrollIntoView()};
    panel.scrollIntoView();
  }
  function portraits(ids,roles=[]){
    return ids.map((id,i)=>{
      const p=person(id);
      return '<div><img alt="" src="'+p.picture+'"><small>'+safe(roles[i]||p.skill)+'</small><b>'+p.name+'</b></div>';
    }).join('');
  }
  const info=s=>'<small>'+s.kind+'　／　相性 '+sign(s.bonus)+'</small><h3>'+s.title+'</h3><p>'+s.note+'</p><p class="scene">もしもの一幕　'+s.scene+'</p>';
  const dialog=document.createElement('dialog');
  dialog.id='bond';dialog.setAttribute('aria-label','セットの物語');document.body.append(dialog);
  function reveal(list,i=0,fresh=false){
    const s=list[i], ids=members(s,new Set(owned())).slice(0,s.need);
    dialog.innerHTML='<div class="glow"><small>✦　'+(fresh?'新セット完成':'セット回想')+'　'+(i+1)+' / '+list.length+'</small><div class="cast">'+portraits(ids)+'</div>'+info(s)+'</div><div class="row"><button id="done">閉じる</button><button id="use">この仲間で遊ぶ</button>'+(i+1<list.length?'<button id="nextBond">次の縁 →</button>':'')+'</div>';
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    $('done').onclick=()=>dialog.close();
    $('use').onclick=()=>{dialog.close();menu(ids)};
    if($('nextBond'))$('nextBond').onclick=()=>reveal(list,i+1,fresh);
  }
  function book(){
    const have=new Set(owned());
    show('<h2>セット図鑑　'+unlocked.length+' / '+sets.length+'</h2><p>別々のパックでも収集できます。同じ人物は一人分。遊びで一緒に配役すると連携や対立が発生します。相性はゲーム独自の値です。</p><details><summary>獲得した称号　'+badges.size+'</summary>'+([...badges].map(safe).join(' ／ ')||'各企画に挑戦してみよう。')+'</details><label>絞り込み <select id="view">'+options(['すべて','完成','あと一人','未完成'])+'</select></label><div id="shelf"></div>');
    function refresh(){
      const view=+$('view').value;
      $('shelf').innerHTML=sets.map(s=>{
        const got=members(s,have),left=Math.max(0,s.need-got.length),secret=s.kind==='時空を超えた共演'&&left;
        if((view===1&&left)||(view===2&&left!==1)||(view===3&&!left))return '';
        return '<details><summary>'+(!left?'✦ ':left===1?'あと1人　':'')+(secret?'秘密の共演 №'+(s.index+1):s.title)+'　'+Math.min(got.length,s.need)+' / '+s.need+'</summary><p>'+s.kind+'　候補のうち'+s.need+'人</p><p>'+s.ids.map(id=>(have.has(id)?'✓ ':'')+person(id).name).join(' ／ ')+'</p>'+(!left?info(s)+'<button data-show="'+s.index+'">演出を見る</button>':'')+'</details>';
      }).join('')||'<p>該当するセットはありません。</p>';
    }
    $('shelf').onclick=e=>{if(e.target.dataset.show)reveal([sets[+e.target.dataset.show]])};
    $('view').onchange=refresh;refresh();
  }
  function menu(ids){
    friend=null;
    show('<h2>偉人たちで遊ぶ</h2>'+(ids?'':'<div class="row"><button id="sample">お試し　信長と光秀を相部屋にする →</button><button id="daily">今日の10人で経営する</button></div>')+'<p>'+(ids?ids.map(i=>person(i).name).join('、')+'を優先して編成。':'毎日、日本時間の0時に全員共通の10人が入れ替わります。')+' 物語・発言・相性は創作です。</p><div id="modes">'+modes.map(m=>'<button data-mode="'+m.id+'"><small>0'+(m.id+1)+'　／　'+m.size+'人</small><strong>'+m.name+'</strong>'+m.description+'</button>').join('')+'</div>');
    if(!ids){
      $('sample').onclick=()=>{setup(3,[140,143]);$('auto').click();$('run').click()};
      $('daily').onclick=()=>{setup(0);$('source').value='0';$('source').onchange();$('auto').click();$('run').click()};
    }
    $('modes').onclick=e=>{const el=e.target.closest('button');if(el)setup(+el.dataset.mode,ids)};
  }
  $('games').onclick=()=>menu();
  $('sets').onclick=book;

  function setup(id,priority){
    mode=modes[id]; choice=0;
    show('<h2>'+mode.name+'</h2><p>'+mode.description+'</p><div class="row"><button id="other">← 企画一覧</button><label>顔ぶれ <select id="source">'+options(['今日の10人','ランダム','直前のパック','アルバムから',...(priority?['指定メンバー']:[]),...(friend?['友達の挑戦']:[])])+'</select></label><label>お題 <select id="theme">'+options(mode.options)+'</select></label></div><input id="question" hidden maxlength="64" placeholder="相談内容（共有リンクには含めません）" aria-label="相談内容"><p id="hint"></p><div id="order"></div><div class="row"><button id="auto">おまかせ編成</button><button id="undo">一手戻す</button><button id="clearCast">選び直す</button></div><input type="search" id="find" placeholder="アルバムを名前・特技で検索" aria-label="アルバム検索" hidden><div id="players"></div><button id="run">結果を見る →</button><div id="story"></div>');
    $('other').onclick=()=>menu();
    const select=$('source'),theme=$('theme');
    select.options[2].disabled=!latest.length;
    select.options[3].disabled=!owned().length;
    select.selectedIndex=friend?select.options.length-1:priority?4:latest.length?2:0;
    if(friend){theme.value=friend.option;select.disabled=theme.disabled=true}
    const cpu=()=>id===6&&theme.value==='0';
    function reset(){
      source=select.value;
      seed=friend?friend.seed:source==='0'?hash('historia'+day()):random();
      const first=source==='2'?latest:source==='4'?priority:[];
      pool=friend?friend.pool:source==='3'?owned():[...new Set([...first,...shuffled(all,dice(seed))])].slice(0,10);
      $('find').hidden=source!=='3';$('find').value='';
      picks=[];update();
    }
    function take(p){
      picks.push(p);
      if(cpu()){
        const left=pool.filter(i=>!picks.includes(i));
        const team=picks.filter((_,i)=>i%2).map(person);
        const value=i=>hash(seed+'-'+i)%10+activeSets(sets,[...team,person(i)]).reduce((n,s)=>n+s.bonus,0);
        picks.push(left.sort((a,b)=>value(b)-value(a))[0]);
      }
    }
    function candidates(){
      const term=$('find').value.trim();
      $('players').innerHTML=pool.filter(i=>!picks.includes(i)).filter(i=>[person(i).name,person(i).skill,person(i).motif].join('').includes(term)).map(i=>{
        const p=person(i);
        return '<button data-p="'+i+'" '+(picks.length===mode.size?'disabled':'')+'><img loading="lazy" src="'+p.picture+'" alt=""><b>'+p.name+'</b><small>'+p.skill+' ／ '+p.motif+'</small></button>';
      }).join('');
    }
    function update(){
      serial++;choice=0;$('story').innerHTML='';
      $('question').hidden=!(id===4&&theme.value==='5');
      $('hint').textContent=(friend?'同じ候補とお題で挑戦中。':source==='0'?day()+' 共通の10人。':source==='2'?'重複・不足分はゲストで補充。':'')+(pool.length<mode.size?'人数不足です。別の顔ぶれに切り替えてください。':id===6?(picks.length===10?'指名完了！':(picks.length%2?'B':'A')+'組の指名です。'):mode.size+'人を配役順に選択。おまかせもできます。')+'　'+picks.length+' / '+mode.size;
      const preview=play({mode:id,seed,option:+theme.value,ids:[...new Set([...picks,...pool,...all])].slice(0,mode.size)},people,sets);
      $('order').innerHTML=preview.roles.map((r,i)=>'<span>'+r+'　<b>'+(picks[i]?person(picks[i]).name:'—')+'</b></span>').join('');
      $('undo').disabled=$('clearCast').disabled=!picks.length;
      $('auto').disabled=picks.length===mode.size||pool.length<mode.size;
      $('run').disabled=picks.length!==mode.size;
      if(picks.length===mode.size)$('hint').textContent+='　配役決定！';
      $('players').hidden=picks.length===mode.size;
      candidates();
    }
    $('find').oninput=candidates;
    $('players').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){take(+b.dataset.p);update()}};
    $('auto').onclick=()=>{
      const list=source==='3'?shuffled(pool,dice(seed)):pool;
      while(picks.length<mode.size)take(list.find(i=>!picks.includes(i)));
      update();
    };
    $('undo').onclick=()=>{picks.splice(cpu()?-2:-1);update()};
    $('clearCast').onclick=()=>{picks=[];update()};
    select.onchange=reset;
    theme.onchange=()=>{if(id===6)picks=[];update()};
    $('question').oninput=update;
    $('run').onclick=()=>{
      const question=$('question').hidden?'':$('question').value.trim();
      if(!$('question').hidden&&!question){$('question').focus();return}
      result({mode:id,seed,option:+theme.value,ids:picks.slice(),choice,question});
    };
    reset();
  }
  async function result(game){
    const token=++serial, r=play(game,people,sets);
    const story=$('story');
    const titles=['時空の経営者','漂流日誌の著者','人生の人事部','密室の目撃者','議事録係','時間旅行者','歴史の監督','二周目の勇者','異能の契約者','千年の写真家'];
    const badgesNow=earn(titles[mode.id],r.score>=90&&'奇跡の采配',r.bonds.some(s=>s.bonus<0)&&'因縁の仲裁人',source==='0'&&'今日の立会人',friend&&'挑戦者');
    const link=new URL(location.pathname,location.origin);
    const sharedPool=source==='3'?shuffled([...new Set([...picks,...shuffled(pool,dice(seed))])].slice(0,10),dice(seed)):pool;
    if(!game.question)link.hash='challenge='+btoa(JSON.stringify([game.mode,seed,game.option,sharedPool,picks,game.choice])).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
    const opponent=friend&&play(friend,people,sets);
    const challenge=friend?'<div class="scene">友達の結末　'+safe(opponent.ending)+'<br>展開スコア　友達 '+opponent.score+' ／ あなた '+r.score+'<br><small>物語の展開を数値化した遊び用の指標です。</small></div>':'';
    const tweet=new URL('https://twitter.com/intent/tweet');
    tweet.searchParams.set('text','【'+mode.name+'】'+(game.question?'偉人に相談してみた':r.title.slice(0,28))+'\n'+r.ending.slice(0,45)+'\n#歴史上の人物ガチャ');
    tweet.searchParams.set('url',link.href);
    story.innerHTML='<div class="paper"><small>'+mode.name+'　／　創作ストーリー</small><h2>'+safe(r.title)+'</h2><div class="row">'+r.stats.map(([k,v])=>'<span>'+k+' <b>'+v+'</b></span>').join('')+'</div>'+r.lines.map(([k,v])=>'<p><b>'+k+'</b>　'+safe(v)+'</p>').join('')+(r.line&&!r.lines.some(([,s])=>s===r.line)?'<p>'+r.line+'</p>':'')+r.bonds.map(s=>'<div class="scene"><b>✦ セット発動</b><br>'+info(s)+'</div>').join('')+'<h3>'+safe(r.ending)+'</h3>'+(mode.id===8?'<div class="row"><button id="yes">受け取る</button><button id="no">辞退する</button></div>':'')+challenge+badgesNow+'</div><div id="poster"></div><p>'+(game.question?'自由入力は画像・動画に入ります。Xの文章とリンクには含みません。':source==='3'?'共有する候補は配役した人物を含む最大10人です。':'リンクから同じ候補・お題で遊び、結末を比べられます。')+' Xには保存した画像や動画を添付できます。</p><div class="row"><button id="png" disabled>画像を保存</button><button id="video" disabled>縦動画を作る</button><a target="_blank" rel="noopener" href="'+safe(tweet.href)+'">Xで共有 ↗</a>'+(!game.question?'<button id="copy">挑戦リンクをコピー</button>':'')+'</div><div id="file" role="status"></div><div class="row"><button id="again">別の10人で遊ぶ</button><button id="return">配役に戻る</button></div>';
    story.scrollIntoView();
    if($('yes'))[$('yes'),$('no')].forEach((b,i)=>b.onclick=()=>{choice=i+1;result({...game,choice})});
    $('again').onclick=()=>{friend=null;setup(mode.id);$('source').value='1';$('source').onchange()};
    $('return').onclick=()=>panel.scrollIntoView();
    if($('copy'))$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(link.href);$('copy').textContent='コピーしました'}catch{prompt('このリンクをコピー',link.href)}};
    const file=$('file');
    try{
      const canvas=await poster(r,mode,game.option);
      if(serial!==token)return;
      $('poster').append(canvas);
      $('png').disabled=false;
      $('png').onclick=()=>saveImage(canvas,file);
      $('video').disabled=false;
      $('video').onclick=async e=>{
        const btn=e.currentTarget;btn.disabled=true;
        try{await movie(r,mode,file)}catch{file.textContent='この環境では録画できません。画像保存をご利用ください。'}
        btn.disabled=false;
      };
    }catch{file.textContent='画像の準備に失敗しました。もう一度お試しください。'}
  }
  function loadChallenge(){
    if(!location.hash.startsWith('#challenge='))return;
    try{
      const code=location.hash.slice(11);
      if(code.length>14000)throw Error();
      const [m,s,o,list,ids,ch]=JSON.parse(atob(code.replaceAll('-','+').replaceAll('_','/')));
      if(![m,s,o,ch].every(Number.isInteger)||!modes[m]?.options[o]||s<0||s>4294967295||ch<0||ch>2||m===4&&o===5||!Array.isArray(list)||!Array.isArray(ids)||list.length>10||ids.length!==modes[m].size||new Set(list).size!==list.length||new Set(ids).size!==ids.length||!list.every(i=>Number.isInteger(i)&&person(i))||!ids.every(i=>list.includes(i)))throw Error();
      friend={mode:m,seed:s,option:o,pool:list,ids,choice:ch};setup(m);
    }catch{friend=null;show('<p>リンクを読み込めません。上の「10の遊び」から始めてください。</p>')}
  }
  addEventListener('hashchange',loadChallenge);
  loadChallenge();
  return {onPack(cards,n){
    panel.hidden=true;serial++;friend=null;
    latest=cards.map(c=>c.id);
    const next=activeSets(sets,owned().map(person)),fresh=next.filter(s=>!unlocked.includes(s));
    unlocked=next;
    const rank=Math.max(...cards.map(c=>grades.findIndex(g=>g[0]===c.grade)));
    const [code,,weight]=grades[rank],prob=grades.slice(rank).reduce((sum,g)=>sum+g[2],0)/1000;
    const name=person(cards.find(c=>c.grade===code).id).name;
    $('follow').innerHTML='<div class="row"><button id="launch">このパックで遊ぶ →</button><button id="log">セット図鑑　'+next.length+' / '+sets.length+'</button></div><p>'+cards.length+'枚で'+code+'以上が出る確率 '+((1-(1-prob)**cards.length)*100).toFixed(2)+'%　／　1枚で'+code+'の'+name+'を引く確率 '+Number((weight/10/n).toFixed(5))+'%</p>'+earn(rank===7&&'星砂を掴む者',fresh.length&&'縁結び',next.length>=10&&'時代の蒐集家');
    $('launch').onclick=()=>menu();$('log').onclick=book;
    if(fresh.length)reveal(fresh,0,true);
  }};
}
