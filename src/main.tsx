// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import {useEffect,useMemo,useState,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {invoke} from '@tauri-apps/api/core';
import {Clock as ClockIcon,Activity,BookOpen,CalendarDays,ChartNoAxesColumn,ChevronRight,Compass,Cpu,FileText,Flower2,GitBranch,House,Layers3,MapPin,Moon,Orbit,Settings2,ShieldCheck,Sparkles,Sun,Timer,Users,Waypoints} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {type Chart,type Profile,newProfile,civilNow,division,signs,sign,dms,vargas,dasha,subperiods} from './domain';
import {Calendar,Orbits} from './SkyTools';
import {Annual,Strength,Sensitivity,Yogas,Muhurta} from './Advanced';
import {Matching} from './Matching';
import {Profiles,Location} from './Profiles';
import {Intelligence} from './Intelligence';
import {Observatory,Positions,Wheel} from './Observatory';
import {Dashas,Library,Methods,Panchang,Transits} from './Readings';
import {ChartLayout,ChartView} from './Charts';
import {HouseStudy,TraditionalStudy,VargaMatrix,VargaStudy,DivisionTable} from './ChartStudy';
import {Assistant} from './Assistant';
import {Support} from './Support';
import logo from '../resources/branding/trikaal.svg';
import './style.css';
const navigation:[string,[string,LucideIcon][]][]=[['Workspace',[['Observatory',House],['AI Jyotish',Sparkles],['Birth profiles',Users]]],['Chart studies',[['Kundli',Compass],['Divisional charts',Layers3],['Dashas',Timer],['Jaimini',GitBranch],['KP astrology',Waypoints],['Numerology',ChartNoAxesColumn],['Planetary strength',Activity],['Yogas',Flower2],['Varshaphal',Sun],['Compatibility',Users],['Birth-time study',Timer]]],['Sky & calendar',[['Live cosmos',Orbit],['Transits',Activity],['Panchang',CalendarDays],['Muhurta',ClockIcon]]],['Resources',[['Classical library',BookOpen],['Reports',FileText],['Intelligence manager',Cpu],['Settings',Settings2],['About & creator',Flower2]]]];
const explanations:Record<string,string>={'Observatory':'Your sky, charts and daily almanac.','AI Jyotish':'Read the selected chart with your local intelligence.','Birth profiles':'Birth details and consultation notes on this computer.','Kundli':'Sidereal placements for the selected moment.','Divisional charts':'Compare the divisions of a single chart.','Dashas':'Explore the nested periods of the birth Moon.','Live cosmos':'Set an observation time and inspect the geocentric sky.','Transits':'Planetary relationships at the observation time.','Panchang':'Lunar calendar and horizon events at the observation site.','Intelligence manager':'Manage the intelligence available on this computer.','Classical library':'Search classical texts and calculation references offline.','Reports':'Prepare a printable chart record.'};
function stored<T,>(key:string,fallback:T):T{try{return JSON.parse(localStorage.getItem('trikaal.'+key)||'null')??fallback}catch{return fallback}}
function usePref<T,>(key:string,fallback:T):[T,(v:T)=>void]{const [value,set]=useState<T>(()=>stored(key,fallback));return [value,v=>{set(v);localStorage.setItem('trikaal.'+key,JSON.stringify(v))}]}
function Creator(){return <button className="creator" onClick={()=>invoke('open_creator')}>Created &amp; Developed by <b>Atharv Hatwar ↗</b></button>}
import {Numerology} from './Numerology';
import {ReportExport} from './ReportExport';
import {useKnowledge} from './knowledge';
function App(){
 const [page,go]=useState('Kundli'),[all,setAll]=useState<Profile[]>([]),[selected,select]=usePref<number|null>('active',null),[site,setSite]=usePref('site',newProfile()),[draft,setDraft]=useState(site);
 const [theme,setTheme]=usePref('theme','Midnight'),[font,setFont]=usePref('font',15),[motion,setMotion]=usePref('motion',false),[engine,setEngine]=usePref('engine','Auto'),[threads,setThreads]=usePref('threads',4),[layers,setLayers]=usePref('layers',0);
 const [aya,setAya]=usePref('ayanamsa','Lahiri'),[houses,setHouses]=usePref('houses','Whole sign'),[node,setNode]=usePref('node','True'),[style,setStyle]=usePref('chartStyle','North Indian'),[tropical,setTropical]=usePref('tropical',false);
 useEffect(()=>{let active=true;if(localStorage.getItem('trikaal.layers')===null){
   invoke<{gpu:string}>('hardware').then(h=>{if(active&&/GTX 1650/i.test(h.gpu)&&localStorage.getItem('trikaal.layers')===null)setLayers(12)}).catch(()=>{});
 }return()=>{active=false}},[]);
 const [focus,setFocus]=useState('');
 const openReading=(scope:string)=>{setFocus(scope);go('AI Jyotish')};
 const [clock,tick]=useState(Date.now()),[manual,setManual]=useState(''),[n,setN]=useState(9),[compare,setCompare]=useState(1);
 const [charts,setCharts]=useState<{live:Chart;reading:Chart;kp:Chart|null;context:Profile;manual:string}|null>(null),[err,error]=useState(''),[saved,note]=useState(''),[status,buildStatus]=useState('Loading build identity…');
 const [outer,setOuter]=usePref('chartOuterPlanets',false);
 const board=useMemo(()=>({style,outer}),[style,outer]);
 const [origin,setOrigin]=useState('Lagna');
 const [reportDetails,setReportDetails]=useState(true);
 const [intro,setIntro]=usePref('onboarded',false);const [advancedNav,expand]=useState(true);
 const profile=all.find(p=>p.id===selected);const p=profile||site;
 const effective=useMemo(()=>({...p,input:{...p.input,ayanamsa:aya,node,houses}}),[p,aya,node,houses]);
 const natalCache=useRef<{key:string;chart:Promise<Chart>}|null>(null);
 const refresh=async()=>{setAll(await invoke<Profile[]>('profiles'))};
 useEffect(()=>{refresh().catch(e=>error(String(e)));invoke<{status:string}>('identity').then(i=>buildStatus(i.status)).catch(e=>error(String(e)));let timer:number;const update=()=>{tick(Date.now());timer=window.setTimeout(update,60000-(Date.now()%60000))};update();return()=>clearTimeout(timer)},[]);
 useEffect(()=>setCharts(null),[p,aya,node,houses,manual]);
 const slice=Math.floor(clock/60000);const kpPage=page==='KP astrology';
 useEffect(()=>{let active=true;error('');async function compute(){const base={...p.input,ayanamsa:aya,node,houses};const now=new Date();let local=manual||civilNow(base.zone,now);let fold=manual?site.input.fold:0;
 // Determine the occurrence for live clocks during a repeated civil hour using UTC at the native boundary.
 const liveInput={...base,local,fold};const live=manual?await invoke<Chart>('calculate',{input:liveInput}):await invoke<Chart>('calculate_live',{input:liveInput,utc:now.toISOString()});
 const input=profile?base:liveInput;let reading=live;if(profile){const key=JSON.stringify(input);if(natalCache.current?.key!==key){const chart=invoke<Chart>('calculate',{input});natalCache.current={key,chart};chart.catch(()=>{if(natalCache.current?.chart===chart)natalCache.current=null})}reading=await natalCache.current.chart;}
 const k=kpPage?(profile||manual?await invoke<Chart>('calculate',{input:{...input,ayanamsa:'Krishnamurti',houses:'Placidus'}}):await invoke<Chart>('calculate_live',{input:{...input,ayanamsa:'Krishnamurti',houses:'Placidus'},utc:now.toISOString()})):null;
 if(active)setCharts({live,reading,kp:k,context:effective,manual})}compute().catch(e=>{if(active)error(String(e))});return()=>{active=false}},[p,profile,aya,node,houses,manual,slice,kpPage,site.input.fold]);
 const pick=(r:Profile,created=false)=>{if(created){setStyle('North Indian');setOrigin('Lagna')}select(r.id);go('Kundli')};const valid=charts?.context===effective&&charts.manual===manual;const c=valid?charts.reading:null;const live=valid?charts.live:null;
 const [annualYear,setAnnualYear]=useState<number|null>(null);
 const year=annualYear??Number((live?.local||new Date().toISOString()).slice(0,4));
 const {dossier,warning}=useKnowledge(p,effective,c,live,year);
 const heading=navigation.flatMap(([,items])=>items).find(([k])=>k===page)?.[1]||House;const Icon=heading;const nav=(s:string)=>{go(s);note('');document.querySelector('main')?.scrollTo(0,0)};
 const pagesWithoutChart=['About & creator','Birth profiles','Classical library','Intelligence manager','Settings'];const need=!pagesWithoutChart.includes(page);
 const chartSelect=(val:number,fn:(v:number)=>void)=><select aria-label="Division" value={val} onChange={e=>fn(+e.target.value)}>{Object.entries(vargas).map(([k,v])=><option key={k} value={k}>D{k} · {v}</option>)}</select>;
 const options=(name:string,v:string,fn:(x:string)=>void,items:string[])=><label>{name}<select value={v} onChange={e=>fn(e.target.value)}>{items.map(x=><option key={x}>{x}</option>)}</select></label>;
 return <ChartLayout.Provider value={board}><div className={'app '+(theme==='Daylight'?'light':theme==='High contrast'?'contrast':'')+(motion?' reduced':'')} style={{fontSize:font}}>
 <aside><div className="brand"><img src={logo} alt=""/><div>TRIKAAL <small>त्रिकाल</small></div></div><nav>{navigation.map(([group,items])=><div key={group}><button className="nav-label" onClick={()=>{if(group==='Chart studies')expand(!advancedNav)}} disabled={group!=='Chart studies'}>{group}{group==='Chart studies'&&(advancedNav?' −':' +')}</button>{(group!=='Chart studies'||advancedNav)&&items.map(([s,I])=><button key={s} className={page===s?'nav active':'nav'} onClick={()=>nav(s)}><I size={16}/>{s}</button>)}</div>)}</nav><div className="side-foot"><Support/><Creator/></div></aside>
 <div className="work"><header><div className="crumb"><Icon size={16}/> Workspace <ChevronRight size={13}/> <b>{page}</b></div><div className="row"><span className="offline"><i/> Local workspace</span><button className="icon" aria-label="Toggle light theme" onClick={()=>setTheme(theme==='Daylight'?'Midnight':'Daylight')}>{theme==='Daylight'?<Moon size={16}/>:<Sun size={16}/>}</button></div></header>
 <main><div className="mast"><div><h1>{page}</h1>{explanations[page]&&<p>{explanations[page]}</p>}</div><label className="profile-picker"><span>CHART CONTEXT</span><select value={profile?.id??''} onChange={e=>select(e.target.value?+e.target.value:null)}><option value="">Observation site</option>{all.map(p=><option key={p.id} value={p.id!}>{p.name}</option>)}</select></label></div>
 {!intro&&page==='Observatory'&&<div className="welcome"><div><b>Welcome to TRIKAAL · त्रिकाल</b><small>Ancient Wisdom. Cosmic Intelligence.　<Creator/></small></div><button onClick={()=>setIntro(true)}>Get started</button></div>}
 {err&&<div className="alert" role="alert">{err} {manual&&<button onClick={()=>setManual('')}>Return to live sky</button>} <button onClick={()=>nav('Settings')}>Settings</button></div>}{need&&!c&&!err&&<p role="status">Calculating the sky…</p>}
 {page==='Birth profiles'&&<Profiles all={all} active={selected} onSelect={pick} refresh={refresh}/>}
 {page==='Intelligence manager'&&<Intelligence selected={engine} choose={setEngine}/>}
 {page==='Classical library'&&<Library/>}
 {page==='About & creator'&&<section className="panel about"><img src={logo} alt="TRIKAAL emblem"/><h2>TRIKAAL · त्रिकाल</h2><p>Ancient Wisdom. Cosmic Intelligence.</p><Creator/><p>Intelligent Indian Astrology and Traditional Knowledge Platform<br/>Trikaal Sutra · version 0.1.3</p><p><ShieldCheck size={16}/> {status}</p><small>Traditional calculation conventions and tables are adapted from PyJHora. See Third-Party Notices for upstream credits. Swiss Ephemeris by Astrodienst AG · GeoNames geography, CC BY 4.0 · IANA time zones · llama.cpp by its contributors. Model developers and license details appear in Intelligence manager.</small><p>Copyright © 2026 Atharv Hatwar</p></section>}
 {page==='Settings'&&<><section className="panel"><h2>Calculation &amp; appearance</h2><div className="fields">{options('Ayanamsa',aya,setAya,['Lahiri','Raman','Krishnamurti'])}{options('House system',houses,setHouses,['Whole sign','Placidus','Equal'])}{options('Lunar nodes',node,setNode,['True','Mean'])}{options('Chart layout',style,setStyle,['South Indian','North Indian'])}{options('Theme',theme,setTheme,['Midnight','Daylight','High contrast'])}{options('Planet table',tropical?'Tropical':'Sidereal',v=>setTropical(v==='Tropical'),['Sidereal','Tropical'])}<label>Interface size<input type="range" min="13" max="20" value={font} onChange={e=>setFont(+e.target.value)}/></label><label>Reduce motion<input type="checkbox" checked={motion} onChange={e=>setMotion(e.target.checked)}/></label></div></section>
 <form className="panel" onSubmit={async e=>{e.preventDefault();try{await invoke('calculate',{input:{...draft.input,local:civilNow(draft.input.zone)}});setSite(draft);note('Observation site saved.')}catch(e){note(String(e))}}}><h2>Observation site</h2><Location p={draft} set={setDraft}/><button className="primary">Save site</button><p>{saved}</p></form>
 <section className="panel"><h2>Inference</h2><div className="fields">{options('Intelligence',engine,setEngine,['Auto','Sutra','Shruti','Maharishi','Medha','Prajna'])}<label>CPU threads<input type="number" min="1" max="16" value={threads} onChange={e=>setThreads(Math.min(16,Math.max(1,+e.target.value)))}/></label><label>GPU layers (0 uses CPU)<input type="number" min="0" max="99" value={layers} onChange={e=>setLayers(Math.min(99,Math.max(0,+e.target.value)))}/></label></div><Creator/></section></>}
 {charts&&c&&live&&<>{page==='Observatory'&&<Observatory c={live} reading={c} p={effective} live={!manual} go={nav}/>}
 {page==='AI Jyotish'&&warning&&<p role="alert">{warning}</p>}
 {page==='AI Jyotish'&&<Assistant dossier={dossier} year={year} setYear={setAnnualYear} key={JSON.stringify([p.id,p.input,c.version,manual,aya,node,houses,engine])} c={c} live={live} p={effective} focus={focus} onFocus={setFocus} selected={engine} threads={threads} layers={layers}/>}
 {page==='Live cosmos'&&<><section className="panel"><h2>Astrological time machine</h2><label>Observation time in {p.input.zone}<input aria-label="Observation time" type="datetime-local" step="1" min="1800-01-01T00:00" max="2398-12-31T23:59" value={manual||live.local.slice(0,19)} onChange={e=>setManual(e.target.value)}/></label><button onClick={()=>setManual('')}>Return to live sky</button><p>Geocentric apparent longitude · radius separates labels · {live.utc} UTC</p><Wheel c={live}/></section><section className="panel"><Positions c={live} tropical={tropical}/></section></>}
 {page==='Kundli'&&<><section className="panel"><div className="section-head"><h2>D1 · Rashi</h2><small>{p.id?p.name:p.place} · {c.local}</small></div><div className="row">{options('Chart layout',style,setStyle,['North Indian','South Indian'])}{options('House 1 reference',origin,setOrigin,['Lagna','Moon','Sun'])}<label>Show outer planets<input type="checkbox" checked={outer} onChange={e=>setOuter(e.target.checked)}/></label><button onClick={()=>openReading(origin==='Moon'?'Chandra Lagna':origin==='Sun'?'Surya Lagna':'D1')}>Read this Rashi chart</button></div><div className="chart-layout"><ChartView chart={c} origin={origin} style={style} label={p.name||p.place}/><div><div className="eyebrow">ASCENDANT</div><h2>{signs[sign(c.asc)]}</h2><p>{dms(c.asc)} · {aya}</p><div className="data-row">Midheaven <b>{signs[sign(c.mc)]} {dms(c.mc)}</b></div><div className="data-row">House system <b>{houses}</b></div><div className="data-row">Birth time <b>{p.id?p.accuracy:'Observation'}</b></div><small>House 1 begins at {origin} in the sign chart. Numbers 1–12 identify Aries through Pisces. Lg marks Lagna. Superscript R marks retrograde motion and c marks combustion in the natal sky. The table below uses {houses} cusps.</small></div></div></section><section className="panel"><h2>Planetary positions</h2><Positions c={c} tropical={tropical}/></section><HouseStudy chart={c} system={houses}/><TraditionalStudy chart={c}/></>}
 {page==='Divisional charts'&&<><p>Higher divisions change quickly with birth time. {p.id?'Recorded accuracy: '+p.accuracy+'.':''} Signs follow the Parashari conventions listed in the method notes.</p><div className="tiles">{[[n,setN],[compare,setCompare]].map(([v,f],i)=><section className="panel" key={i}>{chartSelect(v as number,f as (x:number)=>void)}<ChartView chart={c} n={v as number} style={style} label={p.name||p.place}/><DivisionTable chart={c} n={v as number}/><button onClick={()=>openReading('D'+v)}>Read D{String(v)} with AI</button></section>)}</div><VargaStudy chart={c}/></>}
 {page==='Planetary strength'&&<Strength c={c}/>}
 {page==='Yogas'&&<Yogas c={c}/>}
 {page==='Muhurta'&&<Muhurta c={live} zone={p.input.zone}/>}
 {['Varshaphal','Compatibility','Birth-time study'].includes(page)&&!profile&&<section className="panel"><h2>Select a birth profile</h2><button onClick={()=>nav('Birth profiles')}>Open birth profiles</button></section>}
 {profile&&page==='Compatibility'&&<Matching c={c} p={effective} all={all}/>}
 {profile&&page==='Birth-time study'&&<Sensitivity c={c} p={effective}/>}
 {profile&&page==='Varshaphal'&&<Annual c={c} p={effective}/>}
 {page==='Dashas'&&<Dashas c={c}/>}
 {['Jaimini','KP astrology'].includes(page)&&<Methods page={page} c={page==='KP astrology'&&charts.kp?charts.kp:c} p={p}/>}
 {page==='Numerology'&&<Numerology key={JSON.stringify([p.id,p.name,c.local])} birth={c.local} name={p.name} now={live.local} peers={all.filter(v=>v.id!==p.id)}/>}
 {page==='Panchang'&&<Panchang c={live}/>}
 {page==='Live cosmos'&&<Orbits key={live.utc} utc={live.utc} input={{...p.input,ayanamsa:aya,node,houses}}/>}
 {page==='Transits'&&<Calendar key={p.place+String(manual)+aya} start={live.local} input={{...p.input,ayanamsa:aya,node,houses}}/>}
 {page==='Transits'&&<Transits c={live} natal={c} profile={!!profile}/>}
 {page==='Reports'&&<section className="panel report"><div className="report-cover"><img src={logo} alt="Trikaal emblem" width="74"/><p>TRIKAAL · त्रिकाल</p><h2>Janma Kundli · Chart record</h2><h3>{p.name||'Observation chart'}</h3><p>{p.place} · {p.input.lat}°, {p.input.lon}° · {p.input.zone}<br/>{c.local} · {p.id?p.accuracy+' birth time':'Observation time'}<br/>{aya} · {houses} houses · {node} nodes · Swiss Ephemeris {c.version}</p><p>Prepared {live.local} · {p.input.zone}<br/>Trikaal by Atharv Hatwar</p><ReportExport key={JSON.stringify([p.id,p.input,aya,houses,node,reportDetails,style])} title={p.name||'Observation chart'}/></div>
 <h3>Contents</h3><ol className="report-contents"><li><a href="#report-natal">Birth sky and planetary positions</a></li>{reportDetails&&<><li><a href="#report-houses">House cusps and lords</a></li><li><a href="#report-vargas">Navamsha and divisional placements</a></li><li><a href="#report-timing">Timing and classical interpretation</a></li><li><a href="#report-calendar">Panchanga, strengths and current transits</a></li><li><a href="#report-numbers">Numerology</a></li></>}</ol>
 <h3 id="report-natal">Birth sky</h3><p>{signs[sign(c.asc)]} rises at {dms(c.asc)}. The Moon occupies {signs[sign(c.planets[1].longitude)]} and the Sun occupies {signs[sign(c.planets[0].longitude)]}. These are sidereal signs for the selected time and place.</p><ChartView chart={c} compact style={style} label={p.name||p.place}/><Positions c={c}/><label className="print-control">Include detailed studies<input type="checkbox" checked={reportDetails} onChange={e=>setReportDetails(e.target.checked)}/></label>
 {reportDetails&&<><div id="report-houses"/><HouseStudy chart={c} system={houses}/><h3 id="report-vargas">D9 · Navamsha</h3><ChartView chart={c} n={9} compact label={p.name||p.place}/>
 <h3>Divisional placements</h3><VargaMatrix chart={c}/>
 <h3 id="report-timing">Vimshottari periods</h3><table><thead><tr><th>Mahadasha</th><th>Start (UTC)</th><th>End (UTC)</th></tr></thead><tbody>{dasha(c).map(v=><tr key={v.start}><td>{v.lord}</td><td>{new Date(v.start).toISOString().slice(0,10)}</td><td>{new Date(v.end).toISOString().slice(0,10)}</td></tr>)}</tbody></table><Yogas c={c}/><TraditionalStudy chart={c}/><div id="report-calendar"/><Panchang c={c}/><Strength c={c}/><Methods page="Jaimini" c={c} p={p}/><Transits c={live} natal={c} profile={!!profile}/><div id="report-numbers"/><Numerology key={String(p.id)+c.local} birth={c.local} name={p.name} now={live.local} report/></>}
 <p>Sources include Swiss Ephemeris by Astrodienst, PyJHora calculation conventions, and N. Chidambaram Iyer’s 1885 translation of Brihat Jataka. Western numerology uses the methods described by Hans Decoz. The application includes third-party notices and calculation references.</p><p>Calculated positions and traditional chart divisions. Interpretation depends on the chosen convention and recorded birth time.</p><Creator/></section>}
 {page==='Observatory'&&profile&&(()=>{const period=dasha(c).find(x=>x.start<=clock&&x.end>clock);const sub=period&&subperiods(period).find(x=>x.start<=clock&&x.end>clock);return period&&<section className="panel"><h2>Current Vimshottari period</h2><p>{profile.name} · {period.lord} Mahadasha · {sub?.lord} Antardasha</p><button onClick={()=>go('Dashas')}>Explore timeline</button></section>})()}
 </>}<footer><span><MapPin size={13}/> {p.place} · {p.input.zone}</span><Creator/></footer></main></div></div></ChartLayout.Provider>
}
createRoot(document.getElementById('root')!).render(<App/>);
