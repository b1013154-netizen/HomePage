import {initStudio} from './history-studio.js';
let studio;
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const grades = [
    ['N','素紙',450], ['R','銀文字',270], ['SR','銀霞ホロ',140], ['SSR','斜線金箔',75],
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
  function card(person, grade, footer, index) {
    const el = document.createElement('article');
    el.className = 'card';
    el.dataset.grade = grade; el.dataset.person = person.id;
    const palette = ['#203c44','#49312d','#343752','#21483e','#403749','#43422f'];
    el.style.setProperty('--ink',palette[person.id % palette.length]);
    el.style.setProperty('--delay',index*35+'ms');
    el.innerHTML = '<div class="cardtop"><span class="serial"></span><b></b></div><div class="seal portrait"><img loading="lazy" alt=""><small></small></div><h3></h3><p class="category"></p><p class="bio"></p><div class="cardfoot"><span></span><a target="_blank" rel="noopener">人物を調べる ↗</a></div>';
    el.querySelector('.serial').textContent = '№ ' + String(person.id).padStart(4,'0');
    el.querySelector('b').textContent = grade;
    const img = el.querySelector('img');
    img.src = person.picture;
    img.alt = person.name + (person.file ? 'の肖像資料' : 'の想像画');
    el.querySelector('.portrait small').textContent = person.file ? '肖像資料' : '想像画';
    el.querySelector('.bio').textContent = person.bio;
    el.querySelector('h3').textContent = person.name;
    el.querySelector('p').textContent = person.region + ' ／ ' + person.field;
    el.querySelector('.cardfoot span').textContent = footer;
    const link = el.querySelector('a');
    link.href = 'https://ja.wikipedia.org/wiki/' + encodeURIComponent(person.article || person.name);
    const sources = document.createElement('details');
    const label = document.createElement('summary');
    label.textContent = '出典・クレジット';
    sources.append(label);
    const article = link.cloneNode(false);
    article.textContent = '人物紹介の参考：日本語版Wikipedia';
    sources.append(article, document.createElement('br'));
    const license = link.cloneNode(false);
    license.href = 'https://creativecommons.org/licenses/by-sa/4.0/';
    license.textContent = '本文：CC BY-SA 4.0';
    sources.append(license);
    if (person.file) {
      const credit = link.cloneNode(false);
      credit.href = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(person.file);
      credit.textContent = '画像：' + person.credit;
      sources.append(document.createElement('br'), credit);
      if (person.licenseUrl) {
        const terms = link.cloneNode(false);
        terms.href = person.licenseUrl;
        terms.textContent = person.license;
        sources.append(' ／ ', terms);
      }
    }
    if (!person.file) {
      sources.append(document.createElement('br'), '人物イラスト：遊び場制作（想像画）');
      if (person.referenceFile) {
        const record = link.cloneNode(false);
        record.href = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(person.referenceFile);
        record.textContent = 'この人物の関連資料を見る';
        sources.append(document.createElement('br'), record);
      }
    }
    const copy = document.createElement('div');
    copy.className = 'card-copy';
    copy.append(el.querySelector('h3'), el.querySelector('.category'), el.querySelector('.bio'), el.querySelector('.cardfoot'), sources);
    el.append(copy);
    link.setAttribute('aria-label',person.name+'を調べる（新しいタブ）');
    if (grade !== 'N') {
      const sheen = document.createElement('div');
      sheen.className = 'foil';
      sheen.ariaHidden = 'true';
      sheen.append(document.createElement('i'));
      el.querySelector('.portrait').append(sheen);
      function reflect(e) {
        if (reduced.matches) return;
        const box = el.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width;
        const y = (e.clientY - box.top) / box.height;
        el.style.setProperty('--lx', (x * 100) + '%');
        el.style.setProperty('--ly', (y * 100) + '%');
        el.style.setProperty('--angle', (110 + 24*x - 16*y) + 'deg');
      }
      el.addEventListener('pointermove', reflect);
      el.addEventListener('pointerdown', reflect);
      el.addEventListener('pointerleave', () => {
        for (const key of ['--lx','--ly','--angle']) el.style.removeProperty(key);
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
    beginOpening(pulls);
    $('notice').textContent = amount+'枚開封しました。'+(saved?'':'このブラウザでは保存できません。');
    renderAlbum();
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const opening = $('opening');
  const gradeIndex = card => grades.findIndex(([code]) => code === card.dataset.grade);

  // A fixed microstructure catches different bands of the travelling reflection.
  function makeFoilGrain() {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 256;
    const ctx = tile.getContext('2d');
    if (!ctx) return;
    const pixels = ctx.createImageData(256, 256);
    let seed = 711;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const v = seed >>> 24;
      const intensity = v > 246 ? 255 : v * .53;
      pixels.data.set([intensity, intensity, intensity, 255], i);
    }
    ctx.putImageData(pixels, 0, 0);
    document.documentElement.style.setProperty('--grain', 'url(' + tile.toDataURL() + ')');
  }
  makeFoilGrain();

  function illuminate(rank) {
    const sparks = $('sparks');
    sparks.replaceChildren();
    if (rank < 2 || reduced.matches) return;
    const fragment = document.createDocumentFragment();
    const count = rank * 7;
    for (let i = 0; i < count; i++) {
      const mote = document.createElement('i');
      const side = i % 2 ? 1 : -1;
      const size = i % 9 === 0 ? 3 : 1 + i % 3 * .45;
      mote.style.left = (side === 1 ? 100 : 0) + '%';
      mote.style.top = (5 + (i * 47) % 89) + '%';
      mote.style.setProperty('--length', size + 'px');
      mote.style.setProperty('--dx', (side * (9 + (i * 17) % 72)) + 'px');
      mote.style.setProperty('--dy', (-12 - (i * 29) % 95) + 'px');
      mote.style.setProperty('--lag', (255 + (i * 59) % 400) + 'ms');
      fragment.append(mote);
    }
    sparks.append(fragment);
  }
  let pack = [], cursor = 0, phase = '', timer;
  function stage(next, action, message) {
    phase = next;
    const titles = {sealed:'パックを開封', extracting:'カードを取り出す', back:'次のカード', face:'引いたカード'};
    $('open-title').textContent = titles[next];
    opening.dataset.phase = next;
    $('step').textContent = action;
    $('step').disabled = next === 'extracting';
    $('reveal-status').textContent = message;
  }
  function beginOpening(cards) {
    pack = cards;
    const highest = Math.max(...cards.map(gradeIndex));
    opening.dataset.aura = highest >= 5 ? 'prism' : highest >= 3 ? 'gold' : 'plain';
    $('sparks').replaceChildren();
    cursor = 0;
    $('front').replaceChildren();
    opening.removeAttribute('data-level');
    $('progress').textContent = cards.length + '枚入り';
    stage('sealed','パックを開ける','封を切ってカードを取り出そう。');
    opening.showModal();
    $('step').focus({preventScroll:true});
  }
  function showBack() {
    // Load the next portrait while the back is on screen, especially on mobile.
    const image = pack[cursor].querySelector('img');
    image.loading = 'eager';
    image.decode().catch(() => {});
    opening.removeAttribute('data-level');
    $('front').replaceChildren();
    $('sparks').replaceChildren();
    $('progress').textContent = (cursor+1) + ' / ' + pack.length + ' 枚';
    stage('back','カードをめくる','裏向きのカードを1枚めくろう。');
    $('step').focus({preventScroll:true});
  }
  function advance() {
    if (phase === 'sealed') {
      stage('extracting','取り出しています…','パックからカードを取り出しています。');
      timer = setTimeout(showBack, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 920);
    } else if (phase === 'back') {
      const face = pack[cursor];
      const rank = gradeIndex(face);
      opening.dataset.level = String(rank);
      $('front').replaceChildren(face);
      const copy = face.querySelector('.card-copy');
      copy.tabIndex = 0;
      copy.setAttribute('aria-label', '人物紹介と出典');
      illuminate(rank);
      stage('face', cursor+1===pack.length ? '結果を見る' : '次の1枚へ',
        face.dataset.grade + '　' + face.querySelector('h3').textContent);
      if (rank >= 2) $('open-title').textContent = grades[rank][1];
    } else if (phase === 'face') {
      if (++cursor === pack.length) opening.close();
      else showBack();
    }
  }
  $('step').onclick = advance;
  $('chamber').onclick = e => { if (!e.target.closest('a,details') && phase !== 'face') advance(); };
  $('skip').onclick = ()=>opening.close();
  opening.addEventListener('close',()=>{
    clearTimeout(timer);
    for (const face of pack) {
      const copy = face.querySelector('.card-copy');
      copy.removeAttribute('tabindex');
      copy.removeAttribute('aria-label');
    }
    $('drawn').replaceChildren(...pack);
    $('results').hidden = false;
    const heading = $('results').querySelector('h2');
    heading.tabIndex = -1;
    heading.focus();
    $('front').replaceChildren();
    studio.onPack(pack.map(el=>({id:+el.dataset.person,grade:el.dataset.grade})), $("pool").value?500:1000);
    pack = [];
    phase = '';
  });
  async function start() {
    const response = await fetch('/history-people.json?v=portraits-1');
    if (!response.ok) throw Error();
    people = (await response.json()).map((p,i)=>({...p,id:i+1}));
    byName = new Map(people.map(p=>[p.name,p]));
    try { album = readCollection(); } catch {}
    studio = initStudio(people,album,grades);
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
