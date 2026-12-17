/* ========================= CƠ NGƠI GIẢI TRÍ - V1 ========================= */
const SAVE_KEY = "cogioi_save_v1";
const $ = s => document.querySelector(s);
const app = document.getElementById("app");
const fmt = n => n.toLocaleString("vi-VN") + "đ";
const pad = n => String(n).padStart(2,"0");
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const uid = () => "id" + Math.random().toString(36).slice(2,9);

const MONTH_DAYS = [31,28,31,30,31,30,31,31,30,31,30,31];

const OFFICE_TIERS = {
  small:{name:"Văn phòng mini", rent:8000000, cap:5},
  medium:{name:"Văn phòng vừa", rent:30000000, cap:15},
  big:{name:"Tòa nhà riêng", rent:120000000, cap:9999},
};
const TRAINER_RANKS = {
  tu_tap:{name:"Tự tập", cost:0, mult:1},
  C:{name:"Trainer Hạng C", cost:4000000, mult:1.3},
  B:{name:"Trainer Hạng B", cost:12000000, mult:1.7},
  A:{name:"Trainer Hạng A", cost:35000000, mult:2.2},
  S:{name:"Trainer Hạng S", cost:80000000, mult:3},
};
const STAT_LABELS = {stamina:"Thể lực", vocal:"Giọng hát", dance:"Vũ đạo", improv:"Ứng biến", acting:"Diễn xuất", visual:"Vẻ ngoài"};
const SKILL_STATS = ["vocal","dance","improv","acting"];

let state = null;
let ui = { screen:"loading", modal:null, npcModalId:null, npcTab:"info", phoneApp:null, speed:1, signaturePaths:[] };

/* ----------------------------- STATE INIT ----------------------------- */
function randInt(a,b){return Math.floor(Math.random()*(b-a+1))+a;}
function pick(arr){return arr[Math.floor(Math.random()*arr.length)];}

const NAMES_NU = ["Lê Khánh Vy","Trần Bảo Ngọc","Phạm Thuỳ Linh","Nguyễn Gia Hân","Đỗ Minh Thư"];
const NAMES_NAM = ["Nguyễn Minh Khang","Trần Gia Bảo","Lê Đức Anh","Phạm Nhật Nam","Vũ Thành Long"];
const MBTI_LIST = ["INFP","ENFP","ISTJ","ESFJ","INTJ","ENTP","ISFP","ESTP"];
const PERSONALITIES = ["Hướng nội, nói ít nhưng tình cảm","Năng động, hay trêu chọc mọi người","Chững chạc hơn tuổi, hay lo cho người khác","Hậu đậu dễ thương, tự ti một chút","Cầu toàn, hơi khó tính với bản thân"];
const LIKES = ["Trà sữa trân châu","Mèo con","Chơi game","Ngủ nướng","Đồ ăn cay","Nghe nhạc ballad","Xem phim hoạt hình"];
const DISLIKES = ["Dậy sớm","Bị chê trước mặt nhiều người","Côn trùng","Đồ ăn đắng","Bị so sánh với người khác"];
const HOMETOWNS = ["Quận 3, TP.HCM","Hải Châu, Đà Nẵng","Cầu Giấy, Hà Nội","Ninh Kiều, Cần Thơ","Vĩnh Yên, Vĩnh Phúc"];

function genBirth(age){
  const y = 2026 - age;
  const m = randInt(1,12);
  const d = randInt(1,28);
  return {y,m,d};
}
function genBodyByAge(age, gender){
  const baseH = gender==="Nam" ? 150+ (age-13)*4 : 148 + (age-13)*3.2;
  const height = Math.round(clamp(baseH + randInt(-4,6), 140, 188));
  const weight = Math.round((height-100)*0.42 + randInt(-4,4));
  return {height, weight};
}

function newTrainee({age, gender, name, role="Thực tập sinh"}){
  const birth = genBirth(age);
  const body = genBodyByAge(age, gender);
  return {
    id: uid(), name, stageName:"", role, debuted:false, public:false,
    gender, birth, age, nationality:"Việt Nam", hometown: pick(HOMETOWNS),
    height: body.height, weight: body.weight,
    personality: pick(PERSONALITIES), likes: pick(LIKES), dislikes: pick(DISLIKES),
    mbti: pick(MBTI_LIST), languages:["Tiếng Việt"],
    contractMonths: 24, contractStart: {...state ? state.time.date : {y:2026,m:1,d:1}},
    stats:{ stamina: randInt(70,95), vocal: randInt(10,30), dance: randInt(10,30), improv: randInt(10,25), acting: randInt(10,25), visual: randInt(20,45) },
    heartsWithPresident: 1,
    status:"idle", hospitalDaysLeft:0, dietEvent:null,
    trainerRank:"tu_tap",
    log:[], relationships:[],
    fame:0, groupId:null, unitId:null, groupRole:null,
    activeProjectId:null,
  };
}

function seedArtists(){
  const trainee = newTrainee({age:15, gender:pick(["Nữ","Nam"]), name:pick(NAMES_NU)});
  trainee.log.push({date:dateStr(state.time.date), text:"Vừa được tuyển vào công ty làm thực tập sinh."});

  const singer = newTrainee({age:20, gender:"Nữ", name:"Hoàng Yến Nhi"});
  singer.role="Ca sĩ Solo"; singer.debuted=true; singer.public=true; singer.stageName="YENI";
  singer.stats = {stamina:80, vocal:62, dance:48, improv:40, acting:20, visual:58};
  singer.contractMonths = 36;
  singer.log.push({date:dateStr(state.time.date), text:"Đã debut solo được một thời gian, đang hoạt động ổn định."});

  const kid = newTrainee({age:14, gender:"Nam", name:"Đặng Gia Huy"});
  kid.role="Diễn viên nhí"; kid.debuted=true; kid.public=true; kid.stageName="Gia Huy";
  kid.stats = {stamina:85, vocal:20, dance:15, improv:35, acting:55, visual:50};
  kid.contractMonths = 24;
  kid.log.push({date:dateStr(state.time.date), text:"Đã đóng vài vai phụ trong phim truyền hình."});

  return [trainee, singer, kid];
}

function defaultState(presidentName, companyName){
  const s = {
    meta:{presidentName, companyName},
    money: 100000000,
    office:"small",
    time:{date:{y:2026,m:1,d:1}, hour:7, minute:0},
    speed:1,
    day:1,
    dayFinance:{income:0, expense:0},
    history:[],
    artists:[],
    jobOffers:[],
    savingsBalance:0, debtBalance:0,
    log:[],
    groups:[], projects:[], posts:[], news:[], dayEvents:[],
    newsOpenToday:false, apiKey:"",
  };
  state = s;
  s.artists = seedArtists();
  genJobOffers();
  pushNews("info", "Chào mừng đến với showbiz!", `${s.meta.companyName} chính thức hoạt động từ hôm nay, do Chủ tịch ${s.meta.presidentName} điều hành.`, 1);
  return s;
}
function pushNews(kind, title, body, hot){
  state.news.unshift({id:uid(), date:dateStr(state.time.date), kind, title, body, hot: hot||1});
  if(state.news.length>60) state.news.length=60;
}
function pushEvent(text){ state.dayEvents.push(text); }

function dateStr(d){return `${pad(d.d)}/${pad(d.m)}/${d.y}`;}
function isLeap(y){return (y%4===0&&y%100!==0)||y%400===0;}
function daysInMonth(y,m){ if(m===2 && isLeap(y)) return 29; return MONTH_DAYS[m-1]; }

/* ----------------------------- SAVE / LOAD ----------------------------- */
function save(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }catch(e){ console.error(e);} }
function load(){ try{ const raw = localStorage.getItem(SAVE_KEY); if(!raw) return null; return JSON.parse(raw);}catch(e){ return null; } }

/* ----------------------------- TIME ENGINE ----------------------------- */
let tickHandle = null;
function startClock(){
  if(tickHandle) clearInterval(tickHandle);
  tickHandle = setInterval(()=>{
    if(ui.speed===0) return;
    for(let i=0;i<ui.speed;i++) advanceMinute();
  }, 450);
}
function advanceMinute(){
  const t = state.time;
  t.minute += 10;
  if(t.minute>=60){ t.minute=0; t.hour++; }
  if(t.hour>=22){ t.hour=22; t.minute=0; ui.speed=0; endDay(); return; }
  updateArtistSchedules();
  render();
}
function skipToEnd(){
  while(state.time.hour<22){
    state.time.minute+=10;
    if(state.time.minute>=60){state.time.minute=0; state.time.hour++;}
  }
  state.time.hour=22; state.time.minute=0; ui.speed=0;
  endDay();
}
function updateArtistSchedules(){ /* placeholder cho lịch chạy job trong V1 (xử lý tức thời khi nhận job) */ }

function endDay(){
  // trừ chi phí trainer theo tháng ở cuối tháng, hồi thể lực, xử lý bệnh viện
  state.artists.forEach(a=>{
    if(a.status==="hospital"){
      a.hospitalDaysLeft--;
      if(a.hospitalDaysLeft<=0){ a.status="idle"; a.stats.stamina=40; a.log.push({date:dateStr(state.time.date), text:"Đã xuất viện, trở lại công ty."}); }
    } else {
      a.stats.stamina = clamp(a.stats.stamina+25,0,100);
    }
    checkBMIEvent(a);
  });
  const isLastDayOfMonth = state.time.date.d === daysInMonth(state.time.date.y, state.time.date.m);
  let monthlyNote = "";
  if(isLastDayOfMonth){
    const rent = OFFICE_TIERS[state.office].rent;
    const trainerCost = state.artists.reduce((sum,a)=> sum + (TRAINER_RANKS[a.trainerRank]?.cost||0), 0);
    const livingCost = state.artists.length * 1500000;
    const total = rent + trainerCost + livingCost;
    state.money -= total;
    state.dayFinance.expense += total;
    state.savingsBalance += Math.round(state.savingsBalance*0.005);
    if(state.debtBalance>0) state.debtBalance += Math.round(state.debtBalance*0.012);
    monthlyNote = `Đã trừ thuê mặt bằng (${fmt(rent)}), lương trainer (${fmt(trainerCost)}), sinh hoạt phí (${fmt(livingCost)}).`;
  }
  state.history.push({
    day: state.day, date: dateStr(state.time.date),
    income: state.dayFinance.income, expense: state.dayFinance.expense,
    balance: state.money, artistCount: state.artists.length, note: monthlyNote
  });
  ui.modal = "daySummary";
  save();
  render();
}
function nextDay(){
  const d = state.time.date;
  d.d++;
  if(d.d > daysInMonth(d.y,d.m)){ d.d=1; d.m++; }
  if(d.m>12){ d.m=1; d.y++; }
  state.time.hour=7; state.time.minute=0;
  state.day++;
  state.dayFinance = {income:0, expense:0};
  state.dayEvents = [];
  state.artists.forEach(a=> a.age = calcAge(a.birth, state.time.date));
  genJobOffers();
  processProjects();
  ui.modal = state.news.length ? "news" : null;
  ui.speed = 1;
  save();
  render();
}
function calcAge(birth, now){
  let age = now.y - birth.y;
  if(now.m < birth.m || (now.m===birth.m && now.d<birth.d)) age--;
  return age;
}

/* ----------------------------- BMI EVENT ----------------------------- */
function bmiOf(a){ const h=a.height/100; return a.weight/(h*h); }
function checkBMIEvent(a){
  if(a.status==="hospital") return;
  const bmi = bmiOf(a);
  if(bmi>=23 && bmi<=24.9 && !a.dietEvent){
    a.dietEvent = "pending";
  }
}
function resolveDiet(a, choice){
  if(choice==="nhe"){ a.weight -= 2; a.stats.stamina = clamp(a.stats.stamina-5,0,100); a.log.push({date:dateStr(state.time.date), text:"Ăn kiêng nhẹ để giữ phom dáng."}); }
  else { a.weight -= 5; a.stats.stamina = clamp(a.stats.stamina-20,0,100); a.log.push({date:dateStr(state.time.date), text:"Ép cân gắt, thể lực giảm mạnh."}); }
  a.dietEvent = null;
  save(); render();
}

/* ----------------------------- TRAINING ----------------------------- */
function train(a, stat){
  if(a.status==="hospital"){ return; }
  if(a.status==="schedule"){ alert("Nghệ sĩ đang bận chạy dự án/lịch trình, không thể tập lúc này."); return; }
  if(a.stats.stamina < 10){ alert(`${a.name} đã quá mệt, không thể tập thêm.`); return; }
  const cur = a.stats[stat];
  let gain;
  if(cur<40) gain = randInt(3,6);
  else if(cur<75) gain = randInt(2,4);
  else if(cur<90) gain = randInt(1,2);
  else gain = Math.random()<0.4 ? 1 : 0;
  const mult = TRAINER_RANKS[a.trainerRank].mult;
  gain = Math.round(gain*mult);
  a.stats[stat] = clamp(cur+gain,0,100);
  a.stats.stamina = clamp(a.stats.stamina-15,0,100);
  advance3Hours();
  a.log.push({date:dateStr(state.time.date), text:`Tập ${STAT_LABELS[stat]} ${3} tiếng, ${STAT_LABELS[stat]} +${gain}.`});
  if(a.stats.vocal>=100) a.log.push({date:dateStr(state.time.date), text:"🎤 Đạt danh hiệu \"Giọng hát thiên thần\"!"});
  if(a.stats.dance>=100) a.log.push({date:dateStr(state.time.date), text:"💃 Đạt danh hiệu \"Vũ vương\"!"});
  if(a.stats.stamina<=5){ sendToHospital(a); }
  checkBMIEvent(a);
  save(); render();
}
function advance3Hours(){
  for(let i=0;i<18;i++){
    state.time.minute+=10;
    if(state.time.minute>=60){state.time.minute=0; state.time.hour++;}
    if(state.time.hour>=22){ state.time.hour=22; state.time.minute=0; break; }
  }
}
function sendToHospital(a){
  a.status="hospital"; a.hospitalDaysLeft=30;
  state.money -= 10000000; state.dayFinance.expense += 10000000;
  a.log.push({date:dateStr(state.time.date), text:"🏥 Kiệt sức, phải nhập viện 30 ngày. Toàn bộ lịch trình bị huỷ."});
}

/* ----------------------------- CARE ----------------------------- */
const CARE_OPTIONS = [
  {id:"skin", name:"Da liễu / Styling", cost:3000000, minAge:0, visualGain:4},
  {id:"brace", name:"Niềng răng", cost:25000000, minAge:0, visualGain:8, rest:0},
  {id:"veneer", name:"Làm răng sứ", cost:20000000, minAge:18, visualGain:6, rest:3},
  {id:"botox", name:"Tiêm mặt / Botox", cost:28000000, minAge:18, visualGain:5, rest:2},
  {id:"surgery", name:"Phẫu thuật thẩm mỹ", cost:100000000, minAge:18, visualGain:15, rest:14},
];
function doCare(a, opt){
  if(state.money < opt.cost){ alert("Không đủ tiền!"); return; }
  if(opt.minAge && a.age < opt.minAge){ alert("Chỉ áp dụng cho nghệ sĩ từ 18 tuổi trở lên."); return; }
  state.money -= opt.cost; state.dayFinance.expense += opt.cost;
  a.stats.visual = clamp(a.stats.visual + opt.visualGain,0,100);
  a.log.push({date:dateStr(state.time.date), text:`Đi làm ${opt.name}, Vẻ ngoài +${opt.visualGain}.`});
  if(opt.rest){ a.status="hospital"; a.hospitalDaysLeft=opt.rest; a.log.push({date:dateStr(state.time.date), text:`Cần nghỉ dưỡng ${opt.rest} ngày sau khi làm thẩm mỹ.`}); }
  save(); render();
}

/* ----------------------------- RECRUIT / PUBLIC / JOBS / DEBUT ----------------------------- */
function recruitTrainee({age, gender, nationality, name}){
  const cap = OFFICE_TIERS[state.office].cap;
  if(state.artists.length >= cap){ alert("Văn phòng đã hết chỗ, hãy nâng cấp văn phòng!"); return; }
  const t = newTrainee({age, gender, name: name || pick(gender==="Nam"?NAMES_NAM:NAMES_NU)});
  t.nationality = nationality;
  state.artists.push(t);
  t.log.push({date:dateStr(state.time.date), text:"Vừa được tuyển vào công ty làm thực tập sinh."});
  save(); render();
}
function togglePublic(a){
  if(a.stats.visual < 30){ alert("Vẻ ngoài cần đạt ít nhất 30 để công khai."); return; }
  a.public = true;
  a.log.push({date:dateStr(state.time.date), text:"📢 Đã được công khai là thực tập sinh của công ty!"});
  save(); render();
}
const JOB_TYPES = [
  {id:"fashion", name:"Chụp thời trang", needs:"visual", pay:[8,25]},
  {id:"mv", name:"Đóng MV thuê", needs:"dance", pay:[10,30]},
  {id:"support_role", name:"Vai phụ phim ngắn", needs:"acting", pay:[12,35]},
  {id:"event_sing", name:"Hát sự kiện", needs:"vocal", pay:[6,20]},
];
function genJobOffers(){
  state.jobOffers = JOB_TYPES.filter(()=>Math.random()<0.7).map(j=>({
    ...j, id: j.id+"_"+uid(), pay: randInt(j.pay[0],j.pay[1])*1000000
  }));
}
function doJob(a, job){
  if(!(a.public || a.debuted)){ alert("Chỉ nghệ sĩ đã công khai hoặc đã debut mới nhận job được."); return; }
  if(a.status==="hospital"){ alert(`${a.name} đang nằm viện.`); return; }
  if(a.status==="schedule"){ alert(`${a.name} đang bận chạy dự án.`); return; }
  if(a.stats.stamina<15){ alert("Thể lực quá thấp để nhận job."); return; }
  const skillVal = a.stats[job.needs];
  const successRate = clamp(skillVal/100, 0.2, 0.95);
  const earned = Math.round(job.pay * (0.5+successRate));
  state.money += earned; state.dayFinance.income += earned;
  a.stats.stamina = clamp(a.stats.stamina-20,0,100);
  advance3Hours();
  a.log.push({date:dateStr(state.time.date), text:`Nhận job "${job.name}", kiếm được ${fmt(earned)}.`});
  state.jobOffers = state.jobOffers.filter(j=>j.id!==job.id);
  if(a.stats.stamina<=5) sendToHospital(a);
  save(); render();
}
function canDebut(a){ return !a.debuted && a.stats.visual>=35 && (a.stats.vocal>=35||a.stats.acting>=35) && !a.dietEvent; }
function openDebutContract(a, type){
  ui.modal = "debut"; ui.debutArtist = a.id; ui.debutType = type; ui.signaturePaths=[];
  render();
}
function finalizeDebut(a, type, signatureDataUrl){
  a.debuted = true; a.public = true;
  a.role = type==="singer" ? "Ca sĩ Solo" : "Diễn viên";
  a.stageName = a.stageName || a.name.split(" ").slice(-2).join(" ");
  a.contractMonths = Math.max(a.contractMonths, 12);
  a.contractSignature = signatureDataUrl;
  a.log.push({date:dateStr(state.time.date), text:`🎉 Chính thức debut với vai trò ${a.role}! Đã ký hợp đồng.`});
  ui.modal = null;
  save(); render();
}

/* ----------------------------- HEARTS / RELATIONSHIP ----------------------------- */
function heartTier(n){
  if(n<=1) return "Quen biết";
  if(n<=3) return "Hơi thân";
  if(n<=5) return "Hiểu rõ";
  return "Soulmate / Người yêu";
}
function talkToPresident(a){
  if(a.status==="hospital") return;
  a.heartsWithPresident = clamp(a.heartsWithPresident+1,0,6);
  a.log.push({date:dateStr(state.time.date), text:"Chủ tịch ghé qua hỏi thăm, trò chuyện thân mật."});
  save(); render();
}

/* ============================= V2: NHÓM NHẠC ============================= */
const GROUP_ROLES = ["Hát chính","Hát phụ","Hát dẫn","Nhảy chính","Nhảy phụ","Nhảy dẫn","Visual","Center"];
function eligibleForGroup(a){ return !a.groupId && (canDebut(a) || (a.debuted && (a.role==="Ca sĩ Solo"))); }
function groupOf(a){ return a.groupId ? state.groups.find(g=>g.id===a.groupId) : null; }
function unitOf(a){ const g=groupOf(a); return (g && a.unitId) ? g.units.find(u=>u.id===a.unitId) : null; }
function openGroupCreate(){ ui.modal="groupCreate"; ui.groupSelMembers=[]; render(); }
function confirmGroupCreate(name, gender, memberIds, signatureDataUrl){
  if(memberIds.length<2 || memberIds.length>24){ alert("Nhóm phải có từ 2 đến 24 thành viên."); return; }
  const g = {id:uid(), name, gender, debutDate:{...state.time.date}, memberIds:[...memberIds], units:[], signature:signatureDataUrl};
  state.groups.push(g);
  memberIds.forEach(id=>{
    const a = state.artists.find(x=>x.id===id);
    a.groupId = g.id; a.debuted=true; a.public=true;
    a.role = "Thành viên nhóm nhạc"; a.groupRole = pick(GROUP_ROLES);
    a.contractMonths = Math.max(a.contractMonths,12);
    a.log.push({date:dateStr(state.time.date), text:`🎉 Debut cùng nhóm "${name}"!`});
  });
  pushNews("debut", `Nhóm nhạc mới "${name}" chính thức debut!`, `${state.meta.companyName} vừa cho ra mắt nhóm nhạc ${gender} "${name}" gồm ${memberIds.length} thành viên. Khán giả đang rất chú ý theo dõi.`, 9);
  ui.modal=null; save(); render();
}
function openGroupDetail(gid){ ui.modal="groupDetail"; ui.groupDetailId=gid; render(); }
function canCreateUnit(g){ return ![2,3,4].includes(g.memberIds.length); }
function confirmUnitCreate(g, name, memberIds){
  const maxAllowed = Math.floor(g.memberIds.length/2);
  if(memberIds.length<1 || memberIds.length>maxAllowed){ alert(`Unit chỉ được tối đa ${maxAllowed} thành viên (một nửa nhóm gốc).`); return; }
  const u = {id:uid(), name, memberIds:[...memberIds]};
  g.units.push(u);
  memberIds.forEach(id=>{ const a=state.artists.find(x=>x.id===id); a.unitId=u.id; a.log.push({date:dateStr(state.time.date), text:`Được chọn vào Unit "${name}" của nhóm ${g.name}.`}); });
  pushNews("info", `Unit "${name}" chính thức ra mắt`, `Nhóm "${g.name}" công bố unit nhỏ gồm ${memberIds.length} thành viên, hứa hẹn hoạt động riêng sôi nổi.`, 5);
  ui.modal="groupDetail"; save(); render();
}

/* ============================= V2: SẢN XUẤT & SỰ KIỆN ============================= */
const MUSIC_TYPES = {
  mini_album:{name:"Mini Album", minDays:14, maxDays:25, baseSongs:4},
  ep:{name:"EP", minDays:20, maxDays:35, baseSongs:5},
  full_album:{name:"Full Album", minDays:45, maxDays:90, baseSongs:9},
  collab:{name:"Collab", minDays:14, maxDays:21, baseSongs:1},
  feat:{name:"Feat", minDays:7, maxDays:14, baseSongs:1},
  ost:{name:"Hát OST phim", minDays:10, maxDays:20, baseSongs:1},
};
function addDays(d,n){ let o={...d}; for(let i=0;i<n;i++){ o.d++; if(o.d>daysInMonth(o.y,o.m)){o.d=1;o.m++;} if(o.m>12){o.m=1;o.y++;} } return o; }
function dateLE(a,b){ if(a.y!==b.y) return a.y<b.y; if(a.m!==b.m) return a.m<b.m; return a.d<=b.d; }
function ownerArtists(ownerType, ownerId, participantIds){
  if(ownerType==="group"){ const g=state.groups.find(x=>x.id===ownerId); const ids = participantIds && participantIds.length ? participantIds : g.memberIds; return ids.map(id=>state.artists.find(a=>a.id===id)); }
  return [state.artists.find(a=>a.id===ownerId)];
}
function startMusicProject({ownerType, ownerId, type, songCount, mvCount, participantIds}){
  const cfg = MUSIC_TYPES[type];
  const members = ownerArtists(ownerType, ownerId, participantIds);
  if(members.some(a=>a.status==="hospital"||a.status==="schedule")){ alert("Có thành viên đang bận/nằm viện, không thể bắt đầu dự án."); return; }
  const days = randInt(cfg.minDays, cfg.maxDays);
  const cost = songCount*15000000 + mvCount*40000000;
  if(state.money<cost){ alert("Không đủ tiền để đầu tư dự án này!"); return; }
  state.money -= cost; state.dayFinance.expense += cost;
  const p = {id:uid(), kind:"music", type, ownerType, ownerId, participantIds: members.map(a=>a.id),
    songCount, mvCount, startDate:{...state.time.date}, endDate: addDays(state.time.date, days), status:"producing"};
  state.projects.push(p);
  members.forEach(a=>{ a.status="schedule"; a.activeProjectId=p.id; a.log.push({date:dateStr(state.time.date), text:`Bắt đầu sản xuất ${cfg.name} (${songCount} bài, ${mvCount} MV), dự kiến ${days} ngày.`}); });
  pushNews("info", `${members[0].stageName||members[0].name}${members.length>1?" và nhóm":""} bắt tay sản xuất ${cfg.name} mới`, `Dự án dự kiến hoàn thành sau khoảng ${days} ngày, fan đang rất mong chờ.`, 4);
  ui.modal=null; save(); render();
}
function startFilmProject({artistId, filmType, episodes, months}){
  const a = state.artists.find(x=>x.id===artistId);
  if(a.status==="hospital"||a.status==="schedule"){ alert("Nghệ sĩ đang bận/nằm viện."); return; }
  let days, cost, fameGain;
  if(filmType==="tv"){ days = Math.ceil(episodes/12)*30; cost = episodes*8000000; fameGain = episodes*0.8; }
  else { days = Math.round(months*30); cost = months*25000000; fameGain = months*4; }
  if(state.money<cost){ alert("Không đủ tiền cho dự án phim này!"); return; }
  state.money -= cost; state.dayFinance.expense += cost;
  const p = {id:uid(), kind:"film", filmType, episodes, months, ownerType:"artist", ownerId:a.id,
    startDate:{...state.time.date}, endDate: addDays(state.time.date, days), status:"producing", fameGain, cineTour: filmType==="movie"};
  state.projects.push(p);
  a.status="schedule"; a.activeProjectId=p.id;
  a.log.push({date:dateStr(state.time.date), text:`Nhận đóng ${filmType==="tv"?episodes+" tập phim truyền hình":months+" tháng phim điện ảnh"}, dự kiến ${days} ngày.`});
  pushNews("info", `${a.stageName||a.name} nhận vai mới trong ${filmType==="tv"?"phim truyền hình":"phim điện ảnh"}`, `Dự án dự kiến đóng máy sau khoảng ${days} ngày.`, 4);
  ui.modal=null; save(); render();
}
function processProjects(){
  state.projects.filter(p=>p.status==="producing").forEach(p=>{
    if(!dateLE(p.endDate, state.time.date)) return;
    p.status="done";
    const members = p.participantIds ? p.participantIds.map(id=>state.artists.find(a=>a.id===id)) : [state.artists.find(a=>a.id===p.ownerId)];
    if(p.kind==="music"){
      const cfg = MUSIC_TYPES[p.type];
      const avgSkill = members.reduce((s,a)=>s+a.stats.vocal+a.stats.dance,0)/(members.length*2);
      const revenue = Math.round((p.songCount*8000000 + p.mvCount*12000000) * (0.5+avgSkill/100) * (1+members.reduce((s,a)=>s+a.fame,0)/500));
      state.money += revenue; state.dayFinance.income += revenue;
      const fameGain = Math.round(3 + p.songCount*1.2 + p.mvCount*2);
      members.forEach(a=>{ a.status="idle"; a.activeProjectId=null; a.fame=clamp(a.fame+fameGain,0,500); a.log.push({date:dateStr(state.time.date), text:`✅ Hoàn thành ${cfg.name}! Doanh thu ${fmt(revenue)}, độ nổi tiếng +${fameGain}.`}); });
      pushNews("release", `${cfg.name} của ${members[0].stageName||members[0].name}${members.length>1?" cùng nhóm":""} chính thức ra mắt!`, `Sản phẩm thu về ${fmt(revenue)} ngay những ngày đầu, được khán giả đón nhận nồng nhiệt.`, 7);
    } else {
      const a = members[0];
      const revenue = p.filmType==="tv" ? p.episodes*10000000 : p.months*35000000;
      state.money += revenue; state.dayFinance.income += revenue;
      a.status="idle"; a.activeProjectId=null; a.fame=clamp(a.fame+p.fameGain,0,500);
      a.log.push({date:dateStr(state.time.date), text:`✅ Đóng máy phim! Doanh thu ${fmt(revenue)}, độ nổi tiếng +${Math.round(p.fameGain)}.`});
      pushNews("release", `${a.stageName||a.name} đóng máy ${p.filmType==="tv"?"phim truyền hình":"phim điện ảnh"}`, `Dự án mang về ${fmt(revenue)} doanh thu bản quyền và quảng bá.`, 7);
      if(p.cineTour){ const bonus=Math.round(p.months*5000000); state.money+=bonus; state.dayFinance.income+=bonus; a.log.push({date:dateStr(state.time.date), text:`Tham gia Cine Tour quảng bá phim, thêm ${fmt(bonus)}.`}); }
    }
  });
}
const VENUES = {fanmeeting:{name:"Fanmeeting", cost:30000000, mult:0.4}, fancon:{name:"Fancon", cost:60000000, mult:0.7}, concert:{name:"Concert", cost:150000000, mult:1.3}};
function holdEvent(ownerType, ownerId, venueKey){
  const members = ownerArtists(ownerType, ownerId);
  if(members.some(a=>a.status==="hospital"||a.status==="schedule")){ alert("Có thành viên đang bận/nằm viện."); return; }
  const v = VENUES[venueKey];
  if(state.money<v.cost){ alert("Không đủ tiền thuê địa điểm!"); return; }
  const totalFame = members.reduce((s,a)=>s+a.fame,0) + 20;
  const revenue = Math.round(totalFame * v.mult * 350000 * (0.8+Math.random()*0.5));
  state.money -= v.cost; state.dayFinance.expense += v.cost;
  state.money += revenue; state.dayFinance.income += revenue;
  const fameGain = Math.round(2+v.mult*3);
  members.forEach(a=>{ a.fame=clamp(a.fame+fameGain,0,500); a.stats.stamina=clamp(a.stats.stamina-25,0,100); a.log.push({date:dateStr(state.time.date), text:`Tổ chức ${v.name} thành công! Doanh thu ${fmt(revenue)}.`}); if(a.stats.stamina<=5) sendToHospital(a); });
  advance3Hours();
  pushNews("event", `${v.name} của ${members[0].stageName||members[0].name}${members.length>1?" và nhóm":""} cháy vé!`, `Sự kiện thu về ${fmt(revenue)} sau khi trừ chi phí thuê địa điểm ${fmt(v.cost)}.`, 6);
  ui.modal=null; save(); render();
}

/* ============================= V2: PHỞ BÒ (MXH) ============================= */
const CMT_TEMPLATES = [
  "Trời ơi đáng yêu quá đi =))","Nghe/xem là ghiền luôn á mọi người ơi","Công ty này chăm nghệ sĩ kỹ thiệt","Chờ mãi mới có tin này, quá đã!",
  "Ủa sao dạo này đẹp lên vậy trời","Фan cứng đây, ủng hộ hết mình luôn!","Hóng quá hóng quá 🔥🔥","Có ai thấy giống idol khác không ta",
  "Nghe xong replay cả buổi luôn á","Công ty quảng bá mát tay thiệt sự","Mong có lịch fan sign sớm ạ 🥹","Chất lượng sản phẩm ngày càng lên tay",
];
async function genComments(n, context){
  if(state.apiKey){
    try{
      const res = await fetch("https://api.anthropic.com/v1/messages", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({
        model:"claude-sonnet-4-6", max_tokens:300,
        messages:[{role:"user", content:`Viết ${n} bình luận mạng xã hội tiếng Việt, đời thường, ngắn gọn (dưới 15 từ mỗi câu), phản ứng về: "${context}". Trả về mỗi câu 1 dòng, không đánh số.`}]
      })});
      const data = await res.json();
      const text = data.content.map(c=>c.text||"").join("\n");
      const lines = text.split("\n").map(l=>l.trim()).filter(Boolean).slice(0,n);
      if(lines.length) return lines;
    }catch(e){ console.warn("AI comment fallback", e); }
  }
  const out=[]; for(let i=0;i<n;i++) out.push(pick(CMT_TEMPLATES));
  return out;
}
async function createPost(caption, artistId){
  const a = artistId ? state.artists.find(x=>x.id===artistId) : null;
  const post = {id:uid(), date:dateStr(state.time.date), caption, artistName: a?(a.stageName||a.name):null,
    likes: randInt(50,400) + (a?Math.round(a.fame*3):0), shares: randInt(5,60), comments:[]};
  state.posts.unshift(post);
  save(); render();
  const comments = await genComments(randInt(3,6), caption);
  post.comments = comments;
  save(); render();
}

/* ============================= V2: BÁO CHÍ ============================= */
function openNewsModal(){ ui.modal="news"; render(); }

/* ----------------------------- AVATAR SVG (chibi) ----------------------------- */
const SKIN="#FBD9B8", HAIR_COLORS=["#4A3328","#2B2420","#6B4226","#D6A24E"];
function hairFor(a){ return HAIR_COLORS[(a.name.length)%HAIR_COLORS.length]; }
function outfitFor(a){ const c=["#FFB6C1","#AEE1D6","#FFE08A","#B7C9F2"]; return c[(a.name.charCodeAt(0))%c.length]; }
function avatarSVG(a){
  const mood = a.status==="hospital" ? "sick" : a.stats.stamina<=20 ? "tired" : a.stats.stamina>=70 ? "happy" : "normal";
  const hair = hairFor(a), outfit = outfitFor(a);
  const mouth = mood==="happy" ? `<path d="M85 150 Q100 165 115 150" stroke="#5C4B51" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : mood==="sick" ? `<path d="M88 152 Q100 148 112 152" stroke="#5C4B51" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : mood==="tired" ? `<path d="M88 153 Q100 150 112 153" stroke="#5C4B51" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
    : `<path d="M88 150 Q100 158 112 150" stroke="#5C4B51" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const blush = mood==="hospital"?"":`<ellipse cx="68" cy="135" rx="9" ry="5" fill="#FFB7B7" opacity=".6"/><ellipse cx="132" cy="135" rx="9" ry="5" fill="#FFB7B7" opacity=".6"/>`;
  const sick = mood==="sick" ? `<text x="100" y="60" font-size="22" text-anchor="middle">💧</text>` : "";
  return `
  <svg viewBox="0 0 200 220" class="w-full h-full breathe">
    <ellipse cx="100" cy="205" rx="60" ry="14" fill="#00000010"/>
    <path d="M55 210 Q50 140 100 140 Q150 140 145 210 Z" fill="${outfit}" stroke="#5C4B51" stroke-width="2.5"/>
    <circle cx="100" cy="118" r="58" fill="${SKIN}" stroke="#5C4B51" stroke-width="2.5"/>
    ${blush}
    <circle cx="78" cy="112" r="5.5" fill="#5C4B51"/>
    <circle cx="122" cy="112" r="5.5" fill="#5C4B51"/>
    ${mouth}
    ${sick}
    <path d="M40 95 Q45 35 100 32 Q155 35 160 95 Q150 55 100 55 Q50 55 40 95 Z" fill="${hair}" stroke="#5C4B51" stroke-width="2"/>
    <path d="M38 90 Q30 130 42 150 Q34 110 50 85 Z" fill="${hair}"/>
    <path d="M162 90 Q170 130 158 150 Q166 110 150 85 Z" fill="${hair}"/>
  </svg>`;
}
const BUBBLE_LINES = {
  idle:["Dạo này con hơi buồn ngủ ạ...","Chủ tịch ơi hôm nay ăn gì chưa?","Con muốn uống trà sữa quá!"],
  training:["Mệt xỉu luôn á, nhưng con cố được!","Hát bài này khó ghê, để con tập lại."],
  hospital:["Con nằm đây chán muốn chết... nhớ công ty ghê.","Chủ tịch nhớ ghé thăm con nha!"],
  schedule:["Hôm nay lịch dày ghê, con hồi hộp quá.","Chạy xong job này con đói bụng lắm rồi!"],
};
function bubbleFor(a){
  const key = a.status==="hospital" ? "hospital" : a.status;
  const arr = BUBBLE_LINES[key] || BUBBLE_LINES.idle;
  return pick(arr);
}

/* ----------------------------- RENDER ----------------------------- */
function render(){
  if(ui.screen==="setup"){ app.innerHTML = setupScreenHTML(); bindSetup(); return; }
  app.innerHTML = mainScreenHTML() + modalHTML();
  bindMain();
  bindModal();
}

function setupScreenHTML(){
  return `
  <div class="min-h-screen flex flex-col items-center justify-center px-6 fade-in">
    <div class="text-5xl mb-3">🏢</div>
    <h1 class="text-2xl font-bold mb-1 text-center">Cơ Ngơi Giải Trí</h1>
    <p class="text-sm text-center mb-6 opacity-70">Mô phỏng quản lý công ty giải trí của riêng bạn</p>
    <div class="card-soft bg-white w-full p-5 space-y-4">
      <div>
        <label class="text-sm font-semibold">Tên Chủ tịch</label>
        <input id="inp-president" class="w-full mt-1 p-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--cream)]" placeholder="Ví dụ: Minh Anh" maxlength="20">
      </div>
      <div>
        <label class="text-sm font-semibold">Tên Công ty</label>
        <input id="inp-company" class="w-full mt-1 p-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--cream)]" placeholder="Ví dụ: Ngôi Sao Entertainment" maxlength="24">
      </div>
      <button id="btn-start" class="btn btn-primary w-full text-lg">Bắt đầu sự nghiệp 🎬</button>
    </div>
    <p class="text-xs opacity-60 mt-4 text-center">Vốn khởi đầu: 100.000.000đ · Văn phòng mini thuê 8tr/tháng</p>
  </div>`;
}
function bindSetup(){
  $("#btn-start").onclick = ()=>{
    const p = $("#inp-president").value.trim() || "Chủ tịch";
    const c = $("#inp-company").value.trim() || "Ngôi Sao Ent.";
    defaultState(p,c);
    ui.screen="main"; save(); startClock(); render();
  };
}

function mainScreenHTML(){
  const t = state.time;
  const stamColor = a => a.stats.stamina<=20 ? "#e8607a" : a.stats.stamina<=50 ? "#eab676" : "#7fbf8f";
  return `
  <div class="pb-24">
    <!-- Header -->
    <div class="card-soft bg-[var(--peach)] m-3 p-3 flex items-center justify-between">
      <div>
        <div class="text-xs opacity-70">${state.meta.companyName}</div>
        <div class="font-bold text-lg">${dateStr(t.date)} — ${pad(t.hour)}:${pad(t.minute)}</div>
      </div>
      <div class="text-right">
        <div class="text-xs opacity-70">Số dư</div>
        <div class="font-bold text-lg">${fmt(state.money)}</div>
      </div>
    </div>

    <!-- Speed controls -->
    <div class="flex gap-1.5 px-3 mb-3 flex-wrap">
      ${[0,1,2,4,8].map(s=>`<button data-speed="${s}" class="btn ${ui.speed===s?'btn-primary':''} px-3 py-1.5 text-sm">${s===0?'⏸':'x'+s}</button>`).join("")}
      <button id="btn-skip" class="btn btn-mint px-3 py-1.5 text-sm ml-auto">Qua ngày nhanh ⏭</button>
    </div>

    <!-- Office -->
    <div class="card-soft bg-white mx-3 p-3 mb-3 flex items-center justify-between">
      <div class="text-sm"><b>${OFFICE_TIERS[state.office].name}</b> · ${state.artists.length}/${OFFICE_TIERS[state.office].cap} người</div>
      <button id="btn-office" class="btn btn-blue text-xs px-3 py-1.5">Nâng cấp</button>
    </div>

    <!-- Groups -->
    ${state.groups.length?`
    <div class="px-3 mb-2 font-bold">🎶 Nhóm nhạc</div>
    <div class="px-3 grid grid-cols-2 gap-3 mb-4">
      ${state.groups.map(g=>`
        <button data-opengroup="${g.id}" class="card-soft bg-[var(--butter)] p-3 text-left">
          <div class="font-bold text-sm truncate">${g.name}</div>
          <div class="text-[11px] opacity-70">${g.gender} · ${g.memberIds.length} thành viên</div>
          <div class="text-[11px] opacity-70">Debut ${dateStr(g.debutDate)}</div>
        </button>`).join("")}
    </div>`:""}

    <!-- Artists -->
    <div class="px-3 mb-2 font-bold flex items-center justify-between">
      <span>👥 Nghệ sĩ & Thực tập sinh</span>
      <button id="btn-formgroup" class="btn btn-mint text-xs px-2 py-1">+ Lập nhóm nhạc</button>
    </div>
    <div class="px-3 grid grid-cols-2 gap-3 mb-4">
      ${state.artists.map(a=>`
        <button data-open="${a.id}" class="card-soft bg-white p-2 text-left">
          <div class="w-full h-24 flex items-center justify-center">${avatarSVG(a)}</div>
          <div class="text-sm font-bold truncate">${a.stageName||a.name}</div>
          <div class="text-[11px] opacity-70 truncate">${a.role}${a.debuted?' · Đã debut':a.public?' · TTS công khai':' · Chưa công khai'}</div>
          <div class="bar-track mt-1"><div class="bar-fill" style="width:${a.stats.stamina}%; background:${stamColor(a)}"></div></div>
          ${a.status==="hospital"?'<div class="badge bg-red-100 mt-1">🏥 Nhập viện</div>':''}
          ${a.status==="schedule"?'<div class="badge bg-yellow-100 mt-1">📅 Đang chạy lịch</div>':''}
        </button>`).join("")}
      <button id="btn-recruit" class="card-soft bg-[var(--mint)] p-2 flex flex-col items-center justify-center text-sm font-bold min-h-[140px]">
        + Tuyển thực tập sinh
      </button>
    </div>

    <!-- Job offers -->
    <div class="px-3 mb-2 font-bold">💼 Job đang mời (${state.jobOffers.length})</div>
    <div class="px-3 space-y-2 mb-6">
      ${state.jobOffers.length===0?'<div class="text-sm opacity-60 px-1">Chưa có job mới hôm nay.</div>':''}
      ${state.jobOffers.map(j=>`
        <div class="card-soft bg-white p-2.5 flex items-center justify-between">
          <div class="text-sm"><b>${j.name}</b><div class="text-xs opacity-60">Thưởng ước tính: ${fmt(j.pay)}</div></div>
          <button data-dojob="${j.id}" class="btn btn-butter text-xs px-3 py-1.5">Chọn nghệ sĩ</button>
        </div>`).join("")}
    </div>
  </div>

  <!-- Bottom floating buttons -->
  <button id="btn-news" class="fixed bottom-5 left-5 w-14 h-14 rounded-full bg-white border-2 border-[var(--ink)] text-2xl shadow-lg">📰</button>
  <button id="btn-phone" class="fixed bottom-5 right-5 w-14 h-14 rounded-full bg-[var(--ink)] text-white text-2xl shadow-lg">📱</button>
  `;
}

/* ----------------------------- MODALS ----------------------------- */
function modalHTML(){
  if(!ui.modal) return "";
  if(ui.modal==="npc") return npcModalHTML();
  if(ui.modal==="daySummary") return daySummaryHTML();
  if(ui.modal==="recruit") return recruitModalHTML();
  if(ui.modal==="office") return officeModalHTML();
  if(ui.modal==="phone") return phoneModalHTML();
  if(ui.modal==="jobPick") return jobPickModalHTML();
  if(ui.modal==="diet") return dietModalHTML();
  if(ui.modal==="debut") return debutModalHTML();
  if(ui.modal==="news") return wrapModal(newsListHTML(false), "max-w-[430px]");
  if(ui.modal==="groupCreate") return groupCreateModalHTML();
  if(ui.modal==="groupDetail") return groupDetailModalHTML();
  if(ui.modal==="unitCreate") return unitCreateModalHTML();
  if(ui.modal==="production") return productionModalHTML();
  if(ui.modal==="film") return filmModalHTML();
  if(ui.modal==="eventPick") return eventPickModalHTML();
  if(ui.modal==="groupContract") return groupContractModalHTML();
  return "";
}

function wrapModal(inner, size="max-w-[420px]"){
  return `<div id="modal-overlay" class="fixed inset-0 modal-bg flex items-center justify-center z-50 p-3">
    <div class="bg-[var(--cream)] card-soft w-full ${size} max-h-[88vh] overflow-y-auto scrollbar-thin fade-in">${inner}</div>
  </div>`;
}

function daySummaryHTML(){
  const h = state.history[state.history.length-1];
  return wrapModal(`
    <div class="p-5">
      <div class="text-center text-3xl mb-2">🌙</div>
      <h2 class="text-xl font-bold text-center mb-3">Tổng kết ngày ${h.day}</h2>
      <div class="card-soft bg-white p-3 space-y-1 text-sm mb-3">
        <div class="flex justify-between"><span>Tổng thu</span><b class="text-emerald-600">+${fmt(h.income)}</b></div>
        <div class="flex justify-between"><span>Tổng chi</span><b class="text-rose-600">-${fmt(h.expense)}</b></div>
        <div class="flex justify-between border-t pt-1"><span>Số dư hiện tại</span><b>${fmt(h.balance)}</b></div>
        ${h.note?`<div class="text-xs opacity-70 pt-1">${h.note}</div>`:""}
      </div>
      <div class="text-sm font-bold mb-1">Nghệ sĩ hiện có (${state.artists.length})</div>
      <div class="space-y-1 mb-4 max-h-40 overflow-y-auto scrollbar-thin">
        ${state.artists.map(a=>`<div class="flex justify-between text-sm card-soft bg-white px-2 py-1">
          <span>${a.stageName||a.name}</span><span class="opacity-60">${a.status==="hospital"?"🏥 Nằm viện":("Thể lực "+a.stats.stamina)}</span>
        </div>`).join("")}
      </div>
      <button id="btn-nextday" class="btn btn-primary w-full">Sang ngày mới ☀️</button>
    </div>`);
}

function recruitModalHTML(){
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-3">Tuyển thực tập sinh mới</h2>
      <div class="space-y-3">
        <div><label class="text-sm font-semibold">Tên</label><input id="rc-name" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white mt-1"></div>
        <div><label class="text-sm font-semibold">Tuổi (từ 13)</label><input id="rc-age" type="number" min="13" max="24" value="15" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white mt-1"></div>
        <div><label class="text-sm font-semibold">Giới tính</label>
          <select id="rc-gender" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white mt-1"><option>Nữ</option><option>Nam</option></select></div>
        <div><label class="text-sm font-semibold">Quốc tịch</label>
          <select id="rc-nation" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white mt-1">
            <option>Việt Nam</option><option>Hàn Quốc</option><option>Nhật Bản</option><option>Trung Quốc</option><option>Thái Lan</option></select></div>
      </div>
      <div class="flex gap-2 mt-4">
        <button id="btn-cancel-modal" class="btn flex-1">Huỷ</button>
        <button id="btn-confirm-recruit" class="btn btn-primary flex-1">Tuyển</button>
      </div>
    </div>`);
}

function officeModalHTML(){
  const order = ["small","medium","big"];
  const cur = order.indexOf(state.office);
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-3">Nâng cấp văn phòng</h2>
      <div class="space-y-2">
        ${order.map((k,i)=>`
          <div class="card-soft p-3 flex items-center justify-between ${k===state.office?'bg-[var(--mint)]':'bg-white'}">
            <div><b>${OFFICE_TIERS[k].name}</b><div class="text-xs opacity-70">${fmt(OFFICE_TIERS[k].rent)}/tháng · tối đa ${OFFICE_TIERS[k].cap===9999?'không giới hạn':OFFICE_TIERS[k].cap+' người'}</div></div>
            ${k===state.office?'<span class="badge">Đang dùng</span>': i<=cur?'<span class="badge opacity-40">Đã qua</span>':`<button data-office="${k}" class="btn btn-blue text-xs px-3 py-1.5">Chọn</button>`}
          </div>`).join("")}
      </div>
      <button id="btn-cancel-modal" class="btn w-full mt-4">Đóng</button>
    </div>`);
}

function phoneModalHTML(){
  if(!ui.phoneApp){
    return wrapModal(`
      <div class="p-5">
        <h2 class="text-lg font-bold mb-4 text-center">📱 Điện thoại</h2>
        <div class="grid grid-cols-3 gap-3">
          <button data-app="lich" class="card-soft bg-[var(--blue)] p-3 flex flex-col items-center gap-1 text-xs font-bold">📅<span>Lịch</span></button>
          <button data-app="bank" class="card-soft bg-[var(--butter)] p-3 flex flex-col items-center gap-1 text-xs font-bold">🏦<span>Bank</span></button>
          <button data-app="company" class="card-soft bg-[var(--pink)] p-3 flex flex-col items-center gap-1 text-xs font-bold">🗂️<span>${state.meta.companyName.slice(0,10)}</span></button>
          <button data-app="phobo" class="card-soft bg-[var(--mint)] p-3 flex flex-col items-center gap-1 text-xs font-bold">🍜<span>Phở Bò</span></button>
          <button data-app="news" class="card-soft bg-[var(--peach)] p-3 flex flex-col items-center gap-1 text-xs font-bold">📰<span>Báo chí</span></button>
        </div>
        <button id="btn-cancel-modal" class="btn w-full mt-4">Tắt màn hình</button>
      </div>`);
  }
  if(ui.phoneApp==="lich") return wrapModal(phoneLichHTML());
  if(ui.phoneApp==="bank") return wrapModal(phoneBankHTML());
  if(ui.phoneApp==="company") return wrapModal(phoneCompanyHTML());
  if(ui.phoneApp==="phobo") return wrapModal(phoboHTML(), "max-w-[430px]");
  if(ui.phoneApp==="news") return wrapModal(newsListHTML(true), "max-w-[430px]");
}
function phoboHTML(){
  return `<div class="p-5">
    <div class="flex items-center justify-between mb-3"><h2 class="text-lg font-bold">🍜 Phở Bò</h2><button id="btn-phone-back" class="text-sm underline">← Quay lại</button></div>
    <div class="card-soft bg-white p-3 mb-3 space-y-2">
      <select id="pb-artist" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white text-sm">
        <option value="">— Đăng bài chung của công ty —</option>
        ${state.artists.filter(a=>a.public||a.debuted).map(a=>`<option value="${a.id}">${a.stageName||a.name}</option>`).join("")}
      </select>
      <textarea id="pb-caption" rows="2" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white text-sm" placeholder="Nội dung đăng bài, teaser, thông báo..."></textarea>
      <div class="flex items-center gap-2">
        <input id="pb-apikey" class="flex-1 p-1.5 rounded-lg border-2 border-[var(--ink)] bg-white text-xs" placeholder="API key AI (tuỳ chọn)" value="${state.apiKey||""}">
        <button id="pb-post" class="btn btn-primary text-xs px-3 py-1.5">Đăng</button>
      </div>
    </div>
    <div class="space-y-3">
      ${state.posts.length===0?'<p class="text-sm opacity-60">Chưa có bài đăng nào.</p>':''}
      ${state.posts.map(p=>`
        <div class="card-soft bg-white p-3">
          <div class="text-xs opacity-50 mb-1">${p.date}${p.artistName?' · '+p.artistName:''}</div>
          <div class="text-sm mb-2">${p.caption}</div>
          <div class="text-xs opacity-60 mb-2">❤️ ${p.likes}  ·  🔁 ${p.shares}</div>
          <div class="space-y-1">
            ${p.comments.length===0?'<div class="text-xs opacity-40 italic">Đang tải bình luận...</div>':''}
            ${p.comments.map(c=>`<div class="text-xs bg-[var(--cream)] rounded-lg px-2 py-1">💬 ${c}</div>`).join("")}
          </div>
        </div>`).join("")}
    </div>
  </div>`;
}
function newsListHTML(fromPhone){
  const sorted = [...state.news].sort((a,b)=>b.hot-a.hot);
  return `<div class="p-5">
    <div class="flex items-center justify-between mb-3">
      <h2 class="text-lg font-bold">📰 Báo chí</h2>
      ${fromPhone?'<button id="btn-phone-back" class="text-sm underline">← Quay lại</button>':'<button id="btn-cancel-modal" class="text-sm underline">Đóng</button>'}
    </div>
    <div class="space-y-2">
      ${sorted.length===0?'<p class="text-sm opacity-60">Chưa có tin tức gì.</p>':''}
      ${sorted.map(n=>`
        <div class="card-soft bg-white p-3">
          <div class="flex items-center gap-2 mb-1">
            ${n.hot>=7?'<span class="badge bg-red-100">🔥 HOT</span>':''}
            <span class="text-xs opacity-50">${n.date}</span>
          </div>
          <div class="font-bold text-sm mb-1">${n.title}</div>
          <div class="text-xs opacity-75">${n.body}</div>
        </div>`).join("")}
    </div>
  </div>`;
}
function phoneLichHTML(){
  const items = state.artists.flatMap(a=>a.log.slice(-1).map(l=>({name:a.stageName||a.name, ...l})));
  return `<div class="p-5">
    <div class="flex items-center justify-between mb-3"><h2 class="text-lg font-bold">📅 Lịch</h2><button id="btn-phone-back" class="text-sm underline">← Quay lại</button></div>
    <div class="space-y-2">
      ${items.length===0?'<p class="text-sm opacity-60">Chưa có lịch trình nào.</p>':''}
      ${items.map(i=>`<div class="card-soft bg-white p-2 text-sm"><b>${i.name}</b> · ${i.date}<div class="opacity-70">${i.text}</div></div>`).join("")}
    </div>
  </div>`;
}
function phoneBankHTML(){
  return `<div class="p-5">
    <div class="flex items-center justify-between mb-3"><h2 class="text-lg font-bold">🏦 Bank</h2><button id="btn-phone-back" class="text-sm underline">← Quay lại</button></div>
    <div class="card-soft bg-white p-3 mb-3">
      <div class="text-xs opacity-60">Chủ tài khoản</div><div class="font-bold">${state.meta.presidentName}</div>
      <div class="text-xs opacity-60 mt-2">Số dư</div><div class="font-bold text-lg">${fmt(state.money)}</div>
      <div class="text-xs opacity-60 mt-2">Tiết kiệm (lãi 0.5%/tháng)</div><div class="font-bold">${fmt(state.savingsBalance)}</div>
      <div class="text-xs opacity-60 mt-2">Dư nợ (lãi 1.2%/tháng)</div><div class="font-bold text-rose-600">${fmt(state.debtBalance)}</div>
    </div>
    <div class="grid grid-cols-2 gap-2 text-sm">
      <button id="bk-vay" class="btn btn-butter">Vay 20tr</button>
      <button id="bk-tra" class="btn btn-mint">Trả nợ 10tr</button>
      <button id="bk-gui" class="btn btn-blue">Gửi tiết kiệm 10tr</button>
      <button id="bk-rut" class="btn btn-pink">Rút tiết kiệm 10tr</button>
    </div>
  </div>`;
}
function phoneCompanyHTML(){
  return `<div class="p-5">
    <div class="flex items-center justify-between mb-3"><h2 class="text-lg font-bold">🗂️ ${state.meta.companyName}</h2><button id="btn-phone-back" class="text-sm underline">← Quay lại</button></div>
    <div class="space-y-2">
      ${state.artists.map(a=>`<div class="card-soft bg-white p-2 text-sm flex justify-between items-center">
        <div><b>${a.stageName||a.name}</b><div class="text-xs opacity-60">${a.role}</div></div>
        <div class="text-[11px] text-right opacity-70">Hát ${a.stats.vocal} · Nhảy ${a.stats.dance}<br>Diễn ${a.stats.acting} · NG ${a.stats.visual}</div>
      </div>`).join("")}
    </div>
  </div>`;
}

function jobPickModalHTML(){
  const job = state.jobOffers.find(j=>j.id===ui.jobPickId);
  const eligible = state.artists.filter(a=> (a.public||a.debuted) && a.status!=="hospital");
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-1">${job.name}</h2>
      <p class="text-xs opacity-60 mb-3">Thưởng ước tính ${fmt(job.pay)} · Yêu cầu: ${STAT_LABELS[job.needs]}</p>
      <div class="space-y-2">
        ${eligible.length===0?'<p class="text-sm opacity-60">Chưa có nghệ sĩ đủ điều kiện (cần công khai/debut).</p>':''}
        ${eligible.map(a=>`<button data-pickjob="${a.id}" class="card-soft bg-white p-2 w-full text-left text-sm flex justify-between items-center">
          <span>${a.stageName||a.name}</span><span class="opacity-60">${STAT_LABELS[job.needs]}: ${a.stats[job.needs]}</span>
        </button>`).join("")}
      </div>
      <button id="btn-cancel-modal" class="btn w-full mt-4">Đóng</button>
    </div>`);
}

function dietModalHTML(){
  const a = state.artists.find(x=>x.id===ui.dietArtistId);
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-2">⚠️ ${a.stageName||a.name} đang có BMI hơi cao</h2>
      <p class="text-sm mb-4">BMI hiện tại: <b>${bmiOf(a).toFixed(1)}</b>. Cần chọn hướng xử lý trước khi tiếp tục hoạt động.</p>
      <div class="space-y-2">
        <button data-diet="nhe" class="card-soft bg-[var(--mint)] p-3 w-full text-left text-sm"><b>Ăn kiêng nhẹ</b><div class="opacity-70 text-xs">Giảm cân từ từ, thể lực giảm nhẹ.</div></button>
        <button data-diet="gat" class="card-soft bg-[var(--pink)] p-3 w-full text-left text-sm"><b>Ép cân gắt</b><div class="opacity-70 text-xs">Giảm cân nhanh nhưng thể lực giảm mạnh.</div></button>
      </div>
    </div>`);
}

function debutModalHTML(){
  const a = state.artists.find(x=>x.id===ui.debutArtist);
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-2">📜 Bản Hợp Đồng Debut</h2>
      <div class="card-soft bg-white p-3 text-xs leading-relaxed mb-3">
        Hợp đồng giữa <b>${state.meta.companyName}</b> và nghệ sĩ <b>${a.name}</b> (sinh ${dateStr(a.birth)}).<br>
        Vai trò: <b>${ui.debutType==="singer"?"Ca sĩ Solo":"Diễn viên"}</b>. Thời hạn tối thiểu: <b>1 năm</b> kể từ ${dateStr(state.time.date)}.<br>
        Nghệ sĩ cam kết hoạt động nghiêm túc, tuân thủ lịch trình công ty sắp xếp. Công ty cam kết đầu tư đào tạo, quảng bá hình ảnh.<br>
        <i>Chữ ký nghệ sĩ: đã có sẵn.</i>
      </div>
      <p class="text-sm font-semibold mb-1">Chữ ký của Chủ tịch (vẽ bằng tay/chuột):</p>
      <canvas id="sig-canvas" class="sig-canvas card-soft bg-white w-full" height="140"></canvas>
      <div class="flex gap-2 mt-2">
        <button id="btn-sig-clear" class="btn text-xs flex-1">Xoá chữ ký</button>
      </div>
      <div class="flex gap-2 mt-3">
        <button id="btn-cancel-modal" class="btn flex-1">Huỷ</button>
        <button id="btn-confirm-debut" class="btn btn-primary flex-1">Hoàn tất debut 🎉</button>
      </div>
    </div>`);
}

/* ----------------------------- V2 GROUP / PRODUCTION MODALS ----------------------------- */
function groupCreateModalHTML(){
  const eligible = state.artists.filter(eligibleForGroup);
  const sel = ui.groupSelMembers||[];
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-3">Thành lập nhóm nhạc</h2>
      <div class="space-y-2 mb-3">
        <input id="gc-name" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white" placeholder="Tên nhóm">
        <select id="gc-gender" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white"><option>Nữ</option><option>Nam</option></select>
      </div>
      <p class="text-xs opacity-60 mb-1">Chọn 2–24 thành viên (thực tập sinh đủ điều kiện debut hoặc ca sĩ solo):</p>
      <div class="space-y-1.5 max-h-56 overflow-y-auto scrollbar-thin mb-3">
        ${eligible.length===0?'<p class="text-sm opacity-60">Chưa có nghệ sĩ nào đủ điều kiện (cần Vẻ ngoài ≥35 và Hát hoặc Diễn ≥35).</p>':''}
        ${eligible.map(a=>`
          <label class="card-soft bg-white p-2 flex items-center gap-2 text-sm">
            <input type="checkbox" data-gcmember="${a.id}" ${sel.includes(a.id)?"checked":""}>
            <span>${a.name} (${a.age}t, ${a.gender})</span>
          </label>`).join("")}
      </div>
      <div class="flex gap-2">
        <button id="btn-cancel-modal" class="btn flex-1">Huỷ</button>
        <button id="btn-gc-next" class="btn btn-primary flex-1">Tiếp tục ký HĐ</button>
      </div>
    </div>`);
}
function groupContractModalHTML(){
  const d = ui.pendingGroup;
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-2">📜 Hợp Đồng Thành Lập Nhóm</h2>
      <div class="card-soft bg-white p-3 text-xs leading-relaxed mb-3">
        ${state.meta.companyName} chính thức thành lập nhóm nhạc <b>"${d.name}"</b> (${d.gender}) gồm <b>${d.memberIds.length}</b> thành viên, debut từ ngày ${dateStr(state.time.date)}.
        Toàn bộ thành viên cam kết hoạt động chung dưới tên nhóm, tuân thủ lịch trình công ty sắp xếp.
      </div>
      <p class="text-sm font-semibold mb-1">Chữ ký của Chủ tịch:</p>
      <canvas id="sig-canvas" class="sig-canvas card-soft bg-white w-full" height="140"></canvas>
      <div class="flex gap-2 mt-2"><button id="btn-sig-clear" class="btn text-xs flex-1">Xoá chữ ký</button></div>
      <div class="flex gap-2 mt-3">
        <button id="btn-cancel-modal" class="btn flex-1">Huỷ</button>
        <button id="btn-confirm-groupcontract" class="btn btn-primary flex-1">Hoàn tất debut 🎉</button>
      </div>
    </div>`);
}
function groupDetailModalHTML(){
  const g = state.groups.find(x=>x.id===ui.groupDetailId);
  const members = g.memberIds.map(id=>state.artists.find(a=>a.id===id));
  return wrapModal(`
    <div class="p-5">
      <div class="flex items-center justify-between mb-1">
        <h2 class="text-xl font-bold">${g.name}</h2>
        <button id="btn-cancel-modal" class="btn px-2 py-1 text-sm">✕</button>
      </div>
      <p class="text-xs opacity-60 mb-3">${g.gender} · Debut ${dateStr(g.debutDate)} · ${members.length} thành viên</p>
      <div class="font-bold text-sm mb-1">Thành viên</div>
      <div class="grid grid-cols-2 gap-2 mb-3">
        ${members.map(a=>`<button data-open="${a.id}" class="card-soft bg-white p-2 text-left text-xs">
          <div class="w-full h-16 flex items-center justify-center">${avatarSVG(a)}</div>
          <b>${a.stageName||a.name}</b><div class="opacity-60">${a.groupRole||""}${a.unitId?" · Unit":""}</div>
        </button>`).join("")}
      </div>
      <div class="font-bold text-sm mb-1">Unit</div>
      <div class="space-y-1.5 mb-3">
        ${g.units.length===0?'<p class="text-xs opacity-60">Chưa có unit nào.</p>':''}
        ${g.units.map(u=>`<div class="card-soft bg-[var(--mint)] p-2 text-xs"><b>${u.name}</b> · ${u.memberIds.length} thành viên</div>`).join("")}
      </div>
      <div class="grid grid-cols-1 gap-1.5">
        <button data-unitnew="${g.id}" class="btn btn-mint text-sm" ${!canCreateUnit(g)?"disabled":""}>+ Lập Unit${!canCreateUnit(g)?" (nhóm quá nhỏ, khoá)":""}</button>
        <button data-production="group:${g.id}" class="btn btn-primary text-sm">🎵 Sản xuất âm nhạc</button>
        <button data-eventpick="group:${g.id}" class="btn btn-butter text-sm">🎤 Concert / Fanmeeting / Fancon</button>
      </div>
    </div>`);
}
function unitCreateModalHTML(){
  const g = state.groups.find(x=>x.id===ui.unitGroupId);
  const members = g.memberIds.map(id=>state.artists.find(a=>a.id===id)).filter(a=>!a.unitId);
  const sel = ui.unitSelMembers||[];
  const maxAllowed = Math.floor(g.memberIds.length/2);
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-1">Lập Unit cho ${g.name}</h2>
      <p class="text-xs opacity-60 mb-3">Tối đa ${maxAllowed} thành viên (một nửa nhóm gốc).</p>
      <input id="un-name" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white mb-2" placeholder="Tên Unit">
      <div class="space-y-1.5 max-h-56 overflow-y-auto scrollbar-thin mb-3">
        ${members.map(a=>`<label class="card-soft bg-white p-2 flex items-center gap-2 text-sm">
          <input type="checkbox" data-unmember="${a.id}" ${sel.includes(a.id)?"checked":""}><span>${a.stageName||a.name}</span>
        </label>`).join("")}
      </div>
      <div class="flex gap-2">
        <button id="btn-cancel-modal" class="btn flex-1">Huỷ</button>
        <button id="btn-confirm-unit" class="btn btn-primary flex-1">Tạo Unit</button>
      </div>
    </div>`);
}
function productionModalHTML(){
  const [ownerType, ownerId] = ui.productionOwner.split(":");
  const members = ownerArtists(ownerType, ownerId);
  const isGroup = ownerType==="group";
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-3">🎵 Sản xuất âm nhạc</h2>
      <select id="mp-type" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white mb-2">
        ${Object.entries(MUSIC_TYPES).map(([k,v])=>`<option value="${k}">${v.name} (${v.minDays}-${v.maxDays} ngày)</option>`).join("")}
      </select>
      <div class="flex gap-2 mb-2">
        <div class="flex-1"><label class="text-xs">Số bài hát</label><input id="mp-songs" type="number" min="1" max="12" value="4" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white"></div>
        <div class="flex-1"><label class="text-xs">Số MV</label><input id="mp-mv" type="number" min="0" max="6" value="1" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white"></div>
      </div>
      ${isGroup?`<p class="text-xs opacity-60 mb-1">Chọn thành viên tham gia (bỏ trống = cả nhóm):</p>
      <div class="space-y-1 max-h-32 overflow-y-auto scrollbar-thin mb-2">
        ${members.map(a=>`<label class="text-xs flex items-center gap-1.5"><input type="checkbox" data-mpmember="${a.id}" checked>${a.stageName||a.name}</label>`).join("")}
      </div>`:""}
      <p class="text-xs opacity-60 mb-3">Chi phí ước tính = số bài × 15tr + số MV × 40tr</p>
      <div class="flex gap-2">
        <button id="btn-cancel-modal" class="btn flex-1">Huỷ</button>
        <button id="btn-confirm-production" class="btn btn-primary flex-1">Bắt đầu sản xuất</button>
      </div>
    </div>`);
}
function filmModalHTML(){
  const a = state.artists.find(x=>x.id===ui.filmArtistId);
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-3">🎬 Nhận kịch bản cho ${a.stageName||a.name}</h2>
      <select id="fm-type" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white mb-2">
        <option value="tv">Phim truyền hình</option>
        <option value="movie">Phim điện ảnh</option>
      </select>
      <div id="fm-tv-opts"><label class="text-xs">Số tập (mỗi 12 tập ~ 1 tháng)</label><input id="fm-episodes" type="number" min="4" max="60" value="16" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white"></div>
      <div id="fm-movie-opts" class="hidden"><label class="text-xs">Số tháng quay (3-36 tháng)</label><input id="fm-months" type="number" min="3" max="36" value="4" class="w-full p-2 rounded-xl border-2 border-[var(--ink)] bg-white"></div>
      <p class="text-xs opacity-60 my-3">Phim điện ảnh có thêm lịch Cine Tour sau khi đóng máy.</p>
      <div class="flex gap-2">
        <button id="btn-cancel-modal" class="btn flex-1">Huỷ</button>
        <button id="btn-confirm-film" class="btn btn-primary flex-1">Nhận vai</button>
      </div>
    </div>`);
}
function eventPickModalHTML(){
  const [ownerType, ownerId] = ui.eventOwner.split(":");
  return wrapModal(`
    <div class="p-5">
      <h2 class="text-lg font-bold mb-3">Chọn loại sự kiện</h2>
      <div class="space-y-2">
        ${Object.entries(VENUES).map(([k,v])=>`
          <button data-doevent="${k}" class="card-soft bg-white p-3 w-full text-left text-sm flex justify-between">
            <span>${v.name}</span><span class="opacity-60">Thuê ${fmt(v.cost)}</span>
          </button>`).join("")}
      </div>
      <button id="btn-cancel-modal" class="btn w-full mt-3">Đóng</button>
    </div>`);
}

/* ----------------------------- NPC MODAL ----------------------------- */
function npcModalHTML(){
  const a = state.artists.find(x=>x.id===ui.npcModalId);
  if(!a) return "";
  const bmi = bmiOf(a);
  return wrapModal(`
    <div class="relative">
      <button id="btn-close-npc" class="absolute top-3 right-3 btn px-2 py-1 bg-white z-10">✕</button>
      <div class="bg-gradient-to-b from-[var(--peach)] to-transparent pt-6 pb-3 px-5">
        <div class="w-36 h-40 mx-auto">${avatarSVG(a)}</div>
        <div class="speech-bubble mt-3 text-sm mx-2">${bubbleFor(a)}</div>
      </div>
      <div class="px-5 -mt-1">
        <div class="flex items-center justify-between">
          <div>
            <div class="text-xl font-bold">${a.stageName || a.name}</div>
            <div class="text-xs opacity-70">${a.name}${a.stageName?' · '+a.role:''}</div>
          </div>
          <span class="badge ${a.status==="hospital"?"bg-red-100":a.status==="training"?"bg-yellow-100":"bg-green-100"}">
            ${a.status==="hospital"?"Nhập viện":a.status==="training"?"Đang tập":"Đang rảnh"}
          </span>
        </div>
        <div class="flex items-center gap-1 mt-1">
          ${[1,2,3,4,5,6].map(i=>`<span class="heart">${i<=a.heartsWithPresident?'❤️':'🤍'}</span>`).join("")}
          <span class="text-xs opacity-60 ml-1">(${heartTier(a.heartsWithPresident)} với Chủ tịch)</span>
        </div>
      </div>

      <div class="flex gap-1 px-5 mt-3">
        ${["info","log","relations"].map(t=>`<button data-npctab="${t}" class="tab-btn ${ui.npcTab===t?'active':''} btn flex-1 text-xs py-1.5">${t==="info"?"Thông tin":t==="log"?"Nhật ký":"Quan hệ"}</button>`).join("")}
      </div>

      <div class="p-5 pt-3">
        ${ui.npcTab==="info" ? npcInfoTab(a,bmi) : ui.npcTab==="log" ? npcLogTab(a) : npcRelationsTab(a)}
      </div>
    </div>`, "max-w-[430px]");
}
function statBar(label,val,special){
  const badge = special && val>=100 ? `<span class="badge bg-yellow-200 ml-1">${special}</span>` : "";
  return `<div class="mb-1.5">
    <div class="flex justify-between text-xs mb-0.5"><span>${label}${badge}</span><span>${val}</span></div>
    <div class="bar-track"><div class="bar-fill" style="width:${val}%; background:#e8a2ab"></div></div>
  </div>`;
}
function npcInfoTab(a,bmi){
  const g = groupOf(a); const u = unitOf(a);
  return `
  <div class="text-sm space-y-1 mb-3">
    <div class="flex justify-between"><span class="opacity-60">${a.debuted?"Ngày debut":"Trạng thái"}</span><span>${a.debuted?dateStr(state.time.date):(a.public?"Thực tập sinh công khai":"Chưa công khai")}</span></div>
    ${g?`<div class="flex justify-between"><span class="opacity-60">Thuộc nhóm</span><span>${g.name}${u?" · Unit "+u.name:""}</span></div>`:""}
    ${a.groupRole?`<div class="flex justify-between"><span class="opacity-60">Vai trò trong nhóm</span><span>${a.groupRole}</span></div>`:""}
    <div class="flex justify-between"><span class="opacity-60">Độ nổi tiếng</span><span>${Math.round(a.fame)}</span></div>
    <div class="flex justify-between"><span class="opacity-60">Tuổi</span><span>${a.age} tuổi</span></div>
    <div class="flex justify-between"><span class="opacity-60">Giới tính</span><span>${a.gender}</span></div>
    <div class="flex justify-between"><span class="opacity-60">Ngày sinh</span><span>${dateStr(a.birth)}</span></div>
    <div class="flex justify-between"><span class="opacity-60">Quốc tịch · Quê quán</span><span>${a.nationality} · ${a.hometown}</span></div>
    <div class="flex justify-between"><span class="opacity-60">Chiều cao / Cân nặng</span><span>${a.height}cm / ${a.weight}kg (BMI ${bmi.toFixed(1)})</span></div>
    <div class="flex justify-between"><span class="opacity-60">MBTI</span><span>${a.mbti}</span></div>
    <div class="flex justify-between"><span class="opacity-60">Tính cách</span><span class="text-right w-2/3">${a.personality}</span></div>
    <div class="flex justify-between"><span class="opacity-60">Sở thích / Sở ghét</span><span class="text-right w-2/3">${a.likes} / ${a.dislikes}</span></div>
    <div class="flex justify-between"><span class="opacity-60">Ngoại ngữ</span><span>${a.languages.join(", ")}</span></div>
    <div class="flex justify-between"><span class="opacity-60">Hợp đồng</span><span>${a.contractMonths} tháng</span></div>
  </div>
  <div class="mb-3">
    ${statBar("Thể lực", a.stats.stamina)}
    ${statBar("Giọng hát", a.stats.vocal, "Giọng hát thiên thần")}
    ${statBar("Vũ đạo", a.stats.dance, "Vũ vương")}
    ${statBar("Ứng biến", a.stats.improv)}
    ${statBar("Diễn xuất", a.stats.acting)}
    ${statBar("Vẻ ngoài", a.stats.visual)}
  </div>

  <div class="font-bold text-sm mb-1.5">🎯 Đào tạo (3 tiếng/buổi)</div>
  <div class="grid grid-cols-2 gap-1.5 mb-2">
    ${SKILL_STATS.map(s=>`<button data-train="${s}" class="btn btn-mint text-xs py-1.5" ${a.status==="hospital"?"disabled":""}>Tập ${STAT_LABELS[s]}</button>`).join("")}
  </div>
  <div class="flex items-center gap-2 mb-3">
    <span class="text-xs opacity-60">Trainer:</span>
    <select data-trainer="1" class="text-xs p-1.5 rounded-lg border-2 border-[var(--ink)] bg-white flex-1">
      ${Object.entries(TRAINER_RANKS).map(([k,v])=>`<option value="${k}" ${a.trainerRank===k?"selected":""}>${v.name} (${fmt(v.cost)}/th)</option>`).join("")}
    </select>
  </div>

  <div class="font-bold text-sm mb-1.5">💅 Chăm sóc vẻ ngoài</div>
  <div class="grid grid-cols-1 gap-1.5 mb-3">
    ${CARE_OPTIONS.map(o=>`<button data-care="${o.id}" class="btn btn-pink text-xs py-1.5 flex justify-between px-3" ${(o.minAge&&a.age<o.minAge)||a.status==="hospital"?"disabled":""}>
      <span>${o.name}${o.minAge?' (≥18t)':''}</span><span>${fmt(o.cost)}</span>
    </button>`).join("")}
  </div>

  <div class="grid grid-cols-1 gap-1.5">
    ${!a.public && !a.debuted ? `<button id="btn-makepublic" class="btn btn-blue text-sm">📢 Công khai thực tập sinh</button>`:""}
    ${!a.debuted && canDebut(a) ? `
      <button data-debut="singer" class="btn btn-primary text-sm">🎤 Debut làm Ca sĩ Solo</button>
      <button data-debut="actor" class="btn btn-primary text-sm">🎬 Debut làm Diễn viên</button>`:""}
    ${a.debuted && (a.role==="Ca sĩ Solo") ? `
      <button data-production="artist:${a.id}" class="btn btn-primary text-sm">🎵 Sản xuất âm nhạc</button>
      <button data-eventpick="artist:${a.id}" class="btn btn-butter text-sm">🎤 Concert / Fanmeeting / Fancon</button>`:""}
    ${a.debuted && a.role==="Diễn viên" ? `
      <button data-film="${a.id}" class="btn btn-primary text-sm">🎬 Nhận kịch bản phim</button>
      <button data-eventpick="artist:${a.id}" class="btn btn-butter text-sm">🤝 Tổ chức Fanmeeting</button>`:""}
    <button id="btn-talk" class="btn btn-butter text-sm">💬 Trò chuyện, thăm hỏi</button>
  </div>`;
}
function npcLogTab(a){
  const logs = [...a.log].reverse();
  return `<div class="space-y-2">
    ${logs.length===0?'<p class="text-sm opacity-60">Chưa có nhật ký nào.</p>':''}
    ${logs.map(l=>`<div class="card-soft bg-white p-2 text-sm"><span class="text-xs opacity-50">${l.date}</span><div>${l.text}</div></div>`).join("")}
  </div>`;
}
function npcRelationsTab(a){
  return `<div class="space-y-2">
    <div class="card-soft bg-white p-2 text-sm flex justify-between items-center">
      <span>${state.meta.presidentName} (Chủ tịch)</span>
      <span>${"❤️".repeat(a.heartsWithPresident)}${"🤍".repeat(6-a.heartsWithPresident)}</span>
    </div>
    ${state.artists.filter(x=>x.id!==a.id).map(x=>`
      <div class="card-soft bg-white p-2 text-sm flex justify-between items-center">
        <span>${x.stageName||x.name} <span class="opacity-50 text-xs">(${state.meta.companyName})</span></span>
        <span class="opacity-50 text-xs">Chưa quen biết</span>
      </div>`).join("")}
    <p class="text-xs opacity-50 pt-1">Hệ thống làm quen / yêu ghét giữa nghệ sĩ sẽ mở rộng ở các phiên bản sau.</p>
  </div>`;
}

/* ----------------------------- SIGNATURE CANVAS ----------------------------- */
function setupSignatureCanvas(){
  const cv = document.getElementById("sig-canvas");
  if(!cv) return;
  cv.width = cv.offsetWidth; cv.height = 140;
  const ctx = cv.getContext("2d");
  ctx.lineWidth=2.5; ctx.lineCap="round"; ctx.strokeStyle="#5C4B51";
  let drawing=false;
  const pos = e=>{ const r=cv.getBoundingClientRect(); const p = e.touches?e.touches[0]:e; return {x:p.clientX-r.left, y:p.clientY-r.top}; };
  const start = e=>{ drawing=true; const p=pos(e); ctx.beginPath(); ctx.moveTo(p.x,p.y); e.preventDefault(); };
  const move = e=>{ if(!drawing) return; const p=pos(e); ctx.lineTo(p.x,p.y); ctx.stroke(); e.preventDefault(); };
  const end = ()=>{ drawing=false; };
  cv.addEventListener("mousedown",start); cv.addEventListener("mousemove",move); window.addEventListener("mouseup",end);
  cv.addEventListener("touchstart",start,{passive:false}); cv.addEventListener("touchmove",move,{passive:false}); cv.addEventListener("touchend",end);
  window._sigCanvas = cv;
}

/* ----------------------------- BINDINGS ----------------------------- */
function bindMain(){
  document.querySelectorAll("[data-speed]").forEach(b=> b.onclick = ()=>{ ui.speed = Number(b.dataset.speed); render(); });
  $("#btn-skip").onclick = skipToEnd;
  $("#btn-office").onclick = ()=>{ ui.modal="office"; render(); };
  $("#btn-recruit").onclick = ()=>{ ui.modal="recruit"; render(); };
  $("#btn-phone").onclick = ()=>{ ui.modal="phone"; ui.phoneApp=null; render(); };
  const newsBtn = $("#btn-news"); if(newsBtn) newsBtn.onclick = ()=>{ ui.modal="news"; render(); };
  const formGroupBtn = $("#btn-formgroup"); if(formGroupBtn) formGroupBtn.onclick = openGroupCreate;
  document.querySelectorAll("[data-open]").forEach(b=> b.onclick=()=>{ ui.modal="npc"; ui.npcModalId=b.dataset.open; ui.npcTab="info"; render(); });
  document.querySelectorAll("[data-opengroup]").forEach(b=> b.onclick=()=> openGroupDetail(b.dataset.opengroup));
  document.querySelectorAll("[data-dojob]").forEach(b=> b.onclick=()=>{ ui.modal="jobPick"; ui.jobPickId=b.dataset.dojob; render(); });
}
function bindModal(){
  const cancel = $("#btn-cancel-modal"); if(cancel) cancel.onclick=()=>{ ui.modal=null; render(); };
  const close = $("#btn-close-npc"); if(close) close.onclick=()=>{ ui.modal=null; render(); };
  const nextDayBtn = $("#btn-nextday"); if(nextDayBtn) nextDayBtn.onclick = nextDay;

  // recruit
  const confirmRecruit = $("#btn-confirm-recruit");
  if(confirmRecruit) confirmRecruit.onclick = ()=>{
    const age = Math.max(13, Number($("#rc-age").value)||13);
    recruitTrainee({ age, gender: $("#rc-gender").value, nationality: $("#rc-nation").value, name: $("#rc-name").value.trim() });
    ui.modal=null; render();
  };
  // office
  document.querySelectorAll("[data-office]").forEach(b=> b.onclick=()=>{
    const key=b.dataset.office; const nextRent=OFFICE_TIERS[key].rent;
    if(state.money < nextRent){ alert("Không đủ tiền để chuyển văn phòng ngay bây giờ."); return; }
    state.office=key; ui.modal=null; save(); render();
  });
  // phone
  document.querySelectorAll("[data-app]").forEach(b=> b.onclick=()=>{ ui.phoneApp=b.dataset.app; render(); });
  const phoneBack = $("#btn-phone-back"); if(phoneBack) phoneBack.onclick=()=>{ ui.phoneApp=null; render(); };
  const bkVay=$("#bk-vay"); if(bkVay) bkVay.onclick=()=>{ state.money+=20000000; state.debtBalance+=20000000; save(); render(); };
  const bkTra=$("#bk-tra"); if(bkTra) bkTra.onclick=()=>{ const amt=Math.min(10000000,state.debtBalance,state.money); state.money-=amt; state.debtBalance-=amt; save(); render(); };
  const bkGui=$("#bk-gui"); if(bkGui) bkGui.onclick=()=>{ if(state.money<10000000){alert("Không đủ tiền!");return;} state.money-=10000000; state.savingsBalance+=10000000; save(); render(); };
  const bkRut=$("#bk-rut"); if(bkRut) bkRut.onclick=()=>{ const amt=Math.min(10000000,state.savingsBalance); state.savingsBalance-=amt; state.money+=amt; save(); render(); };

  // job pick
  document.querySelectorAll("[data-pickjob]").forEach(b=> b.onclick=()=>{
    const job = state.jobOffers.find(j=>j.id===ui.jobPickId);
    const artist = state.artists.find(a=>a.id===b.dataset.pickjob);
    doJob(artist, job); ui.modal=null; render();
  });

  // diet
  document.querySelectorAll("[data-diet]").forEach(b=> b.onclick=()=>{
    const a = state.artists.find(x=>x.id===ui.dietArtistId);
    resolveDiet(a, b.dataset.diet==="nhe"?"nhe":"gat"); ui.modal=null;
  });

  // debut
  if(ui.modal==="debut"){
    setupSignatureCanvas();
    const clearBtn=$("#btn-sig-clear"); if(clearBtn) clearBtn.onclick=()=>{ const cv=window._sigCanvas; cv.getContext("2d").clearRect(0,0,cv.width,cv.height); };
    const confirmDebut = $("#btn-confirm-debut");
    if(confirmDebut) confirmDebut.onclick=()=>{
      const a = state.artists.find(x=>x.id===ui.debutArtist);
      const dataUrl = window._sigCanvas ? window._sigCanvas.toDataURL() : "";
      finalizeDebut(a, ui.debutType, dataUrl);
    };
  }

  // npc modal interactions
  if(ui.modal==="npc"){
    const a = state.artists.find(x=>x.id===ui.npcModalId);
    document.querySelectorAll("[data-npctab]").forEach(b=> b.onclick=()=>{ ui.npcTab=b.dataset.npctab; render(); });
    document.querySelectorAll("[data-train]").forEach(b=> b.onclick=()=>{
      if(a.dietEvent){ ui.modal="diet"; ui.dietArtistId=a.id; render(); return; }
      train(a,b.dataset.train);
    });
    const trainerSel = document.querySelector("[data-trainer]");
    if(trainerSel) trainerSel.onchange = ()=>{ a.trainerRank = trainerSel.value; save(); };
    document.querySelectorAll("[data-care]").forEach(b=> b.onclick=()=>{ const opt=CARE_OPTIONS.find(o=>o.id===b.dataset.care); doCare(a,opt); });
    const makePublic = $("#btn-makepublic"); if(makePublic) makePublic.onclick=()=> togglePublic(a);
    document.querySelectorAll("[data-debut]").forEach(b=> b.onclick=()=> openDebutContract(a,b.dataset.debut));
    const talkBtn = $("#btn-talk"); if(talkBtn) talkBtn.onclick=()=> talkToPresident(a);
    document.querySelectorAll("[data-production]").forEach(b=> b.onclick=()=>{ ui.productionOwner=b.dataset.production; ui.modal="production"; render(); });
    document.querySelectorAll("[data-eventpick]").forEach(b=> b.onclick=()=>{ ui.eventOwner=b.dataset.eventpick; ui.modal="eventPick"; render(); });
    document.querySelectorAll("[data-film]").forEach(b=> b.onclick=()=>{ ui.filmArtistId=b.dataset.film; ui.modal="film"; render(); });
    if(a.dietEvent && ui.modal==="npc"){ /* nhắc nhở hiển thị trong info tab qua train blocked */ }
  }

  // --- V2: group create ---
  if(ui.modal==="groupCreate"){
    document.querySelectorAll("[data-gcmember]").forEach(cb=> cb.onchange=()=>{
      ui.groupSelMembers = ui.groupSelMembers||[];
      const id = cb.dataset.gcmember;
      if(cb.checked){ if(!ui.groupSelMembers.includes(id)) ui.groupSelMembers.push(id); }
      else { ui.groupSelMembers = ui.groupSelMembers.filter(x=>x!==id); }
    });
    const nextBtn = $("#btn-gc-next");
    if(nextBtn) nextBtn.onclick = ()=>{
      const name = $("#gc-name").value.trim();
      const gender = $("#gc-gender").value;
      const members = ui.groupSelMembers||[];
      if(!name){ alert("Nhập tên nhóm trước đã!"); return; }
      if(members.length<2 || members.length>24){ alert("Chọn từ 2 đến 24 thành viên."); return; }
      ui.pendingGroup = {name, gender, memberIds: members};
      ui.modal = "groupContract"; render();
    };
  }
  if(ui.modal==="groupContract"){
    setupSignatureCanvas();
    const clearBtn=$("#btn-sig-clear"); if(clearBtn) clearBtn.onclick=()=>{ const cv=window._sigCanvas; cv.getContext("2d").clearRect(0,0,cv.width,cv.height); };
    const confirmBtn = $("#btn-confirm-groupcontract");
    if(confirmBtn) confirmBtn.onclick = ()=>{
      const d = ui.pendingGroup;
      const dataUrl = window._sigCanvas ? window._sigCanvas.toDataURL() : "";
      confirmGroupCreate(d.name, d.gender, d.memberIds, dataUrl);
    };
  }
  // --- V2: group detail / unit ---
  if(ui.modal==="groupDetail"){
    const g = state.groups.find(x=>x.id===ui.groupDetailId);
    document.querySelectorAll("[data-unitnew]").forEach(b=> b.onclick=()=>{ ui.unitGroupId=g.id; ui.unitSelMembers=[]; ui.modal="unitCreate"; render(); });
    document.querySelectorAll("[data-production]").forEach(b=> b.onclick=()=>{ ui.productionOwner=b.dataset.production; ui.modal="production"; render(); });
    document.querySelectorAll("[data-eventpick]").forEach(b=> b.onclick=()=>{ ui.eventOwner=b.dataset.eventpick; ui.modal="eventPick"; render(); });
    document.querySelectorAll("[data-open]").forEach(b=> b.onclick=()=>{ ui.modal="npc"; ui.npcModalId=b.dataset.open; ui.npcTab="info"; render(); });
  }
  if(ui.modal==="unitCreate"){
    const g = state.groups.find(x=>x.id===ui.unitGroupId);
    document.querySelectorAll("[data-unmember]").forEach(cb=> cb.onchange=()=>{
      ui.unitSelMembers = ui.unitSelMembers||[];
      const id = cb.dataset.unmember;
      if(cb.checked){ if(!ui.unitSelMembers.includes(id)) ui.unitSelMembers.push(id); }
      else { ui.unitSelMembers = ui.unitSelMembers.filter(x=>x!==id); }
    });
    const confirmUnit = $("#btn-confirm-unit");
    if(confirmUnit) confirmUnit.onclick = ()=>{
      const name = $("#un-name").value.trim() || "Unit";
      confirmUnitCreate(g, name, ui.unitSelMembers||[]);
    };
  }
  // --- V2: production ---
  if(ui.modal==="production"){
    const confirmProd = $("#btn-confirm-production");
    if(confirmProd) confirmProd.onclick = ()=>{
      const [ownerType, ownerId] = ui.productionOwner.split(":");
      const type = $("#mp-type").value;
      const songCount = Math.max(1, Number($("#mp-songs").value)||1);
      const mvCount = Math.max(0, Number($("#mp-mv").value)||0);
      const memberCbs = document.querySelectorAll("[data-mpmember]");
      let participantIds = null;
      if(memberCbs.length){ participantIds = Array.from(memberCbs).filter(cb=>cb.checked).map(cb=>cb.dataset.mpmember); }
      startMusicProject({ownerType, ownerId, type, songCount, mvCount, participantIds});
    };
  }
  // --- V2: film ---
  if(ui.modal==="film"){
    const typeSel = $("#fm-type");
    const syncFilmOpts = ()=>{
      $("#fm-tv-opts").classList.toggle("hidden", typeSel.value!=="tv");
      $("#fm-movie-opts").classList.toggle("hidden", typeSel.value!=="movie");
    };
    if(typeSel) typeSel.onchange = syncFilmOpts;
    const confirmFilm = $("#btn-confirm-film");
    if(confirmFilm) confirmFilm.onclick = ()=>{
      const filmType = typeSel.value;
      const episodes = Math.max(4, Number($("#fm-episodes").value)||12);
      const months = Math.max(3, Math.min(36, Number($("#fm-months").value)||3));
      startFilmProject({artistId: ui.filmArtistId, filmType, episodes, months});
    };
  }
  // --- V2: event pick ---
  if(ui.modal==="eventPick"){
    document.querySelectorAll("[data-doevent]").forEach(b=> b.onclick=()=>{
      const [ownerType, ownerId] = ui.eventOwner.split(":");
      holdEvent(ownerType, ownerId, b.dataset.doevent);
    });
  }
  // --- V2: Phở Bò ---
  const pbPost = $("#pb-post");
  if(pbPost) pbPost.onclick = ()=>{
    const caption = $("#pb-caption").value.trim();
    if(!caption){ alert("Nhập nội dung bài đăng!"); return; }
    state.apiKey = $("#pb-apikey").value.trim();
    const artistId = $("#pb-artist").value || null;
    createPost(caption, artistId);
  };
}

/* ----------------------------- BOOT ----------------------------- */
function migrateState(s){
  if(!s.groups) s.groups=[];
  if(!s.projects) s.projects=[];
  if(!s.posts) s.posts=[];
  if(!s.news) s.news=[];
  if(!s.dayEvents) s.dayEvents=[];
  if(s.apiKey===undefined) s.apiKey="";
  s.artists.forEach(a=>{
    if(a.fame===undefined) a.fame=0;
    if(a.groupId===undefined) a.groupId=null;
    if(a.unitId===undefined) a.unitId=null;
    if(a.groupRole===undefined) a.groupRole=null;
    if(a.activeProjectId===undefined) a.activeProjectId=null;
  });
  return s;
}
function boot(){
  const loaded = load();
  if(loaded){
    state = migrateState(loaded);
    ui.screen="main";
    startClock();
    render();
  } else {
    ui.screen="setup";
    render();
  }
}
boot();

// Khi có nghệ sĩ bị dietEvent="pending" và người chơi vào NPC modal, tự mở popup bắt buộc
const _origRender = render;
render = function(){
  _origRender();
  if(ui.modal==="npc"){
    const a = state.artists.find(x=>x.id===ui.npcModalId);
    if(a && a.dietEvent==="pending"){
      ui.modal="diet"; ui.dietArtistId=a.id;
      _origRender();
    }
  }
};
