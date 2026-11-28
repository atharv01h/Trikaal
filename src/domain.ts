// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
export interface Input {local:string; zone:string; lat:number; lon:number; ayanamsa:string; node:string; houses:string; fold:number|null}
export interface Profile {id:number|null;name:string;place:string;input:Input;accuracy:string;notes:string;favorite:boolean;group:string}
export interface Planet {name:string;longitude:number;tropical:number;speed:number;distance:number}
export interface Chart {utc:string;local:string;jd:number;version:string;ayanamsa:number;sidereal_time:number;asc:number;mc:number;cusps:number[];planets:Planet[];events:[string,string|null][]}
export const signs='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
export const mansions=['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishtha','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
export const mod=(v:number,n=360)=>((v%n)+n)%n;
export const sign=(v:number)=>Math.floor(mod(v)/30);
export function mansion(v:number){const pada=Math.floor(mod(v)*108/360);return {name:mansions[Math.floor(pada/4)],pada:pada%4+1,index:Math.floor(pada/4)}}
export function dms(v:number){const s=Math.floor(mod(v,30)*3600+1e-8);return Math.floor(s/3600)+'° '+String(Math.floor(s/60)%60).padStart(2,'0')+'′ '+String(s%60).padStart(2,'0')+'″'}
export function civilNow(zone:string,time=new Date()){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(time).map(x=>[x.type,x.value]));return parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute+':'+parts.second}
export const newProfile=():Profile=>({id:null,name:'',place:'Ujjain, India',input:{local:civilNow('Asia/Kolkata'),zone:'Asia/Kolkata',lat:23.1765,lon:75.7885,ayanamsa:'Lahiri',node:'True',houses:'Whole sign',fold:null},accuracy:'Confirmed',notes:'',favorite:false,group:''});
export const vargas:Record<number,string>={1:'Rashi',2:'Hora',3:'Drekkana',4:'Chaturthamsha',7:'Saptamsha',9:'Navamsha',10:'Dashamsha',12:'Dwadashamsha',16:'Shodashamsha',20:'Vimshamsha',24:'Chaturvimshamsha',27:'Saptavimshamsha',30:'Trimshamsha',40:'Khavedamsha',45:'Akshavedamsha',60:'Shashtiamsha'};
export function division(v:number,n:number):number{
 const s=sign(v),deg=mod(v,30),p=Math.floor(deg*n/30),odd=s%2===0;
 switch(n){
 case 1:return s;
 case 2:return (odd===(p===0))?4:3;
 case 3:return (s+4*p)%12;
 case 4:return (s+3*p)%12;
 case 7:return (s+p+(odd?0:6))%12;
 case 9:return (9*s+p)%12;
 case 10:return (s+p+(odd?0:8))%12;
 case 12:case 60:return (s+p)%12;
 case 16:case 45:return (4*(s%3)+p)%12;
 case 20:return ([0,8,4][s%3]+p)%12;
 case 24:return ((odd?4:3)+p)%12;
 case 27:return (3*(s%4)+p)%12;
 case 30:{const bounds=odd?[5,10,18,25,30]:[5,12,20,25,30];return (odd?[0,10,8,2,6]:[1,5,11,9,7])[bounds.findIndex(b=>deg<b)]}
 case 40:return ((odd?0:6)+p)%12;
 default:throw Error('Unsupported division');
 }}
export function positionHouse(v:number,cusps:number[]){return cusps.findIndex((c,i)=>mod(v-c)<mod(cusps[(i+1)%12]-c))+1}
const tithis='Pratipada Dvitiya Tritiya Chaturthi Panchami Shashthi Saptami Ashtami Navami Dashami Ekadashi Dvadashi Trayodashi Chaturdashi'.split(' ');
const yogas='Vishkambha Priti Ayushman Saubhagya Shobhana Atiganda Sukarma Dhriti Shula Ganda Vriddhi Dhruva Vyaghata Harshana Vajra Siddhi Vyatipata Variyana Parigha Shiva Siddha Sadhya Shubha Shukla Brahma Indra Vaidhriti'.split(' ');
export function panchang(c:Chart){const [sun,moon]=c.planets;const phase=mod(moon.longitude-sun.longitude);const t=Math.floor(phase/12),half=Math.floor(phase/6);return {tithi:t%15===14?(t===14?'Purnima':'Amavasya'):tithis[t%15],paksha:t<15?'Shukla':'Krishna',nakshatra:mansion(moon.longitude).name,pada:mansion(moon.longitude).pada,yoga:yogas[Math.floor(mod(moon.longitude+sun.longitude)*27/360)],karana:half===0?'Kimstughna':half>=57?['Shakuni','Chatushpada','Naga'][half-57]:['Bava','Balava','Kaulava','Taitila','Gara','Vanija','Vishti'][(half-1)%7],phase}}
export const rulers='Ketu Venus Sun Moon Mars Rahu Jupiter Saturn Mercury'.split(' ');
const years=[7,20,6,10,7,18,16,19,17];
const yearMs=365.25*86400000;
export interface Period {lord:string;start:number;end:number}
export function dasha(c:Chart):Period[]{const moon=mod(c.planets[1].longitude)*27/360;const first=Math.floor(moon)%9;let start=Date.parse(c.utc)-(moon%1)*years[first]*yearMs;
 return Array.from({length:10},(_,k)=>{const i=(first+k)%9;const end=start+years[i]*yearMs;const period={lord:rulers[i],start,end};start=end;return period})}
export function subperiods(p:Period){let start=p.start;return Array.from({length:9},(_,k)=>{const i=(rulers.indexOf(p.lord)+k)%9;const end=k===8?p.end:start+(p.end-p.start)*years[i]/120;const item={lord:rulers[i],start,end};start=end;return item})}
export function kp(v:number){const f=mod(v)*27/360;const star=rulers[Math.floor(f)%9];let portion=f%1,idx=rulers.indexOf(star);const out=[star];for(let level=0;level<2;level++){for(let j=0;j<9;j++){const i=(idx+j)%9,w=years[i]/120;if(portion<w||j===8){out.push(rulers[i]);portion/=w;idx=i;break}portion-=w}}return out}
export function karakas(c:Chart,eight:boolean){return c.planets.filter(p=>['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn',...(eight?['Rahu']:[])].includes(p.name)).map(p=>({name:p.name,degree:p.name==='Rahu'?30-mod(p.longitude,30):mod(p.longitude,30)})).sort((a,b)=>b.degree-a.degree)}
function majorAspect(a:number,b:number){
 const distance=Math.abs(mod(a-b+180)-180);
 const angle=[0,60,90,120,180].find(degrees=>Math.abs(distance-degrees)<=3);
 return angle===undefined?null:{angle,orb:Math.abs(distance-angle)};
}
export function aspects(c:Chart){return c.planets.flatMap((p,i)=>c.planets.slice(i+1).flatMap(q=>{
 if([p.name,q.name].every(n=>['Rahu','Ketu'].includes(n)))return [];
 const aspect=majorAspect(p.longitude,q.longitude);
 return aspect?[{pair:p.name+' · '+q.name,...aspect}]:[];
}))}
export function natalTransits(live:Chart,natal:Chart){
 const points=[{name:'Lagna',longitude:natal.asc},...natal.planets];
 return live.planets.flatMap(p=>points.flatMap(q=>{
   const aspect=majorAspect(p.longitude,q.longitude);
   return aspect?[{transit:p.name,natal:q.name,...aspect}]:[];
 })).sort((a,b)=>a.orb-b.orb);
}
export function numerology(date:string,name:string){const reduce=(n:number,masters:boolean):number=>n<10||(masters&&[11,22,33].includes(n))?n:reduce([...String(n)].reduce((a,d)=>a+Number(d),0),masters);
 const digits=date.replace(/\D/g,'').split('').map(Number);const total=(a:number[])=>a.reduce((s,v)=>s+v,0);const clean=name.trim().toUpperCase();const latin=/^[A-Z '\-]+$/.test(clean)&&/[A-Z]/.test(clean);
 const letters=clean.replace(/[^A-Z]/g,'').split('');const p=(l:string)=>(l.charCodeAt(0)-65)%9+1;const ch=['','AIJQY','BKR','CGLS','DMT','EHNX','UVW','OZ','FP'];
 return {digits,life:reduce(total(digits),true),birth:reduce(Number(date.slice(8,10)),false),sum:total(digits),expression:latin?reduce(total(letters.map(p)),true):null,soul:latin?reduce(total(letters.filter(l=>'AEIOU'.includes(l)).map(p)),true):null,personality:latin?reduce(total(letters.filter(l=>!'AEIOU'.includes(l)).map(p)),true):null,chaldean:latin?total(letters.map(l=>ch.findIndex(g=>g.includes(l)))):null,grid:[4,9,2,3,5,7,8,1,6].map(n=>digits.filter(d=>d===n).join('')||'—')}}

// Direct / retrograde angular limits from the named PyJHora constants in DATA_SOURCES.
const solarLimits:Record<string,[number,number]>={Moon:[12,12],Mars:[17,8],Mercury:[14,12],Jupiter:[10,11],Venus:[11,8],Saturn:[15,16]};
export function combustion(p:{name:string;speed:number;longitude:number},sun:number){
 const limits=solarLimits[p.name];if(!limits)return null;
 const separation=Math.abs(mod(p.longitude-sun+180)-180);
 const limit=limits[p.speed<0?1:0];
 return {separation,limit,active:separation<=limit};
}
