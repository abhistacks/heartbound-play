"use strict";

const settings = {
  recipient: "Neha",
  invitation: "Will you go on a date with me?",
  plans: "Coffee, something sweet, and a walk together. ♥"
};
const levels = [
  {name:"First Meeting", memory:"The moment we met", note:"I still smile when I think about the first time I saw you.",
    land:[[0,216,153],[174,216,141],[335,216,145]], steps:[[100,177,46],[212,163,74],[356,176,54]],
    hearts:[[64,195],[124,165],[233,151],[284,151],[381,164]], sky:["#3c2755","#e38b9e","#ffbc95"]},
  {name:"Firefly Hollow", memory:"Our favorite kind of evening", note:"Somehow the little things become my favorite memories with you.",
    land:[[0,216,104],[143,216,93],[272,216,74],[393,216,87]], steps:[[72,171,50],[153,147,51],[232,171,54],[319,150,56],[395,178,41]],
    hearts:[[94,159],[174,135],[259,159],[350,138],[420,166]], sky:["#2c224e","#a05e90","#ec9ea5"]},
  {name:"Under the Stars", memory:"Right here with you", note:"Of all the places I could be, this is the one I would choose.",
    land:[[0,216,90],[124,216,82],[251,216,77],[374,216,106]], steps:[[54,175,46],[116,147,46],[185,126,51],[260,149,54],[330,175,62]],
    hearts:[[75,163],[137,135],[210,114],[288,137],[359,163]], sky:["#201d46","#66588a","#c195a6"]}
];
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const portraitPhone = window.matchMedia("(max-width: 600px) and (orientation: portrait)");
const element = id => document.getElementById(id);
const keys = new Set();
const unlocked = new Set();
let index = 0, mode = "intro", found = new Set(), player, jumpQueued = false;
let audio, sound = false, nextAction, lastTime = 0, accumulator = 0;
let noticeUntil = 0, returning = null;
const reset = () => { player = {x:22,y:196,vx:0,vy:0,face:1,ground:true}; };
reset();

function panel(kind, label, title, message, button, callback) {
  mode = kind;
  element("date-form").hidden = kind !== "final";
  keys.clear();
  jumpQueued = false;
  element("emblem").textContent = kind === "journal" ? "▤" : "♥";
  element("eyebrow").textContent = label;
  element("title").textContent = title;
  element("message").textContent = message;
  element("action").textContent = button;
  element("overlay").hidden = false;
  nextAction = callback;
}
function play(newChapter) {
  if (newChapter) {
    found = new Set();
    reset();
    noticeUntil = 0;
  }
  mode = "play";
  element("overlay").hidden = true;
  element("action").blur();
  element("journal").blur();
  updateHud();
}
function updateHud() {
  element("chapter").textContent = mode === "intro" ? "" : `CH ${index + 1}/3 · ${levels[index].name}`;
  element("hearts").textContent = mode === "intro" ? "" : `♥ ${found.size} / 5`;
  element("hint").textContent = found.size === 5 ? (index === 2 ? "All hearts found. Go meet me by the lantern!" : "All hearts found. Head to the lantern!") : "Collect every heart to unlock the next memory.";
}
function intro() {
  panel("intro",`FOR ${settings.recipient.toUpperCase()}`,"Heartbound ♥",
    "Follow the hearts, rediscover our little moments, and find me where the stars come out.","▶  Begin adventure",()=>play(true));
  updateHud();
}
function melody(notes) {
  if (!sound || !audio || audio.state !== "running") return;
  notes.forEach((hz,i)=>{
    const oscillator = audio.createOscillator(), volume = audio.createGain();
    const start = audio.currentTime+i*.095;
    oscillator.type = "triangle"; oscillator.frequency.value = hz;
    volume.gain.setValueAtTime(.075,start);
    volume.gain.exponentialRampToValueAtTime(.001,start+.19);
    oscillator.connect(volume); volume.connect(audio.destination);
    oscillator.start(start); oscillator.stop(start+.2);
  });
}
function finish() {
  unlocked.add(index);
  melody([523,659,784,1047]);
  const level = levels[index];
  panel("memory","MEMORY UNLOCKED",level.memory,level.note,index === 2 ? "Open my letter" : "Next chapter",()=>{
    if (index < 2) { index++; play(true); return; }
    panel("final","A LETTER FOR YOU",settings.invitation,`Dear ${settings.recipient},\n${settings.plans}`,"Play again",()=>{
      index=0; found=new Set(); reset(); intro();
    });
  });
}
function step() {
  const level=levels[index];
  const left=keys.has("ArrowLeft")||keys.has("KeyA"), right=keys.has("ArrowRight")||keys.has("KeyD");
  player.vx=(Number(right)-Number(left))*2.05;
  if (player.vx) player.face=Math.sign(player.vx);
  if (jumpQueued && player.ground) { player.vy=-7.8; melody([330]); }
  jumpQueued=false;
  player.x=Math.max(0,Math.min(468,player.x+player.vx));
  const oldFoot=player.y+20;
  player.vy+=.39; player.y+=player.vy; player.ground=false;
  for (const [x,y,width] of [...level.steps,...level.land]) {
    if (player.vy>=0 && oldFoot<=y+.01 && player.y+20>=y && player.x+10>x && player.x+2<x+width) {
      player.y=y-20; player.vy=0; player.ground=true;
    }
  }
  if (player.y>253) { reset(); noticeUntil=performance.now()+1600; }
  level.hearts.forEach(([x,y],i)=>{
    if (!found.has(i) && Math.abs(player.x+6-x)<13 && Math.abs(player.y+10-y)<15) {
      found.add(i); melody([660,880]); updateHud();
    }
  });
  if (player.x>439 && player.y>178 && player.ground && found.size===5) finish();
}
function box(x,y,w,h,color) {
  ctx.fillStyle=color; ctx.fillRect(Math.floor(x),Math.floor(y),w,h);
}
function pixelHeart(x,y,color,size=1) {
  const rows=["0110110","1111111","1111111","0111110","0011100","0001000"];
  rows.forEach((row,b)=>[...row].forEach((p,a)=>{if(p==="1")box(x+(a-3)*size,y+(b-3)*size,size,size,color);}));
}
const scenery = [
  {sun:"#ffe4bd", rim:"#ffaa98", ridge:"#855789", hills:"#573e6b", trees:"#453554", water:"#623d68", blade:"#fa9bb3", petals:"#ffc6d2"},
  {sun:"#ffdfac", rim:"#e2a3c8", ridge:"#675883", hills:"#414368", trees:"#343452", water:"#383957", blade:"#a995d7", petals:"#ffdb91"},
  {sun:"#fef2d6", rim:"#b7b5f2", ridge:"#534d81", hills:"#35385e", trees:"#282a4c", water:"#36345b", blade:"#b7a9ef", petals:"#ffe2ad"}
];

function glow(x, y, radius, color) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, "#00000000");
  ctx.fillStyle = light;
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
}

function flower(x, y, art, time) {
  const sway = Math.round(Math.sin(time / 650 + x) * .6);
  box(x,y-4,1,5,art.blade);
  box(x-2,y-2,2,1,art.blade);
  box(x+sway-2,y-6,5,2,art.petals);
  box(x+sway-1,y-7,3,4,art.petals);
  box(x+sway,y-6,1,2,art.rim);
}

function moon(time, art) {
  const x = 345, y = 78;
  glow(x,y,76,art.rim+"77");
  for (let row=-28;row<=28;row+=2) {
    const half = Math.floor(Math.sqrt(29*29-row*row)/2)*2;
    box(x-half,y+row,half*2,2,row>14 ? art.rim : art.sun);
  }
  for (let i=0;i<7;i++) {
    const dx=(i*13)%34-17, dy=(i*11)%32-16;
    box(x+dx,y+dy,4+i%3*2,2,art.rim+"69");
    box(x+dx+2,y+dy+2,3+i%3,1,art.rim+"55");
  }
  for (let i=0;i<12;i++) {
    const cloudX = ((i*83+time*.003)%560)-40;
    const cloudY = 56+(i*19)%74;
    box(cloudX,cloudY,36+i%5*9,2,art.rim+"4d");
    box(cloudX+8,cloudY-2,23+i%4*8,2,art.rim+"39");
  }
}
function terrain(x,y,width,height,art,time) {
  box(x,y,width,height,"#281f3a");
  box(x,y,width,6,"#503956");
  box(x,y,width,2,art.blade);
  box(x+1,y+height-2,width-2,2,"#1f1a32");
  for (let i=x+3;i<x+width-4;i+=7) {
    const stagger=(i*13)%6;
    box(i,y+2,2+stagger,2,"#76516e");
    if (height>14) {
      box(i,y+8+stagger,4+stagger,2,"#44314e");
      box(i+2,y+18+(i*7)%9,3,2,"#382641");
    }
    if ((i+width)%5===0) flower(i,y,art,time);
    else if (i%3===0) {
      box(i,y-3,1,3,art.blade);
      box(i+2,y-2,1,2,art.blade);
    }
  }
}
function tree(x,y,height,color) {
  box(x-1,y-height,3,height,color);
  for(let i=0;i<4;i++){
    const w=4+i*4;
    box(x-w,y-height+4+i*height/8,w*2+1,height/7,color);
    box(x-w+2,y-height+1+i*height/8,w*2-3,4,color);
  }
}
function character(x,y,face,partner,time,moving) {
  const hair=partner?"#322038":"#59304f", shirt=partner?"#9e9be8":"#f18faf";
  const stride=moving ? Math.floor(time/105)%2*2 : 0;
  box(x+1,y+2,11,15,"#292037");
  box(x+2,y,8,9,hair);box(x+1,y+3,10,8,hair);box(x+3,y+4,6,6,"#ffd0ba");
  box(x+(face>0?7:4),y+5,1,2,"#472841");
  if(!partner){box(x+1,y+7,2,7,hair);box(x+1,y+2,2,2,"#ffbad0");}
  box(x+3,y+10,7,6,shirt);box(x+2,y+12,2,4,shirt);
  box(x+3,y+11,5,2,partner?"#c9c5ff":"#ffd0de");
  box(x+(face>0?1:9),y+13,2,2,"#f7acaa");
  box(x+3,y+16,3,4-stride,"#30263d");box(x+8,y+16,3,2+stride,"#30263d");
}
function draw(time) {
  const viewportWidth = portraitPhone.matches ? 300 : 480;
  if (canvas.width !== viewportWidth) canvas.width = viewportWidth;
  const cameraX = Math.round(Math.max(0, Math.min(480 - viewportWidth, player.x + 6 - viewportWidth / 2)));
  ctx.save();
  ctx.translate(-cameraX, 0);
  const level=levels[index];
  const art=scenery[index];
  const sky=ctx.createLinearGradient(0,0,0,216);
  level.sky.forEach((color,i)=>sky.addColorStop(i/2,color));
  ctx.fillStyle=sky;ctx.fillRect(0,0,480,250);
  for(let i=0;i<88;i++){
    const x=(i*131+19)%480,y=(i*i*7+i*11+4)%147;
    box(x,y,i%9===0?2:1,1,i%3===0?"#ffe4c4":"#efbfd4a0");
    if(i%17===0){box(x-2,y,5,1,"#ffe2d8");box(x,y-2,1,5,"#ffe2d8");}
  }
  moon(time,art);
  for(let x=0;x<480;x+=3){
    const far=145+Math.sin(x/52)*13+Math.cos(x/16)*5;
    const near=173+Math.sin(x/36)*9+Math.cos(x/12)*5;
    box(x,far,3,81,art.ridge);box(x,near,3,65,art.hills);
  }
  for(let i=0;i<34;i++){
    const x=i*15+(i*7)%9;
    tree(x,211+(i%3)*3,20+(i*29)%46,i%2?art.trees:art.hills);
  }
  box(0,216,480,34,art.water);
  glow(345,215,68,art.rim+"6b");
  for(let i=0;i<17;i++){
    const y=216+i*2, width=9+(i*11)%30;
    const shift=Math.sin(time/650+i)*7;
    box(345-width/2+shift,y,width,1,art.rim+(i%2?"75":"36"));
  }
  for(let i=0;i<40;i++){
    const x=(i*31+Math.floor(time/260))%480;
    box(x,218+(i*13)%32,3+i%10,1,i%3===0?"#a66b91":"#724b72");
  }
  level.land.forEach(([x,y,w])=>terrain(x,y,w,34,art,time));
  level.steps.forEach(([x,y,w])=>terrain(x,y,w,9,art,time));
  for(let i=0;i<30;i++){
    const x=(i*41+Math.sin(time/900+i)*9+10)%480,y=133+(i*29)%75+Math.cos(time/720+i)*4;
    box(x,y,i%4===0?2:1,1,i%3===0?"#ffd998":"#ffc4bf9c");
  }
  const ready=found.size===5;
  glow(449,196,ready?44:22,ready?"#ffc981b0":"#ffae8966");
  box(451,188,2,28,"#34283e");box(446,189,7,2,"#34283e");
  box(446,192,6,8,ready?"#ffdfa3":"#c6939b");box(445,191,8,2,"#4b385a");box(445,199,8,2,"#4b385a");
  if(index===2){
    flower(438,216,art,time);
    flower(474,216,art,time);
    character(460,196,-1,true,time,false);
    if(ready) pixelHeart(464,188+Math.sin(time/410)*2,"#ffc0d6");
  }
  level.hearts.forEach(([x,y],i)=>{
    if(found.has(i))return;
    const bob=Math.round(Math.sin(time/250+i)*2);
    glow(x,y+bob,16,"#ff8fbd87");
    pixelHeart(x+1,y+bob+2,"#702850",2);
    pixelHeart(x,y+bob,"#ff9dbc",2);
    if((Math.floor(time/330)+i)%3===0)box(x+8,y+bob-6,2,2,"#fff2d4");
    box(x-4,y+bob-4,2,2,"#ffdbdf");
  });
  character(player.x,player.y,player.face,false,time,player.vx!==0&&player.ground);
  if(time<noticeUntil && mode==="play"){
    box(cameraX+8,219,139,17,"#241831");
    ctx.fillStyle="#ffe2ef";ctx.font="9px monospace";ctx.fillText("Back at the start ♥",cameraX+14,230);
  }
  ctx.restore();
}
function frame(time) {
  accumulator+=Math.min(time-lastTime,50);lastTime=time;
  while(accumulator>=1000/60){if(mode==="play")step();accumulator-=1000/60;}
  draw(time);requestAnimationFrame(frame);
}
const movement=["ArrowLeft","ArrowRight","ArrowUp","KeyA","KeyD","KeyW","Space"];
function press(code) {
  if (mode!=="play") return;
  if (!keys.has(code) && ["Space","ArrowUp","KeyW"].includes(code))jumpQueued=true;
  keys.add(code);
}
document.addEventListener("keydown",event=>{
  if(mode==="play" && movement.includes(event.code) && !(event.code==="Space" && event.target.closest("button"))){
    event.preventDefault();press(event.code);
  }
  if(event.code==="Escape" && mode==="journal")nextAction();
});
document.addEventListener("keyup",event=>keys.delete(event.code));
window.addEventListener("blur",()=>{keys.clear();jumpQueued=false;});
document.querySelectorAll("[data-key]").forEach(button=>{
  const code=button.dataset.key;
  button.addEventListener("pointerdown",event=>{event.preventDefault();button.setPointerCapture(event.pointerId);press(code);});
  for(const type of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(type,()=>keys.delete(code));
  button.addEventListener("click",event=>{ if(event.detail===0){press(code);keys.delete(code);} });
});
element("action").onclick=()=>nextAction();

const dateForm = element("date-form");
const dateInput = element("date-choice");
const dateStatus = element("date-status");
const saveDate = dateForm.querySelector("button[type=submit]");
const indiaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
});
window.addEventListener("pageshow", () => {
  dateForm.reset();
  dateStatus.textContent = "";
  dateInput.min = indiaDate.format(new Date());
});
dateInput.addEventListener("input", () => { dateStatus.textContent = ""; });
dateForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!dateForm.reportValidity()) return;
  const chosen = new Date(dateInput.value + "T00:00:00Z");
  const display = new Intl.DateTimeFormat("en-IN", {dateStyle: "long", timeZone: "UTC"}).format(chosen);
  dateStatus.textContent = `You picked ${display} ♥`;
});
element("sound").onclick=async()=>{
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  if(!AudioEngine)return;
  audio??=new AudioEngine();
  sound=!sound;
  if(sound){try{await audio.resume();}catch{sound=false;}}
  element("sound").setAttribute("aria-pressed",String(sound));
  element("sound").setAttribute("aria-label",sound?"Mute sound":"Enable sound");
  melody([523,784]);
};
element("journal").onclick=()=>{
  if(mode==="journal"){nextAction();return;}
  returning={mode,action:nextAction,fields:["eyebrow","title","message","action"].map(id=>element(id).textContent)};
  const entries=levels.map((level,i)=>unlocked.has(i)?`♥  ${level.memory}`:`♡  Locked · ${level.name}`);
  panel("journal","MEMORY JOURNAL","Our little moments",entries.join("\n"),"Close journal",()=>{
    if(returning.mode==="play"){play(false);return;}
    panel(returning.mode,...returning.fields,returning.action);
  });
  element("action").focus();
};
intro();
requestAnimationFrame(frame);
