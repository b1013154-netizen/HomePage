function board(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');ctx.textAlign='center';
  return ctx;
}
function label(ctx,s,y,size,width,color='#fff3d8',x=ctx.canvas.width/2){
  ctx.font='bold '+size+'px "Yu Mincho",serif';ctx.fillStyle=color;
  ctx.fillText(s,x,y,width);
}
function wrap(ctx,s,y,n,size,width){
  const chars=Array.from(s);
  for(let i=0;i<chars.length;i+=n)label(ctx,chars.slice(i,i+n).join(''),y+Math.floor(i/n)*size*1.35,size,width);
}
export async function poster(r,m,opt){
  const ctx=board(1080,1350);
  const photos=await Promise.all(r.team.map(async p=>{const img=new Image();img.src=p.picture;await img.decode();return img}));
  const bg=ctx.createLinearGradient(0,0,1080,1350);
  bg.addColorStop(0,m.id===9?['#245671','#94495c','#34524c','#934425','#725439','#53387a','#1d4482','#802225'][opt]:'#21564b');
  bg.addColorStop(1,'#101526');
  ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1350);
  ctx.strokeStyle='#e3c07b';ctx.lineWidth=3;ctx.strokeRect(24,24,1032,1302);
  label(ctx,'H I S T O R I A     ✦     '+m.name,92,34,950,'#efce8e');
  wrap(ctx,r.title,164,Math.max(24,Math.ceil(Array.from(r.title).length/2)),48,960);
  const cols=Math.min(5,photos.length>5?Math.ceil(photos.length/2):photos.length);
  const w=Math.min(384,960/cols),h=photos.length>5?194:Math.min(450,w*1.3);
  photos.forEach((img,i)=>{
    const x=540+(i%cols-(cols-1)/2)*w,y=photos.length>5?275+Math.floor(i/cols)*313:535-h/2;
    const scale=Math.max((w-12)/img.width,h/img.height);
    const sw=(w-12)/scale,sh=h/scale;
    ctx.fillStyle='#eedcb2';ctx.fillRect(x-w/2+4,y-2,w-8,h+4);
    ctx.drawImage(img,(img.width-sw)/2,(img.height-sh)*.24,sw,sh,x-w/2+6,y,w-12,h);
    label(ctx,r.roles[i],y+h+38,26,w-10,'#ffd48c',x);
    const name=Array.from(r.team[i].name),half=Math.ceil(name.length/2);
    (name.length>7?[name.slice(0,half),name.slice(half)]:[name]).forEach((a,j)=>label(ctx,a.join(''),y+h+70+29*j,28,w-7,'#fff',x));
  });
  label(ctx,r.stats.map(([k,v])=>k+' '+v).join('　')||r.bonds[0]?.title||r.setting,940,34,940,'#edc881');
  const quote=m.id===8?r.lines[0][1]+r.lines[1][1]+r.ending:r.ending;
  const length=Array.from(quote).length;
  wrap(ctx,quote,1014,Math.max(25,Math.ceil(length/5)),38,940);
  label(ctx,'歴史上の人物ガチャ　／　創作・想像画を含む　画像出典は各カード参照',1280,24,960);
  ctx.canvas.setAttribute('aria-label',m.name+'の結果画像');
  return ctx.canvas;
}
function download(blob,name,box){
  const a=document.createElement('a');
  a.download='historia.'+name;a.href=URL.createObjectURL(blob);
  a.textContent=name.toUpperCase()+' をダウンロード ↓';box.replaceChildren(a);
  setTimeout(()=>URL.revokeObjectURL(a.href),600000);
  return a;
}
export function saveImage(c,file){
  c.toBlob(b=>download(b,'png',file).click());
}
export async function movie(r,m,box){
  const ctx=board(720,1280);
  const mimeType=['video/mp4','video/webm;codecs=vp8','video/webm'].find(type=>MediaRecorder.isTypeSupported(type));
  if(!mimeType)throw Error();
  const stream=ctx.canvas.captureStream(24),chunks=[];
  try{
    const rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:4200000});
    const done=new Promise((resolve,reject)=>{rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=resolve;rec.onerror=reject});
    rec.start();
    const start=performance.now();
    await new Promise(resolve=>{
      function paint(){
        const t=(performance.now()-start)/1000;
        ctx.fillStyle='#103735';ctx.fillRect(0,0,720,1280);
        ctx.strokeStyle='#d6b76c';ctx.lineWidth=3;
        ctx.strokeRect(26,26,668,1228);
        label(ctx,'歴史上の人物ガチャ',126,34,600,'#ffd991');
        label(ctx,m.name,225,56,620);
        if(t<3){
          const gap=Math.max(0,t-1.4)*245;
          ctx.fillStyle='#071f26';ctx.fillRect(136,400,448,570);
          ctx.strokeRect(136,400,448,570);
          ctx.fillStyle='#bb9350';ctx.fillRect(136,400-gap,448,56);
          label(ctx,'HISTORIA',695,60,420);
          label(ctx,'✦',620,60+15*Math.sin(t*7),220,'#f7db91');
          ctx.fillStyle='rgba(255,239,194,'+Math.max(0,t-2.35)*1.55+')';ctx.fillRect(136,400,448,570);
        }else if(t<10){
          const pos=(t-3)*r.team.length/7,i=Math.floor(pos);
          label(ctx,r.roles[i],490,52,600,'#efc37c');
          wrap(ctx,r.team[i].name,620,12,60,610);
          label(ctx,r.team[i].motif,835,44,600);
          ctx.fillStyle='#efc37c';ctx.fillRect(60,950,600*pos/r.team.length,7);
          if(r.team.length===1)wrap(ctx,r.lines[0][1],1010,17,34,610);
        }else{
          wrap(ctx,r.title,385,16,42,605);
          label(ctx,r.stats.map(s=>s.join(' ')).join('　')||r.setting,665,31,620,'#efc37c');
          const finale=m.id===8?r.lines[1][1]+r.ending:r.ending;
          wrap(ctx,finale,760,Math.max(17,Math.ceil(Array.from(finale).length/8)),36,610);
        }
        label(ctx,'HISTORIA　／　フィクション',1190,25,600);
        box.textContent='動画を作成中　'+Math.min(15,Math.floor(t))+' / 15 秒　このタブを開いたままお待ちください';
        if(t<15)requestAnimationFrame(paint);else resolve();
      }
      paint();
    });
    rec.stop();await done;
    download(new Blob(chunks,{type:mimeType}),mimeType.includes('mp4')?'mp4':'webm',box);
  }finally{stream.getTracks().forEach(t=>t.stop())}
}
