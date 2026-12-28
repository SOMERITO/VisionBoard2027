(() => {
"use strict";
const api=window.VisionBoard;
if(!api){console.error("VisionBoard core no disponible");return;}
const ext=window.VisionBoardExtensions={navItems:[],pageInfo:{},renderers:{}};
ext.pageInfo.more=["NAVEGACIÓN","Todos tus espacios.","Abre cualquier módulo desde esta pantalla."];
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=api.escapeHTML,uid=api.uid,today=api.today,localISO=api.localISO,dateText=api.dateText,monthText=api.monthText,money=api.money,icon=api.icon,field=api.field,formActions=api.formActions,cardTitle=api.cardTitle,metricCard=api.metricCard,progressBar=api.progressBar,emptyState=api.emptyState,toast=api.toast;
const safeUrl=value=>/^https?:\/\//i.test(String(value||""))?esc(value):"#";
const MONTHS=["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const CATEGORIES=["Vivienda","Alimentación","Transporte","Salud","Educación","Ocio","Servicios","Compras","Familia","Otros"];
const DEFAULTS={
  budgets:[],subscriptions:[],goalDetails:{},
  calendar:[],courses:[],studySessions:[],activities:[],sleepLogs:[],journal:[],trips:[],milestones:[],
  habitReasons:{},habitRewards:{},habitSkipNotes:{},notifications:{enabled:false},
  visionBoard:{quotes:[]},cloudMeta:{}
};
const state=api.getState();
function data(){state.extensions=state.extensions||{};Object.keys(DEFAULTS).forEach(k=>{if(state.extensions[k]===undefined)state.extensions[k]=JSON.parse(JSON.stringify(DEFAULTS[k]));});return state.extensions;}
data();
function save(){api.queueSave();}
function refresh(){api.render();}
function addNav(id,label,ico,group){ext.navItems.push({id,label,icon:ico||"grid",group:group||"TU VIDA EN EQUILIBRIO"});ext.pageInfo[id]=[group||"TU VIDA EN EQUILIBRIO",label+".","Organiza esta parte de tu vida con intención y seguimiento."];}
[
  ["calendar","Calendario","calendar"],
  ["learning","Aprendizaje","book"],
  ["wellness","Bienestar","sun"],
  ["journal","Diario personal","feather"],
  ["travel","Viajes y experiencias","image"],
  ["milestones","Hitos y logros","target"],
  ["evolution","Mi evolución","trend"],
  ["sync","Cuenta y sincronización","settings"],
  ["notifications","Recordatorios","check"]
].forEach(x=>addNav(x[0],x[1],x[2]));
function pageHead(kicker,title,desc){return '<div class="page-head"><div><div class="eyebrow">'+kicker+'</div><h1 class="page-title">'+title+'</h1><p class="page-description">'+desc+'</p></div><div class="date-label">'+new Intl.DateTimeFormat("es-PE",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date())+'</div></div>';}
function section(title,kicker,body,action){return '<section class="card ext-card">'+cardTitle(title,kicker,action||"")+body+'</section>';}
function extModal(title,form,body){const old=$(".modal-backdrop");if(old)old.remove();const n=document.createElement("div");n.className="modal-backdrop";n.innerHTML='<section class="modal" role="dialog" aria-modal="true"><div class="modal-head"><h2>'+title+'</h2><button class="modal-close" data-ext-action="close">×</button></div>'+body+'</section>';n.addEventListener("click",e=>{if(e.target===n)n.remove();});document.body.appendChild(n);const first=$("input,textarea,select",n);if(first)first.focus();}
function options(items,current){return items.map(x=>'<option value="'+esc(x.value)+'" '+(String(current)===String(x.value)?"selected":"")+'>'+esc(x.label)+'</option>').join("");}
function selectField(label,name,current,items){return '<div class="field"><label for="'+name+'">'+label+'</label><select id="'+name+'" name="'+name+'">'+options(items,current)+'</select></div>';}
function textField(label,name,value,placeholder,type){return field(label,name,value,{type:type||"text",placeholder:placeholder||""});}
function extForm(label,fields){return '<form data-ext-form="'+label+'"><div class="form-grid">'+fields+'</div>'+formActions("Guardar")+'</form>';}
function emptyStateExt(title,copy,action,label){return '<div class="empty"><strong>'+title+'</strong>'+copy+'<div class="mt-12"><button class="btn btn-secondary btn-small" data-ext-action="'+action+'">'+label+'</button></div></div>';}
function progress(value){return '<div class="progress"><span style="width:'+Math.max(0,Math.min(100,Number(value)||0))+'%"></span></div>';}
function pct(a,b){return b?Math.round(a/b*100):0;}
function confirmDelete(type,id){if(!confirm("¿Eliminar este registro?"))return false;const d=data();if(Array.isArray(d[type]))d[type]=d[type].filter(x=>x.id!==id);save();refresh();return true;}
function monthKey(date){return String(date||today()).slice(0,7);}
function currentMonth(){return state.ui.extMonth||monthKey(today());}
function setMonth(value){state.ui.extMonth=value;save();refresh();}
function currencyField(label,name,value){return field(label,name,value,{type:"number",min:0,step:"0.01"});}
function itemCard(title,meta,detail,actions){return '<article class="review-card"><div class="card-title-row"><h3>'+title+'</h3>'+meta+'</div>'+detail+(actions||"")+'</article>';}
function formDate(name,value){return field("Fecha",name,value||today(),{type:"date"});}
function openAddTransaction(){extModal("Nuevo movimiento","entry",extForm("transaction",
  field("Concepto","description","",{full:true,required:true,placeholder:"Ej. Supermercado, sueldo, transporte"})+
  selectField("Tipo","type","expense",[{value:"income",label:"Ingreso"},{value:"expense",label:"Gasto"},{value:"saving",label:"Ahorro"}])+
  selectField("Categoría","category","Otros",CATEGORIES.map(x=>({value:x,label:x})))+
  currencyField("Importe (S/)","amount","")+
  formDate("date",today())+
  field("Nota","note","",{placeholder:"Detalle opcional"})
));}
function openBudget(){extModal("Nuevo presupuesto","budget",extForm("budget",
  selectField("Categoría","category","Alimentación",CATEGORIES.map(x=>({value:x,label:x})))+
  currencyField("Límite mensual (S/)","limit","")+
  field("Mes","month",currentMonth(),{type:"month"})
));}
function openDebt(){extModal("Añadir deuda o compromiso","debt",extForm("debt",
  field("Concepto","name","",{full:true,required:true,placeholder:"Ej. Tarjeta, préstamo o compra en cuotas"})+
  currencyField("Importe pendiente (S/)","amount","")+
  field("Nota","note","",{full:true,placeholder:"Fecha de vencimiento o detalle opcional"})
));}
function openSubscription(){extModal("Nueva suscripción","subscription",extForm("subscription",
  field("Nombre del servicio","name","",{full:true,required:true,placeholder:"Ej. Internet, streaming, gimnasio"})+
  currencyField("Importe (S/)","amount","")+
  selectField("Frecuencia","frequency","monthly",[{value:"weekly",label:"Semanal"},{value:"monthly",label:"Mensual"},{value:"quarterly",label:"Trimestral"},{value:"yearly",label:"Anual"}])+
  field("Próximo pago","nextDate",today(),{type:"date"})+
  selectField("Categoría","category","Servicios",CATEGORIES.map(x=>({value:x,label:x})))
));}
function openEvent(){extModal("Nuevo evento o bloque de tiempo","event",extForm("event",
  field("Nombre","title","",{full:true,required:true,placeholder:"Ej. Entrenamiento, cita, estudio..."})+
  formDate("date",today())+
  field("Hora de inicio","start","08:00",{type:"time"})+
  field("Hora de fin","end","09:00",{type:"time"})+
  selectField("Tipo","type","personal",[{value:"personal",label:"Personal"},{value:"work",label:"Trabajo"},{value:"study",label:"Estudio"},{value:"health",label:"Bienestar"},{value:"family",label:"Familia"},{value:"other",label:"Otro"}])+
  selectField("Prioridad","priority","Media",[{value:"Alta",label:"Alta"},{value:"Media",label:"Media"},{value:"Baja",label:"Baja"}])+
  field("Nota","note","",{full:true,placeholder:"Detalle opcional"})
));}
function openCourse(){extModal("Añadir curso o habilidad","course",extForm("course",
  field("Nombre","name","",{full:true,required:true,placeholder:"Ej. Excel avanzado"})+
  field("Plataforma o institución","provider","",{placeholder:"Dónde lo estudias"})+
  field("Fecha objetivo","dueDate","",{type:"date"})+
  field("Horas estimadas","hours",0,{type:"number",min:0,step:1})+
  field("Progreso inicial (%)","progress",0,{type:"number",min:0,max:100})+
  field("Notas","notes","",{type:"textarea",full:true})
));}
function openStudySession(){extModal("Registrar sesión de estudio","study",extForm("study",
  selectField("Curso","courseId",data().courses[0]?.id||"",data().courses.map(c=>({value:c.id,label:c.name})))+
  formDate("date",today())+
  field("Duración (minutos)","minutes",30,{type:"number",min:1})+
  field("Tema trabajado","topic","",{placeholder:"Tema o unidad"})+
  field("Aprendizaje clave","lesson","",{type:"textarea",full:true})
));}
function openActivity(){extModal("Registrar actividad","activity",extForm("activity",
  selectField("Tipo","type","exercise",[{value:"exercise",label:"Ejercicio"},{value:"walk",label:"Caminata"},{value:"mobility",label:"Movilidad"},{value:"meditation",label:"Meditación"},{value:"other",label:"Otro"}])+
  formDate("date",today())+
  field("Duración (minutos)","minutes",30,{type:"number",min:1})+
  field("Detalle","note","",{full:true,placeholder:"Cómo te fue, distancia, intensidad..."})
));}
function openSleep(){extModal("Registrar descanso","sleep",extForm("sleep",
  formDate("date",today())+
  field("Horas dormidas","hours",7,{type:"number",min:0,max:24,step:0.25})+
  selectField("Calidad percibida","quality","Buena",["Muy buena","Buena","Regular","Mala"].map(x=>({value:x,label:x})))+
  field("Nota","note","",{full:true,placeholder:"Observaciones opcionales"})
));}
function openJournal(){extModal("Nueva entrada del diario","journal",extForm("journal",
  formDate("date",today())+
  selectField("¿Cómo te sentiste?","mood","Bien",["Muy bien","Bien","Neutral","Estresado","Triste","Agradecido","Motivado"].map(x=>({value:x,label:x})))+
  field("Título","title","",{full:true,placeholder:"Un título para este momento"})+
  field("Tu reflexión","body","",{type:"textarea",full:true,required:true,placeholder:"Escribe libremente..."})+
  field("Algo por lo que agradezco","gratitude","",{type:"textarea",full:true})
));}
function openTrip(){extModal("Añadir viaje o experiencia","trip",extForm("trip",
  field("Destino o experiencia","destination","",{full:true,required:true,placeholder:"Ej. Cusco, aprender buceo..."})+
  field("Fecha de inicio","startDate","",{type:"date"})+
  field("Fecha de fin","endDate","",{type:"date"})+
  currencyField("Presupuesto estimado (S/)","budget","")+
  selectField("Estado","status","wishlist",[{value:"wishlist",label:"Algún día"},{value:"planned",label:"Planificado"},{value:"done",label:"Realizado"}])+
  field("Notas","notes","",{type:"textarea",full:true})
));}
function openMilestone(){extModal("Registrar un hito","milestone",extForm("milestone",
  field("Logro o acontecimiento","title","",{full:true,required:true,placeholder:"Ej. Terminé una certificación"})+
  formDate("date",today())+
  selectField("Área","area","Personal",["Personal","Profesional","Finanzas","Formación","Bienestar","Familia","Viajes","Bomberos","Otros"].map(x=>({value:x,label:x})))+
  field("¿Por qué es importante?","description","",{type:"textarea",full:true})
));}
function getMonthExpenses(month){return state.finances.entries.filter(e=>e.type==="expense"&&String(e.date||"").startsWith(month));}
function renderFinance(){
 const d=data(),f=state.finances,month=currentMonth(),entries=state.finances.entries.filter(e=>String(e.date||"").startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date));
 const totals={income:0,expense:0,saving:0};entries.forEach(e=>{if(totals[e.type]!==undefined)totals[e.type]+=Number(e.amount)||0;});
 const budgets=d.budgets.filter(b=>b.month===month);
 const budgetHTML=budgets.length?budgets.map(b=>{const spent=getMonthExpenses(month).filter(e=>(e.category||"Otros")===b.category).reduce((a,e)=>a+Number(e.amount||0),0);const ratio=pct(spent,b.limit);return '<div class="budget-row"><div class="budget-row-head"><strong>'+esc(b.category)+'</strong><span>'+money(spent)+' / '+money(b.limit)+'</span></div>'+progress(Math.min(100,ratio))+'<div class="small muted mt-12">'+(spent>b.limit?"Superaste el límite por "+money(spent-b.limit):"Disponible: "+money(b.limit-spent))+'</div><button class="delete-btn" data-ext-delete="budgets" data-id="'+b.id+'">Eliminar presupuesto</button></div>';}).join(""):emptyStateExt("Aún no hay presupuestos","Define límites por categoría para controlar tu gasto.","new-budget","Crear presupuesto");
 const subscriptions=d.subscriptions.length?d.subscriptions.map(s=>'<div class="goal-row"><div><div class="goal-name">'+esc(s.name)+'</div><div class="goal-meta">'+esc(s.category)+' · '+esc(s.frequency)+' · Próximo pago '+dateText(s.nextDate)+'</div></div><div class="inline-actions"><strong>'+money(s.amount)+'</strong><button class="delete-btn" data-ext-delete="subscriptions" data-id="'+s.id+'">Eliminar</button></div></div>').join(""):emptyStateExt("Sin pagos recurrentes","Registra servicios, membresías y suscripciones para recordar sus vencimientos.","new-subscription","Añadir suscripción");
 const rows=entries.length?'<div class="table-wrap"><table class="data-table"><thead><tr><th>Movimiento</th><th>Categoría</th><th>Fecha</th><th>Tipo</th><th>Importe</th><th></th></tr></thead><tbody>'+entries.map(e=>'<tr><td>'+esc(e.description)+'</td><td>'+esc(e.category||"Otros")+'</td><td>'+dateText(e.date)+'</td><td>'+({income:"Ingreso",expense:"Gasto",saving:"Ahorro"}[e.type]||e.type)+'</td><td class="'+(e.type==="income"?"amount-positive":e.type==="expense"?"amount-negative":"")+'">'+money(e.amount)+'</td><td><button class="delete-btn" data-ext-delete="entries" data-id="'+e.id+'">Eliminar</button></td></tr>').join("")+'</tbody></table></div>':emptyStateExt("Sin movimientos este mes","Registra tus movimientos para construir tu panorama financiero.","new-transaction","Registrar movimiento");
 const categories=CATEGORIES.map(cat=>{const v=getMonthExpenses(month).filter(e=>(e.category||"Otros")===cat).reduce((a,e)=>a+Number(e.amount||0),0);return {cat,v};}).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
 return pageHead("FINANZAS 2.0","Tu dinero con más claridad.","Control mensual de ingresos, gastos, ahorros, presupuestos, deudas y pagos recurrentes.")+
 '<div class="ext-toolbar"><div class="month-controls"><button data-ext-month="-1">'+icon("chevronLeft")+'</button><strong>'+esc(monthText(month))+'</strong><button data-ext-month="1">'+icon("chevronRight")+'</button></div><div class="inline-actions"><button class="btn btn-secondary btn-small" data-ext-action="new-budget">'+icon("plus")+' Presupuesto</button><button class="btn btn-small" data-ext-action="new-transaction">'+icon("plus")+' Movimiento</button></div></div>'+
 '<div class="grid grid-4">'+metricCard("Ingresos",money(totals.income),"en el mes seleccionado","trend")+metricCard("Gastos",money(totals.expense),"en el mes seleccionado","wallet")+metricCard("Ahorro",money(totals.saving),"registrado en el mes","target")+metricCard("Balance",money(totals.income-totals.expense-totals.saving),"ingresos menos gastos y ahorro","grid")+'</div>'+
 '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Presupuestos por categoría","CONTROL DE GASTO",'<button class="link-btn" data-ext-action="new-budget">Añadir →</button>')+budgetHTML+'</div><div class="card">'+cardTitle("¿A dónde se va el dinero?","GASTOS POR CATEGORÍA")+(categories.length?categories.map(c=>'<div class="budget-row"><div class="budget-row-head"><strong>'+esc(c.cat)+'</strong><span>'+money(c.v)+'</span></div>'+progress(pct(c.v,totals.expense))+'</div>').join(""):emptyState("Sin datos para graficar","Añade gastos con categorías para ver su distribución."))+'</div></div>'+
 '<div class="card section-space">'+cardTitle("Movimientos del mes","REGISTRO FINANCIERO")+'<div class="inline-actions mb-12"><button class="btn btn-small" data-ext-action="new-transaction">Añadir movimiento</button><button class="btn btn-secondary btn-small" data-ext-action="new-debt">Añadir deuda</button></div>'+rows+'</div>'+
 '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Suscripciones y pagos","GASTOS RECURRENTES",'<button class="link-btn" data-ext-action="new-subscription">Añadir →</button>')+subscriptions+'</div><div class="card">'+cardTitle("Deudas pendientes","COMPROMISOS FINANCIEROS")+(f.debts.length?f.debts.map(b=>'<div class="goal-row"><div><strong>'+esc(b.name)+'</strong><div class="goal-meta">'+esc(b.note||"")+'</div></div><div class="inline-actions">'+money(b.amount)+'<button class="delete-btn" data-ext-delete="debts" data-id="'+b.id+'">×</button></div></div>').join(""):emptyState("Sin deudas registradas","Añade compromisos para seguir su saldo."))+'</div></div>';
}
function visionBoardMarkup(editable=true){
 const images=(state.vision.images||[]).slice(),quotes=(data().visionBoard.quotes||[]).slice();
 const items=images.concat(quotes).sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
 const rotations=[-1.2,1.1,-.7,1.4,-1,.8];
 return items.map((item,index)=>{
  const rotation=rotations[index%rotations.length];
  const layout='--board-order:'+index+';--board-tilt:'+rotation+'deg';
  if(Object.prototype.hasOwnProperty.call(item,"data")){
   return '<article class="vision-tile collage-item" '+(editable?'draggable="true" data-board-item="'+esc(item.id)+'"':"")+' data-image-width="'+(item.width||"")+'" data-image-height="'+(item.height||"")+'" style="'+layout+'">'+
    '<button type="button" class="vision-image-open" data-ext-action="preview-vision-image" data-id="'+esc(item.id)+'" aria-label="Ver fotografía completa"><img src="'+item.data+'" width="'+(item.width||"")+'" height="'+(item.height||"")+'" alt="'+esc(item.caption||item.category||"Fotografía de mi visión")+'"><span class="vision-image-hint">Ver fotografía completa</span></button>'+
    '<div class="vision-tile-caption">'+esc(item.caption||"")+'</div>'+
    (editable?'<button class="size-toggle vision-category-toggle" data-ext-action="categorize-image" data-id="'+esc(item.id)+'">Categoría</button><button class="photo-remove" data-ext-delete-image="'+esc(item.id)+'" aria-label="Eliminar fotografía">×</button>':"")+
   '</article>';
  }
  return '<article class="vision-quote collage-item" '+(editable?'draggable="true" data-board-quote="'+esc(item.id)+'"':"")+' style="'+layout+'"><div class="vision-quote-cat">'+esc(item.category||"Mi visión")+'</div><p>'+esc(item.text)+'</p>'+(editable?'<button class="delete-btn" data-ext-delete-quote="'+esc(item.id)+'">Eliminar</button>':"")+'</article>';
 }).join("");
}
function openVisionBoard(){
 const images=state.vision.images||[],quotes=data().visionBoard.quotes||[],node=document.createElement("div");
 node.className="vision-board-fullscreen";
 node.innerHTML='<div class="vision-board-fullscreen-panel" role="dialog" aria-modal="true" aria-label="Vision board completo">'+
  '<header class="vision-board-fullscreen-header"><div><div class="eyebrow">TU TABLERO VISUAL · 2027</div><h2>La vida que quieres construir.</h2><p>'+images.length+' fotografías · '+quotes.length+' frases</p></div><button class="vision-board-close" type="button" data-ext-action="close-full-board" aria-label="Cerrar vision board">×</button></header>'+
  '<div class="vision-board-fullscreen-body"><div class="vision-board-grid vision-board-grid-full">'+visionBoardMarkup(false)+'</div></div></div>';
 node.addEventListener("click",event=>{if(event.target===node)node.remove();});
 document.body.appendChild(node);node.querySelector("[data-ext-action='close-full-board']")?.focus();requestAnimationFrame(()=>api.reflowVisionBoards?.());
}
function openVisionImage(id){
 const item=(state.vision.images||[]).find(image=>image.id===id);if(!item)return;
 const viewer=document.createElement("div");viewer.className="vision-image-viewer";
 viewer.innerHTML='<button type="button" class="vision-image-close" data-ext-action="close-vision-image" aria-label="Cerrar fotografía">×</button><figure><img src="'+item.data+'" alt="'+esc(item.caption||item.category||"Fotografía de mi vision board")+'"><figcaption>'+esc(item.caption||item.category||"Mi visión")+'</figcaption></figure>';
 viewer.addEventListener("click",event=>{if(!event.target.closest("img"))viewer.remove();});
 document.body.appendChild(viewer);viewer.querySelector(".vision-image-close")?.focus();
}
function shuffleVisionPhotos(){
 const photos=state.vision.images||[];
 if(photos.length<2){toast("Necesitas al menos dos fotografías para mezclarlas.",true);return;}
 const photoIds=new Set(photos.map(photo=>photo.id));
 const items=(data().visionBoard.quotes||[]).concat(photos).sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
 const slots=[],photoSequence=[];
 items.forEach((item,index)=>{if(photoIds.has(item.id)){slots.push(index);photoSequence.push(item);}});
 const mixed=photoSequence.slice();
 for(let i=mixed.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [mixed[i],mixed[j]]=[mixed[j],mixed[i]];
 }
 if(mixed.every((item,index)=>item.id===photoSequence[index].id))mixed.unshift(mixed.pop());
 slots.forEach((slot,index)=>{items[slot]=mixed[index];});
 items.forEach((item,index)=>{item.order=index;});
 save();
 refresh();
 requestAnimationFrame(()=>{
  document.querySelectorAll(".vision-board-grid:not(.vision-board-grid-full) .collage-item").forEach((card,index)=>{
   card.classList.remove("board-shuffle-motion");
   card.style.animationDelay=(Math.min(index,14)*32)+"ms";
   void card.offsetWidth;
   card.classList.add("board-shuffle-motion");
   card.addEventListener("animationend",()=>{
    card.classList.remove("board-shuffle-motion");
    card.style.removeProperty("animation-delay");
   },{once:true});
  });
 });
 toast("Fotografías mezcladas. Tus frases mantienen su posición.");
}
const VISION_GUIDE_STEPS=[{"kicker":"ANTES DE EMPEZAR","title":"Define la vida que quieres construir.","intro":"Tu Vision Board no es solo un conjunto de fotos bonitas. Es una representación visual de la vida que quieres vivir y de la persona en la que quieres convertirte.","body":"<p>Imagina que hoy es <strong>31 de diciembre de 2027</strong>. ¿Qué tendría que haber pasado para sentir que fue un buen año?</p><div class=\"vision-guide-example\"><span class=\"vision-guide-example-label\">EJEMPLO</span><blockquote>“Vivo con más energía y disciplina. Cuido mi salud, entreno con constancia, avanzo profesionalmente, mantengo mis finanzas ordenadas y comparto experiencias importantes con las personas que quiero”.</blockquote></div><ul><li>Escribe en presente, como si ya estuvieras viviendo esa realidad.</li><li>Incluye salud, familia, trabajo, dinero, aprendizaje y experiencias.</li><li>Describe lo que realmente importa para ti.</li></ul>","action":"vision-guide-declaration","label":"Llévame al campo que debo completar"},{"kicker":"PASO 02 · TU NORTE","title":"Elige tus prioridades y estándares.","intro":"Convierte tu visión general en una brújula personal. Estos campos te recuerdan qué quieres priorizar y cómo quieres comportarte.","body":"<div class=\"vision-guide-field\"><strong>Mi palabra para el año</strong><p>Una sola palabra que resuma la actitud que quieres mantener.</p><span>Ejemplos: constancia, equilibrio, valentía, expansión.</span></div><div class=\"vision-guide-field\"><strong>La única cosa que facilita todo lo demás</strong><p>Identifica el cambio que tendría un efecto positivo en varias áreas de tu vida.</p><span>Ejemplo: ordenar mi rutina y proteger tiempo para entrenar, estudiar y descansar.</span></div><div class=\"vision-guide-field\"><strong>Aprendizajes, estándares y no negociables</strong><p>Escribe qué aprendiste, qué comportamientos quieres mantener y qué no estás dispuesto a sacrificar.</p><span>Ejemplo: cumplir mis horarios de descanso y reservar tiempo para mi familia.</span></div>","action":"vision-guide-declaration-all","label":"Guíame por estos campos"},{"kicker":"PASO 03 · METAS CONCRETAS","title":"Convierte la visión en objetivos.","intro":"Una visión inspira, pero una meta concreta te dice qué resultado vas a buscar. Antes de llenar el tablero de imágenes, define qué quieres conseguir.","body":"<p>Abre <strong>Objetivos anuales</strong> y elige unas pocas metas importantes. Como punto de partida, puedes trabajar con <strong>entre 5 y 8 metas principales</strong>; no necesitas cambiar toda tu vida en un solo año.</p><div class=\"vision-guide-category-grid\"><span>♡ Salud y bienestar</span><span>↗ Gimnasio y condición física</span><span>✦ Familia y relaciones</span><span>◈ Finanzas y patrimonio</span><span>⌘ Carrera y proyectos</span><span>◎ Estudios y aprendizaje</span><span>△ Viajes y experiencias</span><span>✧ Hobbies y crecimiento</span></div><div class=\"vision-guide-example\"><span class=\"vision-guide-example-label\">DESEO → META</span><p><strong>Deseo:</strong> estar en mejor condición física.</p><p><strong>Meta:</strong> entrenar con constancia y completar una carrera de 5 km antes de una fecha definida.</p></div><ul><li>Define un resultado reconocible.</li><li>Decide cómo medirás el avance.</li><li>Coloca una fecha realista.</li><li>Ten claro por qué importa.</li></ul>","action":"vision-guide-goals","label":"Guíame para crear un objetivo"},{"kicker":"PASO 04 · FOTOGRAFÍAS","title":"Elige imágenes que representen cada meta.","intro":"Las fotografías son el corazón visual del tablero. Cada una debe recordarte un resultado, una experiencia, una sensación o una acción que quieres hacer realidad.","body":"<p>Elige imágenes con significado. Es mejor tener fotografías intencionales que llenar el tablero por llenar.</p><div class=\"vision-guide-example\"><span class=\"vision-guide-example-label\">IDEAS PARA ELEGIR FOTOS</span><ul><li><strong>Salud:</strong> una persona activa o una rutina saludable.</li><li><strong>Viajes:</strong> el destino o experiencia que quieres vivir.</li><li><strong>Finanzas:</strong> una imagen que represente tranquilidad o independencia.</li><li><strong>Aprendizaje:</strong> libros, cursos o tu espacio de estudio ideal.</li></ul></div><p>Usa <strong>Adjuntar fotos</strong>, arrastra imágenes directamente al tablero o pégalas desde el portapapeles. Si una página bloquea la importación, descarga primero la imagen a tu dispositivo.</p><p>La composición adapta automáticamente las fotografías verticales, cuadradas y horizontales.</p>","action":"vision-guide-upload","label":"Muéstrame dónde adjuntar fotos"},{"kicker":"PASO 05 · TUS RECORDATORIOS","title":"Añade frases que te conecten con tus metas.","intro":"Las frases expresan con palabras lo que una imagen no siempre puede transmitir. Úsalas como recordatorios breves y personales.","body":"<p>Pulsa <strong>«Añadir frase»</strong> y escribe una idea que quieras tener presente.</p><div class=\"vision-guide-example\"><span class=\"vision-guide-example-label\">EJEMPLOS</span><ul><li>“La constancia vale más que la motivación de un día”.</li><li>“Mi salud también es una prioridad”.</li><li>“Cada semana doy un paso hacia mi independencia financiera”.</li><li>“Quiero estar presente para las personas que amo”.</li></ul></div><p>Procura que sean cortas, fáciles de recordar y que tengan sentido para ti. Puedes asignarles una categoría.</p>","action":"vision-guide-quote","label":"Guíame para añadir una frase"},{"kicker":"PASO 06 · COMPOSICIÓN","title":"Dale forma a tu collage.","intro":"Organiza tus fotografías y frases para que el tablero se sienta como un verdadero Vision Board, no como una lista de archivos.","body":"<ul><li>Arrastra las tarjetas para cambiar su posición cuando uses una computadora.</li><li>Usa el botón minimalista de <strong>mezclar</strong> para probar otra distribución de fotografías. Las frases conservan sus espacios.</li><li>Combina imágenes de distintas áreas para no concentrar una misma meta en un solo lugar.</li><li>Pasa el puntero sobre una foto o tócala para verla completa.</li></ul><div class=\"vision-guide-tip\"><strong>Consejo:</strong> no busques que el tablero quede perfecto a la primera. Prueba varias composiciones hasta identificar tus prioridades de un vistazo.</div>","action":"vision-guide-board","label":"Muéstrame los controles del tablero"},{"kicker":"PASO 07 · DE LA IMAGEN A LA ACCIÓN","title":"Haz que tus metas entren en tu semana.","intro":"El tablero te recuerda hacia dónde vas. La planificación y el seguimiento de hábitos te ayudan a avanzar.","body":"<div class=\"vision-guide-field\"><strong>1. Divide cada meta en hitos.</strong><p>Añade pasos intermedios con fechas para saber qué debe ocurrir antes del resultado final.</p></div><div class=\"vision-guide-field\"><strong>2. Programa una acción semanal.</strong><p>Convierte cada hito en algo que puedas hacer esta semana: investigar, llamar, practicar, entrenar, ahorrar o estudiar.</p></div><div class=\"vision-guide-field\"><strong>3. Registra los hábitos.</strong><p>Si una meta depende de repetir una conducta, incorpórala al seguimiento de hábitos.</p></div><div class=\"vision-guide-field\"><strong>4. Revisa tu progreso.</strong><p>Al final de cada mes, identifica qué funcionó y qué necesitas ajustar.</p></div>","action":"vision-guide-weekly","label":"Guíame para planificar una acción"},{"kicker":"PASO 08 · REVISA Y CONSERVA","title":"Haz que tu tablero siga vivo.","intro":"Tu Vision Board no tiene que quedar congelado. Revísalo y ajústalo a medida que avances o cambien tus prioridades.","body":"<ul><li>Abre <strong>«Ver vision board completo»</strong> para contemplar todas tus imágenes y frases.</li><li>Toca una fotografía para verla a pantalla completa; cierra desde los costados, con la X o con Escape.</li><li>Usa <strong>«Exportar tablero PNG»</strong> para guardar una imagen del collage.</li><li>Descarga periódicamente un respaldo desde el botón de exportación de la barra superior.</li></ul><div class=\"vision-guide-warning\"><strong>Importante:</strong> tus fotografías se guardan en este dispositivo y navegador. Conserva un respaldo para evitar perder tu trabajo si cambias de equipo o borras los datos del navegador.</div><p class=\"vision-guide-finish\">No necesitas completar todo hoy. Una visión clara, unas pocas metas importantes y acciones constantes son suficientes para empezar.</p>","action":"vision-guide-review","label":"Muéstrame cómo revisar y exportar"}];

let visionGuideStep=0,visionGuideReturnFocus=null,visionGuideResumeStep=null;
function closeVisionGuide(){
 const overlay=$(".vision-guide-overlay");if(!overlay)return;
 overlay.remove();
 if(visionGuideReturnFocus&&typeof visionGuideReturnFocus.focus==="function")visionGuideReturnFocus.focus();
 visionGuideReturnFocus=null;
}
function renderVisionGuide(){
 const overlay=$(".vision-guide-overlay");if(!overlay)return;
 const step=VISION_GUIDE_STEPS[visionGuideStep],total=VISION_GUIDE_STEPS.length,progress=Math.round((visionGuideStep+1)/total*100);
 overlay.innerHTML='<section class="vision-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="vision-guide-title">'+
  '<header class="vision-guide-header"><div class="vision-guide-brand"><span class="vision-guide-mark">V</span><div><div class="vision-guide-overline">VISION BOARD 2027</div><strong>Guía paso a paso</strong></div></div><button type="button" class="vision-guide-close" data-ext-action="close-vision-guide" aria-label="Cerrar tutorial">×</button></header>'+
  '<div class="vision-guide-progress-wrap"><div class="vision-guide-progress-meta"><span>PASO '+String(visionGuideStep+1).padStart(2,"0")+' DE '+String(total).padStart(2,"0")+'</span><strong>'+progress+'%</strong></div><div class="vision-guide-progress"><span style="width:'+progress+'%"></span></div></div>'+
  '<main class="vision-guide-content"><div class="vision-guide-kicker">'+step.kicker+'</div><h2 id="vision-guide-title">'+step.title+'</h2><p class="vision-guide-intro">'+step.intro+'</p><div class="vision-guide-body">'+step.body+'</div></main>'+
  '<footer class="vision-guide-footer"><button type="button" class="btn btn-secondary vision-guide-prev" data-ext-action="vision-guide-prev" '+(visionGuideStep===0?"disabled":"")+'>'+icon("chevronLeft")+' Anterior</button>'+
  '<div class="vision-guide-footer-actions">'+(step.action?'<button type="button" class="btn vision-guide-shortcut" data-ext-action="'+step.action+'">'+step.label+' '+icon("arrow")+'</button>':'<button type="button" class="btn vision-guide-shortcut" data-ext-action="close-vision-guide">Terminar</button>')+'</div></footer></section>';
 overlay.querySelector(".vision-guide-content")?.scrollTo(0,0);
 overlay.querySelector(".vision-guide-close")?.focus();
}
function openVisionGuide(stepIndex=0){
 visionGuideStep=Math.max(0,Math.min(VISION_GUIDE_STEPS.length-1,Number(stepIndex)||0));visionGuideReturnFocus=document.activeElement;
 let overlay=$(".vision-guide-overlay");
 if(!overlay){overlay=document.createElement("div");overlay.className="vision-guide-overlay";overlay.addEventListener("click",event=>{if(event.target===overlay)closeVisionGuide();});document.body.appendChild(overlay);}
 renderVisionGuide();
}
function advanceVisionGuide(direction){visionGuideStep=Math.max(0,Math.min(VISION_GUIDE_STEPS.length-1,visionGuideStep+direction));renderVisionGuide();}
let visionCoachFlow=[],visionCoachIndex=0,visionCoachTarget=null,visionCoachTimer=null;
function clearVisionCoachTarget(){
 if(visionCoachTarget)visionCoachTarget.classList.remove("vision-coach-highlight");
 visionCoachTarget=null;
 $(".vision-coach-spotlight")?.remove();
 $(".vision-coach-popover")?.remove();
 window.removeEventListener("scroll",positionVisionCoach,true);
 window.removeEventListener("resize",positionVisionCoach);
}
function closeVisionCoach(showMessage=false){
 if(visionCoachTimer){clearTimeout(visionCoachTimer);visionCoachTimer=null;}
 clearVisionCoachTarget();visionCoachFlow=[];visionCoachIndex=0;visionGuideResumeStep=null;
 if(showMessage)toast("Acompañamiento finalizado.");
}
function completeVisionCoachFlow(){
 if(visionCoachTimer){clearTimeout(visionCoachTimer);visionCoachTimer=null;}
 clearVisionCoachTarget();visionCoachFlow=[];visionCoachIndex=0;
 const next=visionGuideResumeStep;visionGuideResumeStep=null;
 if(next!==null&&next<VISION_GUIDE_STEPS.length){
  visionGuideStep=next;
  setTimeout(()=>openVisionGuide(next),260);
 }else{
  closeVisionGuide();
  toast("¡Recorrido completado! Ya puedes seguir construyendo tu Vision Board.");
 }
}
function positionVisionCoach(){
 if(!visionCoachTarget||!visionCoachTarget.isConnected)return;
 const rect=visionCoachTarget.getBoundingClientRect();
 const spotlight=$(".vision-coach-spotlight");
 if(spotlight){
  spotlight.style.top=Math.max(3,rect.top-7)+"px";
  spotlight.style.left=Math.max(3,rect.left-7)+"px";
  spotlight.style.width=Math.max(18,rect.width+14)+"px";
  spotlight.style.height=Math.max(18,rect.height+14)+"px";
 }
 const pop=$(".vision-coach-popover");
 if(pop){
  const needsTop=rect.bottom+pop.offsetHeight+28>window.innerHeight;
  pop.style.top=needsTop?"calc(12px + env(safe-area-inset-top,0px))":"auto";
  pop.style.bottom=needsTop?"auto":"calc(18px + env(safe-area-inset-bottom,0px))";
 }
}
function renderVisionCoachPopover(step,index,missing=false){
 const pop=document.createElement("aside");pop.className="vision-coach-popover";pop.setAttribute("role","status");
 const action=missing?"vision-coach-retry":step.activate?"vision-coach-activate":"vision-coach-next";
 const label=missing?"Volver a buscar":step.activate?(step.buttonLabel||"Abrir este formulario"):step.isField?"Ya lo completé":"Continuar";
 const message=missing?"No encontré ese control todavía. Comprueba que estás en la sección correcta y vuelve a intentarlo.":step.text;
 pop.innerHTML='<div class="vision-coach-topline"><span>PASO '+String(index+1).padStart(2,"0")+' DE '+String(visionCoachFlow.length).padStart(2,"0")+'</span><button type="button" class="vision-coach-dismiss" data-ext-action="vision-coach-exit" aria-label="Cerrar indicación">×</button></div>'+
  '<strong class="vision-coach-title">'+(missing?"No pude ubicar este elemento":step.title)+'</strong><p>'+message+'</p>'+
  '<div class="vision-coach-actions"><button type="button" class="vision-coach-exit-link" data-ext-action="vision-coach-exit">Salir</button>'+
  '<div class="vision-coach-actions-right">'+
  '<button type="button" class="vision-coach-skip" data-ext-action="vision-coach-skip">Saltar '+(step.isField?"este campo":"este paso")+'</button>'+
  '<button type="button" class="btn vision-coach-next" data-ext-action="'+action+'">'+label+'</button>'+
  '</div></div>';
 document.body.appendChild(pop);
 positionVisionCoach();
}
function showVisionCoachStep(index,retry=0){
 if(visionCoachTimer){clearTimeout(visionCoachTimer);visionCoachTimer=null;}
 clearVisionCoachTarget();visionCoachIndex=index;
 const step=visionCoachFlow[index];
 if(!step){completeVisionCoachFlow();return;}
 const target=document.querySelector(step.selector);
 const visible=target&&target.getClientRects().length>0;
 if(!visible){
  if(retry<40){visionCoachTimer=setTimeout(()=>showVisionCoachStep(index,retry+1),100);return;}
  renderVisionCoachPopover(step,index,true);return;
 }
 visionCoachTarget=target;
 target.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center",inline:"nearest"});
 visionCoachTimer=setTimeout(()=>{
  visionCoachTimer=null;
  if(!target.isConnected){showVisionCoachStep(index,0);return;}
  const spotlight=document.createElement("div");spotlight.className="vision-coach-spotlight";spotlight.setAttribute("aria-hidden","true");
  document.body.appendChild(spotlight);
  renderVisionCoachPopover(step,index,false);
  window.addEventListener("scroll",positionVisionCoach,true);
  window.addEventListener("resize",positionVisionCoach);
  positionVisionCoach();
 },480);
}
function startVisionCoach(flow,page=null){
 const resumeAt=visionGuideResumeStep;
 closeVisionCoach();visionGuideResumeStep=resumeAt;visionCoachFlow=flow;
 if(page&&state.ui.page!==page)api.navigate(page);
 visionCoachTimer=setTimeout(()=>showVisionCoachStep(0),90);
}
function advanceVisionCoach(activate=false){
 const step=visionCoachFlow[visionCoachIndex];if(!step)return;
 if(activate){
  const target=document.querySelector(step.selector);
  if(!target){showVisionCoachStep(visionCoachIndex);return;}
  target.click();
  visionCoachTimer=setTimeout(()=>showVisionCoachStep(visionCoachIndex+1),520);
 }else showVisionCoachStep(visionCoachIndex+1);
}
function skipVisionCoachStep(){
 const step=visionCoachFlow[visionCoachIndex];if(!step)return;
 if(step.skipFlow){completeVisionCoachFlow();return;}
 showVisionCoachStep(visionCoachIndex+1);
}
function guideField(selector,title,text){return {selector,title,text,isField:true};}
function visionGuideDeclarationFlow(firstOnly=false){
 const flow=firstOnly?[
  {selector:"#description",title:"Describe tu visión",text:"Escribe cómo quieres que sea tu vida al terminar 2027. Hazlo en presente y reúne aquí tus prioridades personales.",isField:true,last:true}
 ]:[];
 if(!firstOnly)flow.push(
  guideField("#word","Elige tu palabra del año","Escribe una palabra que resuma la actitud con la que quieres vivir este año. Por ejemplo: constancia."),
  guideField("#oneThing","Define tu principio clave","Anota la acción o cambio que más facilitará el resto de tus metas."),
  guideField("#lessons","Registra tus aprendizajes","Escribe qué aprendiste y qué no quieres repetir."),
  guideField("#standards","Establece tus estándares","Describe los comportamientos que quieres mantener en tu vida diaria."),
  guideField("#nonNegotiables","Define tus no negociables","Anota aquello que protegerás: descanso, familia, salud, tiempo personal u otros valores."),
  {selector:'form[data-form="vision"] button[type="submit"]',title:"Guarda tu declaración",text:"Cuando hayas completado los campos, pulsa este botón para guardar tu visión. La información quedará registrada en tu tablero.",last:true,dismissOnTargetClick:true}
 );
 return flow;
}
function visionGuideGoalFlow(){
 return [
  {selector:'button[data-action="new-goal"]',title:"Abre el formulario de objetivos",text:"Este botón te permite crear una meta. Vamos a abrirlo y luego te indicaré qué colocar en cada campo.",activate:true,skipFlow:true,buttonLabel:"Abrir formulario"},
  guideField("#title","Escribe el resultado que quieres conseguir","Redacta una meta concreta. Ejemplo: completar una carrera de 5 km, ahorrar S/ 5,000 o terminar una certificación."),
  guideField("#area","Selecciona el área","Elige el ámbito al que pertenece: bienestar, finanzas, formación, familia, trabajo, Bomberos o proyecto."),
  guideField("#quarter","Elige el trimestre","Selecciona en qué parte del año quieres trabajar esta meta."),
  guideField("#dueDate","Define una fecha objetivo","Coloca una fecha realista para alcanzar el resultado."),
  guideField("#progress","Indica tu avance inicial","Si recién empiezas, puedes dejarlo en 0 %. Más adelante actualizarás el progreso."),
  guideField("#description","Describe el resultado esperado","Agrega detalles: cómo sabrás que lo conseguiste y qué debe cambiar cuando completes esta meta."),
  {selector:'form[data-form="goal"] button[type="submit"]',title:"Guarda tu objetivo",text:"Revisa la información y pulsa «Guardar objetivo». Después podrás añadir hitos y acciones para dividirlo en pasos más pequeños.",last:true,dismissOnTargetClick:true}
 ];
}
function visionGuidePhotoFlow(){
 return [{selector:".vision-upload-button",title:"Aquí adjuntas tus fotografías",text:"Pulsa «Adjuntar fotos» para elegir imágenes de tu dispositivo. También puedes arrastrarlas directamente sobre el tablero o pegarlas desde el portapapeles.",last:true,dismissOnTargetClick:true}];
}
function visionGuideQuoteFlow(){
 return [
  {selector:'button[data-ext-action="new-quote"]',title:"Abre el formulario de frases",text:"Pulsa «Añadir frase». Puedes escribir un recordatorio breve que te conecte con una meta.",activate:true,skipFlow:true,buttonLabel:"Abrir formulario"},
  guideField("#text","Escribe tu frase","Por ejemplo: «La constancia vale más que la motivación de un día». Elige una frase que de verdad te represente."),
  guideField("#category","Elige una categoría","Selecciona el área a la que pertenece la frase para mantener tus recordatorios organizados."),
  {selector:'form[data-ext-form="quote"] button[type="submit"]',title:"Añade la frase al tablero",text:"Pulsa el botón para guardar tu frase. Aparecerá junto a tus fotografías en el collage.",last:true,dismissOnTargetClick:true}
 ];
}
function visionGuideCompositionFlow(){
 const flow=[];
 if(document.querySelector(".vision-mix-button"))flow.push({selector:".vision-mix-button",title:"Mezcla tus fotografías",text:"Este botón cambia la distribución de las fotos. Úsalo para separar imágenes de una misma meta y probar otra composición.",activate:true,buttonLabel:"Probar mezcla"});
 if(document.querySelector(".vision-fullscreen-trigger")){
  flow.push({selector:".vision-fullscreen-trigger",title:"Contempla el tablero completo",text:"Pulsa aquí para ver todas tus fotografías y frases a pantalla completa.",activate:true,skipFlow:true,buttonLabel:"Abrir tablero"});
  flow.push({selector:".vision-board-fullscreen .vision-board-close",title:"Cierra la vista completa",text:"Cuando termines de revisar tu collage, cierra esta vista para continuar con el siguiente paso.",isField:false,last:true,dismissOnTargetClick:true});
 }
 if(!flow.length)flow.push({selector:".vision-collection-card",title:"Tu tablero visual",text:"Aquí aparecerán las fotografías y frases. Añade algunas imágenes para probar la composición.",last:true});
 if(flow.length>1)flow[flow.length-1].last=true;
 else if(flow.length===1)flow[0].last=true;
 return flow;
}
function visionGuideWeeklyFlow(){
 return [
  {selector:'.ext-toolbar button[data-action="new-task"]',title:"Añade una acción para esta semana",text:"Una meta necesita pasos concretos. Pulsa «Tarea» y vamos a registrar una acción pequeña que puedas completar esta semana.",activate:true,skipFlow:true,buttonLabel:"Crear tarea"},
  guideField("#title","Escribe la acción","Usa un verbo concreto: entrenar, estudiar, llamar, investigar, ahorrar o practicar."),
  guideField("#date","Elige el día","Selecciona cuándo harás esta acción."),
  guideField("#time","Reserva una hora","Es opcional, pero ayuda a proteger un espacio en tu agenda."),
  guideField("#priority","Define la prioridad","Elige alta, media o baja según su importancia y urgencia."),
  guideField("#goalId","Relaciona la tarea con una meta","Selecciona el objetivo al que contribuye. Así conectarás tu semana con tu Vision Board."),
  {selector:'form[data-form="task"] button[type="submit"]',title:"Guarda tu acción",text:"Pulsa «Añadir a mi semana». Ya tendrás un siguiente paso concreto para avanzar.",last:true,dismissOnTargetClick:true}
 ];
}
function visionGuideReviewFlow(){
 const flow=[];
 if(document.querySelector('button[data-ext-action="export-board"]'))flow.push({selector:'button[data-ext-action="export-board"]',title:"Exporta tu Vision Board",text:"Este botón descarga una imagen PNG de tu collage para que puedas conservarla o usarla como fondo.",activate:true,buttonLabel:"Exportar PNG"});
 if(document.querySelector(".vision-fullscreen-trigger")){
  flow.push({selector:".vision-fullscreen-trigger",title:"Revisa el tablero completo",text:"Abre el tablero a pantalla completa para contemplar todas tus imágenes y frases.",activate:true,skipFlow:true,buttonLabel:"Abrir tablero"});
  flow.push({selector:".vision-board-fullscreen .vision-board-close",title:"Regresa al tutorial",text:"Cierra la vista completa para terminar el recorrido y continuar con la pantalla principal.",last:true,dismissOnTargetClick:true});
 }
 if(!flow.length)flow.push({selector:".vision-collection-card",title:"Tu tablero visual",text:"Aquí puedes revisar las imágenes y frases que hayas incorporado.",last:true});
 if(flow.length>1)flow[flow.length-1].last=true;
 return flow;
}
function runVisionGuideShortcut(action,target){
 const resumeAt=visionGuideStep+1;
 closeVisionGuide();visionGuideResumeStep=resumeAt;
 if(action==="vision-guide-declaration")startVisionCoach(visionGuideDeclarationFlow(true),"vision");
 else if(action==="vision-guide-declaration-all")startVisionCoach(visionGuideDeclarationFlow(false),"vision");
 else if(action==="vision-guide-goals")startVisionCoach(visionGuideGoalFlow(),"goals");
 else if(action==="vision-guide-upload")startVisionCoach(visionGuidePhotoFlow(),"vision");
 else if(action==="vision-guide-quote")startVisionCoach(visionGuideQuoteFlow(),"vision");
 else if(action==="vision-guide-board")startVisionCoach(visionGuideCompositionFlow(),"vision");
 else if(action==="vision-guide-weekly")startVisionCoach(visionGuideWeeklyFlow(),"weekly");
 else if(action==="vision-guide-review")startVisionCoach(visionGuideReviewFlow(),"vision");
}
function renderVision(){
 const v=state.vision,d=data(),quotes=(d.visionBoard.quotes||[]).slice(),images=(v.images||[]).slice(),hasBoard=images.length+quotes.length>0;
 const boardAction=hasBoard?'<div class="vision-board-actions">'+(images.length>1?'<button type="button" class="vision-mix-button" data-ext-action="shuffle-vision-photos" title="Mezclar fotografías" aria-label="Mezclar fotografías">'+icon("shuffle")+'</button>':"")+'<button class="btn btn-secondary btn-small vision-fullscreen-trigger" data-ext-action="open-full-board">'+icon("image")+' Ver vision board completo</button></div>':"";
 return pageHead("01 · DIRECCIÓN","La vida que quieres construir.","Tu tablero visual es tu espacio para adjuntar fotografías, guardar frases y representar la vida que quieres construir.")+
 '<div class="vision-guide-launch"><div class="vision-guide-launch-copy"><strong>¿No sabes por dónde empezar?</strong><span>Aprende a construir tu tablero y convertirlo en acciones.</span></div><button type="button" class="vision-guide-launch-button" data-ext-action="open-vision-guide">'+icon("book")+' Tutorial paso a paso</button></div>'+
 '<div class="vision-upload-hero"><div class="vision-upload-copy"><div class="eyebrow">TU TABLERO VISUAL</div><h2>Empieza por tus fotografías.</h2><p>Sube imágenes desde tu celular, tablet o computadora. Puedes elegir varias a la vez, arrastrarlas aquí o pegarlas desde el portapapeles.</p><div class="vision-upload-count">'+images.length+' '+(images.length===1?"fotografía añadida":"fotografías añadidas")+'</div></div><button class="btn vision-upload-button" data-ext-action="pick-vision-images">'+icon("image")+' Adjuntar fotos</button></div>'+
 '<input id="board-image-input" class="visually-hidden-input" type="file" accept="image/*" multiple aria-label="Seleccionar fotografías para mi vision board">'+
 '<div class="vision-photo-dropzone" id="vision-photo-dropzone" tabindex="0" role="button" aria-label="Adjuntar fotografías al vision board" data-ext-action="pick-vision-images"><div class="vision-drop-icon">'+icon("upload")+'</div><strong>Arrastra tus fotos hasta aquí</strong><span>O toca para elegir desde tu galería, archivos o cámara.</span><span class="btn btn-secondary">Elegir fotografías</span><small>Formatos de imagen habituales · Puedes seleccionar varias fotografías</small></div>'+
 '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Mi visión en palabras","NORTE PERSONAL")+'<p class="serif" style="font-size:20px;line-height:1.55;margin:0">'+(v.description?esc(v.description):"Todavía no has escrito tu visión. Cuéntate cómo quieres que sea tu vida al cerrar 2027.")+'</p><div class="divider"></div><div class="form-grid"><div><div class="card-kicker">MI PALABRA</div><strong class="serif">'+esc(v.word||"Por definir")+'</strong></div><div><div class="card-kicker">MI PRINCIPIO CLAVE</div><strong class="serif">'+esc(v.oneThing||"Por definir")+'</strong></div></div><button class="btn btn-secondary btn-small mt-18" data-action="edit-vision">Editar declaración</button></div><div class="card">'+cardTitle("También puedes añadir frases","TUS RECORDATORIOS")+'<p class="form-note">Combina fotografías con frases cortas que te recuerden por qué elegiste esta dirección.</p><div class="inline-actions mt-18"><button class="btn btn-secondary btn-small" data-ext-action="new-quote">'+icon("plus")+' Añadir frase</button><button class="btn btn-secondary btn-small" data-ext-action="export-board">Exportar tablero PNG</button></div></div></div>'+
 '<div class="card section-space vision-collection-card">'+cardTitle("Mi colección visual","FOTOGRAFÍAS Y FRASES",boardAction)+(hasBoard?'<span class="pill">'+(images.length+quotes.length)+' elementos</span>':"")+(hasBoard?'<div class="vision-board-grid mt-18" id="vision-board">'+visionBoardMarkup(true)+'</div>':emptyState("Tu tablero todavía está vacío","Pulsa «Adjuntar fotos» arriba para elegir fotografías desde tu dispositivo. También puedes añadir una frase para comenzar."))+'</div>'+
 '<div class="card section-space" data-vision-declaration>'+cardTitle("Declaración completa","VISIÓN, ESTÁNDARES Y NO NEGOCIABLES")+'<form data-form="vision"><div class="form-grid">'+field("Describe tu vida al 31 de diciembre de 2027","description",v.description,{type:"textarea",full:true})+field("Mi palabra para el año","word",v.word)+field("La única cosa que facilita lo demás","oneThing",v.oneThing)+field("Lo que aprendí en 2026","lessons",v.lessons,{type:"textarea"})+field("Mis nuevos estándares","standards",v.standards,{type:"textarea"})+field("Mis no negociables","nonNegotiables",v.nonNegotiables,{type:"textarea"})+'</div>'+formActions("Guardar mi visión")+'</form></div>';
}
function renderMore(){
 const core=[
  {id:"inicio",label:"Resumen",icon:"grid",description:"Tu panel principal y tus indicadores."},
  {id:"vision",label:"Mi visión",icon:"sun",description:"Tu tablero de fotografías y visión personal."},
  {id:"ideal",label:"Mi día ideal",icon:"clock",description:"La rutina cotidiana que quieres construir."},
  {id:"career",label:"Carrera y proyectos",icon:"briefcase",description:"Metas profesionales y desarrollo."},
  {id:"finances",label:"Finanzas",icon:"wallet",description:"Ingresos, gastos, presupuestos y ahorros."},
  {id:"goals",label:"Objetivos anuales",icon:"target",description:"Metas, hitos, tareas y evidencias."},
  {id:"weekly",label:"Planificador semanal",icon:"calendar",description:"Tus acciones y prioridades por semana."},
  {id:"habits",label:"Seguimiento de hábitos",icon:"check",description:"Constancia, rachas y recompensas."},
  {id:"reviews",label:"Revisión mensual",icon:"book",description:"Logros y aprendizajes."},
  {id:"commitment",label:"Mi compromiso",icon:"feather",description:"Tu promesa personal."}
 ];
 const extras=[
  {id:"calendar",label:"Calendario",icon:"calendar",description:"Vistas mensual, semanal y diaria."},
  {id:"learning",label:"Aprendizaje",icon:"book",description:"Cursos, habilidades y sesiones de estudio."},
  {id:"wellness",label:"Bienestar",icon:"sun",description:"Actividad física y descanso."},
  {id:"journal",label:"Diario personal",icon:"feather",description:"Reflexiones, emociones y gratitud."},
  {id:"travel",label:"Viajes y experiencias",icon:"image",description:"Destinos y experiencias por vivir."},
  {id:"milestones",label:"Hitos y logros",icon:"target",description:"Tu historial de momentos importantes."},
  {id:"evolution",label:"Mi evolución",icon:"trend",description:"Tu balance personal y anual."},
  {id:"notifications",label:"Recordatorios",icon:"check",description:"Tareas, eventos y pagos por revisar."},
  {id:"sync",label:"Cuenta y sincronización",icon:"settings",description:"Respaldo y conexión opcional a la nube."}
 ];
 const modules=core.concat(extras);
 return pageHead("NAVEGACIÓN","Todos tus espacios.","En el celular dejamos cinco accesos principales. Aquí tienes el resto de módulos en botones amplios y fáciles de tocar.")+
 '<div class="more-module-grid">'+modules.map(m=>'<button class="more-module-card" data-page="'+m.id+'"><span class="more-module-icon">'+icon(m.icon)+'</span><span class="more-module-title">'+esc(m.label)+'</span><span class="more-module-description">'+esc(m.description)+'</span>'+icon("arrow")+'</button>').join("")+'</div>';
}
function renderGoals(){
 const d=data();
 const cards=state.goals.length?'<div class="grid grid-2">'+state.goals.map(g=>{
  const detail=d.goalDetails[g.id]||{milestones:[],subtasks:[],evidence:[]};const ms=detail.milestones||[],done=ms.filter(m=>m.done).length;
  return '<article class="card"><div class="card-title-row"><div><span class="pill gold">'+esc(g.quarter||"Sin trimestre")+'</span><h3 class="card-title mt-12">'+esc(g.title)+'</h3><div class="goal-meta">'+esc(g.area||"Personal")+' · '+(g.dueDate?dateText(g.dueDate):"Sin fecha límite")+'</div></div><button class="delete-btn" data-delete-goal="'+g.id+'">Eliminar</button></div><div class="progress-label"><span>Progreso principal</span><strong>'+Math.round(g.progress||0)+'%</strong></div><input type="range" min="0" max="100" step="5" value="'+(g.progress||0)+'" data-ext-goal-progress="'+g.id+'">'+progress(g.progress||0)+'<div class="goal-detail-toolbar"><span class="small muted">'+done+'/'+ms.length+' hitos completados</span><button class="link-btn" data-ext-action="add-milestone" data-id="'+g.id+'">+ Hito</button><button class="link-btn" data-ext-action="add-subtask" data-id="'+g.id+'">+ Acción</button><button class="link-btn" data-ext-action="add-evidence" data-id="'+g.id+'">+ Evidencia</button></div>'+(ms.length?'<div class="task-list mt-12">'+ms.map(m=>'<div class="task-item"><button class="task-check '+(m.done?"checked":"")+'" data-ext-toggle-milestone="'+g.id+'" data-id="'+m.id+'">'+(m.done?icon("checkmark"):"")+'</button><span class="task-text '+(m.done?"done":"")+'">'+esc(m.title)+'</span><span class="task-date">'+(m.dueDate?dateText(m.dueDate):"")+'</span><button class="delete-btn" data-ext-delete-milestone="'+g.id+'" data-id="'+m.id+'">×</button></div>').join("")+'</div>':"")+(detail.evidence&&detail.evidence.length?'<div class="evidence-list mt-12">'+detail.evidence.map(ev=>'<div class="small"><a href="'+safeUrl(ev.url)+'" target="_blank" rel="noopener">'+esc(ev.title||ev.url)+'</a><button class="delete-btn" data-ext-delete-evidence="'+g.id+'" data-id="'+ev.id+'">×</button></div>').join("")+'</div>':"")+(detail.subtasks.length?'<div class="subtask-list mt-12">'+detail.subtasks.map(t=>'<div class="task-item"><button class="task-check '+(t.done?"checked":"")+'" data-ext-toggle-subtask="'+g.id+'" data-id="'+t.id+'">'+(t.done?icon("checkmark"):"")+'</button><span class="task-text '+(t.done?"done":"")+'">'+esc(t.title)+'</span><button class="delete-btn" data-ext-delete-subtask="'+g.id+'" data-id="'+t.id+'">×</button></div>').join("")+'</div>':"")+'</article>';
 }).join("")+'</div>':emptyState("Empieza por una meta importante","Crea objetivos concretos y añade hitos para dividir cada resultado en pasos manejables.","new-goal","Crear objetivo");
 return pageHead("05 · RESULTADOS","Objetivos con un camino claro.","Cada objetivo puede tener hitos intermedios, acciones relacionadas y un porcentaje de avance.")+
 '<div class="inline-actions section-space"><button class="btn" data-action="new-goal">'+icon("plus")+' Crear objetivo</button><span class="form-note">Los objetivos que ya tenías se conservan.</span></div><div class="section-space">'+cards+'</div>';
}
function renderHabits(){
 const d=data(),month=state.ui.habitMonth||"2027-01",parts=month.split("-").map(Number),year=parts[0],m=parts[1]-1,days=new Date(year,m+1,0).getDate();
 const stats=state.habits.map(h=>{
  const logs=Object.keys(state.habitLogs).filter(k=>(state.habitLogs[k]||[]).includes(h.id)).sort();
  let streak=0,check=new Date();
  for(let i=0;i<366;i++){const key=localISO(check);if((state.habitLogs[key]||[]).includes(h.id)){streak++;check.setDate(check.getDate()-1);}else if(i===0){check.setDate(check.getDate()-1);}else break;}
  const thisMonth=logs.filter(k=>k.startsWith(month)).length;
  return {h,logs,streak,thisMonth,rate:pct(thisMonth,days)};
 });
 const rows=state.habits.map(h=>'<tr><td><strong>'+esc(h.name)+'</strong><div class="small muted">'+esc(h.category||"Personal")+' · meta '+(h.targetDays||7)+' días/sem.</div><button class="delete-btn" data-delete-habit="'+h.id+'">Eliminar</button><button class="delete-btn" data-ext-skip="'+h.id+'" data-date="'+today()+'">Registrar obstáculo</button></td>'+Array.from({length:days},(_,i)=>{const date=year+"-"+String(m+1).padStart(2,"0")+"-"+String(i+1).padStart(2,"0"),active=(state.habitLogs[date]||[]).includes(h.id);return '<td><button class="habit-cell '+(active?"active":"")+'" data-ext-habit="'+h.id+'" data-date="'+date+'" title="'+esc(d.habitReasons[date+"|"+h.id]||"Marcar cumplimiento")+'">'+(active?icon("checkmark"):"")+'</button></td>';}).join("")+'</tr>').join("");
 return pageHead("07 · CONSTANCIA","Los hábitos que te construyen.","Mide rachas, cumplimiento mensual y pequeñas recompensas. La constancia importa más que hacerlo perfecto.")+
 '<div class="grid grid-3">'+metricCard("Hábitos activos",state.habits.length,"compromisos actuales","check")+metricCard("Cumplidos hoy",state.habits.filter(h=>(state.habitLogs[today()]||[]).includes(h.id)).length,"marcas del día","target")+metricCard("Recompensas",Object.keys(d.habitRewards).length,"reconocimientos registrados","trend")+'</div>'+
 '<div class="card section-space">'+cardTitle("Mi registro diario","MARCA CADA DÍA",'<button class="btn btn-small" data-action="new-habit">+ Nuevo hábito</button>')+'<div class="month-controls"><button data-ext-habit-month="-1">'+icon("chevronLeft")+'</button><strong>'+esc(monthText(month))+'</strong><button data-ext-habit-month="1">'+icon("chevronRight")+'</button></div>'+(state.habits.length?'<div class="habit-wrap mt-18"><table class="habit-table"><thead><tr><th>HÁBITO</th>'+Array.from({length:days},(_,i)=>'<th>'+String(i+1).padStart(2,"0")+'</th>').join("")+'</tr></thead><tbody>'+rows+'</tbody></table></div>':emptyState("Crea un hábito para comenzar","Añade una rutina pequeña y registra cada vez que la completes.","new-habit","Crear hábito"))+'</div>'+
 '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Tus estadísticas","CONSTANCIA POR HÁBITO")+(stats.length?stats.map(x=>{const reward=d.habitRewards[x.h.id];return '<div class="budget-row"><div class="budget-row-head"><strong>'+esc(x.h.name)+'</strong><span>'+x.thisMonth+' días · racha '+x.streak+'</span></div>'+progress(x.rate)+'<div class="small muted mt-12">Meta semanal: '+x.h.targetDays+' días · Racha actual: '+x.streak+'</div>'+(reward?'<div class="reward-progress">'+(x.thisMonth>=reward.days?'✓ Recompensa conseguida: ':'Objetivo de recompensa: ')+esc(reward.reward)+' · '+x.thisMonth+'/'+reward.days+' días</div>':'')+'</div>';}).join(""):emptyState("Aquí aparecerá tu evolución","Cuando registres hábitos, verás tus estadísticas."))+'</div><div class="card">'+cardTitle("Recompensas personales","CELEBRA TUS AVANCES")+'<p class="form-note">Define qué harás para reconocer tu constancia al alcanzar un objetivo.</p>'+extForm("reward",field("Hábito","habitId","", {type:"select",options:state.habits.map(h=>({value:h.id,label:h.name}))})+field("Recompensa","reward","",{placeholder:"Ej. Una salida especial"})+field("Meta de días","days",20,{type:"number",min:1,max:366}))+(Object.entries(d.habitRewards).length?'<div class="task-list mt-18">'+Object.entries(d.habitRewards).map(([id,r])=>'<div class="task-item"><span class="task-text">'+esc(state.habits.find(h=>h.id===id)?.name||"Hábito")+': '+esc(r.reward)+'</span></div>').join("")+'</div>':"")+'</div></div>';
}
function renderCalendar(){
 const d=data(),month=state.ui.calendarMonth||monthKey(today()),parts=month.split("-").map(Number),year=parts[0],m=parts[1]-1;
 const mode=state.ui.calendarView||"month",selected=state.ui.calendarDay||today();
 if(mode==="day"){
  const dayEvents=d.calendar.filter(e=>e.date===selected).sort((a,b)=>(a.start||"").localeCompare(b.start||""));
  const dayTasks=state.tasks.filter(t=>t.date===selected);
  return pageHead("PLANIFICACIÓN · DÍA","Tu día, con espacio para lo importante.",dateText(selected)+" · Combina compromisos y tareas con pausas y tiempos de transición.")+
   '<div class="ext-toolbar"><div class="inline-actions"><button class="icon-btn" data-ext-cal-day="-1">'+icon("chevronLeft")+'</button><input type="date" value="'+selected+'" data-ext-select-day><button class="icon-btn" data-ext-cal-day="1">'+icon("chevronRight")+'</button></div><div class="inline-actions"><button class="btn btn-secondary btn-small" data-ext-calendar-view="month">Mes</button><button class="btn btn-secondary btn-small" data-ext-calendar-view="week">Semana</button><button class="btn btn-small" data-ext-calendar-view="day">Día</button><button class="btn" data-ext-action="new-event-date" data-date="'+selected+'">+ Evento</button></div></div>'+
   '<div class="card">'+cardTitle("Agenda del día","BLOQUES Y COMPROMISOS")+(dayEvents.length?dayEvents.map(e=>'<div class="calendar-line"><strong>'+esc(e.start||"Sin hora")+(e.end?" – "+esc(e.end):"")+'</strong><div><b>'+esc(e.title)+'</b><p>'+esc(e.note||e.type)+'</p></div><button class="delete-btn" data-ext-delete="calendar" data-id="'+e.id+'">Eliminar</button></div>').join(""):emptyState("Sin eventos programados","Puedes reservar un bloque para una actividad importante."))+(dayTasks.length?'<div class="divider"></div>'+dayTasks.map(t=>'<div class="task-item mt-12"><button class="task-check '+(t.done?"checked":"")+'" data-toggle-task="'+t.id+'">'+(t.done?icon("checkmark"):"")+'</button><span class="task-text">'+esc(t.title)+'</span><span class="task-date">'+esc(t.priority||"")+'</span></div>').join(""):"")+'</div>';
 }
 if(mode==="week"){
  const anchor=new Date(selected+"T12:00:00"),dow=(anchor.getDay()+6)%7,start=new Date(anchor);start.setDate(anchor.getDate()-dow);
  const days=Array.from({length:7},(_,i)=>{const z=new Date(start);z.setDate(start.getDate()+i);const date=localISO(z),events=d.calendar.filter(e=>e.date===date),tasks=state.tasks.filter(t=>t.date===date);return '<div class="day-column"><h4>'+new Intl.DateTimeFormat("es-PE",{weekday:"short",day:"numeric"}).format(z)+'</h4>'+events.map(e=>'<div class="day-task"><strong>'+esc(e.start||"")+'</strong> '+esc(e.title)+'</div>').join("")+tasks.map(t=>'<div class="day-task '+(t.done?"done":"")+'">'+esc(t.title)+'</div>').join("")+'<button class="link-btn mt-12" data-ext-action="open-day" data-date="'+date+'">Ver día →</button></div>';}).join("");
  return pageHead("PLANIFICACIÓN · SEMANA","Una semana con intención.","Vista semanal de eventos y tareas, organizada por día.")+
   '<div class="ext-toolbar"><div class="inline-actions"><button class="icon-btn" data-ext-cal-day="-7">'+icon("chevronLeft")+'</button><strong>Semana de '+dateText(localISO(start))+'</strong><button class="icon-btn" data-ext-cal-day="7">'+icon("chevronRight")+'</button></div><div class="inline-actions"><button class="btn btn-secondary btn-small" data-ext-calendar-view="month">Mes</button><button class="btn btn-small" data-ext-calendar-view="week">Semana</button><button class="btn btn-secondary btn-small" data-ext-calendar-view="day">Día</button></div></div><div class="day-plan">'+days+'</div>';
 }
 const first=new Date(year,m,1),offset=(first.getDay()+6)%7,total=new Date(year,m+1,0).getDate();
 const cells=Array.from({length:offset},()=>' <div class="calendar-cell muted-cell"></div>');
 for(let day=1;day<=total;day++){
  const date=year+"-"+String(m+1).padStart(2,"0")+"-"+String(day).padStart(2,"0");
  const events=d.calendar.filter(e=>e.date===date),tasks=state.tasks.filter(t=>t.date===date);
  cells.push('<div class="calendar-cell '+(date===today()?"today-cell":"")+'" data-calendar-date="'+date+'"><button class="calendar-day" data-ext-action="new-event-date" data-date="'+date+'">'+day+'</button>'+(events.slice(0,3).map(e=>'<div class="calendar-event event-'+esc(e.type)+'" title="'+esc(e.title)+'">'+esc(e.start||"")+' '+esc(e.title)+'</div>').join(""))+(tasks.slice(0,2).map(t=>'<div class="calendar-task">'+esc(t.title)+'</div>').join(""))+((events.length+tasks.length)>5?'<small>+'+(events.length+tasks.length-5)+' más</small>':"")+'</div>');
 }
 const upcoming=d.calendar.filter(e=>e.date>=today()).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).slice(0,8);
 return pageHead("PLANIFICACIÓN","Tu calendario, a tu ritmo.","Organiza compromisos, bloques de tiempo, tareas y espacios para estudiar, trabajar y descansar.")+
 '<div class="ext-toolbar"><div class="inline-actions"><button class="btn btn-secondary btn-small" data-ext-calendar-view="month">Mes</button><button class="btn btn-secondary btn-small" data-ext-calendar-view="week">Semana</button><button class="btn btn-secondary btn-small" data-ext-calendar-view="day">Día</button></div><div class="month-controls"><button data-ext-cal-month="-1">'+icon("chevronLeft")+'</button><strong>'+esc(monthText(month))+'</strong><button data-ext-cal-month="1">'+icon("chevronRight")+'</button></div><div class="inline-actions"><button class="btn btn-secondary btn-small" data-ext-action="new-event">'+icon("plus")+' Bloque de tiempo</button><button class="btn btn-small" data-action="new-task">+ Tarea</button></div></div>'+
 '<div class="card"><div class="calendar-grid calendar-weekdays">'+["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"].map(x=>'<div>'+x+'</div>').join("")+'</div><div class="calendar-grid">'+cells.join("")+'</div><p class="form-note mt-12">Selecciona el número de un día para crear un evento. Las tareas creadas en el planificador semanal también aparecen aquí.</p></div>'+
 '<div class="card section-space">'+cardTitle("Próximos compromisos","AGENDA")+(upcoming.length?'<div class="goal-list">'+upcoming.map(e=>'<div class="goal-row"><div><strong>'+esc(e.title)+'</strong><div class="goal-meta">'+dateText(e.date)+' · '+esc(e.start||"")+(e.end?"–"+esc(e.end):"")+' · '+esc(e.type)+'</div></div><button class="delete-btn" data-ext-delete="calendar" data-id="'+e.id+'">Eliminar</button></div>').join("")+'</div>':emptyState("No hay eventos próximos","Crea tu primer bloque de tiempo para organizar la agenda."))+'</div>';
}
function renderLearning(){
 const d=data(),hours=d.studySessions.reduce((s,x)=>s+(Number(x.minutes)||0),0)/60;
 return pageHead("APRENDIZAJE","Invierte en tus habilidades.","Registra cursos, sesiones de estudio y aprendizajes que fortalecen tu desarrollo.")+
 '<div class="grid grid-3">'+metricCard("Cursos activos",d.courses.filter(c=>c.progress<100).length,"en desarrollo","book")+metricCard("Cursos completados",d.courses.filter(c=>c.progress>=100).length,"al 100%","check")+metricCard("Horas de estudio",hours.toFixed(1)+" h","sesiones registradas","clock")+'</div>'+
 '<div class="card section-space">'+cardTitle("Mis cursos y habilidades","PLAN DE APRENDIZAJE",'<button class="btn btn-small" data-ext-action="new-course">+ Añadir curso</button>')+(d.courses.length?'<div class="grid grid-2">'+d.courses.map(c=>'<article class="review-card"><h3>'+esc(c.name)+'</h3><p>'+esc(c.provider||"Estudio personal")+(c.dueDate?" · Meta: "+dateText(c.dueDate):"")+'</p><div class="progress-label"><span>Avance</span><strong>'+c.progress+'%</strong></div><input type="range" min="0" max="100" step="5" value="'+c.progress+'" data-course-progress="'+c.id+'">'+progress(c.progress)+'<button class="delete-btn" data-ext-delete="courses" data-id="'+c.id+'">Eliminar curso</button></article>').join("")+'</div>':emptyStateExt("Tu siguiente habilidad empieza aquí","Registra un curso o habilidad que quieras desarrollar.","new-course","Añadir curso"))+'</div>'+
 '<div class="card section-space">'+cardTitle("Registro de estudio","APRENDE Y REFUERZA",'<button class="btn btn-small" data-ext-action="new-study">+ Registrar sesión</button>')+(d.studySessions.length?'<div class="table-wrap"><table class="data-table"><thead><tr><th>Fecha</th><th>Curso</th><th>Duración</th><th>Aprendizaje</th><th></th></tr></thead><tbody>'+d.studySessions.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(s=>'<tr><td>'+dateText(s.date)+'</td><td>'+esc(d.courses.find(c=>c.id===s.courseId)?.name||"Estudio libre")+'</td><td>'+s.minutes+' min</td><td>'+esc(s.topic||s.lesson||"")+'</td><td><button class="delete-btn" data-ext-delete="studySessions" data-id="'+s.id+'">×</button></td></tr>').join("")+'</tbody></table></div>':emptyState("Sin sesiones registradas","Registra una sesión para medir el tiempo que inviertes en aprender."))+'</div>';
}
function renderWellness(){
 const d=data(),month=monthKey(today()),acts=d.activities.filter(a=>a.date.startsWith(month)),sleep=d.sleepLogs.filter(a=>a.date.startsWith(month)),avg=sleep.length?sleep.reduce((s,x)=>s+Number(x.hours||0),0)/sleep.length:0;
 return pageHead("BIENESTAR","Cuida la energía con la que vives.","Un registro personal y voluntario de actividad física y descanso. No es una herramienta de diagnóstico médico.")+
 '<div class="grid grid-3">'+metricCard("Actividades",acts.length,"este mes","sun")+metricCard("Tiempo activo",Math.round(acts.reduce((s,x)=>s+Number(x.minutes||0),0)/60*10)/10+" h","actividad registrada","clock")+metricCard("Sueño promedio",avg?avg.toFixed(1)+" h":"—",sleep.length+" noches registradas","calendar")+'</div>'+
 '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Actividad y movimiento","REGISTRO PERSONAL",'<button class="btn btn-small" data-ext-action="new-activity">+ Registrar</button>')+(acts.length?'<div class="goal-list">'+acts.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(a=>'<div class="goal-row"><div><strong>'+({exercise:"Ejercicio",walk:"Caminata",mobility:"Movilidad",meditation:"Meditación",other:"Otro"}[a.type]||a.type)+'</strong><div class="goal-meta">'+dateText(a.date)+' · '+esc(a.note||"")+'</div></div><div>'+a.minutes+' min <button class="delete-btn" data-ext-delete="activities" data-id="'+a.id+'">×</button></div></div>').join("")+'</div>':emptyState("Sin actividades registradas","Registra caminatas, entrenamientos o pausas activas."))+'</div>'+
 '<div class="card">'+cardTitle("Descanso","REGISTRO DE SUEÑO",'<button class="btn btn-small" data-ext-action="new-sleep">+ Registrar</button>')+(sleep.length?'<div class="goal-list">'+sleep.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map(x=>'<div class="goal-row"><div><strong>'+dateText(x.date)+'</strong><div class="goal-meta">Calidad percibida: '+esc(x.quality)+'</div></div><div>'+x.hours+' h <button class="delete-btn" data-ext-delete="sleepLogs" data-id="'+x.id+'">×</button></div></div>').join("")+'</div>':emptyState("Sin registros de descanso","Anota tus horas dormidas y cómo percibiste la calidad del sueño."))+'</div></div>'+
 '<p class="form-note section-space">Los registros se almacenan en tu dispositivo. Usa estos datos para observar patrones, no para sustituir el criterio de un profesional de salud.</p>';
}
function renderJournal(){
 const d=data(),entries=d.journal.slice().sort((a,b)=>b.date.localeCompare(a.date));
 return pageHead("REFLEXIÓN","Un espacio para escucharte.","Registra lo que viviste, lo que sentiste y aquello que quieres recordar de tu proceso.")+
 '<div class="card">'+cardTitle("Tu diario personal","PENSAMIENTOS, EXPERIENCIAS Y GRATITUD",'<button class="btn btn-small" data-ext-action="new-journal">+ Nueva entrada</button>')+(entries.length?'<div class="journal-list">'+entries.map(e=>'<article class="journal-entry"><div class="journal-date">'+dateText(e.date)+' · '+esc(e.mood||"")+'</div><h3>'+esc(e.title||"Una nota personal")+'</h3><p>'+esc(e.body)+'</p>'+(e.gratitude?'<div class="journal-gratitude">Agradezco: '+esc(e.gratitude)+'</div>':"")+'<button class="delete-btn" data-ext-delete="journal" data-id="'+e.id+'">Eliminar entrada</button></article>').join("")+'</div>':emptyState("Las primeras líneas las escribes tú","No necesitas escribir todos los días. Empieza cuando quieras."))+'</div>';
}
function renderTravel(){
 const d=data(),trips=d.trips;
 return pageHead("EXPERIENCIAS","Haz espacio para vivir.","Guarda destinos, planes y experiencias que quieres vivir. Acompáñalos de fechas y un presupuesto.")+
 '<div class="card">'+cardTitle("Mi lista de experiencias","DESTINOS Y PLANES",'<button class="btn btn-small" data-ext-action="new-trip">+ Añadir experiencia</button>')+(trips.length?'<div class="grid grid-2">'+trips.map(t=>'<article class="review-card"><span class="pill '+(t.status==="done"?"":"gold")+'">'+({wishlist:"Algún día",planned:"Planificado",done:"Realizado"}[t.status])+'</span><h3 class="mt-12">'+esc(t.destination)+'</h3><p>'+(t.startDate?dateText(t.startDate):"Fecha por definir")+(t.endDate?" — "+dateText(t.endDate):"")+'</p><div class="review-score">'+money(t.budget||0)+'</div><p>'+esc(t.notes||"Sin notas")+'</p><button class="delete-btn" data-ext-delete="trips" data-id="'+t.id+'">Eliminar</button></article>').join("")+'</div>':emptyState("¿Qué te gustaría vivir?","Añade un destino, experiencia o aventura que quieras planificar."))+'</div>';
}
function renderMilestones(){
 const d=data(),items=d.milestones.slice().sort((a,b)=>b.date.localeCompare(a.date));
 return pageHead("RECUERDA LO QUE LOGRAS","Tus momentos importantes.","Un registro de avances, celebraciones y acontecimientos que forman parte de tu historia.")+
 '<div class="card">'+cardTitle("Mi línea de logros","PEQUEÑOS Y GRANDES MOMENTOS",'<button class="btn btn-small" data-ext-action="new-milestone">+ Registrar hito</button>')+(items.length?'<div class="timeline">'+items.map(x=>'<article class="timeline-item"><div class="timeline-date">'+dateText(x.date)+' · '+esc(x.area)+'</div><h3>'+esc(x.title)+'</h3><p>'+esc(x.description||"")+'</p><button class="delete-btn" data-ext-delete="milestones" data-id="'+x.id+'">Eliminar</button></article>').join("")+'</div>':emptyState("Todavía no hay hitos registrados","Cada logro merece un lugar en tu historia."))+'</div>';
}
function renderEvolution(){
 const d=data(),goals=state.goals,completed=goals.filter(g=>g.progress>=100).length,avg=goals.length?Math.round(goals.reduce((s,g)=>s+(Number(g.progress)||0),0)/goals.length):0;
 const fin=state.finances.entries,yearFin=fin.filter(e=>String(e.date).startsWith("2027"));
 const saved=yearFin.filter(e=>e.type==="saving").reduce((s,e)=>s+Number(e.amount||0),0);
 const studyMins=d.studySessions.filter(x=>x.date.startsWith("2027")).reduce((s,x)=>s+Number(x.minutes||0),0);
 const habitMarks=Object.keys(state.habitLogs).filter(k=>k.startsWith("2027")).reduce((s,k)=>s+(state.habitLogs[k]||[]).length,0);
 const quarters=["Q1","Q2","Q3","Q4"].map(q=>{const arr=goals.filter(g=>g.quarter===q);return {q,total:arr.length,done:arr.filter(g=>g.progress>=100).length,avg:arr.length?Math.round(arr.reduce((s,g)=>s+(Number(g.progress)||0),0)/arr.length):0};});
 return pageHead("BALANCE Y APRENDIZAJE","Mira cuánto has avanzado.","Un resumen de tus objetivos, finanzas, hábitos, formación y experiencias para revisar tu evolución.")+
 '<div class="grid grid-4">'+metricCard("Objetivos completados",completed+"/"+goals.length,"metas al 100%","target")+metricCard("Avance promedio",avg+"%","de tus objetivos","trend")+metricCard("Ahorro registrado",money(saved),"durante 2027","wallet")+metricCard("Horas de estudio",(studyMins/60).toFixed(1)+" h","durante 2027","book")+'</div>'+
 '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Tu año por trimestres","RESULTADOS POR ETAPA")+'<div class="quarter-grid">'+quarters.map(q=>'<div class="quarter-box"><strong>'+q.q+'</strong><span>'+q.done+'/'+q.total+' metas</span><div class="small muted mt-12">'+q.avg+'% promedio</div></div>').join("")+'</div></div><div class="card">'+cardTitle("Tu constancia","ACCIONES REGISTRADAS")+'<div class="metric-value">'+habitMarks+'</div><p class="form-note">Marcas de hábitos registradas en 2027.</p><div class="divider"></div><div class="small muted">'+d.milestones.length+' hitos · '+d.journal.length+' entradas de diario · '+d.trips.filter(t=>t.status==="done").length+' experiencias realizadas</div></div></div>'+
 '<div class="card section-space">'+cardTitle("Tu reflexión de cierre","LO QUE CONSTRUYES")+'<p class="serif" style="font-size:22px;line-height:1.55">«No eres solamente la suma de tus metas cumplidas. También eres lo que aprendiste, los hábitos que cuidaste y las veces que decidiste continuar.»</p><div class="inline-actions"><button class="btn" data-ext-action="print-report">Imprimir / guardar como PDF</button><button class="btn btn-secondary" data-action="export">Descargar respaldo completo</button></div></div>';
}
function readCloudConfig(){try{return JSON.parse(localStorage.getItem("visionboard_cloud_config")||"{}");}catch(e){return {};}}
function readSession(){try{return JSON.parse(localStorage.getItem("visionboard_cloud_session")||"null");}catch(e){return null;}}
function renderSync(){
 const cfg=readCloudConfig(),session=readSession();
 return pageHead("CUENTA Y RESPALDO","Tus datos, bajo tu control.","VisionBoard funciona localmente. Puedes configurar Supabase para habilitar cuenta y sincronización entre dispositivos.")+
 '<div class="grid grid-2"><div class="card">'+cardTitle("Almacenamiento actual","PRIVACIDAD LOCAL")+'<span class="pill">Datos en este navegador</span><p class="form-note mt-12">Tus objetivos, finanzas y registros se guardan en IndexedDB y en un respaldo local cuando el tamaño lo permite. No se envían a ningún servidor sin que configures y uses la sincronización.</p><button class="btn btn-secondary btn-small" data-action="export">Exportar todos mis datos</button></div><div class="card">'+cardTitle("Sincronización en nube","CONFIGURACIÓN OPCIONAL")+'<span class="pill '+(cfg.url&&cfg.key?"gold":"red")+'">'+(cfg.url&&cfg.key?"Proyecto configurado":"Pendiente de configuración")+'</span><p class="form-note mt-12">Necesitas un proyecto Supabase gratuito o propio, su URL y su clave pública anon. La base de datos debe tener la tabla y políticas incluidas en el archivo SUPABASE_SETUP.sql.</p></div></div>'+
 '<div class="card section-space">'+cardTitle("Conectar Supabase","URL DEL PROYECTO Y CLAVE PÚBLICA")+
 '<form data-ext-form="cloud-config"><div class="form-grid">'+field("Project URL","url",cfg.url||"",{full:true,placeholder:"https://xxxx.supabase.co"})+field("Anon public key","key",cfg.key||"",{full:true,placeholder:"Clave pública anon del proyecto"})+'</div><div class="field-actions"><button class="btn" type="submit">Guardar configuración</button></div></form></div>'+
 '<div class="card section-space">'+cardTitle("Tu cuenta","REGISTRO E INICIO DE SESIÓN")+
 '<form data-ext-form="cloud-auth"><div class="form-grid">'+field("Correo electrónico","email",session?.email||"",{type:"email",required:true})+field("Contraseña","password","",{type:"password",required:true})+'</div><div class="field-actions"><button class="btn btn-secondary" name="authMode" value="signup">Crear cuenta</button><button class="btn" name="authMode" value="signin">Iniciar sesión</button></div></form>'+
 (session?'<div class="divider"></div><p class="form-note">Sesión activa: '+esc(session.email||"cuenta conectada")+'</p><div class="inline-actions"><button class="btn btn-secondary btn-small" data-ext-action="cloud-push">Subir datos locales</button><button class="btn btn-secondary btn-small" data-ext-action="cloud-pull">Descargar datos de nube</button><button class="btn btn-quiet" data-ext-action="cloud-logout">Cerrar sesión</button></div>':'<p class="form-note mt-12">Después de iniciar sesión podrás subir tu espacio a la nube o descargarlo en este dispositivo.</p>')+
 '</div><div class="card section-space"><p class="form-note">Importante: el navegador guarda la sesión en este dispositivo. Usa una contraseña única. La sincronización requiere las políticas RLS de Supabase; sigue las instrucciones de SUPABASE_SETUP.sql y README.md.</p></div>';
}
function dueReminders(){
 const tasks=state.tasks.filter(t=>!t.done&&t.date<=today()).map(t=>({title:t.title,date:t.date,kind:t.date<today()?"Vencida":"Hoy"}));
 const events=data().calendar.filter(e=>e.date===today()).map(e=>({title:e.title,date:e.date,kind:"Evento hoy"}));
 const subs=data().subscriptions.filter(s=>s.nextDate&&s.nextDate<=today()).map(s=>({title:s.name+" · "+money(s.amount),date:s.nextDate,kind:"Pago pendiente"}));
 const goals=state.goals.filter(g=>g.dueDate&&g.dueDate<=today()&&g.progress<100).map(g=>({title:g.title,date:g.dueDate,kind:"Objetivo por revisar"}));
 return tasks.concat(events,subs,goals).sort((a,b)=>a.date.localeCompare(b.date));
}
function renderNotifications(){
 const d=data(),items=dueReminders();
 return pageHead("RECORDATORIOS","No pierdas de vista lo importante.","Revisa tareas vencidas, eventos de hoy, pagos pendientes y objetivos que necesitan atención.")+
 '<div class="grid grid-3">'+metricCard("Pendientes",items.length,"elementos que requieren atención","check")+metricCard("Eventos hoy",d.calendar.filter(e=>e.date===today()).length,"en tu agenda","calendar")+metricCard("Tareas vencidas",state.tasks.filter(t=>!t.done&&t.date<today()).length,"sin completar","clock")+'</div>'+
 '<div class="card section-space">'+cardTitle("Centro de recordatorios","AGENDA Y PENDIENTES",'<button class="btn btn-small" data-ext-action="request-notifications">Activar notificaciones</button>')+(items.length?'<div class="goal-list">'+items.map(x=>'<div class="goal-row"><div><strong>'+esc(x.title)+'</strong><div class="goal-meta">'+dateText(x.date)+'</div></div><span class="pill '+(x.kind==="Vencida"?"red":"gold")+'">'+x.kind+'</span></div>').join("")+'</div>':emptyState("Todo tranquilo por aquí","No hay tareas vencidas, pagos pendientes ni eventos para hoy."))+'</div>'+
 '<div class="card section-space"><p class="form-note">Las notificaciones del navegador se pueden mostrar mientras la aplicación está abierta o cuando el navegador permite notificaciones locales. Los recordatorios automáticos con la aplicación cerrada requieren un servicio push y un servidor; no están activados en esta versión.</p><button class="btn btn-secondary btn-small" data-ext-action="notify-summary">Mostrar resumen de hoy</button></div>';
}

ext.renderers={
 inicio:renderDashboardEnhanced,
 more:renderMore,
 vision:renderVision,
 finances:renderFinance,
 goals:renderGoals,
 habits:renderHabits,
 weekly:()=>renderWeeklyEnhanced(),
 calendar:renderCalendar,
 learning:renderLearning,
 wellness:renderWellness,
 journal:renderJournal,
 travel:renderTravel,
 milestones:renderMilestones,
 evolution:renderEvolution,
 sync:renderSync,
 notifications:renderNotifications
};
function renderDashboardEnhanced(){
 const d=data(),goals=state.goals,completed=goals.filter(g=>g.progress>=100).length,avg=goals.length?Math.round(goals.reduce((s,g)=>s+(Number(g.progress)||0),0)/goals.length):0;
 const logs=state.habitLogs[today()]||[],habits=state.habits.length?Math.round(logs.length/state.habits.length*100):0;
 const month=monthKey(today()),entries=state.finances.entries.filter(e=>String(e.date).startsWith(month));
 const inc=entries.filter(e=>e.type==="income").reduce((s,e)=>s+Number(e.amount||0),0),out=entries.filter(e=>e.type==="expense").reduce((s,e)=>s+Number(e.amount||0),0);
 const study=d.studySessions.filter(x=>x.date.startsWith(month)).reduce((s,x)=>s+Number(x.minutes||0),0);
 const overdue=dueReminders().length;
 const nextTasks=state.tasks.filter(t=>!t.done&&t.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5);
 const nextEvents=d.calendar.filter(e=>e.date>=today()).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).slice(0,4);
 const chart=MONTHS.map((m,i)=>{const key="2027-"+String(i+1).padStart(2,"0"),v=state.finances.entries.filter(e=>e.type==="expense"&&String(e.date).startsWith(key)).reduce((s,e)=>s+Number(e.amount||0),0);return v;});
 const maxChart=Math.max(1,...chart);
 return pageHead("TU ESPACIO PERSONAL","Tu 2027, con intención.","Una vista de tu vida en movimiento: objetivos, dinero, hábitos, aprendizaje y próximos compromisos.")+
 '<div class="hero-card"><div class="hero-copy"><div class="hero-kicker">TU PLAN · TU PROCESO · TU AÑO</div><h2 class="hero-title">Construye una vida que se sienta tan bien como se ve.</h2><p>Menos intención dispersa. Más decisiones pequeñas, medibles y sostenibles.</p><button class="btn hero-cta" data-page="vision">Revisar mi visión '+icon("arrow")+'</button></div><div class="hero-progress"><div class="ring" style="--p:'+avg+'%"><span class="ring-value">'+avg+'%</span></div><div class="ring-caption">AVANCE DE OBJETIVOS</div></div></div>'+
 '<div class="grid grid-4 section-space">'+metricCard("Metas completadas",completed+"/"+goals.length,"objetivos al 100%","target")+metricCard("Hábitos de hoy",habits+"%","cumplimiento diario","check")+metricCard("Balance del mes",money(inc-out),"ingresos menos gastos","wallet")+metricCard("Pendientes a revisar",overdue,"tareas, eventos y pagos","calendar")+'</div>'+
 '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Objetivos en movimiento","TU PROGRESO",'<button class="link-btn" data-page="goals">Ver objetivos →</button>')+(goals.length?goals.slice(0,5).map(g=>'<div class="budget-row"><div class="budget-row-head"><strong>'+esc(g.title)+'</strong><span>'+g.progress+'%</span></div>'+progress(g.progress)+'</div>').join(""):emptyState("Una meta puede cambiar tu rumbo","Empieza definiendo un resultado importante.","new-goal","Crear objetivo"))+'</div><div class="card">'+cardTitle("Agenda próxima","LO QUE VIENE",'<button class="link-btn" data-page="calendar">Abrir calendario →</button>')+(nextEvents.length?nextEvents.map(e=>'<div class="goal-row"><div><strong>'+esc(e.title)+'</strong><div class="goal-meta">'+dateText(e.date)+' · '+esc(e.start||"")+'</div></div><span class="pill">'+esc(e.type)+'</span></div>').join(""):emptyStateExt("Tu agenda está abierta","Añade un bloque de tiempo para organizar tu semana.","new-event","Crear evento"))+'</div></div>'+
 '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Gastos a lo largo del año","FINANZAS · 2027")+'<div class="bar-chart">'+chart.map((v,i)=>'<div class="bar-col"><div class="bar-value">'+(v?Math.round(v):"")+'</div><div class="bar-track"><i style="height:'+Math.max(2,v/maxChart*100)+'%"></i></div><small>'+MONTHS[i].slice(0,3)+'</small></div>').join("")+'</div><p class="form-note">Montos en soles. Solo se muestran movimientos que hayas registrado.</p></div><div class="card">'+cardTitle("Tu aprendizaje","HORAS DE ESTUDIO ESTE MES")+'<div class="metric-value">'+(study/60).toFixed(1)+' h</div><div class="progress-label mt-18"><span>Meta de referencia: 10 h</span><strong>'+pct(study,600)+'%</strong></div>'+progress(Math.min(100,pct(study,600)))+'<p class="form-note mt-12">Registra tus sesiones en Aprendizaje para llevar un historial.</p><button class="link-btn mt-12" data-page="learning">Ir a Learning Center →</button></div></div>'+
 '<div class="grid grid-2 section-space"><div class="card">'+cardTitle("Próximas tareas","UN PASO A LA VEZ")+(nextTasks.length?nextTasks.map(t=>'<div class="task-item mt-12"><button class="task-check" data-toggle-task="'+t.id+'"></button><span class="task-text">'+esc(t.title)+'</span><span class="task-date">'+dateText(t.date)+'</span></div>').join(""):emptyState("No hay tareas pendientes","Añade una acción concreta a tu semana.","new-task","Añadir tarea"))+'</div><div class="card">'+cardTitle("Tu tablero personal","RECUERDA TU DIRECCIÓN")+'<p class="serif" style="font-size:21px;line-height:1.5">'+esc(state.vision.oneThing||"Una dirección clara convierte las pequeñas decisiones en progreso.")+'</p><div class="inline-actions mt-18"><button class="btn btn-secondary btn-small" data-page="milestones">Mis logros</button><button class="btn btn-secondary btn-small" data-page="evolution">Ver mi evolución</button></div></div></div>';
}
function renderWeeklyEnhanced(){
 const week=api.weekDates(Number(state.ui.weekOffset)||0),label=new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short"}).format(week[0])+" — "+new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short",year:"numeric"}).format(week[6]);
 const dayNames=["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"];
 return pageHead("06 · EJECUCIÓN","Una semana a la vez.","Combina tareas y bloques de tiempo. Añade horas a tus eventos para visualizar tu día con más detalle.")+
 '<div class="ext-toolbar"><div class="inline-actions"><button class="icon-btn" data-week-shift="-1">'+icon("chevronLeft")+'</button><strong>'+label+'</strong><button class="icon-btn" data-week-shift="1">'+icon("chevronRight")+'</button></div><div class="inline-actions"><button class="btn btn-secondary btn-small" data-ext-action="new-event">+ Bloque horario</button><button class="btn btn-small" data-action="new-task">+ Tarea</button></div></div>'+
 '<div class="day-plan">'+week.map((dt,i)=>{const day=localISO(dt),events=data().calendar.filter(e=>e.date===day).sort((a,b)=>(a.start||"").localeCompare(b.start||"")),tasks=state.tasks.filter(t=>t.date===day);return '<div class="day-column"><h4>'+dayNames[i]+' · '+dt.getDate()+'</h4>'+events.map(e=>'<div class="day-task"><strong>'+esc(e.start||"")+'</strong> '+esc(e.title)+'<button class="delete-btn" data-ext-delete="calendar" data-id="'+e.id+'">×</button></div>').join("")+tasks.map(t=>'<div class="day-task '+(t.done?"done":"")+'"><strong>·</strong> '+esc(t.title)+'<button class="delete-btn" data-delete-task="'+t.id+'">×</button></div>').join("")+(!events.length&&!tasks.length?'<div class="small muted">Espacio libre</div>':"")+'</div>';}).join("")+'</div>'+
 '<div class="card section-space">'+cardTitle("Cierre semanal","LOGROS Y APRENDIZAJES")+'<p class="form-note">Al finalizar la semana, registra tus resultados en Revisión mensual o en tu diario personal. Una semana realista incluye trabajo, pausas y descanso.</p><button class="btn btn-secondary btn-small" data-page="journal">Escribir reflexión</button></div>';
}
function handleExtAction(action,target){
 const d=data();
 if(action==="close"){const n=$(".modal-backdrop");if(n)n.remove();}
 else if(action==="open-full-board")openVisionBoard();
 else if(action==="close-full-board")$(".vision-board-fullscreen")?.remove();
 else if(action==="preview-vision-image")openVisionImage(target.dataset.id);
 else if(action==="close-vision-image")$(".vision-image-viewer")?.remove();
 else if(action==="shuffle-vision-photos")shuffleVisionPhotos();
 else if(action==="open-vision-guide")openVisionGuide();
 else if(action==="close-vision-guide")closeVisionGuide();
 else if(action==="vision-guide-next")advanceVisionGuide(1);
 else if(action==="vision-guide-prev")advanceVisionGuide(-1);
 else if(action==="vision-coach-next")advanceVisionCoach(false);
 else if(action==="vision-coach-activate")advanceVisionCoach(true);
 else if(action==="vision-coach-skip")skipVisionCoachStep();
 else if(action==="vision-coach-retry")showVisionCoachStep(visionCoachIndex,0);
 else if(action==="vision-coach-exit")closeVisionCoach();
 else if(action.startsWith("vision-guide-"))runVisionGuideShortcut(action,target);
 else if(action==="pick-vision-images")$("#board-image-input")?.click();
 else if(action==="new-transaction")openAddTransaction();
 else if(action==="new-budget")openBudget();
 else if(action==="new-debt")openDebt();
 else if(action==="new-subscription")openSubscription();
 else if(action==="new-event"||action==="new-event-date"){openEvent();if(action==="new-event-date"&&target.dataset.date){const x=$("#date",$(".modal"));if(x)x.value=target.dataset.date;}}
 else if(action==="new-course")openCourse();
 else if(action==="new-study")openStudySession();
 else if(action==="new-activity")openActivity();
 else if(action==="new-sleep")openSleep();
 else if(action==="new-journal")openJournal();
 else if(action==="new-trip")openTrip();
 else if(action==="new-milestone")openMilestone();
 else if(action==="new-quote")extModal("Añadir frase al tablero","quote",extForm("quote",field("Frase","text","",{type:"textarea",full:true,required:true,placeholder:"Una frase que te recuerde tu dirección"})+selectField("Categoría","category","Personal",["Personal","Trabajo","Finanzas","Bienestar","Familia","Experiencias"].map(x=>({value:x,label:x})))));
 else if(action==="add-milestone"){const goal=state.goals.find(g=>g.id===target.dataset.id);extModal("Añadir hito a "+esc(goal?.title||"objetivo"),"goal-milestone",extForm("goal-milestone",field("Hito","title","",{full:true,required:true})+formDate("dueDate",today())+'<input type="hidden" name="goalId" value="'+target.dataset.id+'">'));}
 else if(action==="add-subtask"){extModal("Añadir acción relacionada","goal-subtask",extForm("goal-subtask",field("Acción","title","",{full:true,required:true})+'<input type="hidden" name="goalId" value="'+target.dataset.id+'">'));}
 else if(action==="add-evidence"){extModal("Añadir evidencia o recurso","goal-evidence",extForm("goal-evidence",field("Título","title","",{full:true})+field("Enlace (URL)","url","",{type:"url",full:true,required:true,placeholder:"https://..."})+'<input type="hidden" name="goalId" value="'+target.dataset.id+'">'));}

 else if(action==="categorize-image"){const item=state.vision.images.find(x=>x.id===target.dataset.id);if(item){const value=prompt("Categoría de esta imagen:",item.category||"Inspiración");if(value!==null){item.category=value.trim()||"Inspiración";save();refresh();}}}
 else if(action==="open-day"){state.ui.calendarDay=target.dataset.date;state.ui.calendarView="day";save();refresh();}
 else if(action==="new-review")openJournal();
 else if(action==="export-board")exportVisionBoard();
 else if(action==="print-report"){window.print();}
 else if(action==="request-notifications")requestNotifications();
 else if(action==="notify-summary")notifySummary();
 else if(action==="cloud-push")cloudPush();
 else if(action==="cloud-pull")cloudPull();
 else if(action==="cloud-logout"){localStorage.removeItem("visionboard_cloud_session");toast("Sesión cerrada.");refresh();}
}
async function handleExtSubmit(form){
 const d=data(),type=form.dataset.extForm,x=Object.fromEntries(new FormData(form).entries());
 switch(type){
  case "transaction":state.finances.entries.push({id:uid(),description:x.description.trim(),type:x.type,category:x.category,amount:Math.abs(Number(x.amount)||0),date:x.date,note:x.note||""});break;
  case "budget":d.budgets.push({id:uid(),category:x.category,limit:Number(x.limit)||0,month:x.month});break;
  case "subscription":d.subscriptions.push({id:uid(),name:x.name,amount:Number(x.amount)||0,frequency:x.frequency,nextDate:x.nextDate,category:x.category});break;
  case "debt":state.finances.debts.push({id:uid(),name:x.name,amount:Math.abs(Number(x.amount)||0),note:x.note||""});break;
  case "event":d.calendar.push({id:uid(),title:x.title,date:x.date,start:x.start,end:x.end,type:x.type,priority:x.priority,note:x.note||""});break;
  case "course":d.courses.push({id:uid(),name:x.name,provider:x.provider,dueDate:x.dueDate,hours:Number(x.hours)||0,progress:Math.max(0,Math.min(100,Number(x.progress)||0)),notes:x.notes||""});break;
  case "study":d.studySessions.push({id:uid(),courseId:x.courseId,date:x.date,minutes:Number(x.minutes)||0,topic:x.topic,lesson:x.lesson});break;
  case "activity":d.activities.push({id:uid(),type:x.type,date:x.date,minutes:Number(x.minutes)||0,note:x.note});break;
  case "sleep":d.sleepLogs.push({id:uid(),date:x.date,hours:Number(x.hours)||0,quality:x.quality,note:x.note});break;
  case "journal":d.journal.push({id:uid(),date:x.date,mood:x.mood,title:x.title,body:x.body,gratitude:x.gratitude});break;
  case "trip":d.trips.push({id:uid(),destination:x.destination,startDate:x.startDate,endDate:x.endDate,budget:Number(x.budget)||0,status:x.status,notes:x.notes});break;
  case "milestone":d.milestones.push({id:uid(),title:x.title,date:x.date,area:x.area,description:x.description});break;
  case "quote":d.visionBoard.quotes.push({id:uid(),text:x.text,category:x.category,order:d.visionBoard.quotes.length});break;
  case "goal-milestone":d.goalDetails[x.goalId]=d.goalDetails[x.goalId]||{milestones:[],subtasks:[],evidence:[]};d.goalDetails[x.goalId].milestones.push({id:uid(),title:x.title,dueDate:x.dueDate,done:false});break;
  case "goal-subtask":d.goalDetails[x.goalId]=d.goalDetails[x.goalId]||{milestones:[],subtasks:[],evidence:[]};d.goalDetails[x.goalId].subtasks.push({id:uid(),title:x.title,done:false});break;
  case "goal-evidence":if(!/^https?:\/\//i.test(x.url))throw new Error("El enlace debe comenzar con https:// o http://");d.goalDetails[x.goalId]=d.goalDetails[x.goalId]||{milestones:[],subtasks:[],evidence:[]};d.goalDetails[x.goalId].evidence.push({id:uid(),title:x.title,url:x.url});break;
  case "reward":d.habitRewards[x.habitId]={reward:x.reward,days:Number(x.days)||1};break;
  case "cloud-config":
   if(x.url&&!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(x.url.trim()))throw new Error("Usa la URL HTTPS de tu proyecto Supabase.");
   localStorage.setItem("visionboard_cloud_config",JSON.stringify({url:x.url.replace(/\/$/,""),key:x.key.trim()}));break;
  case "cloud-auth":await cloudAuth(x.email,x.password,form.dataset.submitter||"signin");break;
  default:return false;
 }
 if(type!=="cloud-auth"&&type!=="cloud-config")await api.save();
 const back=$(".modal-backdrop");if(back)back.remove();refresh();toast("Registro guardado.");return true;
}
async function cloudAuth(email,password,mode){
 const c=readCloudConfig();if(!c.url||!c.key)throw new Error("Guarda primero la URL y la anon key de Supabase.");
 const endpoint=mode==="signup"?"/auth/v1/signup":"/auth/v1/token?grant_type=password";
 const response=await fetch(c.url+endpoint,{method:"POST",headers:{"Content-Type":"application/json","apikey":c.key},body:JSON.stringify({email,password})});
 const result=await response.json();if(!response.ok)throw new Error(result.msg||result.message||result.error_description||"No se pudo autenticar.");
 if(!result.access_token){toast("Cuenta creada. Revisa tu correo si Supabase exige confirmar la dirección.");return;}
 localStorage.setItem("visionboard_cloud_session",JSON.stringify({access_token:result.access_token,refresh_token:result.refresh_token,user:result.user,email:result.user?.email}));
 toast("Sesión iniciada.");
}
async function cloudRequest(method,path,body){
 const c=readCloudConfig(),session=readSession();if(!c.url||!c.key||!session?.access_token)throw new Error("Configura Supabase e inicia sesión.");
 const response=await fetch(c.url+path,{method,headers:{"Content-Type":"application/json","apikey":c.key,"Authorization":"Bearer "+session.access_token,"Prefer":"resolution=merge-duplicates,return=representation"},body:body?JSON.stringify(body):undefined});
 const text=await response.text();if(!response.ok)throw new Error(text||"Error de sincronización.");return text?JSON.parse(text):null;
}
async function cloudPush(){
 try{const s=readSession();await cloudRequest("POST","/rest/v1/visionboard_workspaces?on_conflict=user_id",{user_id:s.user.id,content:state,updated_at:new Date().toISOString()});toast("Datos locales enviados a la nube.");}
 catch(e){toast(e.message,true);}
}
async function cloudPull(){
 try{const s=readSession(),rows=await cloudRequest("GET","/rest/v1/visionboard_workspaces?user_id=eq."+encodeURIComponent(s.user.id)+"&select=content,updated_at");
  if(!rows||!rows.length){toast("No hay datos guardados en la nube.",true);return;}
  if(!confirm("Los datos locales de este navegador serán reemplazados por la copia de la nube. ¿Continuar?"))return;
  const incoming=rows[0].content;Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,incoming);await api.save();refresh();toast("Datos descargados desde la nube.");
 }catch(e){toast(e.message,true);}
}
async function requestNotifications(){
 if(!("Notification" in window)){toast("Este navegador no admite notificaciones.",true);return;}
 const permission=await Notification.requestPermission();data().notifications.enabled=permission==="granted";await api.save();
 toast(permission==="granted"?"Notificaciones permitidas.":"No se concedió permiso para notificaciones.",permission!=="granted");refresh();
}
function notifySummary(){
 const items=dueReminders(),message=items.length?items.length+" asuntos requieren tu atención.": "Tu agenda no tiene pendientes para hoy.";
 if("Notification" in window&&Notification.permission==="granted"){new Notification("Vision Board 2027",{body:message});}
 else toast(message);
}
async function addBoardImages(files){
 const selected=Array.from(files||[]).filter(file=>file&&file.type.startsWith("image/")).slice(0,10);
 if(!selected.length){toast("Selecciona al menos una fotografía.",true);return;}
 let added=0;
 for(const file of selected){
  try{
   let bmp;
   if("createImageBitmap" in window)bmp=await createImageBitmap(file);
   else bmp=await new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);resolve(img);};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("No se pudo leer la imagen."));};img.src=url;});
   const scale=Math.min(1,1100/Math.max(bmp.width,bmp.height)),canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));
   canvas.getContext("2d").drawImage(bmp,0,0,canvas.width,canvas.height);
   if(bmp.close)bmp.close();
   state.vision.images.push({id:uid(),name:file.name,data:canvas.toDataURL("image/jpeg",.78),width:canvas.width,height:canvas.height,caption:"",category:"Inspiración",order:state.vision.images.length});
   added++;
  }catch(e){toast("No se pudo cargar "+file.name+": "+e.message,true);}
 }
 if(added){await api.save();refresh();toast(added+" "+(added===1?"fotografía añadida":"fotografías añadidas")+" a tu vision board.");}
}

function extractDraggedImageUrl(dataTransfer){
 const html=dataTransfer.getData("text/html");
 if(html){
  const template=document.createElement("template");
  template.innerHTML=html;
  const image=template.content.querySelector("img");
  const source=image?.getAttribute("src")||image?.getAttribute("data-src");
  if(source){
   try{return new URL(source,location.href).href;}catch(error){}
  }
 }
 const uriList=dataTransfer.getData("text/uri-list");
 if(uriList){
  const candidate=uriList.split(/\r?\n/).map(line=>line.trim()).find(line=>line&&!line.startsWith("#"));
  if(candidate)return candidate;
 }
 const plain=dataTransfer.getData("text/plain").trim();
 if(/^https?:\/\/\S+$/i.test(plain)||/^data:image\//i.test(plain))return plain;
 return "";
}
async function addBoardImageUrl(rawUrl){
 let url;
 try{
  if(/^data:image\//i.test(rawUrl))url=rawUrl;
  else{
   const parsed=new URL(rawUrl,location.href);
   if(!["http:","https:"].includes(parsed.protocol))throw new Error("Solo se admiten imágenes web seguras (HTTP o HTTPS).");
   url=parsed.href;
  }
  const response=await fetch(url,{mode:"cors",credentials:"omit"});
  if(!response.ok)throw new Error("No se pudo descargar la imagen.");
  const blob=await response.blob();
  if(!blob.type.startsWith("image/"))throw new Error("El elemento arrastrado no es una imagen.");
  if(blob.size>20*1024*1024)throw new Error("La imagen supera el límite de 20 MB.");
  const file=typeof File==="function"?new File([blob],"imagen-arrastrada",{type:blob.type}):blob;
  await addBoardImages([file]);
 }catch(fetchError){
  if(/^data:image\//i.test(url))throw fetchError;
  // Some websites show images to the browser but block cross-origin downloads.
  // In that case, keep the original image URL as a local board reference.
  await new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=resolve;
   image.onerror=()=>reject(new Error("La página de origen no permite importar esta imagen. Prueba descargándola primero a tu dispositivo."));
   image.referrerPolicy="no-referrer";
   image.src=url;
  });
  state.vision.images.push({
   id:uid(),
   name:"Imagen enlazada",
   data:url,
   sourceUrl:url,
   caption:"",
   category:"Inspiración",
   order:state.vision.images.length
  });
  await api.save();
  refresh();
  toast("Imagen añadida desde su enlace. Para conservarla aunque la página cambie, descárgala y adjúntala desde tu dispositivo.");
 }
}

function exportVisionBoard(){
 const board=$("#vision-board");if(!board){toast("No hay tablero para exportar.",true);return;}
 const canvas=document.createElement("canvas");canvas.width=1600;canvas.height=1200;const ctx=canvas.getContext("2d");
 ctx.fillStyle="#f4f1e9";ctx.fillRect(0,0,1600,1200);ctx.fillStyle="#262923";ctx.font="44px Georgia";ctx.fillText("VISION BOARD 2027",80,90);
 const items=Array.from(board.querySelectorAll(".vision-tile,.vision-quote"));let x=80,y=140,w=450,h=300;
 let chain=Promise.resolve();
 items.forEach((el,i)=>{chain=chain.then(()=>new Promise(resolve=>{
   if(el.classList.contains("vision-tile")){const img=new Image();img.onload=()=>{ctx.drawImage(img,x,y,w,h);ctx.fillStyle="#262923";ctx.font="22px Georgia";ctx.fillText((el.querySelector(".vision-tile-caption")?.textContent||"").slice(0,45),x,y+h+30);resolve();};img.onerror=resolve;img.src=el.querySelector("img").src;}
   else{ctx.fillStyle="#e9e2d3";ctx.fillRect(x,y,w,h);ctx.fillStyle="#262923";ctx.font="28px Georgia";wrapText(ctx,el.querySelector("p")?.textContent||"",x+30,y+85,w-60,40);resolve();}
   x+=500;if(x>1100){x=80;y+=390;}
  }));});
 chain.then(()=>{const a=document.createElement("a");a.href=canvas.toDataURL("image/png");a.download="vision-board-2027.png";a.click();});
}
function wrapText(ctx,text,x,y,maxWidth,lineHeight){const words=text.split(" ");let line="";for(const word of words){const test=line+word+" ";if(ctx.measureText(test).width>maxWidth&&line){ctx.fillText(line,x,y);line=word+" ";y+=lineHeight;}else line=test;}ctx.fillText(line,x,y);}
let dragId=null;
document.addEventListener("dragstart",e=>{const el=e.target.closest("[data-board-item],[data-board-quote]");if(!el)return;dragId=el.dataset.boardItem||el.dataset.boardQuote;el.classList.add("dragging");e.dataTransfer.setData("text/plain",dragId);});
document.addEventListener("dragend",e=>{const el=e.target.closest(".vision-tile,.vision-quote");if(el)el.classList.remove("dragging");});
document.addEventListener("dragover",e=>{if(e.target.closest(".vision-tile,.vision-quote"))e.preventDefault();});
document.addEventListener("drop",e=>{
 const target=e.target.closest(".vision-tile,.vision-quote");if(!target||!dragId)return;e.preventDefault();
 const to=target.dataset.boardItem||target.dataset.boardQuote;if(dragId===to)return;
 const all=data().visionBoard.quotes.concat(state.vision.images).sort((a,b)=>(a.order||0)-(b.order||0));
 const from=all.findIndex(x=>x.id===dragId),dest=all.findIndex(x=>x.id===to);if(from<0||dest<0)return;
 const [moved]=all.splice(from,1);all.splice(dest,0,moved);all.forEach((x,i)=>x.order=i);state.vision.images.forEach(x=>{const f=all.find(y=>y.id===x.id);if(f)x.order=f.order;});data().visionBoard.quotes.forEach(x=>{const f=all.find(y=>y.id===x.id);if(f)x.order=f.order;});dragId=null;save();refresh();
});
document.addEventListener("click",e=>{
 if(visionCoachFlow.length){
  const step=visionCoachFlow[visionCoachIndex];
  if(e.isTrusted&&step&&(step.dismissOnTargetClick||step.activate)&&e.target.closest(step.selector)){
   const current=visionCoachIndex;
   visionCoachTimer=setTimeout(()=>showVisionCoachStep(current+1),step.dismissOnTargetClick?620:220);
  }
 }
 const b=e.target.closest("[data-ext-action]");if(b){handleExtAction(b.dataset.extAction,b);return;}
 const subToggle=e.target.closest("[data-ext-toggle-subtask]");if(subToggle){const list=data().goalDetails[subToggle.dataset.extToggleSubtask]?.subtasks||[],item=list.find(x=>x.id===subToggle.dataset.id);if(item){item.done=!item.done;save();refresh();}return;}
 const subDelete=e.target.closest("[data-ext-delete-subtask]");if(subDelete){const list=data().goalDetails[subDelete.dataset.extDeleteSubtask]?.subtasks||[],i=list.findIndex(x=>x.id===subDelete.dataset.id);if(i>=0)list.splice(i,1);save();refresh();return;}
 const milestoneDelete=e.target.closest("[data-ext-delete-milestone]");if(milestoneDelete){const list=data().goalDetails[milestoneDelete.dataset.extDeleteMilestone]?.milestones||[],i=list.findIndex(x=>x.id===milestoneDelete.dataset.id);if(i>=0)list.splice(i,1);save();refresh();return;}
 const evidence=e.target.closest("[data-ext-delete-evidence]");if(evidence){const list=data().goalDetails[evidence.dataset.extDeleteEvidence]?.evidence||[];const i=list.findIndex(x=>x.id===evidence.dataset.id);if(i>=0)list.splice(i,1);save();refresh();return;}
 const del=e.target.closest("[data-ext-delete]");if(del){const key=del.dataset.extDelete,id=del.dataset.id;if(confirm("¿Eliminar este registro?")){const list=key==="entries"?state.finances.entries:key==="debts"?state.finances.debts:data()[key];if(Array.isArray(list)){const index=list.findIndex(x=>x.id===id);if(index>=0)list.splice(index,1);}save();refresh();}return;}
 const imageDel=e.target.closest("[data-ext-delete-image]");if(imageDel){state.vision.images=state.vision.images.filter(x=>x.id!==imageDel.dataset.extDeleteImage);save();refresh();return;}
 const quoteDel=e.target.closest("[data-ext-delete-quote]");if(quoteDel){data().visionBoard.quotes=data().visionBoard.quotes.filter(x=>x.id!==quoteDel.dataset.extDeleteQuote);save();refresh();return;}
 const toggle=e.target.closest("[data-ext-toggle-milestone]");if(toggle){const list=data().goalDetails[toggle.dataset.extToggleMilestone]?.milestones||[],item=list.find(x=>x.id===toggle.dataset.id);if(item){item.done=!item.done;save();refresh();}return;}
 const skip=e.target.closest("[data-ext-skip]");
 if(skip){const reason=prompt("¿Qué dificultó cumplir este hábito hoy?");if(reason!==null){data().habitReasons[skip.dataset.date+"|"+skip.dataset.extSkip]=reason;save();toast("Nota guardada.");refresh();}return;}
 const habit=e.target.closest("[data-ext-habit]");if(habit){const id=habit.dataset.extHabit,date=habit.dataset.date,logs=state.habitLogs[date]||[];if(logs.includes(id)){state.habitLogs[date]=logs.filter(x=>x!==id);}else{state.habitLogs[date]=logs.concat(id);delete data().habitReasons[date+"|"+id];}save();refresh();return;}
 const hm=e.target.closest("[data-ext-habit-month]");if(hm){const p=(state.ui.habitMonth||"2027-01").split("-").map(Number),dt=new Date(p[0],p[1]-1+Number(hm.dataset.extHabitMonth),1);state.ui.habitMonth=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0");save();refresh();return;}
 const view=e.target.closest("[data-ext-calendar-view]");if(view){state.ui.calendarView=view.dataset.extCalendarView;save();refresh();return;}
 const prevday=e.target.closest("[data-ext-cal-day]");if(prevday){const date=new Date((state.ui.calendarDay||today())+"T12:00:00");date.setDate(date.getDate()+Number(prevday.dataset.extCalDay));state.ui.calendarDay=localISO(date);save();refresh();return;}
 const selectedDay=e.target.closest("[data-ext-select-day]");if(selectedDay){state.ui.calendarDay=selectedDay.value;save();refresh();return;}
 const cm=e.target.closest("[data-ext-cal-month]");if(cm){const p=(state.ui.calendarMonth||monthKey(today())).split("-").map(Number),dt=new Date(p[0],p[1]-1+Number(cm.dataset.extCalMonth),1);state.ui.calendarMonth=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0");save();refresh();return;}
 const em=e.target.closest("[data-ext-month]");if(em){const p=currentMonth().split("-").map(Number),dt=new Date(p[0],p[1]-1+Number(em.dataset.extMonth),1);setMonth(dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0"));return;}
 const gm=e.target.closest("[data-ext-goal-progress]");if(gm){const g=state.goals.find(x=>x.id===gm.dataset.extGoalProgress);if(g){g.progress=Number(gm.value);save();refresh();}return;}
 const cp=e.target.closest("[data-course-progress]");if(cp){const c=data().courses.find(x=>x.id===cp.dataset.courseProgress);if(c){c.progress=Number(cp.value);save();refresh();}return;}
});
document.addEventListener("submit",async e=>{
 const form=e.target.closest("form[data-ext-form]");if(!form)return;e.preventDefault();
 form.dataset.submitter=e.submitter?.value||"signin";
 try{await handleExtSubmit(form);}catch(error){toast(error.message||"No se pudo guardar el registro.",true);}
});
document.addEventListener("change",e=>{
 const day=e.target.closest("[data-ext-select-day]");if(day){state.ui.calendarDay=day.value;save();refresh();return;}
 const goal=e.target.closest("[data-ext-goal-progress]");if(goal){const item=state.goals.find(x=>x.id===goal.dataset.extGoalProgress);if(item){item.progress=Number(goal.value);api.queueSave();api.render();}}
 const course=e.target.closest("[data-course-progress]");if(course){const item=data().courses.find(x=>x.id===course.dataset.courseProgress);if(item){item.progress=Number(course.value);api.queueSave();api.render();}}
});
document.addEventListener("change",e=>{
 if(e.target.id==="board-image-input"&&e.target.files.length)addBoardImages(e.target.files);
});

document.addEventListener("dragover",e=>{
 if(state.ui.page!=="vision")return;
 const content=document.querySelector(".content");
 if(!content||!content.contains(e.target))return;
 const types=Array.from(e.dataTransfer?.types||[]);
 const hasImagePayload=types.includes("Files")||types.includes("text/uri-list")||types.includes("text/html");
 if(!hasImagePayload)return;
 e.preventDefault();
 if(e.dataTransfer)e.dataTransfer.dropEffect="copy";
 document.querySelector(".vision-collection-card")?.classList.add("vision-drop-target");
});
document.addEventListener("dragleave",e=>{
 const content=document.querySelector(".content");
 if(!content||!e.relatedTarget||!content.contains(e.relatedTarget)){
  document.querySelector(".vision-collection-card")?.classList.remove("vision-drop-target");
 }
});
document.addEventListener("drop",async e=>{
 if(state.ui.page!=="vision")return;
 const content=document.querySelector(".content");
 if(!content||!content.contains(e.target))return;
 const transfer=e.dataTransfer;
 if(!transfer)return;
 const files=Array.from(transfer.files||[]).filter(file=>file.type&&file.type.startsWith("image/"));
 const imageUrl=files.length?"":extractDraggedImageUrl(transfer);
 if(!files.length&&!imageUrl)return;
 e.preventDefault();
 e.stopPropagation();
 if(typeof e.stopImmediatePropagation==="function")e.stopImmediatePropagation();
 document.querySelector(".vision-collection-card")?.classList.remove("vision-drop-target");
 if(files.length){
  await addBoardImages(files);
  return;
 }
 try{
  await addBoardImageUrl(imageUrl);
 }catch(error){
  toast(error.message||"No se pudo añadir la imagen arrastrada.",true);
 }
},true);
document.addEventListener("paste",e=>{
 if(state.ui.page!=="vision")return;
 const items=Array.from(e.clipboardData?.items||[]);
 const files=items.filter(item=>item.type.startsWith("image/")).map(item=>item.getAsFile()).filter(Boolean);
 if(files.length){e.preventDefault();addBoardImages(files);}
});
document.addEventListener("keydown",e=>{
 const zone=e.target.closest&&e.target.closest("#vision-photo-dropzone");
 if(zone&&(e.key==="Enter"||e.key===" ")){e.preventDefault();$("#board-image-input")?.click();}
});

document.addEventListener("keydown",e=>{if(e.key==="Escape"){$(".modal-backdrop")?.remove();}});

document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(visionCoachFlow.length){closeVisionCoach();return;}if($(".vision-guide-overlay")){closeVisionGuide();return;}$(".vision-image-viewer")?.remove();$(".vision-board-fullscreen")?.remove();}});
})();