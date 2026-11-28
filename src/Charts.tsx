// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import {createContext,useContext,useId,useState} from 'react';
import {invoke} from '@tauri-apps/api/core';
import {type Chart,division,signs,vargas,combustion} from './domain';
export const ChartLayout=createContext({style:'North Indian',outer:false});
const northCells=[
 '160,0 240,80 160,160 80,80','0,0 160,0 80,80','0,0 80,80 0,160',
 '0,160 80,80 160,160 80,240','0,160 80,240 0,320','0,320 80,240 160,320',
 '160,160 240,240 160,320 80,240','160,320 240,240 320,320','240,240 320,160 320,320',
 '160,160 240,80 320,160 240,240','320,0 320,160 240,80','160,0 320,0 240,80'
];
const indianCells=[[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1],[0,0]];
const northCenters=[[160,81],[82,36],[41,79],[81,158],[41,239],[80,280],[160,237],[240,280],[279,239],[239,158],[279,79],[239,37]];
const short:Record<string,string>={Ascendant:'Lg',Sun:'Su',Moon:'Mo',Mars:'Ma',Mercury:'Me',Jupiter:'Ju',Venus:'Ve',Saturn:'Sa',Rahu:'Ra',Ketu:'Ke',Uranus:'Ur',Neptune:'Ne',Pluto:'Pl'};
export async function exportBytes(kind:string,bytes:Uint8Array){return invoke<boolean>('export_file',{kind,bytes:Array.from(bytes)})}
export function ChartView({chart,n=1,compact=false,style,origin='Lagna',label='Observation'}:{chart:Chart;n?:number;compact?:boolean;style?:string;origin?:string;label?:string}){
 const id=useId();const [selected,setSelected]=useState<number|null>(null);const [error,setError]=useState('');
 const preferred=useContext(ChartLayout);
 const visible=preferred.outer?chart.planets:chart.planets.filter(b=>!['Uranus','Neptune','Pluto'].includes(b.name));
 const bodies=[{name:'Ascendant',longitude:chart.asc,speed:1},...visible];const reference=origin==='Lagna'?chart.asc:chart.planets.find(p=>p.name===origin)!.longitude;const asc=division(reference,n);
 const groups=signs.map((_,s)=>bodies.filter(p=>division(p.longitude,n)===s));
 const layout=style||preferred.style;const north=layout==='North Indian';const cell=(s:number,x:number,y:number,house=0)=>{const members=groups[s];const lines=Array.from({length:Math.ceil(members.length/3)},(_,i)=>members.slice(i*3,i*3+3));
 return <g key={s} role="button" tabIndex={0} aria-label={signs[s]+': '+groups[s].map(p=>p.name).join(', ')} onClick={()=>setSelected(s)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')setSelected(s)}} style={{cursor:'pointer'}}><title>{signs[s]} · {groups[s].map(p=>p.name).join(', ')||'No placements'}</title>
 {north?<polygon points={northCells[house]} fill={selected===s?"#e9d9ba":"transparent"} stroke="#917b55"/>:<rect x={x-30} y={y-20} width={60} height={40} fill="transparent"/>}<text x={x} y={y-5-(lines.length>2?5:0)} fill="#9d7c43" fontSize={north?12:9} letterSpacing="1">{north?s+1:signs[s].slice(0,3).toUpperCase()}</text>{lines.map((t,i)=><text key={i} x={x} y={y+10+i*12-(lines.length>2?5:0)} fontSize={north?10:12} fill="#433755" fontWeight="600">{t.map((p,j)=><tspan key={p.name}>{j>0?" ":""}{short[p.name]}<tspan baselineShift="super" fontSize="6">{p.speed<0?"R":""}{combustion(p,chart.planets[0].longitude)?.active?"c":""}</tspan></tspan>)}</text>)}</g>};
 async function save(kind:string){try{const node=document.getElementById(id);if(!node)return;const xml=new XMLSerializer().serializeToString(node);
 if(kind==='svg'){await exportBytes(kind,new TextEncoder().encode(xml));return}const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=1424;canvas.getContext('2d')!.drawImage(img,0,0,1280,1424);const b=await new Promise<Blob|null>(r=>canvas.toBlob(r));if(b)await exportBytes('png',new Uint8Array(await b.arrayBuffer()))}finally{URL.revokeObjectURL(url)}}catch(e){setError(String(e))}}
 return <div className={'chart '+(compact?'mini':'')}><svg id={id} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 356" width="320" height="356" textAnchor="middle" fontFamily="Segoe UI, sans-serif" aria-label={label+' D'+n+' '+layout+' chart from '+origin}><rect width="320" height="356" rx="6" fill="#f4ead6"/><g transform="translate(8 8) scale(.95)"><rect x="1" y="1" width="318" height="318" fill="none" stroke="#ac956c"/>
 {north?<><path d="M0 0L320 320M320 0L0 320M160 0L320 160L160 320L0 160Z" fill="none" stroke="#ac956c"/>{northCenters.map(([x,y],i)=>cell((asc+i)%12,x,y,i))}</>:<>{indianCells.map(([x,y],i)=><g key={i}><rect x={80*x} y={80*y} width="80" height="80" fill={selected===i?'#e9d9ba':'none'} stroke="#ac956c"/>{cell(i,x*80+40,y*80+38)}</g>)}<circle cx="160" cy="144" r="26" fill="none" stroke="#b89d6b"/><path d="m160 122 20 35h-40zm0 44-20-35h40z" fill="none" stroke="#a78954"/><text x="160" y="193" fontFamily="Georgia,serif" fontSize="17" fill="#40344d">{vargas[n]}</text><text x="160" y="209" fontSize="9" fill="#776c64">D{n} · SIDEREAL</text></>}</g><text x="160" y="328" fill="#55485a" fontSize="8">{label.slice(0,34)} · {chart.local.slice(0,16).replace('T',' ')} · D{n} · {origin}</text><text x="160" y="344" fill="#685849" fontSize="8">TRIKAAL · Created &amp; Developed by Atharv Hatwar</text></svg>
 {selected!==null&&<p aria-live="polite">House {(selected-asc+12)%12+1} · {signs[selected]} · {groups[selected].map(p=>p.name+' '+(p.longitude%30).toFixed(2)+'° natal'+(p.speed<0?' · retrograde':'')+(combustion(p,chart.planets[0].longitude)?.active?' · combust':'')).join(', ')||'No placements'}</p>}
 {!compact&&<div className="row"><button onClick={()=>save('svg')}>Save SVG</button><button onClick={()=>save('png')}>Save PNG</button></div>}{error&&<p role="alert">{error}</p>}</div>
}
