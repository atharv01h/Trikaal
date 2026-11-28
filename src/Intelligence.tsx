// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import {useEffect,useState} from 'react';
import {invoke} from '@tauri-apps/api/core';
export interface Model{name:string;description:string;repo:string;revision:string;file:string;sha256:string;bytes:number;license:string}
export interface Installed{model:Model;installed:boolean;partial:number}
interface Hardware{arch:string;cpu:string;ram:number;free:number;threads:number;gpu:string}
const size=(n:number)=>(n/1e9).toFixed(2)+' GB';
export function Intelligence({selected,choose}:{selected:string;choose:(v:string)=>void}){
 const [rows,set]=useState<Installed[]>([]),[hw,hardware]=useState<Hardware|null>(null),[busy,work]=useState(''),[notice,msg]=useState(''),[discard,confirm]=useState(''),[speed,rate]=useState(0);
 useEffect(()=>{let active=true;let last=0,at=Date.now();async function refresh(){try{const r=await invoke<Installed[]>('models');if(!active)return;set(r);const item=r.find(x=>x.model.name===busy);if(item){const t=Date.now();if(last>0&&t>at)rate(Math.max(0,item.partial-last)/(t-at)/1000);at=t;last=item.partial}}catch(e){if(active)msg(String(e))}}refresh();const timer=setInterval(refresh,busy?800:5000);invoke<Hardware>('hardware').then(h=>{if(active)hardware(h)}).catch(e=>msg(String(e)));return()=>{active=false;clearInterval(timer)}},[busy]);
 async function action(cmd:string,name:string,partial=false){try{work(name);msg('');const r=await invoke<string|null>(cmd,{name,partial});msg(r||'Model storage updated.');set(await invoke('models'))}catch(e){msg(String(e))}finally{work('');confirm('');rate(0)}}
 return <><section className="panel"><div className="eyebrow">LOCAL HARDWARE</div><h2>{hw?.cpu||'Detecting hardware…'}</h2>{hw&&<p>{hw.arch} · {hw.threads} logical threads · {size(hw.free)} available of {size(hw.ram)} RAM<br/>{hw.gpu} <small> · total and free VRAM</small></p>}</section>
 <div className="tiles">{rows.map(({model:m,installed,partial})=><section className="panel" key={m.name}><div className="eyebrow">{installed?'INSTALLED':partial?'PARTIAL DOWNLOAD':'AVAILABLE TO DOWNLOAD'}</div><h2>{m.name}</h2><p>{m.description}</p><small>{size(m.bytes)} · Q4_K_M · {hw&&hw.free>m.bytes+1200000000?'Fits estimated CPU memory budget':'Check available memory'}</small>
 {partial>0&&!installed&&<><progress max={m.bytes} value={partial}/><small>{size(partial)} of {size(m.bytes)} {busy===m.name?'· '+speed.toFixed(1)+' MB/s':''}</small></>}
 <div className="row">{installed?<><button className="primary" onClick={()=>choose(m.name)}>{selected===m.name?'Selected':'Use intelligence'}</button><button disabled={!!busy} onClick={()=>confirm(m.name)}>Remove</button></>:busy===m.name?<button onClick={()=>invoke('pause_download')}>Pause download</button>:<><button className="primary" disabled={!!busy} onClick={()=>action('download',m.name)}>{partial?'Resume':'Download'}</button><button disabled={!!busy} onClick={()=>action('import_model',m.name)}>Import GGUF</button>{partial>0&&<button disabled={!!busy} onClick={()=>confirm(m.name)}>Discard</button>}</>}</div>
 {discard===m.name&&<p>Remove this {installed?'model':'partial download'}? <button onClick={()=>action('remove_model',m.name,!installed)}>Confirm</button> <button onClick={()=>confirm('')}>Keep</button></p>}
 <details><summary>Advanced information &amp; license</summary><p>{m.repo}<br/>{m.license}</p><code>{m.file}<br/>Revision {m.revision}<br/>SHA-256 {m.sha256}</code></details></section>)}</div><p role="status">{notice}</p></>
}
