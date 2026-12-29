/* Mac OS X Lion iCal recreation with OS-specific window controls. */
let icalRuntime = null;
let icalIconDateState = null;
let icalIconDateTimer = 0;
let icalIconDateObserverReady = false;
const ICAL_STORAGE_KEY = 'bliss98_ical_v1';
const ICAL_OFFICIAL_CALENDAR_ID = 'bliss-official';
const ICAL_OFFICIAL_EVENTS = [];
const ICAL_OFFICIAL_CALENDAR = {id:ICAL_OFFICIAL_CALENDAR_ID,name:'BLISS',color:'#83b7da',visible:true,official:true};
const ICAL_COLORS = ['#83b7da','#94c47c','#d38b83','#d8b46c','#ad8bc0','#6bb7ae','#d28cae','#8e9aa9'];
const ICAL_ICON_MONTHS = {
  en:['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],
  pt:['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ']
};
const ICAL_WORDS = {
  en:{calendars:'Calendars',add:'Add',day:'Day',week:'Week',month:'Month',year:'Year',today:'Today',previous:'Previous',next:'Next',search:'Search',allDay:'all-day events',reminders:'Reminders',newEvent:'New Event',title:'Title',date:'Date',start:'Start',end:'End',calendar:'Calendar',location:'Location',notes:'Notes',url:'URL',alert:'Alert',none:'None',atTime:'At time of event',fiveMin:'5 minutes before',fifteenMin:'15 minutes before',oneHour:'1 hour before',allDayEvent:'All-day',repeat:'Repeat',never:'Never',daily:'Daily',weekly:'Weekly',monthly:'Monthly',yearly:'Yearly',every:'Every',until:'Until',save:'Save',cancel:'Cancel',delete:'Delete',edit:'Edit',duplicate:'Duplicate',home:'Home',work:'Work',noEvents:'No events scheduled',newCalendar:'New Calendar',defaultCalendar:'Default calendar',manageCalendars:'Manage calendars',newReminder:'New Reminder',emptySearch:'No matching events',scope:'Apply to',occurrence:'This occurrence',future:'This and future',series:'Entire series',deleteCalendar:'Delete this calendar?',moveEvents:'Its events will be moved to another calendar.',weekdays:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],months:['January','February','March','April','May','June','July','August','September','October','November','December'],confirmDelete:'Delete this event?',eventError:'Choose an end time after the start time.',calendarName:'Calendar name',reminderTitle:'Reminder',officialEvents:'BLISS events',readOnly:'Official',close:'Close'},
  pt:{calendars:'Calendários',add:'Adicionar',day:'Dia',week:'Semana',month:'Mês',year:'Ano',today:'Hoje',previous:'Anterior',next:'Próximo',search:'Buscar',allDay:'eventos de dia inteiro',reminders:'Lembretes',newEvent:'Novo evento',title:'Título',date:'Data',start:'Início',end:'Fim',calendar:'Calendário',location:'Local',notes:'Notas',url:'URL',alert:'Alerta',none:'Nenhum',atTime:'No horário do evento',fiveMin:'5 minutos antes',fifteenMin:'15 minutos antes',oneHour:'1 hora antes',allDayEvent:'Dia inteiro',repeat:'Repetir',never:'Nunca',daily:'Diariamente',weekly:'Semanalmente',monthly:'Mensalmente',yearly:'Anualmente',every:'A cada',until:'Até',save:'Salvar',cancel:'Cancelar',delete:'Excluir',edit:'Editar',duplicate:'Duplicar',home:'Casa',work:'Trabalho',noEvents:'Nenhum evento agendado',newCalendar:'Novo calendário',defaultCalendar:'Calendário padrão',manageCalendars:'Gerenciar calendários',newReminder:'Novo lembrete',emptySearch:'Nenhum evento encontrado',scope:'Aplicar a',occurrence:'Esta ocorrência',future:'Esta e as próximas',series:'Série inteira',deleteCalendar:'Excluir este calendário?',moveEvents:'Os eventos serão movidos para outro calendário.',weekdays:['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'],months:['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'],confirmDelete:'Excluir este evento?',eventError:'Escolha um horário final posterior ao início.',calendarName:'Nome do calendário',reminderTitle:'Lembrete',officialEvents:'Eventos BLISS',readOnly:'Oficial',close:'Fechar'}
};
function icalT(key){const l=String(state.lang||'en').toLowerCase().startsWith('pt')?'pt':'en';return ICAL_WORDS[l][key]||ICAL_WORDS.en[key]||key;}
function icalLocale(){return String(state.lang||'en').toLowerCase().startsWith('pt')?'pt-BR':'en-US';}
function icalEsc(v){return escapeHTML(String(v==null?'':v));}
function readICalIconDate(){
  const now=new Date(),language=String(state.lang||'en').toLowerCase().startsWith('pt')?'pt':'en';
  return {key:now.getFullYear()+'-'+(now.getMonth()+1)+'-'+now.getDate(),language,month:ICAL_ICON_MONTHS[language][now.getMonth()],day:String(now.getDate())};
}
function updateICalDynamicIconNodes(date){
  document.querySelectorAll('[data-ical-dynamic-icon]').forEach(svg=>{
    const month=svg.querySelector('[data-ical-icon-month]'),day=svg.querySelector('[data-ical-icon-day]');
    if(month)month.textContent=date.month;
    if(day)day.textContent=date.day;
    svg.setAttribute('aria-label',(svg.dataset.icalIconLabel||'iCal')+' '+date.month+' '+date.day);
  });
}
function scheduleICalIconMidnightRefresh(){
  clearTimeout(icalIconDateTimer);
  const now=new Date(),next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,0,0,1);
  icalIconDateTimer=setTimeout(refreshICalDynamicIconInstances,Math.max(1000,next.getTime()-now.getTime()));
}
function refreshICalDynamicIconInstances(){
  const next=readICalIconDate();
  if(!icalIconDateState||next.key!==icalIconDateState.key||next.language!==icalIconDateState.language){
    icalIconDateState=next;
    updateICalDynamicIconNodes(next);
  }
  if(!icalIconDateObserverReady){
    icalIconDateObserverReady=true;
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshICalDynamicIconInstances();});
    window.addEventListener('focus',refreshICalDynamicIconInstances);
    window.addEventListener('pageshow',refreshICalDynamicIconInstances);
  }
  scheduleICalIconMidnightRefresh();
}
function getICalDynamicIconHtml(label,size=32){
  if(!icalIconDateState)refreshICalDynamicIconInstances();
  const date=icalIconDateState||readICalIconDate(),rawLabel=String(label||'iCal'),safeLabel=icalEsc(rawLabel),aria=icalEsc(rawLabel+' '+date.month+' '+date.day),iconSize=Math.max(1,Number(size)||32);
  return '<svg class="pixel ical-dynamic-icon" data-app-id="ical" data-ical-dynamic-icon data-ical-icon-label="'+safeLabel+'" width="'+iconSize+'" height="'+iconSize+'" viewBox="0 0 512 512" role="img" aria-label="'+aria+'" draggable="false" focusable="false" style="display:block;pointer-events:none;overflow:visible;image-rendering:auto"><image href="./assets/apps/ical/icons/ical-icon.png" x="0" y="0" width="512" height="512" preserveAspectRatio="none"/><text data-ical-icon-month x="137" y="210" transform="matrix(1,-0.16,0,1,0,0)" text-anchor="middle" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-size="67" font-weight="300" letter-spacing="1.5" fill="#fffaf4" pointer-events="none">'+date.month+'</text><text data-ical-icon-day x="256" y="408" transform="matrix(1,-0.16,0,1,0,0)" text-anchor="middle" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-size="215" font-weight="700" letter-spacing="-8" fill="#292929" pointer-events="none">'+date.day+'</text></svg>';
}
function icalKey(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function icalDate(k){const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(String(k||''));if(!m)return new Date();const d=new Date(0);d.setFullYear(+m[1],+m[2]-1,+m[3]);d.setHours(12,0,0,0);return d;}
function icalValidDateKey(k){if(!/^\d{4}-\d\d-\d\d$/.test(String(k||'')))return false;return icalKey(icalDate(k))===k;}
function icalValidTime(t){const m=/^(\d\d):(\d\d)$/.exec(String(t||''));return !!m&&+m[1]<24&&+m[2]<60;}
function icalToday(){return icalKey(new Date());}
function icalAddDays(d,n){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);x.setDate(x.getDate()+n);return x;}
function icalAddMonths(d,n){const x=new Date(d.getFullYear(),d.getMonth(),1,12);x.setMonth(x.getMonth()+n);x.setDate(Math.min(d.getDate(),new Date(x.getFullYear(),x.getMonth()+1,0,12).getDate()));return x;}
function icalDiff(a,b){return Math.round((icalDate(b)-icalDate(a))/86400000);}
function icalStartWeek(d){const first=icalLocale()==='pt-BR'?1:0;return icalAddDays(d,-((d.getDay()-first+7)%7));}
function icalFmtDate(k,opt){return new Intl.DateTimeFormat(icalLocale(),opt||{weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(icalDate(k));}
function icalFmtTime(t){const p=String(t||'00:00').split(':').map(Number);return new Intl.DateTimeFormat(icalLocale(),{hour:'numeric',minute:'2-digit'}).format(new Date(2020,0,1,p[0]||0,p[1]||0));}
function icalId(prefix){return prefix+'-'+(globalThis.crypto&&globalThis.crypto.randomUUID?globalThis.crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9));}
function icalDefaultData(){return {version:1,calendars:[{id:'home',name:icalT('home'),color:'#83b7da',visible:true},{id:'work',name:icalT('work'),color:'#94c47c',visible:true}],events:[],reminders:[],firedAlerts:[],preferences:{view:'day',date:icalToday(),defaultCalendarId:'home',officialEventsVisible:true},selectedCalendars:null};}
function icalNormalize(data){
  const def=icalDefaultData();if(!data||typeof data!=='object')return def;
  const c=x=>x&&typeof x.id==='string'&&typeof x.name==='string'?{id:x.id.slice(0,100),name:x.name.slice(0,80),color:/^#[0-9a-f]{6}$/i.test(x.color||'')?x.color:'#83b7da',visible:x.visible!==false}:null;
  const ev=x=>{
    if(!x||typeof x.id!=='string'||typeof x.title!=='string'||!icalValidDateKey(x.startDate))return null;
    const endDate=icalValidDateKey(x.endDate)&&x.endDate>=x.startDate?x.endDate:x.startDate,freq=['never','daily','weekly','monthly','yearly'].includes(x.recurrence?.freq)?x.recurrence.freq:'never';
    return {...x,id:x.id.slice(0,100),title:x.title.slice(0,240),endDate,startTime:icalValidTime(x.startTime)?x.startTime:'09:00',endTime:icalValidTime(x.endTime)?x.endTime:'10:00',allDay:!!x.allDay,calendarId:String(x.calendarId||'home'),location:String(x.location||'').slice(0,200),notes:String(x.notes||'').slice(0,4000),url:String(x.url||'').slice(0,500),alert:[-1,0,5,15,60].includes(+x.alert)?+x.alert:-1,recurrence:{freq,interval:Math.max(1,Math.min(99,Number(x.recurrence?.interval)||1)),until:icalValidDateKey(x.recurrence?.until)?x.recurrence.until:''},exdates:Array.isArray(x.exdates)?x.exdates.filter(icalValidDateKey):[],overrides:x.overrides&&typeof x.overrides==='object'?x.overrides:{}};
  };
  const rem=x=>x&&typeof x.id==='string'&&typeof x.title==='string'?{...x,id:x.id.slice(0,100),title:x.title.slice(0,240),date:icalValidDateKey(x.date)?x.date:'',time:icalValidTime(x.time)?x.time:'',completed:!!x.completed,notes:String(x.notes||'').slice(0,2000)}:null;
  const calendars=Array.isArray(data.calendars)?data.calendars.map(c).filter(Boolean):def.calendars;
  const safeCalendars=calendars.length?calendars:def.calendars,calendarIds=new Set(safeCalendars.map(x=>x.id));
  const events=(Array.isArray(data.events)?data.events.map(ev).filter(Boolean):[]).map(e=>({...e,calendarId:calendarIds.has(e.calendarId)?e.calendarId:safeCalendars[0].id}));
  const reminders=(Array.isArray(data.reminders)?data.reminders.map(rem).filter(Boolean):[]).map(r=>({...r,calendarId:calendarIds.has(r.calendarId)?r.calendarId:safeCalendars[0].id}));
  const defaultCalendarId=calendarIds.has(data.preferences?.defaultCalendarId)?data.preferences.defaultCalendarId:safeCalendars[0].id;
  return {version:1,calendars:safeCalendars,events,reminders,firedAlerts:Array.isArray(data.firedAlerts)?data.firedAlerts.filter(x=>typeof x==='string').slice(-1000):[],preferences:{view:['day','week','month','year'].includes(data.preferences?.view)?data.preferences.view:'day',date:icalValidDateKey(data.preferences?.date)?data.preferences.date:icalToday(),defaultCalendarId,officialEventsVisible:data.preferences?.officialEventsVisible!==false},selectedCalendars:Array.isArray(data.selectedCalendars)?data.selectedCalendars.filter(id=>calendarIds.has(id)):null};
}
function icalLoad(){try{const raw=localStorage.getItem(ICAL_STORAGE_KEY);return raw?icalNormalize(JSON.parse(raw)):icalDefaultData();}catch(e){console.warn('iCal storage unavailable; using defaults.',e);return icalDefaultData();}}
function icalSave(){if(!icalRuntime)return;icalRuntime.data.preferences.view=icalRuntime.view;icalRuntime.data.preferences.date=icalRuntime.date;try{localStorage.setItem(ICAL_STORAGE_KEY,JSON.stringify(icalRuntime.data));}catch(e){console.warn('iCal data could not be persisted.',e);}}
function getICalIconSvg(){return '<img src="./assets/apps/ical/icons/ical-icon.png" draggable="false" alt="">';}
function renderICalApp(){
  return '<div class="ical-app" data-ical-app><header class="ical-header"><div class="ical-topline"><div class="ical-window-drag-handle" data-drag="1"></div><div class="ical-controls-host" data-ical-controls="left"></div><div class="ical-controls-host ical-controls-trailing" data-ical-controls="right"></div><h1>iCal</h1><span data-ical-date-caption></span></div><div class="ical-toolbar"><div class="ical-toolbar-leading"><button class="ical-leather-button aqua-ui-material-button aqua-ui-material-popup aqua-ui-material-leather" data-ical-action="calendars">'+icalT('calendars')+'</button><button class="ical-leather-button ical-add-button aqua-ui-material-button aqua-ui-material-icon aqua-ui-material-leather" data-ical-action="new" aria-label="'+icalT('add')+'">+</button></div><div class="ical-segment aqua-ui-material-segmented aqua-ui-material-leather" role="tablist"><button class="aqua-ui-material-leather" role="tab" data-ical-view="day">'+icalT('day')+'</button><button class="aqua-ui-material-leather" role="tab" data-ical-view="week">'+icalT('week')+'</button><button class="aqua-ui-material-leather" role="tab" data-ical-view="month">'+icalT('month')+'</button><button class="aqua-ui-material-leather" role="tab" data-ical-view="year">'+icalT('year')+'</button></div><label class="ical-search"><span>⌕</span><input type="search" name="ical-search" data-ical-search placeholder="'+icalT('search')+'" aria-label="'+icalT('search')+'"></label></div></header><main class="ical-stage" data-ical-stage></main><div class="ical-overlay-host" data-ical-overlay-host></div></div>';
}
function icalCal(id){return id===ICAL_OFFICIAL_CALENDAR_ID?ICAL_OFFICIAL_CALENDAR:(icalRuntime.data.calendars.find(c=>c.id===id)||icalRuntime.data.calendars[0]);}
function icalVisible(){const selected=new Set(icalRuntime.data.selectedCalendars||icalRuntime.data.calendars.filter(c=>c.visible).map(c=>c.id));if(icalRuntime.data.preferences.officialEventsVisible)selected.add(ICAL_OFFICIAL_CALENDAR_ID);return selected;}
function icalMinutes(t){const p=String(t||'00:00').split(':').map(Number);return (p[0]||0)*60+(p[1]||0);}
function icalOccurs(e,k){
  if(k<e.startDate||(e.recurrence?.until&&k>e.recurrence.until)||(e.exdates||[]).includes(k))return false;
  const f=e.recurrence?.freq||'never',n=Math.max(1,+e.recurrence?.interval||1),d=icalDiff(e.startDate,k),a=icalDate(e.startDate),b=icalDate(k);
  if(f==='never')return k===e.startDate;
  if(f==='daily')return d%n===0;
  if(f==='weekly')return Math.floor(d/7)%n===0&&a.getDay()===b.getDay();
  if(f==='monthly')return ((b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth())%n===0&&a.getDate()===b.getDate();
  if(f==='yearly')return (b.getFullYear()-a.getFullYear())%n===0&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
  return false;
}
function icalOccurrences(from,to){
  const out=[],visible=icalVisible();
  const allEvents=icalRuntime.data.events.concat(icalOfficialEvents().map(e=>({...e,_official:true})));
  allEvents.forEach(e=>{
    if(!visible.has(e.calendarId))return;
    const span=Math.max(0,icalDiff(e.startDate,e.endDate)),begin=icalDate(from),end=icalDate(to);
    const first=Math.max(0,icalDiff(e.startDate,icalKey(icalAddDays(begin,-span))));
    let d=icalAddDays(icalDate(e.startDate),first),limit=Math.max(1,icalDiff(icalKey(d),to)+span+1);
    for(let i=0;i<limit;i++,d=icalAddDays(d,1)){
      const k=icalKey(d);if(k>to)break;if(!icalOccurs(e,k))continue;
      const override=e.overrides?.[k]||{},actualStart=override.startDate||k,item={...e,...override,baseId:e.id,occurrenceDate:k,startDate:actualStart,endDate:override.endDate||icalKey(icalAddDays(icalDate(actualStart),span)),occurrenceId:e.id+'@'+k};
      if(item.startDate<=to&&item.endDate>=from)out.push(item);
    }
    Object.keys(e.overrides||{}).forEach(k=>{if(out.some(item=>item.occurrenceId===e.id+'@'+k))return;const override=e.overrides[k],actualStart=override.startDate||k;if(actualStart>=from&&actualStart<=to&&icalOccurs(e,k)){const item={...e,...override,baseId:e.id,occurrenceDate:k,startDate:actualStart,endDate:override.endDate||icalKey(icalAddDays(icalDate(actualStart),span)),occurrenceId:e.id+'@'+k};out.push(item);}});
  });
  return out.sort((a,b)=>(a.startDate+a.startTime).localeCompare(b.startDate+b.startTime));
}
function icalWeekdays(){const labels=ICAL_WORDS[icalLocale()==='pt-BR'?'pt':'en'].weekdays,start=icalLocale()==='pt-BR'?1:0;return Array.from({length:7},(_,i)=>labels[(start+i)%7]);}
function icalOfficialEvents(){return icalNormalize({calendars:[ICAL_OFFICIAL_CALENDAR],events:Array.isArray(ICAL_OFFICIAL_EVENTS)?ICAL_OFFICIAL_EVENTS:[]}).events.map(e=>({...e,calendarId:ICAL_OFFICIAL_CALENDAR_ID}));}
function icalEventHtml(e){const c=icalCal(e.calendarId),official=!!e._official,selected=icalRuntime.selectedEvent?.id===e.baseId&&icalRuntime.selectedEvent?.date===e.occurrenceDate&&!!icalRuntime.selectedEvent?.official===official;return '<button class="ical-event '+(e.allDay?'is-all-day ':'')+(selected?'is-selected':'')+'" style="--ical-event:'+icalEsc(c?.color||'#83b7da')+'" data-event-ref="'+icalEsc(e.baseId)+'" data-event-date="'+icalEsc(e.occurrenceDate)+'" data-event-source="'+(official?'official':'personal')+'" title="'+icalEsc(e.title)+'"><span>'+icalEsc(e.title)+'</span>'+(e.allDay?'':'<small>'+icalEsc(icalFmtTime(e._displayStartTime||e.startTime))+'</small>')+'<i data-event-resize></i></button>';}
function icalMiniMonth(key){
  const d=icalDate(key),start=icalStartWeek(new Date(d.getFullYear(),d.getMonth(),1,12));let html='<div class="ical-mini-month"><strong>'+icalEsc(ICAL_WORDS[icalLocale()==='pt-BR'?'pt':'en'].months[d.getMonth()])+' '+d.getFullYear()+'</strong><div>';
  icalWeekdays().forEach(w=>html+='<span>'+w[0]+'</span>');
  for(let i=0;i<42;i++){const x=icalAddDays(start,i),k=icalKey(x);html+='<button data-ical-date="'+k+'" class="'+(x.getMonth()!==d.getMonth()?'is-other ':'')+(k===key?'is-selected ':'')+(k===icalToday()?'is-today':'')+'">'+x.getDate()+'</button>';}
  return html+'</div></div>';
}
function icalRange(view,d){
  if(view==='month'){const s=icalStartWeek(new Date(d.getFullYear(),d.getMonth(),1,12));return [icalKey(s),icalKey(icalAddDays(s,41))];}
  if(view==='week'){const s=icalStartWeek(d);return [icalKey(s),icalKey(icalAddDays(s,6))];}
  if(view==='year')return [d.getFullYear()+'-01-01',d.getFullYear()+'-12-31'];
  return [icalKey(d),icalKey(d)];
}
function icalMonthView(d){
  const r=icalRange('month',d),events=icalOccurrences(r[0],r[1]),by=new Map(),first=icalStartWeek(new Date(d.getFullYear(),d.getMonth(),1,12));
  events.forEach(e=>{for(let k=e.startDate;k<=e.endDate;k=icalKey(icalAddDays(icalDate(k),1))){if(!by.has(k))by.set(k,[]);by.get(k).push(e);if(k===e.endDate)break;}});
  let html='<div class="ical-month-view"><div class="ical-month-weekdays">'+icalWeekdays().map(x=>'<div>'+icalEsc(x)+'</div>').join('')+'</div><div class="ical-month-cells">';
  for(let i=0;i<42;i++){const x=icalAddDays(first,i),k=icalKey(x),items=by.get(k)||[];html+='<section class="ical-month-cell '+(x.getMonth()!==d.getMonth()?'is-other ':'')+(k===icalToday()?'is-today':'')+'" data-date="'+k+'"><button data-ical-date="'+k+'" class="ical-day-number">'+x.getDate()+'</button><div class="ical-cell-events">'+items.slice(0,4).map(icalEventHtml).join('')+(items.length>4?'<button data-ical-date="'+k+'" class="ical-more">+'+(items.length-4)+'</button>':'')+'</div></section>';}
  return html+'</div></div>';
}
function icalLayoutOverlaps(items){
  const sorted=items.slice().sort((a,b)=>icalMinutes(a.startTime)-icalMinutes(b.startTime)),groups=[];let current=null;
  sorted.forEach(e=>{const start=icalMinutes(e.startTime),rawEnd=icalMinutes(e.endTime),end=Math.max(start+20,rawEnd>start?rawEnd:rawEnd+1440);if(!current||start>=current.end){current={items:[],end};groups.push(current);}current.items.push({event:e,start,end});current.end=Math.max(current.end,end);});
  const placed=[];groups.forEach(group=>{const laneEnds=[];group.items.forEach(item=>{let lane=laneEnds.findIndex(end=>end<=item.start);if(lane<0)lane=laneEnds.length;laneEnds[lane]=item.end;item.lane=lane;});group.items.forEach(item=>placed.push({...item.event,_lane:item.lane,_laneCount:laneEnds.length}));});return placed;
}
function icalTimeGrid(keys,isWeek){
  const hours=Array.from({length:24},(_,h)=>'<div>'+icalEsc(icalFmtTime(String(h).padStart(2,'0')+':00'))+'</div>').join('');
  const cols=keys.map(k=>{
    const dayItems=icalOccurrences(k,k).filter(e=>!e.allDay).map(e=>({...e,_displayStartTime:e.startTime,startTime:e.startDate<k?'00:00':e.startTime,endTime:e.endDate>k?'24:00':e.endTime}));
    const items=icalLayoutOverlaps(dayItems);let timed='';
    items.forEach(e=>{const start=icalMinutes(e.startTime),rawEnd=icalMinutes(e.endTime),duration=Math.max(20,rawEnd>start?rawEnd-start:rawEnd+1440-start),top=start/1440*2400,height=Math.max(34,duration/1440*2400),cal=icalCal(e.calendarId),lane=e._lane||0,count=e._laneCount||1,left=lane*100/count,width=100/count;timed+='<div class="ical-timed" style="top:'+top+'px;height:'+height+'px;left:calc('+left+'% + 2px);right:auto;width:calc('+width+'% - 4px);--ical-event:'+icalEsc(cal?.color||'#83b7da')+'" data-date="'+k+'">'+icalEventHtml(e)+'</div>';});
    const slots=Array.from({length:24},(_,h)=>'<div class="ical-time-slot" data-time-slot="'+k+'" data-minutes="'+(h*60)+'"></div>').join('');
    const allDay=icalOccurrences(k,k).filter(e=>e.allDay).map(icalEventHtml).join('');
    const now=k===icalToday()?'<i class="ical-now-line" style="top:'+((new Date().getHours()*60+new Date().getMinutes())/1440*2400)+'px"></i>':'';
    return '<div class="ical-day-column '+(k===icalToday()?'is-today':'')+'" data-date="'+k+'"><div class="ical-column-head"><button data-ical-date="'+k+'"><small>'+icalEsc(new Intl.DateTimeFormat(icalLocale(),{weekday:'short'}).format(icalDate(k)))+'</small><b>'+icalDate(k).getDate()+'</b></button></div><div class="ical-allday" data-time-slot="'+k+'" data-minutes="0">'+allDay+'</div><div class="ical-hours" data-date="'+k+'"><div class="ical-hour-lines">'+slots+'</div><div class="ical-timed-events">'+timed+'</div>'+now+'</div></div>';
  }).join('');
  return '<div class="ical-time-view '+(isWeek?'is-week':'is-day')+'"><div class="ical-time-head"><div class="ical-time-gutter"></div><div class="ical-time-dayheads">'+keys.map(k=>'<div><small>'+icalEsc(new Intl.DateTimeFormat(icalLocale(),{weekday:'short'}).format(icalDate(k)))+'</small><b>'+icalDate(k).getDate()+'</b></div>').join('')+'</div></div><div class="ical-time-body"><div class="ical-hour-rail">'+hours+'</div><div class="ical-time-columns">'+cols+'</div></div></div>';
}
function icalAgenda(key){
  const items=icalOccurrences(key,key);if(!items.length)return '<div class="ical-empty">'+icalT('noEvents')+'</div>';
  return items.map(e=>'<button class="ical-agenda-row" data-event-ref="'+icalEsc(e.baseId)+'" data-event-date="'+icalEsc(e.occurrenceDate)+'"><i style="--ical-event:'+icalEsc(icalCal(e.calendarId)?.color||'#83b7da')+'"></i><span><b>'+icalEsc(e.title)+'</b><small>'+(e.allDay?icalT('allDay'):icalEsc(icalFmtTime(e.startTime)))+'</small></span></button>').join('');
}
function icalReminders(key){
  const list=icalRuntime.data.reminders.filter(r=>!r.date||r.date===key).sort((a,b)=>Number(a.completed)-Number(b.completed));
  return '<aside class="ical-reminders"><header><b>'+icalT('reminders')+'</b><button data-ical-action="new-reminder">+</button></header>'+(list.length?list.map(r=>'<label class="ical-reminder '+(r.completed?'is-done':'')+'"><input type="checkbox" data-reminder-toggle="'+icalEsc(r.id)+'" '+(r.completed?'checked':'')+'><span data-reminder-edit="'+icalEsc(r.id)+'">'+icalEsc(r.title)+'</span><button data-reminder-delete="'+icalEsc(r.id)+'">×</button></label>').join(''):'')+'</aside>';
}
function icalDayView(d){
  const k=icalKey(d),label=new Intl.DateTimeFormat(icalLocale(),{weekday:'short',month:'short',day:'numeric'}).format(d);
  return '<div class="ical-day-view"><aside class="ical-day-sidebar"><div class="ical-date-card"><b>'+d.getDate()+'</b><span>'+icalEsc(label)+'</span></div>'+icalMiniMonth(k)+'<section class="ical-agenda"><h3>'+icalEsc(icalFmtDate(k,{weekday:'long',month:'long',day:'numeric'}))+'</h3>'+icalAgenda(k)+'</section>'+icalReminders(k)+'</aside><section class="ical-day-main"><div class="ical-view-caption">'+icalEsc(icalFmtDate(k))+'</div>'+icalTimeGrid([k],false)+'</section></div>';
}
function icalWeekView(d){const s=icalStartWeek(d),keys=Array.from({length:7},(_,i)=>icalKey(icalAddDays(s,i)));return icalTimeGrid(keys,true);}
function icalYearView(d){
  const y=d.getFullYear(),today=new Date(),todayYear=today.getFullYear(),todayMonth=today.getMonth(),todayDate=today.getDate(),all=icalOccurrences(y+'-01-01',y+'-12-31'),counts=new Map();all.forEach(e=>{for(let k=e.startDate;k<=e.endDate;k=icalKey(icalAddDays(icalDate(k),1))){counts.set(k,(counts.get(k)||0)+1);if(k===e.endDate)break;}});
  let html='<div class="ical-year-view">';
  for(let m=0;m<12;m++){const start=icalStartWeek(new Date(y,m,1,12));html+='<section class="ical-year-month '+(y===todayYear&&m===todayMonth?'is-current-month':'')+'"><button class="ical-year-title" data-ical-month="'+m+'">'+icalEsc(ICAL_WORDS[icalLocale()==='pt-BR'?'pt':'en'].months[m])+'</button><div class="ical-year-weekdays">'+icalWeekdays().map(w=>'<span>'+w[0]+'</span>').join('')+'</div><div class="ical-year-days">';
    for(let i=0;i<42;i++){const x=icalAddDays(start,i),k=icalKey(x),n=counts.get(k)||0,isToday=y===todayYear&&m===todayMonth&&x.getFullYear()===todayYear&&x.getMonth()===todayMonth&&x.getDate()===todayDate;html+='<button data-ical-date="'+k+'" class="'+(x.getMonth()!==m?'is-other ':'')+(isToday?'is-today ':'')+(n===1?'heat-1':n>1&&n<4?'heat-2':n>=4?'heat-3':'')+'">'+x.getDate()+'</button>';}
    html+='</div></section>';}
  return html+'</div>';
}
function icalSearchView(query){
  const q=query.trim().toLocaleLowerCase(icalLocale()).normalize('NFD').replace(/[\u0300-\u036f]/g,'');if(!q)return '';
  const from=icalKey(icalAddDays(new Date(),-3650)),to=icalKey(icalAddDays(new Date(),3650));
  const found=icalOccurrences(from,to).filter(e=>[e.title,e.notes,e.location,icalCal(e.calendarId)?.name].join(' ').toLocaleLowerCase(icalLocale()).normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q)).slice(0,80);
  return '<div class="ical-search-results"><h2>'+icalT('search')+'</h2>'+(found.length?found.map(e=>'<button class="ical-search-result" data-ical-go-date="'+e.startDate+'" data-event-ref="'+icalEsc(e.baseId)+'" data-event-date="'+icalEsc(e.occurrenceDate)+'"><i style="--ical-event:'+icalEsc(icalCal(e.calendarId)?.color||'#83b7da')+'"></i><span><b>'+icalEsc(e.title)+'</b><small>'+icalEsc(icalFmtDate(e.startDate))+(e.allDay?'':' · '+icalEsc(icalFmtTime(e.startTime)))+'</small></span></button>').join(''):'<p class="ical-empty">'+icalT('emptySearch')+'</p>')+'</div>';
}
function icalRender(){
  if(!icalRuntime)return;const d=icalDate(icalRuntime.date),month=ICAL_WORDS[icalLocale()==='pt-BR'?'pt':'en'].months[d.getMonth()];
  const cap=icalRuntime.root.querySelector('[data-ical-date-caption]');if(cap)cap.textContent=icalRuntime.view==='year'?String(d.getFullYear()):icalRuntime.view==='month'?month+' '+d.getFullYear():icalFmtDate(icalRuntime.date);
  icalRuntime.root.querySelectorAll('[data-ical-view]').forEach(b=>{const selected=b.dataset.icalView===icalRuntime.view;b.classList.toggle('is-active',selected);b.classList.toggle('is-selected',selected);b.setAttribute('aria-selected',String(selected));});
  const input=icalRuntime.root.querySelector('[data-ical-search]'),stage=icalRuntime.root.querySelector('[data-ical-stage]'),q=input?.value||'',oldTimeBody=stage?.querySelector('.ical-time-body'),oldScroll=oldTimeBody?oldTimeBody.scrollTop:null;
  if(stage){stage.innerHTML=q.trim()?icalSearchView(q):icalRuntime.view==='day'?icalDayView(d):icalRuntime.view==='week'?icalWeekView(d):icalRuntime.view==='month'?icalMonthView(d):icalYearView(d);const timeBody=stage.querySelector('.ical-time-body');if(timeBody)timeBody.scrollTop=oldScroll==null?Math.max(0,(new Date().getHours()*100)-300):oldScroll;}
  icalSave();
}
function icalChangePeriod(dir){let d=icalDate(icalRuntime.date);if(icalRuntime.view==='day')d=icalAddDays(d,dir);else if(icalRuntime.view==='week')d=icalAddDays(d,dir*7);else if(icalRuntime.view==='month')d=icalAddMonths(d,dir);else d=icalAddMonths(d,12*dir);icalRuntime.date=icalKey(d);icalRender();}
function icalModal(html){const host=icalRuntime.root.querySelector('[data-ical-overlay-host]');host.innerHTML='<div class="ical-modal-backdrop" data-ical-close-modal><section class="ical-modal" role="dialog" aria-modal="true">'+html+'</section></div>';host.querySelector('input:not([type=hidden]),select,textarea')?.focus();}
function icalCloseModal(){icalRuntime?.root.querySelector('[data-ical-overlay-host]')?.replaceChildren();}
function icalShowOfficialDetails(id,date){const e=icalOfficialEvents().find(item=>item.id===id);if(!e)return;icalModal('<section class="ical-event-form"><header><b>'+icalEsc(e.title)+'</b><button type="button" data-ical-close-modal aria-label="'+icalT('close')+'">×</button></header><p>'+icalEsc(icalFmtDate(date||e.startDate))+(e.allDay?' · '+icalT('allDayEvent'):' · '+icalEsc(icalFmtTime(e.startTime))+'–'+icalEsc(icalFmtTime(e.endTime)))+'</p>'+(e.location?'<p>'+icalEsc(e.location)+'</p>':'')+(e.notes?'<p>'+icalEsc(e.notes)+'</p>':'')+(e.url?'<p><a href="'+icalEsc(e.url)+'" target="_blank" rel="noopener noreferrer">'+icalEsc(e.url)+'</a></p>':'')+'<footer><span></span><button type="button" data-ical-close-modal>'+icalT('cancel')+'</button></footer></section>');}
function icalOpenEvent(id,date,minute,duplicate){
  const original=id?icalRuntime.data.events.find(e=>e.id===id):null,k=date||icalRuntime.date,override=original?.overrides?.[k],occ=original?(override?{...original,...override}:{...original}):null,event=occ?{...occ}:null;
  if(event&&original?.recurrence?.freq!=='never'&&!override){const span=Math.max(0,icalDiff(original.startDate,original.endDate));event.startDate=k;event.endDate=icalKey(icalAddDays(icalDate(k),span));}
  if(duplicate&&event){event.id='';event.title+=' copy';}
  const m=minute==null?540:minute,st=event?.startTime||String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),en=event?.endTime||String(Math.floor((m+60)/60)%24).padStart(2,'0')+':'+String((m+60)%60).padStart(2,'0');
  const repeat=event?.recurrence||{freq:'never',interval:1,until:''},recurring=!!(original&&original.recurrence?.freq!=='never');
  const options=icalRuntime.data.calendars.map(c=>'<option value="'+icalEsc(c.id)+'" '+((event?.calendarId||icalRuntime.data.preferences.defaultCalendarId)===c.id?'selected':'')+'>'+icalEsc(c.name)+'</option>').join('');
  icalModal('<form class="ical-event-form" data-ical-event-form><header><b>'+(original&&!duplicate?icalT('edit'):icalT('newEvent'))+'</b><button type="button" data-ical-close-modal>×</button></header>'+
    '<label>'+icalT('title')+'<input name="title" required maxlength="240" value="'+icalEsc(event?.title||'')+'"></label><div class="ical-form-row"><label>'+icalT('date')+'<input name="startDate" type="date" value="'+(event?.startDate||k)+'"></label><label>'+icalT('end')+'<input name="endDate" type="date" value="'+(event?.endDate||k)+'"></label></div>'+
    '<label class="ical-check"><input type="checkbox" name="allDay" '+(event?.allDay?'checked':'')+'>'+icalT('allDayEvent')+'</label><div class="ical-form-row ical-times"><label>'+icalT('start')+'<input name="startTime" type="time" value="'+st+'"></label><label>'+icalT('end')+'<input name="endTime" type="time" value="'+en+'"></label></div>'+
    '<label>'+icalT('calendar')+'<select name="calendarId">'+options+'</select></label><div class="ical-form-row"><label>'+icalT('location')+'<input name="location" value="'+icalEsc(event?.location||'')+'"></label><label>'+icalT('alert')+'<select name="alert"><option value="-1">'+icalT('none')+'</option><option value="0">'+icalT('atTime')+'</option><option value="5">'+icalT('fiveMin')+'</option><option value="15">'+icalT('fifteenMin')+'</option><option value="60">'+icalT('oneHour')+'</option></select></label></div>'+
    '<label>'+icalT('url')+'<input name="url" type="url" value="'+icalEsc(event?.url||'')+'"></label><label>'+icalT('notes')+'<textarea name="notes" rows="3">'+icalEsc(event?.notes||'')+'</textarea></label><div class="ical-form-row"><label>'+icalT('repeat')+'<select name="freq"><option value="never">'+icalT('never')+'</option><option value="daily">'+icalT('daily')+'</option><option value="weekly">'+icalT('weekly')+'</option><option value="monthly">'+icalT('monthly')+'</option><option value="yearly">'+icalT('yearly')+'</option></select></label><label>'+icalT('every')+'<input name="interval" type="number" min="1" max="99" value="'+(+repeat.interval||1)+'"></label></div><label>'+icalT('until')+'<input name="until" type="date" value="'+icalEsc(repeat.until||'')+'"></label>'+
    (recurring&&!duplicate?'<label>'+icalT('scope')+'<select name="scope"><option value="occurrence">'+icalT('occurrence')+'</option><option value="future">'+icalT('future')+'</option><option value="series">'+icalT('series')+'</option></select></label>':'')+
    '<footer>'+(original&&!duplicate?'<button type="button" data-ical-delete="'+icalEsc(original.id)+'" data-delete-date="'+icalEsc(k)+'">'+icalT('delete')+'</button>':'')+'<span></span><button type="button" data-ical-close-modal>'+icalT('cancel')+'</button><button class="is-primary" type="submit">'+icalT('save')+'</button></footer></form>');
  const form=icalRuntime.root.querySelector('[data-ical-event-form]');if(form){form.dataset.eventId=original&&!duplicate?original.id:'';form.dataset.occurrence=k;form.dataset.seriesStart=original?.startDate||'';form.dataset.seriesEnd=original?.endDate||'';if(event){form.elements.freq.value=repeat.freq||'never';form.elements.alert.value=String(event.alert??-1);}}
}
function icalSaveEvent(form, opener){
  const f=new FormData(form),allDay=f.get('allDay')==='on',startDate=String(f.get('startDate')||icalRuntime.date),endDate=String(f.get('endDate')||startDate),startTime=String(f.get('startTime')||'09:00'),endTime=String(f.get('endTime')||'10:00');
  if(endDate<startDate||(!allDay&&endDate===startDate&&icalMinutes(endTime)<=icalMinutes(startTime))){
    if(document.body.matches('[data-theme="blissos"][data-blissos-style="classic"]')){
      const owner = form.closest('#win_ical') || form;
      const existing = document.querySelector('[data-ical-validation-error]');
      if(existing?.open) existing.querySelector('button')?.focus();
      else {
        const dialog = window.BlissDialogs.open({ type:'error', title:t('dialogs.error'),
          message:icalT('eventError'), icon:'./assets/shared/ui/alert.png', owner, opener, translate:t,
          available:() => form.isConnected && document.body.matches('[data-theme="blissos"][data-blissos-style="classic"]') });
        dialog.element.dataset.icalValidationError = '';
      }
    } else alert(icalT('eventError'));
    return;
  }
  const data={title:String(f.get('title')||'').trim(),startDate,endDate,startTime,endTime,allDay,calendarId:String(f.get('calendarId')||''),location:String(f.get('location')||''),notes:String(f.get('notes')||''),url:String(f.get('url')||''),alert:Number(f.get('alert')||-1),recurrence:{freq:String(f.get('freq')||'never'),interval:Math.max(1,Math.min(99,Number(f.get('interval'))||1)),until:String(f.get('until')||'')},exdates:[],overrides:{}};
  if(!data.title)return;
  const id=form.dataset.eventId,occ=form.dataset.occurrence,scope=String(f.get('scope')||'series');
  if(id){
    const current=icalRuntime.data.events.find(e=>e.id===id);if(!current)return;
    if(scope==='occurrence'){current.overrides=current.overrides||{};current.overrides[occ]={...data,recurrence:current.recurrence};}
    else if(scope==='future'&&current.recurrence?.freq!=='never'){
      current.recurrence={...current.recurrence,until:icalKey(icalAddDays(icalDate(occ),-1))};data.id=icalId('event');icalRuntime.data.events.push(data);
    }else {
      if(scope==='series'&&current.recurrence?.freq!=='never'&&data.startDate===icalKey(icalDate(occ))&&form.dataset.seriesStart){data.startDate=form.dataset.seriesStart;data.endDate=form.dataset.seriesEnd||form.dataset.seriesStart;}
      Object.assign(current,data,{id:current.id,exdates:current.exdates||[],overrides:current.overrides||{}});
    }
  }else{data.id=icalId('event');icalRuntime.data.events.push(data);}
  if(data.alert>=0&&'Notification'in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{});
  icalCloseModal();icalRender();
}
function icalDeleteEvent(id,date,scope){
  const e=icalRuntime.data.events.find(x=>x.id===id);if(!e||!confirm(icalT('confirmDelete')))return;
  if(scope==='occurrence'&&e.recurrence?.freq!=='never'){e.exdates=e.exdates||[];e.exdates.push(date);}
  else if(scope==='future'&&e.recurrence?.freq!=='never')e.recurrence.until=icalKey(icalAddDays(icalDate(date),-1));
  else icalRuntime.data.events=icalRuntime.data.events.filter(x=>x.id!==id);
  icalCloseModal();icalRender();
}
function icalShowCalendars(){
  let html='<section class="ical-calendar-popover"><header>'+icalT('manageCalendars')+'<button data-ical-action="close-popover">×</button></header>';
  icalRuntime.data.calendars.forEach(c=>{html+='<div class="ical-calendar-row"><input type="checkbox" data-calendar-visible="'+icalEsc(c.id)+'" '+(icalVisible().has(c.id)?'checked':'')+'><input type="color" data-calendar-color="'+icalEsc(c.id)+'" value="'+icalEsc(c.color)+'"><button data-calendar-rename="'+icalEsc(c.id)+'">'+icalEsc(c.name)+'</button><button data-calendar-delete="'+icalEsc(c.id)+'">×</button></div>';});
  html+='<div class="ical-calendar-row ical-official-calendar-row"><input type="checkbox" data-calendar-visible="'+ICAL_OFFICIAL_CALENDAR_ID+'" '+(icalVisible().has(ICAL_OFFICIAL_CALENDAR_ID)?'checked':'')+'><span class="ical-calendar-swatch" style="--ical-event:'+ICAL_OFFICIAL_CALENDAR.color+'"></span><span>'+icalT('officialEvents')+'</span><small>'+icalT('readOnly')+'</small></div>';
  html+='<button class="ical-new-calendar" data-ical-action="new-calendar">+ '+icalT('newCalendar')+'</button><label>'+icalT('defaultCalendar')+'<select data-calendar-default>'+icalRuntime.data.calendars.map(c=>'<option value="'+icalEsc(c.id)+'" '+(c.id===icalRuntime.data.preferences.defaultCalendarId?'selected':'')+'>'+icalEsc(c.name)+'</option>').join('')+'</select></label></section>';
  icalRuntime.root.querySelector('[data-ical-overlay-host]').innerHTML=html;
}
function icalNewCalendar(){const name=prompt(icalT('calendarName'));if(!name?.trim())return;const c={id:icalId('calendar'),name:name.trim().slice(0,80),color:ICAL_COLORS[icalRuntime.data.calendars.length%ICAL_COLORS.length],visible:true};icalRuntime.data.calendars.push(c);if(Array.isArray(icalRuntime.data.selectedCalendars))icalRuntime.data.selectedCalendars.push(c.id);icalRuntime.data.preferences.defaultCalendarId=c.id;icalSave();icalShowCalendars();icalRender();}
function icalRemoveCalendar(id){
  const c=icalRuntime.data.calendars.find(x=>x.id===id);if(!c)return;
  if(icalRuntime.data.calendars.length<2){alert(icalT('deleteCalendar'));return;}
  if(!confirm(icalT('deleteCalendar')+' '+icalT('moveEvents')))return;
  const replacement=icalRuntime.data.calendars.find(x=>x.id!==id);icalRuntime.data.events.forEach(e=>{if(e.calendarId===id)e.calendarId=replacement.id;});icalRuntime.data.reminders.forEach(r=>{if(r.calendarId===id)r.calendarId=replacement.id;});
  icalRuntime.data.calendars=icalRuntime.data.calendars.filter(x=>x.id!==id);if(icalRuntime.data.preferences.defaultCalendarId===id)icalRuntime.data.preferences.defaultCalendarId=replacement.id;
  if(icalRuntime.data.selectedCalendars)icalRuntime.data.selectedCalendars=icalRuntime.data.selectedCalendars.filter(x=>x!==id);icalSave();icalShowCalendars();icalRender();
}
function icalNewReminder(){
  icalOpenReminder(null);
}
function icalOpenReminder(id){
  const reminder=id?icalRuntime.data.reminders.find(r=>r.id===id):null;
  icalModal('<form class="ical-event-form" data-ical-reminder-form><header><b>'+icalT('newReminder')+'</b><button type="button" data-ical-close-modal>×</button></header><label>'+icalT('title')+'<input name="title" required maxlength="240" value="'+icalEsc(reminder?.title||'')+'"></label><div class="ical-form-row"><label>'+icalT('date')+'<input name="date" type="date" value="'+icalEsc(reminder?.date||icalRuntime.date)+'"></label><label>'+icalT('start')+'<input name="time" type="time" value="'+icalEsc(reminder?.time||'')+'"></label></div><label>'+icalT('notes')+'<textarea name="notes" rows="4">'+icalEsc(reminder?.notes||'')+'</textarea></label><footer>'+(reminder?'<button type="button" data-reminder-form-delete="'+icalEsc(reminder.id)+'">'+icalT('delete')+'</button>':'')+'<span></span><button type="button" data-ical-close-modal>'+icalT('cancel')+'</button><button class="is-primary" type="submit">'+icalT('save')+'</button></footer></form>');
  const form=icalRuntime.root.querySelector('[data-ical-reminder-form]');if(form)form.dataset.reminderId=reminder?.id||'';
}
function icalSaveReminder(form){
  const f=new FormData(form),title=String(f.get('title')||'').trim();if(!title)return;
  const existing=icalRuntime.data.reminders.find(r=>r.id===form.dataset.reminderId);
  const item={title:title.slice(0,240),date:String(f.get('date')||''),time:String(f.get('time')||''),notes:String(f.get('notes')||'').slice(0,2000),calendarId:existing?.calendarId||icalRuntime.data.preferences.defaultCalendarId,completed:false};
  if(existing)Object.assign(existing,item,{completed:existing.completed});else icalRuntime.data.reminders.push({...item,id:icalId('reminder')});
  if(item.date&&item.time&&'Notification'in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{});
  icalCloseModal();icalRender();
}
function icalMoveEvent(id,occDate,targetDate,minutes){
  const e=icalRuntime.data.events.find(x=>x.id===id);if(!e)return;const base=e.overrides?.[occDate]?{...e,...e.overrides[occDate]}:e,delta=icalDiff(occDate,targetDate),startDate=icalKey(icalAddDays(icalDate(base.startDate||occDate),delta));
  const update={startDate,endDate:icalKey(icalAddDays(icalDate(startDate),Math.max(0,icalDiff(base.startDate||occDate,base.endDate||occDate))))};
  if(Number.isFinite(minutes)){const start=Math.max(0,Math.min(1439,minutes)),rawStart=icalMinutes(base.startTime),rawEnd=icalMinutes(base.endTime),duration=Math.max(15,rawEnd>rawStart?rawEnd-rawStart:rawEnd+1440-rawStart),end=start+duration;update.startTime=String(Math.floor(start/60)).padStart(2,'0')+':'+String(start%60).padStart(2,'0');update.endTime=String(Math.floor(end/60)%24).padStart(2,'0')+':'+String(end%60).padStart(2,'0');if(end>=1440)update.endDate=icalKey(icalAddDays(icalDate(startDate),Math.floor(end/1440)));}
  if(e.recurrence?.freq!=='never'){e.overrides=e.overrides||{};e.overrides[occDate]={...base,...update};}else Object.assign(e,update);icalRender();
}
function icalPointerDown(e){
  const event=e.target.closest('[data-event-ref]');if(!event||event.dataset.eventSource==='official'||e.button!==undefined&&e.button!==0)return;
  icalRuntime.pointer={id:e.pointerId,x:e.clientX,y:e.clientY,event,resize:!!e.target.closest('[data-event-resize]'),moved:false};
}
function icalPointerMove(e){
  const p=icalRuntime?.pointer;if(!p||e.pointerId!==p.id)return;
  if(Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y)>6){p.moved=true;p.event.classList.add('is-dragging');e.preventDefault();}
}
function icalPointerUp(e){
  const p=icalRuntime?.pointer;if(!p||e.pointerId!==p.id)return;icalRuntime.pointer=null;p.event.classList.remove('is-dragging');if(!p.moved)return;
  const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-date],[data-time-slot]');if(!dest)return;
  const date=dest.dataset.date||dest.dataset.timeSlot;if(!date)return;const id=p.event.dataset.eventRef,occ=p.event.dataset.eventDate;
  let minutes=Number(dest.dataset.minutes);
  if(p.resize){
    const event=icalRuntime.data.events.find(x=>x.id===id),current=event?.overrides?.[occ]?{...event,...event.overrides[occ]}:event;if(!event||!current)return;
    const hours=p.event.closest('.ical-hours'),rect=hours?.getBoundingClientRect();if(!rect)return;
    const end=Math.max(icalMinutes(current.startTime)+15,Math.round((e.clientY-rect.top)/rect.height*1440/15)*15),endDate=icalKey(icalAddDays(icalDate(date),Math.floor(end/1440))),endTime=String(Math.floor(end/60)%24).padStart(2,'0')+':'+String(end%60).padStart(2,'0');
    if(event.recurrence?.freq!=='never'){event.overrides=event.overrides||{};event.overrides[occ]={...current,endDate,endTime};}else{event.endDate=endDate;event.endTime=endTime;}icalRender();return;
  }
  if(!Number.isFinite(minutes)){const hours=dest.closest('.ical-hours'),rect=hours?.getBoundingClientRect();if(rect)minutes=Math.max(0,Math.min(1439,Math.round((e.clientY-rect.top)/rect.height*1440/15)*15));}
  icalMoveEvent(id,occ,date,minutes);
}
function icalClick(e){
  if(!e.target.closest('input,textarea,select')){try{icalRuntime.root.focus({preventScroll:true});}catch{}}
  const openPopover=icalRuntime.root.querySelector('.ical-calendar-popover');if(openPopover&&!e.target.closest('.ical-calendar-popover')&&!e.target.closest('[data-ical-action="calendars"]'))icalCloseModal();
  if(e.target.matches('[data-context-dismiss]')){icalCloseModal();return;}
  const action=e.target.closest('[data-ical-action]');if(action){const a=action.dataset.icalAction;if(a==='prev')icalChangePeriod(-1);else if(a==='next')icalChangePeriod(1);else if(a==='today'){icalRuntime.date=icalToday();icalRender();}else if(a==='new')icalOpenEvent(null,icalRuntime.date);else if(a==='calendars')icalShowCalendars();else if(a==='new-calendar')icalNewCalendar();else if(a==='close-popover')icalCloseModal();else if(a==='new-reminder')icalNewReminder();e.preventDefault();return;}
  const view=e.target.closest('[data-ical-view]');if(view){icalRuntime.view=view.dataset.icalView;icalRender();return;}
  if(e.target.matches('[data-ical-close-modal]')){icalCloseModal();return;}
  const ctxEdit=e.target.closest('[data-context-edit]');if(ctxEdit){icalCloseModal();icalOpenEvent(ctxEdit.dataset.contextEdit,ctxEdit.dataset.contextDate);return;}
  const ctxDup=e.target.closest('[data-context-duplicate]');if(ctxDup){icalCloseModal();icalOpenEvent(ctxDup.dataset.contextDuplicate,ctxDup.dataset.contextDate,undefined,true);return;}
  const ctxDel=e.target.closest('[data-context-delete]');if(ctxDel){icalCloseModal();icalDeleteEvent(ctxDel.dataset.contextDelete,ctxDel.dataset.contextDate,'series');return;}
  const del=e.target.closest('[data-ical-delete]');if(del){const form=icalRuntime.root.querySelector('[data-ical-event-form]'),scope=String(form?.elements.scope?.value||'series');icalDeleteEvent(del.dataset.icalDelete,del.dataset.deleteDate,scope);return;}
  const event=e.target.closest('[data-event-ref]');if(event){if(event.dataset.icalGoDate){icalRuntime.date=event.dataset.icalGoDate;icalRuntime.view='day';const search=icalRuntime.root.querySelector('[data-ical-search]');if(search)search.value='';icalRuntime.selectedEvent={id:event.dataset.eventRef,date:event.dataset.eventDate,official:event.dataset.eventSource==='official'};icalRender();return;}icalRuntime.selectedEvent={id:event.dataset.eventRef,date:event.dataset.eventDate,official:event.dataset.eventSource==='official'};icalRuntime.root.querySelectorAll('.ical-event.is-selected').forEach(x=>x.classList.remove('is-selected'));if(event.classList.contains('ical-event'))event.classList.add('is-selected');return;}
  const date=e.target.closest('[data-ical-date]');if(date){icalRuntime.date=date.dataset.icalDate;icalRender();return;}
  const month=e.target.closest('[data-ical-month]');if(month){const d=icalDate(icalRuntime.date);d.setMonth(+month.dataset.icalMonth,1);icalRuntime.view='month';icalRuntime.date=icalKey(d);icalRender();return;}
  const toggle=e.target.closest('[data-reminder-toggle]');if(toggle){const r=icalRuntime.data.reminders.find(x=>x.id===toggle.dataset.reminderToggle);if(r){r.completed=toggle.checked;icalRender();}return;}
  const remDel=e.target.closest('[data-reminder-delete]');if(remDel){icalRuntime.data.reminders=icalRuntime.data.reminders.filter(x=>x.id!==remDel.dataset.reminderDelete);icalRender();return;}
  const remEdit=e.target.closest('[data-reminder-edit]');if(remEdit){icalOpenReminder(remEdit.dataset.reminderEdit);return;}
  const vis=e.target.closest('[data-calendar-visible]');if(vis){const id=vis.dataset.calendarVisible;if(id===ICAL_OFFICIAL_CALENDAR_ID){icalRuntime.data.preferences.officialEventsVisible=!icalRuntime.data.preferences.officialEventsVisible;}else{let selected=icalRuntime.data.selectedCalendars||icalRuntime.data.calendars.filter(c=>c.visible).map(c=>c.id);selected=selected.includes(id)?selected.filter(x=>x!==id):selected.concat(id);icalRuntime.data.selectedCalendars=selected;icalRuntime.data.calendars.forEach(c=>c.visible=selected.includes(c.id));}icalSave();icalRender();icalShowCalendars();return;}
  const reminderDelete=e.target.closest('[data-reminder-form-delete]');if(reminderDelete){icalRuntime.data.reminders=icalRuntime.data.reminders.filter(r=>r.id!==reminderDelete.dataset.reminderFormDelete);icalCloseModal();icalRender();return;}
  const rename=e.target.closest('[data-calendar-rename]');if(rename){const c=icalCal(rename.dataset.calendarRename),n=c&&prompt(icalT('calendarName'),c.name);if(n?.trim()){c.name=n.trim().slice(0,80);icalSave();icalShowCalendars();}return;}
  const remove=e.target.closest('[data-calendar-delete]');if(remove){icalRemoveCalendar(remove.dataset.calendarDelete);return;}
  const def=e.target.closest('[data-calendar-default]');if(def){icalRuntime.data.preferences.defaultCalendarId=def.value;icalSave();}
}
function icalDblClick(e){const event=e.target.closest('[data-event-ref]');if(event){if(event.dataset.eventSource==='official')icalShowOfficialDetails(event.dataset.eventRef,event.dataset.eventDate);else icalOpenEvent(event.dataset.eventRef,event.dataset.eventDate);return;}const cell=e.target.closest('[data-time-slot],.ical-month-cell');if(!cell)return;icalOpenEvent(null,cell.dataset.date||cell.dataset.timeSlot||icalRuntime.date,Number.isFinite(+cell.dataset.minutes)?+cell.dataset.minutes:undefined);}
function icalSubmit(e){const reminder=e.target.closest('[data-ical-reminder-form]');if(reminder){e.preventDefault();icalSaveReminder(reminder);return;}const form=e.target.closest('[data-ical-event-form]');if(form){e.preventDefault();icalSaveEvent(form,e.submitter);}}
function icalSearch(e){
  const input=e.target;if(!input.matches('[data-ical-search]'))return;const q=input.value,stage=icalRuntime.root.querySelector('[data-ical-stage]');
  stage.innerHTML=q.trim()?icalSearchView(q):icalRuntime.view==='day'?icalDayView(icalDate(icalRuntime.date)):icalRuntime.view==='week'?icalWeekView(icalDate(icalRuntime.date)):icalRuntime.view==='month'?icalMonthView(icalDate(icalRuntime.date)):icalYearView(icalDate(icalRuntime.date));
}
function icalKeydown(e){
  if(!icalRuntime||!icalRuntime.win.classList.contains('active'))return;
  if(e.key==='Escape'){if(icalRuntime.root.querySelector('.ical-modal-backdrop,.ical-calendar-popover')){icalCloseModal();e.preventDefault();}return;}
  if(e.target.closest('input,textarea,select,[contenteditable="true"]'))return;
  if(e.key==='ArrowLeft'){icalChangePeriod(-1);e.preventDefault();}else if(e.key==='ArrowRight'){icalChangePeriod(1);e.preventDefault();}
  else if((e.key==='Delete'||e.key==='Backspace')&&icalRuntime.selectedEvent&&!icalRuntime.selectedEvent.official){icalDeleteEvent(icalRuntime.selectedEvent.id,icalRuntime.selectedEvent.date,'series');e.preventDefault();}
}
function icalContext(e){
  const event=e.target.closest('[data-event-ref]');if(!event)return;e.preventDefault();if(event.dataset.eventSource==='official')return;const left=Math.min(e.clientX,innerWidth-175),top=Math.min(e.clientY,innerHeight-120),id=icalEsc(event.dataset.eventRef),date=icalEsc(event.dataset.eventDate);
  icalRuntime.root.querySelector('[data-ical-overlay-host]').innerHTML='<div class="ical-context-backdrop" data-context-dismiss><div class="ical-context-menu" style="left:'+left+'px;top:'+top+'px"><button data-context-edit="'+id+'" data-context-date="'+date+'">'+icalT('edit')+'</button><button data-context-duplicate="'+id+'" data-context-date="'+date+'">'+icalT('duplicate')+'</button><button data-context-delete="'+id+'" data-context-date="'+date+'">'+icalT('delete')+'</button></div></div>';
}
function icalChangeInput(e){const target=e.target;if(target.matches('[data-calendar-color]')){const cal=icalCal(target.dataset.calendarColor);if(cal){cal.color=target.value;icalSave();icalRender();}}else if(target.matches('[data-calendar-default]')){icalRuntime.data.preferences.defaultCalendarId=target.value;icalSave();}}
function icalAnnounce(title,body){
  if('Notification'in window&&Notification.permission==='granted')new Notification(title,{body});
  else{const toast=icalRuntime.root.querySelector('[data-ical-toast]');if(toast){toast.textContent=title+' — '+body;toast.classList.add('is-visible');clearTimeout(icalRuntime.toastTimer);icalRuntime.toastTimer=setTimeout(()=>toast.classList.remove('is-visible'),5000);}}
}
function icalCheckAlerts(){
  if(!icalRuntime)return;const now=new Date(),items=icalOccurrences(icalKey(now),icalKey(icalAddDays(now,2)));
  items.forEach(e=>{
    if(e.alert<0||e.allDay)return;const day=icalDate(e.startDate||e.occurrenceDate),p=e.startTime.split(':').map(Number),start=new Date(day.getFullYear(),day.getMonth(),day.getDate(),p[0]||0,p[1]||0),fireAt=start.getTime()-e.alert*60000,key=e.baseId+'@'+e.occurrenceDate+'@'+e.alert;
    if(fireAt>Date.now()+30000||fireAt<Date.now()-30000||icalRuntime.data.firedAlerts.includes(key))return;
    icalRuntime.data.firedAlerts.push(key);icalRuntime.data.firedAlerts=icalRuntime.data.firedAlerts.slice(-1000);icalSave();
    const body=(e.location?e.location+' · ':'')+icalFmtDate(e.startDate||e.occurrenceDate,{weekday:'long',month:'long',day:'numeric'})+' '+icalFmtTime(e.startTime);
    icalAnnounce(e.title,body);
  });
  icalRuntime.data.reminders.filter(r=>!r.completed&&r.date&&r.time).forEach(r=>{const d=icalDate(r.date),p=r.time.split(':').map(Number),fireAt=new Date(d.getFullYear(),d.getMonth(),d.getDate(),p[0]||0,p[1]||0).getTime(),key='reminder@'+r.id+'@'+r.date+'@'+r.time;if(fireAt>Date.now()+30000||fireAt<Date.now()-30000||icalRuntime.data.firedAlerts.includes(key))return;icalRuntime.data.firedAlerts.push(key);icalRuntime.data.firedAlerts=icalRuntime.data.firedAlerts.slice(-1000);icalSave();icalAnnounce(r.title,icalFmtDate(r.date,{weekday:'long',month:'long',day:'numeric'})+' '+icalFmtTime(r.time));});
}
function initICalWindow(win){
  if(!win||!win.querySelector('[data-ical-app]'))return;
  if(icalRuntime?.dispose)icalRuntime.dispose();
  const root=win.querySelector('[data-ical-app]'),osTheme=getCurrentOsThemeChoice();
  root.classList.remove('ical-bliss98','ical-blissos');
  if(osTheme==='bliss98'||osTheme==='blissos')root.classList.add('ical-'+osTheme);
  const leftHost=root.querySelector('[data-ical-controls="left"]'),rightHost=root.querySelector('[data-ical-controls="right"]');
  const controls=Array.from(win.querySelectorAll('.title-controls .wctl'));
  leftHost?.replaceChildren();
  rightHost?.replaceChildren();
  const placeControls=(host,buttons)=>{
    if(!host||!buttons.length)return;
    const group=document.createElement('div');
    group.className='title-controls ical-window-controls';
    buttons.forEach(button=>group.appendChild(button));
    host.appendChild(group);
  };
  const closeControl=controls.find(button=>button.dataset.action==='close');
  const otherControls=controls.filter(button=>button.dataset.action!=='close');
  if(osTheme==='bliss98'){
    placeControls(rightHost,controls);
  }else if(osTheme==='blissos'){
    placeControls(leftHost,closeControl?[closeControl]:[]);
    placeControls(rightHost,otherControls);
  }else{
    placeControls(leftHost,controls);
  }
  const toolbar=root.querySelector('.ical-toolbar'),search=root.querySelector('.ical-search');
  if(toolbar&&!root.querySelector('.ical-navigation')){const nav=document.createElement('div');nav.className='ical-navigation aqua-ui-material-navigation aqua-ui-material-leather';nav.innerHTML='<button class="aqua-ui-material-leather" data-ical-action="prev" aria-label="'+icalT('previous')+'">‹</button><button class="aqua-ui-material-leather" data-ical-action="today">'+icalT('today')+'</button><button class="aqua-ui-material-leather" data-ical-action="next" aria-label="'+icalT('next')+'">›</button>';toolbar.insertBefore(nav,search);}
  if(!root.querySelector('[data-ical-toast]')){const toast=document.createElement('div');toast.className='ical-toast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');toast.dataset.icalToast='';root.appendChild(toast);}
  root.tabIndex=0;const data=icalLoad();root.classList.toggle('is-mobile-agenda',!!state.isMobile);icalRuntime={win,root,data,view:state.isMobile?'day':data.preferences.view,date:data.preferences.date,searchReturnView:'',pointer:null,timer:null};
  root.addEventListener('click',icalClick);root.addEventListener('dblclick',icalDblClick);root.addEventListener('submit',icalSubmit);root.addEventListener('input',icalSearch);root.addEventListener('change',icalChangeInput);root.addEventListener('contextmenu',icalContext);root.addEventListener('pointerdown',icalPointerDown);
  document.addEventListener('pointermove',icalPointerMove,{passive:false});document.addEventListener('pointerup',icalPointerUp);document.addEventListener('pointercancel',icalPointerUp);win.addEventListener('keydown',icalKeydown);
  const runtime=icalRuntime;runtime.timer=setInterval(()=>{if(!win.isConnected)return;const now=win.querySelector('.ical-now-line');if(now){const d=new Date();now.style.top=((d.getHours()*60+d.getMinutes())/1440*2400)+'px';}icalCheckAlerts();},30000);
  runtime.dispose=()=>{root.removeEventListener('click',icalClick);root.removeEventListener('dblclick',icalDblClick);root.removeEventListener('submit',icalSubmit);root.removeEventListener('input',icalSearch);root.removeEventListener('change',icalChangeInput);root.removeEventListener('contextmenu',icalContext);root.removeEventListener('pointerdown',icalPointerDown);document.removeEventListener('pointermove',icalPointerMove);document.removeEventListener('pointerup',icalPointerUp);document.removeEventListener('pointercancel',icalPointerUp);win.removeEventListener('keydown',icalKeydown);clearInterval(runtime.timer);clearTimeout(runtime.toastTimer);if(icalRuntime===runtime)icalRuntime=null;};
  icalRender();
}
function disposeICalWindow(win){if(icalRuntime&&(!win||icalRuntime.win===win)){icalSave();icalRuntime.dispose?.();}}

function refreshICalLanguage(win){
  if(!icalRuntime || icalRuntime.win !== win) return;
  const root = icalRuntime.root;
  const setLabel = (selector, key) => {
    const element = root.querySelector(selector);
    if(element) element.textContent = icalT(key);
  };
  setLabel('[data-ical-action="calendars"]', 'calendars');
  setLabel('[data-ical-action="today"]', 'today');
  for(const view of ['day', 'week', 'month', 'year']){
    setLabel(`[data-ical-view="${view}"]`, view);
  }
  const add = root.querySelector('[data-ical-action="new"]');
  if(add) add.setAttribute('aria-label', icalT('add'));
  const search = root.querySelector('[data-ical-search]');
  if(search){
    search.placeholder = icalT('search');
    search.setAttribute('aria-label', icalT('search'));
  }
  const prev = root.querySelector('[data-ical-action="prev"]');
  const next = root.querySelector('[data-ical-action="next"]');
  if(prev) prev.setAttribute('aria-label', icalT('previous'));
  if(next) next.setAttribute('aria-label', icalT('next'));
  icalRender();
}
