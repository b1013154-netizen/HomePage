(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const grades = [
    ['N','素紙',450], ['R','銀文字',270], ['SR','紋章ホロ',140], ['SSR','斜線金箔',75],
    ['UR','浮き彫り金箔',40], ['HR','波紋ホロ',15], ['PR','格子プリズム',8], ['LR','星砂の極彩箔',2]
  ];
  const key = 'asobiba.historia.collection.v1';
  let people, byName, album = {}, limit = 30;
  for (const [code, finish, weight] of grades) {
    $('rarity').add(new Option(code + ' ／ ' + finish, code));
    const item = document.createElement('span');
    item.textContent = code + '　' + finish + '　' + weight / 10 + '%';
    $('rates').append(item);
  }
  function readCollection() {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    const valid = {};
    for (const [name, values] of Object.entries(data || {})) {
      if (!byName.has(name) || !values) continue;
      const copies = {};
      for (const [grade] of grades) {
        if (Number.isSafeInteger(values[grade]) && values[grade] > 0) copies[grade] = values[grade];
      }
      if (Object.keys(copies).length) valid[name] = copies;
    }
    return valid;
  }
  function chooseGrade() {
    let roll = Math.random() * 1000;
    for (const [grade,,weight] of grades) {
      roll -= weight;
      if (roll < 0) return grade;
    }
    return 'LR';
  }
  function engrave(canvas, id) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width = canvas.height = 240;
    const lobes = 5 + id % 9, twist = (id % 37) / 37;
    ctx.translate(size/2, size/2);
    ctx.strokeStyle = '#e9d397';
    for (let band = 0; band < 12; band++) {
      ctx.beginPath();
      for (let step = 0; step <= 360; step++) {
        const a = step * Math.PI / 180;
        const r = 86 + 14 * Math.cos(lobes*a + band*.27 + twist) + 10 * Math.cos(2*a - band*.16);
        const x = r*Math.cos(a), y = r*Math.sin(a);
        if (!step) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.globalAlpha = .56;
      ctx.stroke();
    }
    for (const radius of [56,60,114,117]) {
      ctx.beginPath(); ctx.arc(0,0,radius,0,2*Math.PI); ctx.stroke();
    }
  }
  function card(person, grade, footer, index) {
    const el = document.createElement('article');
    el.className = 'card';
    el.dataset.grade = grade;
    const palette = ['#203c44','#49312d','#343752','#21483e','#403749','#43422f'];
    el.style.setProperty('--ink',palette[person.id % palette.length]);
    el.style.setProperty('--delay',index*35+'ms');
    el.innerHTML = '<div class="cardtop"><span class="serial"></span><b></b></div><div class="seal" aria-hidden="true"><canvas></canvas><strong></strong></div><h3></h3><p></p><div class="cardfoot"><span></span><a target="_blank" rel="noopener">人物を調べる ↗</a></div>';
    el.querySelector('.serial').textContent = '№ ' + String(person.id).padStart(4,'0');
    el.querySelector('b').textContent = grade;
    const sigil = person.name.replace(/（.*|[・＝]/g,'');
    el.querySelector('.seal strong').textContent = sigil.slice(0,1);
    engrave(el.querySelector('canvas'),person.id);
    el.querySelector('h3').textContent = person.name;
    el.querySelector('p').textContent = person.region + ' ／ ' + person.field;
    el.querySelector('.cardfoot span').textContent = footer;
    const link = el.querySelector('a');
    link.href = 'https://ja.wikipedia.org/w/index.php?search=' + encodeURIComponent(person.name.replace('（',' (').replace('）',')'));
    link.setAttribute('aria-label',person.name+'を調べる（新しいタブ）');
    if (grade !== 'N' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.addEventListener('pointermove', e => {
        const box = el.getBoundingClientRect();
        el.style.setProperty('--light',Math.round(12+76*(e.clientX-box.left)/box.width)+'%');
      });
    }
    return el;
  }
  function renderAlbum() {
    const names = Object.keys(album);
    $('count').textContent = names.length.toLocaleString('ja-JP') + ' / 1,000 人';
    $('filters').hidden = !names.length;
    $('empty').hidden = !!names.length;
    const query = $('search').value.trim();
    const rarity = $('rarity').value;
    const cards = [];
    for (const name of names.reverse()) {
      if (!name.includes(query)) continue;
      for (const [grade,amount] of Object.entries(album[name])) {
        if (!rarity || grade === rarity) cards.push([byName.get(name),grade,amount]);
      }
    }
    $('owned').replaceChildren(...cards.slice(0,limit).map(([p,g,n])=>card(p,g,n+'枚',0)));
    if (names.length && !cards.length) $('owned').textContent = '条件に合うカードはありません。';
    $('more').hidden = cards.length <= limit;
  }
  function draw(amount) {
    const region = $('pool').value;
    const pool = region ? people.filter(p=>p.region===region) : people;
    const pulls = [];
    let saved = true;
    try {
      const latest = readCollection();
      for (const name of Object.keys(latest)) {
        const counts = album[name] ||= {};
        for (const [g,n] of Object.entries(latest[name])) counts[g] = Math.max(n,counts[g] || 0);
      }
    } catch {}
    for (let i=0;i<amount;i++) {
      const person = pool[Math.floor(Math.random()*pool.length)];
      const grade = chooseGrade();
      const copies = album[person.name] ||= {};
      const fresh = !copies[grade];
      copies[grade] = (copies[grade] || 0) + 1;
      pulls.push(card(person,grade,fresh?'初入手':copies[grade]+'枚目',i));
    }
    try { localStorage.setItem(key,JSON.stringify(album)); } catch { saved = false; }
    $('results').hidden = false;
    $('drawn').replaceChildren(...pulls);
    $('notice').textContent = amount+'枚開封しました。'+(saved?'':'このブラウザでは保存できません。');
    renderAlbum();
  }
  async function start() {
    const response = await fetch('/history-people.json');
    if (!response.ok) throw Error();
    people = (await response.json()).map((p,i)=>({...p,id:i+1}));
    byName = new Map(people.map(p=>[p.name,p]));
    try { album = readCollection(); } catch {}
    renderAlbum();
    $('single').onclick = ()=>draw(1);
    $('ten').onclick = ()=>draw(10);
    $('single').disabled = $('ten').disabled = false;
    $('notice').textContent = '無料で何度でも引けます。';
    $('search').oninput = $('rarity').onchange = ()=>{limit=30; renderAlbum()};
    $('more').onclick = ()=>{limit+=30; renderAlbum()};
  }
  start().catch(()=>{$('notice').textContent='人物名簿を読み込めませんでした。ページを再読み込みしてください。'});
})();
