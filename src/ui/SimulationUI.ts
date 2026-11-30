import { AircraftStore, CheckId, DEG, FT, KNOT } from '../sim/AircraftStore';
import { PilotCamera } from '../input/PilotCamera';
import type {ChecklistBooklet} from '../scene/ChecklistBooklet';
export class SimulationUI {
  root:HTMLElement;checkOpen=false;helpOpen=false;controlOpen=false;
  private booklet?:ChecklistBooklet;
  constructor(private store:AircraftStore,private pilot:PilotCamera,private reset:()=>void,private modalBlocked:()=>boolean=()=>false){
    this.root=document.createElement('div');this.root.id='ui';document.querySelector('#app')!.append(this.root);
    this.root.innerHTML=`
    <header class="topbar"><div class="brand"><span class="brand-symbol">⌁</span><strong>FLIGHTLAB<span>COCKPIT STUDIES</span></strong><i></i><div class="aircraft">CESSNA 172N<small>1978 · ANALOG</small></div></div><div class="top-actions"><span id="flight-status"><i></i> FINAL APPROACH</span><button id="pause" aria-label="Pause simulation">Ⅱ <span>Pause</span></button><button id="reset" title="Reset approach · R">↺ <span>Reset</span></button><button id="help" aria-label="Open controls and help">?</button></div></header>
    <div class="scenario-label"><span>01 / APPROACH STUDY</span><p>Runway 36 <i>·</i> Clear skies <i>·</i> Calm wind</p></div>
    <div id="reticle"><i></i></div><div id="tooltip" hidden></div><div id="notice" role="status" aria-live="polite" hidden></div>
    <section id="checklist" class="kneeboard" aria-label="Before landing checklist" hidden>
      <div class="checklist-title"><h1>Checklist: Cessna 172N <span>— Before Landing</span></h1><button class="close" id="close-check" aria-label="Close checklist">×</button></div>
      <h2 class="checklist-section">Before Landing</h2>
      <div id="check-rows"></div>
      <h2 class="checklist-section">Landing Configuration</h2>
      <div id="flap-row" class="printed-row"><span class="check-mark" aria-hidden="true"></span><span class="check-copy">Flaps</span><span class="dot-leader" aria-hidden="true"></span><strong id="flap-status" class="check-state">20°</strong></div>
      <div id="airspeed-row" class="printed-row"><span class="check-mark" aria-hidden="true"></span><span class="check-copy">Airspeed</span><span class="dot-leader" aria-hidden="true"></span><strong class="check-state">Below 85 KIAS</strong></div>
      <div class="checklist-total"><span>Before Landing Checklist</span><span class="dot-leader" aria-hidden="true"></span><strong id="verified-count">Incomplete</strong></div>
    </section>
    <section id="help-card" class="utility-card" aria-label="Flight controls" hidden><button id="close-help" class="close" aria-label="Close help">×</button><span class="eyebrow">THE LEFT SEAT</span><h2>Make yourself familiar.</h2><p>Click empty cockpit space to capture the mouse. Aim the reticle at a control and click. Or hold the right mouse button to look and use a free cursor to select controls.</p><dl><dt>W / S</dt><dd>Pitch down / up</dd><dt>A / D</dt><dd>Roll left / right</dd><dt>Q / E</dt><dd>Rudder left / right</dd><dt>+ / −</dt><dd>Increase / decrease power</dd><dt>[ / ]</dt><dd>Retract / extend flaps</dd><dt>I / K</dt><dd>Trim nose up / down</dd><dt>Space</dt><dd>Recenter your view</dd><dt>C · P · R</dt><dd>Checklist · pause · reset</dd><dt>Esc</dt><dd>Release mouse</dd></dl><div class="view-buttons"><button data-view="forward">Forward</button><button data-view="panel">Panel</button><button data-view="lap">Lap</button><button data-view="left">Left</button><button data-view="right">Right</button></div><p class="small">Procedural prototype. Simplified flight dynamics and ground contact. Not a certified simulator or a substitute for aircraft procedures or instruction.</p></section>
    <section id="control-card" class="utility-card" aria-label="Accessible cockpit controls" hidden><button class="close" id="close-controls" aria-label="Close accessible controls">×</button><span class="eyebrow">ACCESSIBLE CONTROLS</span><h2>Aircraft configuration</h2><p>These operate the same aircraft state as the physical controls.</p><label>Throttle <output id="power-output"></output><input id="power" type="range" min="0" max="100" step="1" aria-label="Throttle percentage"></label><label>Mixture<select id="mix"><option value="1">Rich</option><option value="0.65">Lean</option><option value="0">Idle cutoff</option></select></label><label>Carburetor heat<button id="heat-toggle"></button></label><label>Fuel selector<select id="fuel"><option>BOTH</option><option>LEFT</option><option>RIGHT</option><option>OFF</option></select></label><label>Flaps<div class="inline"><button id="flaps-up">− 10°</button><output id="flap-output"></output><button id="flaps-down">+ 10°</button></div></label><label>Altimeter setting (inHg)<input id="baro" type="number" min="28" max="31" step="0.01" value="29.92"></label><button id="inspect-view">Look down to inspect restraint ↘</button></section>
    <section id="end-card" class="end-card" aria-label="Landing debrief" hidden><span class="eyebrow">LANDING DEBRIEF</span><h2 id="end-title"></h2><dl id="landing-metrics"></dl><p id="landing-reasons"></p><p>Training heuristics · simplified gear and rollout.</p><button id="restart">Retry approach ↺</button></section>
    <footer><button id="check-toggle" class="check-tab"><span class="check-icon">☷</span><span>Before landing<small id="tab-progress">CHECKLIST · 0 / 4</small></span><b>↗</b></button><div class="look-hint" id="look-hint"><span>CLICK TO LOOK AROUND</span><small>Right-drag for free cursor <i>·</i> Space to recenter</small></div><div class="footer-right"><button id="controls-toggle" title="Accessible aircraft controls">Controls</button><button id="look-forward" title="Recenter view">⌖ Forward</button><span>LOCAL / OFFLINE READY</span></div></footer>`;
    const rows=[['restraint','Seats, Belts & Harnesses','Secure'],['fuel','Fuel Selector','Both'],['mixture','Mixture','Rich'],['carb','Carburetor Heat','On']] as [CheckId,string,string][];
    this.el('check-rows').innerHTML=rows.map(([id,name,value])=>`<button class="check-row printed-row${id==='fuel'||id==='carb'?' highlighted':''}" id="check-${id}" data-check="${id}" aria-pressed="false"><span class="check-mark" aria-hidden="true"></span><span class="check-copy">${name}</span><span class="dot-leader" aria-hidden="true"></span><strong class="check-state">${value}</strong></button>`).join('');
    for(const [id] of rows)this.el(`check-${id}`).onclick=()=>store.verify(id);
    this.el('pause').onclick=()=>this.pause();this.el('reset').onclick=reset;this.el('restart').onclick=reset;
    this.el('check-toggle').onclick=()=>this.toggleChecklist();this.el('close-check').onclick=()=>this.toggleChecklist(false);
    this.el('help').onclick=()=>this.toggleHelp();this.el('close-help').onclick=()=>this.toggleHelp(false);
    this.el('controls-toggle').onclick=()=>this.toggleControls();this.el('close-controls').onclick=()=>this.toggleControls(false);
    this.el('look-forward').onclick=()=>pilot.recenter();
    this.root.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.onclick=()=>{pilot.look(b.dataset.view as 'forward');this.toggleHelp(false)});
    this.el('inspect-view').onclick=()=>{pilot.look('lap');this.toggleControls(false)};
    this.el('power').oninput=e=>store.state.throttle=Number((e.target as HTMLInputElement).value)/100;
    this.el('mix').onchange=e=>{store.state.mixture=Number((e.target as HTMLSelectElement).value);store.invalidateChecks();store.log('Mixture changed · use the red cockpit knob for training credit')};
    this.el('heat-toggle').onclick=()=>{store.state.carbHeat=!store.state.carbHeat;store.invalidateChecks();store.log(`Carb heat ${store.state.carbHeat?'ON':'OFF'} · use the cockpit control for training credit`)};
    this.el('fuel').onchange=e=>{store.state.fuelSelector=(e.target as HTMLSelectElement).value as typeof store.state.fuelSelector;store.invalidateChecks();store.log(`Fuel selector ${store.state.fuelSelector} · use the physical selector for training credit`)};
    this.el('flaps-up').onclick=()=>store.flaps(-10);this.el('flaps-down').onclick=()=>store.flaps(10);
    this.el('baro').onchange=e=>{const n=Number((e.target as HTMLInputElement).value);if(Number.isFinite(n))store.state.altimeterSetting=Math.min(31,Math.max(28,n))};
    document.addEventListener('flightlab-message',((e:CustomEvent)=>store.log(e.detail)) as EventListener);
  }
  el(id:string){return this.root.querySelector<HTMLElement>(`#${id}`)!}
  attachPhysicalChecklist(booklet:ChecklistBooklet){
    this.booklet=booklet;this.checkOpen=true;booklet.root.visible=true;
    this.root.dataset.checklistPresentation='physical';this.root.dataset.checklistVisible='true';
    this.el('check-toggle').title='Checklist on your lap · C show / hide';this.el('check-toggle').setAttribute('aria-expanded','true');
    const inspect=document.createElement('button');inspect.textContent='Checklist detail';inspect.onclick=()=>{this.toggleChecklist(true);this.pilot.inspectChecklist();this.toggleHelp(false)};
    this.root.querySelector('.view-buttons')!.append(inspect);
  }
  pause(){if(this.modalBlocked()||this.store.state.finished)return;if(this.store.state.paused&&!this.store.canResume()){this.store.log('Look down and click the physical belt buckle before starting.');return}this.store.state.paused=!this.store.state.paused;this.store.log(this.store.state.paused?'Simulation paused':'Simulation resumed')}
  toggleChecklist(open=!this.checkOpen){this.checkOpen=open;if(this.booklet){this.booklet.root.visible=open;this.root.dataset.checklistVisible=String(open);this.el('check-toggle').setAttribute('aria-expanded',String(open))}else this.el('checklist').hidden=!open;if(open){this.pilot.release();this.toggleHelp(false);this.toggleControls(false)}}
  toggleHelp(open=!this.helpOpen){this.helpOpen=open;this.el('help-card').hidden=!open;if(open){this.pilot.release();this.toggleControls(false)}}
  toggleControls(open=!this.controlOpen){this.controlOpen=open;this.el('control-card').hidden=!open;if(open){this.pilot.release();this.toggleHelp(false)}}
  update(){
    const s=this.store.state;let count=0;
    for(const id of Object.keys(s.checks) as CheckId[]){const row=this.el(`check-${id}`),ok=s.checks[id]&&this.store.checkCondition(id),ready=this.store.checkCondition(id);if(ok)count++;
      row.classList.toggle('verified',ok);row.classList.toggle('attention',!ready);row.querySelector('.check-mark')!.textContent=ok?'✓':'';row.setAttribute('aria-pressed',String(ok));row.setAttribute('aria-label',`${row.querySelector('.check-copy')!.textContent} — ${row.querySelector('.check-state')!.textContent}; ${ok?'checked':ready?'ready to check':'not checked'}`);}
    this.el('verified-count').textContent=count===4?'Complete':'Incomplete';this.el('tab-progress').textContent=`CHECKLIST · ${count} / 4`;
    const flapGood=Math.abs(s.flapPosition-20)<.1&&s.flapCommand===20&&!s.flapOverspeed&&this.store.physicallyConfigured('flaps');
    const markTarget=(id:string,good:boolean,label:string)=>{const row=this.el(id);row.querySelector('.check-mark')!.textContent=good?'✓':'';row.classList.toggle('complete',good);row.dataset.complete=String(good);row.setAttribute('aria-label',`${label}; ${good?'target met':'target not met'}`)};
    markTarget('flap-row',flapGood,'Flaps — 20°');markTarget('airspeed-row',s.speed/KNOT<85,'Airspeed — Below 85 KIAS');
    this.el('flight-status').innerHTML=`<i class="${s.paused?'paused':''}"></i> ${s.finished?'EXERCISE ENDED':s.training&&!s.training.setupComplete?'COCKPIT SETUP':s.paused?'PAUSED':s.landing.phase==='rollout'?'ROLLOUT':'FINAL APPROACH'}`;
    const pauseLabel=s.paused?'▶ <span>Resume</span>':'Ⅱ <span>Pause</span>';
    if(this.el('pause').innerHTML!==pauseLabel)this.el('pause').innerHTML=pauseLabel;
    this.el('pause').setAttribute('aria-label',s.paused?'Resume simulation':'Pause simulation');
    this.el('look-hint').hidden=this.pilot.locked||(this.checkOpen&&!this.booklet);
    this.el('end-card').hidden=!s.finished;this.el('end-title').textContent=s.contactMessage;
    const t=s.landing.touchdown;
    if(s.finished&&t){
      const metrics=[['Touchdown descent',`${Math.max(0,-t.verticalSpeed)*196.8504|0} ft/min`],['Touchdown airspeed',`${(t.airspeed/KNOT).toFixed(1)} kt`],['Touchdown groundspeed',`${(t.groundSpeed/KNOT).toFixed(1)} kt`],['Runway alignment',`${Math.abs(t.headingError/DEG).toFixed(1)}°`],['Centerline deviation',`${Math.abs(t.centerline).toFixed(1)} m ${t.centerline<0?'left':'right'}`],['Touchdown position',`${t.fromThreshold.toFixed(0)} m past threshold`],['Bank / pitch',`${(t.bank/DEG).toFixed(1)}° / ${(t.pitch/DEG).toFixed(1)}°`],['Controlled rollout',s.landing.controlled?'Yes':'No']];
      this.el('landing-metrics').innerHTML=metrics.map(([label,value])=>`<dt>${label}</dt><dd>${value}</dd>`).join('');
      this.el('landing-reasons').textContent=s.landing.reasons.join(' · ');
    }
    if(s.finished)this.pilot.release();
    const warning=s.flapOverspeed?'FLAP OVERSPEED · reduce below 85 KIAS':s.speed/KNOT>160?'AIRSPEED LIMIT · above 160 KIAS':s.stall?'STALL WARNING · reduce angle of attack':s.rpm<500?'ENGINE POWER LOST · check fuel and mixture':'';
    const notice=s.finished?'':s.training&&!s.training.setupComplete?'PAUSED SETUP · Look down and click the belt buckle, then Resume when ready.':s.landing.phase==='rollout'?`ROLLOUT · ${(s.groundSpeed/KNOT).toFixed(0)} kt · W brake · Q/E steer · − reduce power`:warning||(performance.now()<s.noticeUntil?s.notice:'');this.el('notice').hidden=!notice;this.el('notice').textContent=notice;
    if(this.controlOpen){
      const assign=(id:string,value:string)=>{const el=this.el(id) as HTMLInputElement;if(document.activeElement!==el)el.value=value};
      assign('power',String(Math.round(s.throttle*100)));assign('mix',String(s.mixture));assign('fuel',s.fuelSelector);assign('baro',s.altimeterSetting.toFixed(2));
      this.el('power-output').textContent=`${Math.round(s.throttle*100)}%`;this.el('heat-toggle').textContent=s.carbHeat?'ON · click for OFF':'OFF · click for ON';this.el('flap-output').textContent=`${s.flapPosition.toFixed(0)}° → ${s.flapCommand}°`;
    }
    // Inspectable DOM output for regression tests; never an additional flight HUD.
    this.root.dataset.simTime=s.time.toFixed(2);this.root.dataset.altitude=(s.y/FT).toFixed(1);this.root.dataset.airspeed=(s.speed/KNOT).toFixed(1);this.root.dataset.flaps=s.flapPosition.toFixed(2);this.root.dataset.rpm=s.rpm.toFixed(0);
    this.root.dataset.landingPhase=s.landing.phase;
    this.booklet?.update();
    if(this.booklet)this.root.dataset.checklistTextureUpdates=String(this.booklet.paintCount);
  }
}
