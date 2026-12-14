import {dice, hash, shuffled} from './history-engine.js';
import {activeSets} from './history-sets.js';

export const modes = [
  ['偉人会社経営',10,'10人を配属。黒字か、まさかの乗っ取りか。','商店|学校|病院|飲食店|航空会社|アイドル事務所'],
  ['無人島生活',5,'食料、住居、仲間割れ。救助船まで持ちこたえろ。','脱出優先|定住優先|全員で探検'],
  ['人生の担当者',6,'あなたの恋愛や財布を誰に任せる？','新生活|恋の季節|転職前夜|試験前|一人暮らし|長い休暇'],
  ['同じ部屋に入れたら',2,'史実の因縁も、時代を超えた意気投合も。','会議室|終電後の駅|エレベーター|旅館の相部屋|授賞式の控室|図書館'],
  ['偉人お悩み会議',5,'相談に5人が回答。多数決で明日の方針を決定。','朝起きられない|お金が貯まらない|勉強が続かない|好きな人に話しかけたい|仕事が終わらない|自分で書く'],
  ['歴史改変',1,'ひとりを別の時代へ送り、500年後をのぞく。','戦国の甲斐|古代ローマ|平安京|大航海時代の港|江戸の長屋|産業革命期のロンドン|古代エジプト|未来の月面都市'],
  ['偉人ドラフト',10,'交互に5人ずつ獲得。競技は最後に発表。','CPUと対戦|ふたりで交互に指名'],
  ['異世界転生',10,'家族、親友、ラスボスまで、10人で決まる第二の人生。','空中都市|魔法学園|海底王国|砂漠の帝国|時間図書館|竜の村'],
  ['能力をひとつ継承',1,'特技と副作用はセット。あなたなら受け取る？','学校|仕事|恋愛|趣味|休日|旅先'],
  ['ありえない集合写真',10,'10人の記念写真に、事件の一行を添えて。','修学旅行|結婚式|卒業アルバム|社員旅行|家族写真|バンド写真|選挙ポスター|映画ポスター']
].map(([name,size,description,options],id)=>({name,size,description,id,options:options.split('|')}));
const jobs = [
  '社長 副社長 経理部長 営業部長 広報 開発 人事 仕入れ 相談役 新入社員',
  '校長 教頭 事務長 担任 国語 美術 体育 給食主任 生徒会長 転校生',
  '院長 副院長 会計 往診 受付 検査 看護主任 調達 顧問 研修医',
  '店主 副店長 レジ 呼び込み 看板係 料理長 接客 仕入れ 常連 見習い',
  '社長 副社長 収支管理 機長 広報 整備士 客室担当 管制 教官 研修生',
  '社長 マネージャー 経理 センター 宣伝 作曲 振付 衣装 審査員 研究生'
];
const industries=[
  ['一日店長が全商品を時価にした','隣の商店街から共同出店の誘い','店の看板が観光名所になった','常連だけで商店街を買い取った'],
  ['全校生徒が校則の改正を要求','文化祭が入場三時間待ち','授業がそのまま公開講座になった','卒業生が翌朝また入学してきた'],
  ['予約が半年先まで埋まった','待合室の椅子が足りない','待合室の読書会が町の名物になった','受付の行列が一周して最後尾に戻った'],
  ['注文がすべて「いつもの」で通る','ランチの行列が隣町まで続いた','名物のまかないが正式メニューに昇格','最後までレシピは口伝のままだった'],
  ['全便が窓側希望で満席','機内食の人気が運賃を超えた','遊覧便が町の新しい通勤手段に','搭乗口の名前が毎日変わる空港になった'],
  ['全員がセンターを希望','デビュー前に解散ライブが完売','ファンが経営権ごと買い取った','アンコールが本編の三倍になった']
];
export const contests = [
  ['世界征服','外交 采配 統治'],['運動会','体力 采配 音楽'],['文化祭','美術 演出 商才'],['コンビニ経営','商才 数理 統治'],
  ['漫才大会','文筆 演出 思索'],['合コン','対話 宮廷 音楽'],['宇宙開発','数理 発明 探検'],['ブラック企業からの脱出','改革 外交 体力'],
  ['ラーメン屋経営','観察 商才 発明'],['保育園経営','教育 対話 医療'],['無人駅の再建','商才 美術 発明'],['推理大会','観察 記録 数理'],
  ['野外フェス','演出 音楽 采配'],['大河ドラマ制作','文筆 記録 美術'],['深海調査','探検 観察 数理'],['商店街選挙','外交 宮廷 改革']
];
const pairings=[
  ['発明 数理','仮説をその日のうちに試作した'],['文筆 美術','物語と絵を一冊にした'],['商才 外交','商談から新しい取引先が生まれた'],
  ['采配 統治','現場と本部の連絡が途切れなかった'],['探検 観察','見落とされた手がかりを拾った'],['医療 記録','数日分の変化から異常に気づいた'],
  ['教育 対話','遠慮していた新人まで質問できた'],['音楽 演出','演奏と照明が秒単位で合った'],['思索 改革','疑問をすぐ制度に反映した'],
  ['商才 美術','売り場そのものが作品になった'],['体力 采配','交代のタイミングが完璧だった'],['発明 探検','道に迷うたび新しい乗り物が生まれた']
];
function connection(a,b){
  const pair=pairings.find(([skills])=>skills.split(' ').every(skill=>[a.skill,b.skill].includes(skill)));
  if(pair)return [10,pair[1]];
  if(a.skill===b.skill)return [4,'同じ専門の二人が別々の解法を持ち寄った'];
  if(a.second===b.skill || b.second===a.skill)return [7,'片方の得意分野がもう片方の経験とつながった'];
  if([a.skill,b.skill].includes('改革') && [a.skill,b.skill].includes('統治'))return [-8,'先に始めたい側と手順を決めたい側が衝突した'];
  return [2,'「'+a.motif+'」と「'+b.motif+'」を結びつける共同案が出た'];
}
const fit=(p,skills)=>skills.split(' ').includes(p.skill)?18:skills.split(' ').includes(p.second)?9:0;
const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
function chemistry(team,sets) {
  const bonds=activeSets(sets,team);
  const pairs=team.flatMap((p,i)=>team.slice(i+1).map(q=>({a:p,b:q,effect:connection(p,q)})));
  pairs.sort((x,y)=>Math.abs(y.effect[0])-Math.abs(x.effect[0]));
  const duo=pairs[0];
  const effect=bonds.reduce((n,s)=>n+s.bonus,0)+(duo?.effect[0]||0);
  const line=duo?duo.a.name+' × '+duo.b.name+'　'+duo.effect[1]+'。':'';
  return {bonds,effect,line};
}
const ageScenes=[
  ['武田家の評定','峠を越える物資の遅れ','甲斐連邦'],['元老院','大浴場の混雑','七丘共和国'],['内裏','手紙の行き違い','月見の都'],
  ['港の商会','途絶えた航路','群島同盟'],['町内の寄合','夜回りの人手不足','長屋自治領'],['蒸気工場','止まらない夜勤','歯車自治市'],
  ['ナイル河畔の宮廷','増水後の土地の境界','大河王国'],['月面の議会','地球との通信の遅れ','静かの海連邦']
];
const adviceTopics=[
  [/起|眠|夜|寝|朝/,'枕元に翌朝の楽しみを一つ用意','夜の予定を一つ減らす','誰かと朝の待ち合わせをする'],
  [/金|費|買|財布/,'支出を一日だけ可視化','欲しい物を一晩寝かせる','買う前に相談相手を決める'],
  [/恋|友|人間関係|好き|話|告白/,'短い挨拶を用意','急いで答えを求めない','共通の趣味を一緒に探す'],
  [/試験|勉強|学|宿題/,'最初の一問を解く','教材を一冊に絞る','誰かと問題を出し合う'],
  [/仕事|会議|職|残業/,'最小の成果物を見せる','会議を一つ短くする','分担を一人に相談する'],
  [/./,'五分だけ試す','負担を一つ減らす','味方を一人探す']
];
export function play(game,people,sets) {
  const {mode,seed,option,ids,choice}=game;
  const config=modes[mode], setting=config.options[option];
  const roll=dice(seed),pick=list=>list[roll(list.length)];
  const team=ids.map(id=>people[id-1]);
  const [a,b,c,d,e]=team;
  const {bonds,effect,line}=chemistry(team,sets);
  const result={team,bonds,setting,title:'',lines:[],stats:[],roles:[],score:0,ending:'',line};
  const event=(time,text)=>result.lines.push([time,text]);
  const assign=s=>{result.roles=s.split(' ')};
  const talent=team.reduce((n,p)=>n+hash(p.motif+setting)%23,0)/team.length;
  const base=36+talent+effect+roll(25);
  const who=p=>p.name+'（'+p.motif+'）';
  result.score=clamp(base);
  switch(mode){
    case 0:{
      assign(jobs[option]);
      const needs=['統治 改革','外交 采配','数理 商才','体力 商才','文筆 演出','発明 数理','対話 教育','探検 観察','思索 記録','音楽 美術'];
      const fitTotal=team.reduce((sum,p,i)=>sum+fit(p,needs[i]),0);
      const score=clamp(base+fitTotal/4-8);
      const conflict=bonds.find(s=>s.bonus<0);
      const specialist=team.map((p,i)=>({p,i,value:fit(p,needs[i])})).sort((x,y)=>y.value-x.value)[0];
      const crisis=pick(industries[option].slice(0,2));
      const hero=team[2+roll(8)];
      result.title=pick(['株式会社','合同会社','有限会社'])+a.motif+pick(['本舗','社','商会','企画','工房']);
      result.score=score;
      event('創業',who(a)+'の号令で「'+setting+'」を開業。看板事業は「'+b.motif+'」。');
      event('初月',crisis+'。'+who(hero)+'が動き、'+hero.action+'。');
      event('人事',specialist.value?result.roles[specialist.i]+'の'+specialist.p.name+'が適任。'+specialist.p.action+'。':'適任者不足。'+team[6].name+'が「'+team[6].motif+'」研修を全員に課した。');
      event('決算',conflict?'「'+conflict.title+'」で取締役会が分裂。臨時の代表を選出。':line);
      const days=score*13+roll(100)+1;
      result.stats=[['年商',(score*score*3+roll(900))+'万円'],['離職率',clamp(86-score+roll(21))+'%'],['満足度',score+'%'],['存続',days+'日'+(score>=48?'〜':'')]];
      result.ending=score<48?pick(['解散。最後に残った資産は社歌だった。','全員が独立し、同じ通りに競合店が十軒並んだ。','経営陣が交代。新人の'+team[9].name+'が再建を任された。']):pick(industries[option].slice(2))+'。'+hero.name+'に特別賞。';
      break;
    }
    case 1:{
      assign('隊長 食料 住居 交渉 救難');
      let food=24+roll(22),camp=16+roll(26),trust=clamp(48+effect),signal=0,days=0;
      const order=shuffled(team,roll);
      for(const p of order){
        const role=team.indexOf(p);
        const match=fit(p,['采配 統治','観察 医療','発明 体力','対話 外交','探検 美術'][role]);
        if(role===1)food+=match;
        if(role===2)camp+=match;
        if(role===3||role===0)trust+=match;
        if(role===4)signal+=match;
        if(option===2){food+=roll(13)-5;signal+=roll(6)}
        days+=1+roll(6);
        food=clamp(food+fit(p,'観察 探検 医療')+roll(11)-6);
        camp=clamp(camp+fit(p,'発明 体力 統治')+roll(7)+(option===1?6:0));
        trust=clamp(trust+fit(p,'対話 音楽 外交')-roll(8));
        signal+=fit(p,'探検 発明 美術 数理')+roll(11)+(option===0?6:0);
        const hazard=pick(['濃霧','夕立','干潮','漂着物','突然の嵐','星空','食料庫の異変','沖の船影']);
        event(days+'日目・'+result.roles[role],hazard+'。'+who(p)+'が'+p.island+'。食料 '+food+' / 拠点 '+camp);
      }
      result.title=pick(['漂着記','島の手記','流木通信'])+'「'+a.motif+'島」';
      result.score=clamp((food+camp+trust+signal)/3.2);
      result.stats=[['滞在',days+'日'],['団結',trust+'/100'],['文明',camp>70?'自治村':camp>45?'集落':'野営地'],['救難信号',clamp(signal)+'%']];
      result.ending=food<12?'食糧難で共同生活を断念。救助された一行は港で定食を五人前頼んだ。':trust<28?'五人は島を二分。最初の外交議題は洗濯物の境界線。':signal>=55&&option!==1?'救助船が信号を発見。'+e.name+'だけは「'+e.motif+'」の完成を見届けたいと残った。':camp>=58?'救助船が来た日、すでに'+a.name+'を代表とする自治村が成立。':option===2?'島の裏で観光案内所を発見。全員が無言で帰りの切符を買った。':'島暮らし続行。'+c.name+'の「'+c.place+'」が翌年の名所になる。';
      break;
    }
    case 2:{
      assign('人生設計 恋愛 お金 心のケア 健康 トラブル');
      const needs=['統治 思索','対話 宮廷','商才 数理','音楽 対話','医療 体力','外交 采配'];
      result.title=setting+'の担当者会議';
      team.forEach((p,i)=>event(result.roles[i],p.name+'「'+p.advice+'」'+(fit(p,needs[i])?' 得意分野が直撃。':' ただし、'+p.cost+'。')));
      result.score=clamp(base+team.reduce((v,p,i)=>v+fit(p,needs[i]),0)/3);
      result.stats=[['安心度',result.score+'%'],['波乱度',clamp(103-result.score+roll(15))+'%']];
      const i=roll(team.length);
      result.ending='この先の鍵は'+result.roles[i]+'担当の'+team[i].name+'。あなたの新ルールは「'+team[i].motif+'方式」。'+team[i].gift+'。';
      break;
    }
    case 3:{
      assign('先客 同室者');
      const special=bonds[0];
      result.title=special?.title||a.motif+'と'+b.motif+'の密室';
      const topic=pick(['最後のプリン','唯一の充電器','一枚の領収書','空調の温度','差出人のない手紙','二人分の終電代','窓際の特等席','誰の物でもない傘']);
      event(setting,topic+'をめぐって二人きりに。');
      event(a.name,'「'+a.advice+'」　'+a.action+'。');
      event(b.name,'「'+b.advice+'」　'+b.action+'。');
      const compatibility=clamp(40+effect*2+hash(a.motif+b.motif)%29);
      result.score=compatibility;
      result.stats=[['相性',compatibility+'%'],['同室',1+roll(119)+'分']];
      const deal=pick([a,b]);
      result.ending=(special?pick([special.scene,deal.name+'が「'+topic+'」を議題に臨時総会を宣言。'+special.scene,'退室直前に「'+special.title+'」が発動。'+deal.name+'は'+deal.place+'へ会場変更を提案した。']):null)||(compatibility>65?'意気投合。「'+a.motif+'×'+b.motif+'」の共同事業が始まった。':pick([deal.name+'が「'+deal.motif+'」を語り始め、二人とも'+topic+'を忘れた。',deal.name+'の弱点が発覚。'+deal.cost+'。交渉は翌朝へ。','妥協案は「'+topic+'を'+deal.place+'に寄贈する」。',deal.name+'の提案で「'+topic+'」が新しい祝日の名前になった。']));
      break;
    }
    case 4:{
      assign('議長 委員 委員 書記 判定役');
      const topic=game.question||setting;
      result.title='「'+topic+'」を審議';
      const plans=adviceTopics.find(t=>t[0].test(topic)).slice(1);
      const votes=[0,0,0];
      team.forEach(p=>{
        const preference=['外交','対話','宮廷','教育','采配'].includes(p.skill)?2:['改革','数理','思索','医療','観察'].includes(p.skill)?1:0;
        const linked=bonds.find(s=>s.ids.includes(p.id));
        const v=linked?(hash(linked.key+topic)+(linked.bonus<0?linked.ids.indexOf(p.id):0))%3:hash(p.motif+topic+seed)%5<3?preference:hash(p.motif+topic+seed)%3;
        votes[v]++;
        event(p.name,'「'+p.advice+'」　'+p.motif+'の発想で、案'+(v+1)+'「'+plans[v]+'」に一票。');
      });
      const winners=votes.map((v,i)=>v===Math.max(...votes)?i:-1).filter(i=>i>=0);
      const win=pick(winners);
      result.stats=votes.map((v,i)=>['案'+(i+1),v+'票']);
      result.ending=(winners.length>1?'同票につき議長の決選。':'可決。')+'明日は「'+plans[win]+'」。最初の見届け役は'+pick(team).name+'。';
      result.score=votes[win]*20;
      break;
    }
    case 5:{
      const [court,problem,country]=ageScenes[option];
      assign('転送者');
      result.title=a.name+'、'+setting+'に現る';
      const change=clamp(24+hash(a.motif+setting)%51+roll(26));
      result.score=change;
      const progress=hash(a.skill+problem)%241+roll(66);
      event('到着',court+'で「'+problem+'」の相談を受ける。');
      event('1年後',a.name+'は「'+a.motif+'」の経験を応用。'+a.action+'。');
      event('30年後',a.place+'が生まれ、'+pick(['手作業の帳簿','旅人の口伝','世襲の当番','宮廷だけの教育','夜間の外出制限'])+'が姿を消す。');
      event('100年後',country+'が成立。建国記念日は「'+a.motif+'の日」。');
      result.stats=[['歴史改変率',change+'%'],['文明の前進',progress+'年']];
      result.ending='500年後、'+pick(['どの家庭にも','世界最古の博物館に','首都の中央広場に','月面の学校に'])+'「'+a.motif+'」の記念品がある。'+pick(['作者の名前だけが伝わっていない。','教科書ではこの時代を「'+a.skill+'革命」と呼ぶ。','毎年その使い方を競う祭りが開かれる。']);
      break;
    }
    case 6:{
      const [sport,skills]=contests[hash('draft'+seed)%contests.length];
      const teams=[team.filter((_,i)=>i%2===0),team.filter((_,i)=>i%2===1)];
      result.roles=team.map((_,i)=>i%2?(option?'B組':'CPU'):'A組');
      result.title='指名終了。競技は「'+sport+'」！';
      const aces=[];const scores=teams.map((t,i)=>{
        const bond=chemistry(t,sets);
        const points=t.map(p=>fit(p,skills)+hash(p.motif+sport)%14+5);
        const ace=t[points.indexOf(Math.max(...points))];
        aces.push(ace);event(result.roles[i]+'の切り札',who(ace)+'が「'+ace.skill+'」を発揮。'+ace.action+'。'+(bond.bonds[0]?.scene||bond.line));
        return points.reduce((n,v)=>n+v,0)+bond.effect;
      });
      event('判定','重視した特技は '+skills+'。得意分野と組内の連携を加点し、対立を減点。');
      result.stats=scores.map((v,i)=>[result.roles[i],v+'点']);
      result.score=clamp(50+scores[0]-scores[1]);
      result.ending=scores[0]===scores[1]?'同点。両チームで合同開催が決定。':result.roles[Number(scores[1]>scores[0])]+'が'+Math.abs(scores[0]-scores[1])+'点差で優勝！';
      const star=aces[Number(scores[1]>scores[0])];
      result.ending+=pick([star.name+'の「'+star.motif+'」が大会の新記録に。','表彰式で'+star.name+'が一言。「'+star.advice+'」',star.name+'の活躍により、次回の会場は'+star.place+'に決定。','大会後、両組が'+star.name+'の引き抜きを宣言。']);
      result.bonds=teams.flatMap(t=>activeSets(sets,t));result.line='';
      break;
    }
    case 7:{
      assign('父 母 幼なじみ 親友 担任 師匠 隣人 相棒 宿敵 ラスボス');
      const final=team[9];
      result.title='転生先は'+setting+'。'+pick(['実家がすでに'+a.place,'ラスボスが'+final.name+'だった件','初期装備は「'+a.motif+'」だけ','親友の特技が世界を変えるまで']);
      event('誕生',a.name+'と'+b.name+'の家で育つ。毎朝の家訓は「'+b.advice+'」。');
      event('学園編',e.name+'の試験は「'+e.motif+'」。'+d.name+'が'+d.action+'。');
      event('旅立ち',team[5].name+'に教わった能力は「'+team[5].gift+'」。'+c.name+'と'+team[7].place+'を目指す。');
      event('最終章',team[8].name+'の先に待つのは'+final.name+'。最後の課題は「'+final.motif+'」を越えること。');
      result.stats=[['転生難易度',result.score>76?'B':result.score>51?'S':'SSS'],['仲間との絆',result.score+'%']];
      result.ending=result.score>69?'隣人の'+team[6].name+'が仲裁に成功。ラスボスを仲間にして二周目へ。':pick(['宿敵の'+team[8].name+'と入れ替わって最初の朝に逆戻り。','実家から届いた「'+a.motif+'」で世界が救われた。','最後の扉の向こうは、'+e.name+'が開いた「'+e.motif+'」の追試会場だった。',final.name+'の弱点は「'+final.cost+'」こと。そこに気づいた親友だけが先に帰還した。']);
      break;
    }
    case 8:{
      assign('継承元');
      result.title='固有能力「'+a.motif+'」';
      event('能力',a.name+'から継承。'+a.gift+'。');
      event('副作用',a.cost+'。');
      event(setting+'で発動',a.action+'。'+pick(['次は満月まで使えない。','一日に一度だけ発動する。','周りの人にも半径三メートルだけ伝染する。','休日は効果が二倍になる。']));
      result.stats=[['適応度',result.score+'%'],['代償',pick(['小','大','一生もの','本人次第'])]];
      const occasion=[
        ['文化祭の朝','抜き打ちテスト中','卒業式で'],['月曜の朝礼で','納期の直前に','新人研修で'],['待ち合わせ中','告白の直前に','初めての旅行で'],
        ['初出展の日に','練習の帰りに','発表会の舞台で'],['昼寝の途中で','大掃除の最中に','行きつけの店で'],['乗換駅で','迷子になった夜に','帰国前の空港で']
      ][option];
      const aftermath=pick(occasion)+pick(['「'+a.motif+'」が暴走。'+a.cost+'。',a.name+'から弟子入りを申し込まれた。',a.place+'への扉が開いた。','能力を使いすぎ、翌朝まで'+a.name+'と立場が逆転。','周囲も能力に目覚めた。翌日から全員が「'+a.motif+'」の使い手に。']);
      result.ending=choice===1?'契約成立。'+aftermath:choice===2?pick(['継承を辞退。'+a.name+'が次の候補を探しに'+a.place+'へ向かった。','辞退したのに「'+a.motif+'」の体験版が毎週届く。','継承を断った翌日、隣の席の人が'+a.name+'の能力を使っていた。']):a.name+'からの最終確認。「'+a.advice+'」この副作用ごと引き受ける？';
      break;
    }
    case 9:{
      result.title=setting+'「'+a.motif+'と仲間たち」';
      result.roles=['中央','幹事','遅刻','主役','撮影監督','名付け親','司会','案内係','最年少役','飛び入り'];
      const caption=['集合時間に全員そろったのは集合写真の中だけ。','主賓の挨拶が長すぎて三次会が始まった。','欠席者の丸い写真のほうが大きくなった。','集合場所を巡る会議で休暇が終わった。','家系図が途中から世界地図になった。','全員がソロを希望。演奏時間は一人三秒。','全員が立候補し、投票する人がいなくなった。','主演十人。エンドロールに続編の予告だけが流れた。'];
      event('撮影直前',who(e)+'が'+e.action+'。');
      event('写っていない話',c.name+'の遅刻理由は「'+c.cost+'」。');
      result.ending=caption[option]+'　'+e.name+'談「'+e.advice+'」';
      break;
    }
  }
  return result;
}
