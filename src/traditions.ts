// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
// Contribution table from PyJHora. See vendor/pyjhora/NOTICE.
import table from '../vendor/pyjhora/ashtakavarga.json';
import {type Chart,sign,mod,signs,division} from './domain';
export const classical=['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'];
export const lords=['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
export function strengths(c:Chart){const placements=[...classical.map(n=>sign(c.planets.find(p=>p.name===n)!.longitude)),sign(c.asc)];
 const occupied=new Set([...placements,...c.planets.filter(p=>['Rahu','Ketu'].includes(p.name)).map(p=>sign(p.longitude))]);
 const prastara=table.map(rule=>rule.map((allowed,i)=>signs.map((_,s)=>Number(allowed.includes(mod(s-placements[i],12)+1)))));
 const bav=prastara.map(contributions=>signs.map((_,s)=>contributions.reduce((sum,row)=>sum+row[s],0)));
 const sav=signs.map((_,s)=>bav.reduce((sum,row)=>sum+row[s],0));
 const trikona=bav.map(row=>row.map((v,s)=>v-Math.min(row[s],row[(s+4)%12],row[(s+8)%12])));
 const reduced=trikona.map(row=>{const r=row.slice();for(const [a,b] of [[0,7],[1,6],[2,5],[8,11],[9,10]]){if(!r[a]||!r[b]||(occupied.has(a)&&occupied.has(b)))continue;
 if(!occupied.has(a)&&!occupied.has(b)){r[a]=r[b]=r[a]===r[b]?0:Math.min(r[a],r[b])}else{const [full,empty]=occupied.has(a)?[a,b]:[b,a];r[empty]=r[empty]>r[full]?r[full]:0}}return r});
 const pinda=reduced.map(row=>{const rashi=row.reduce((sum,v,s)=>sum+v*[7,10,8,4,10,5,7,8,9,5,11,12][s],0);const graha=placements.slice(0,7).reduce((sum,s,i)=>sum+row[s]*[5,5,8,5,10,7,5][i],0);return {rashi,graha,total:rashi+graha}});
 return {bav,sav,trikona,reduced,pinda,prastara}}
const rules=[['Ruchaka','Mars',[0,7,9],22],['Bhadra','Mercury',[2,5],23],['Hamsa','Jupiter',[8,11,3],19],['Malavya','Venus',[1,6,11],20],['Sasa','Saturn',[9,10,6],21]] as const;
export function formations(c:Chart){const asc=sign(c.asc);return rules.map(([name,body,signList,num])=>{const p=c.planets.find(p=>p.name===body)!;const s=sign(p.longitude),house=mod(s-asc,12)+1;
 const dignity=(signList as readonly number[]).includes(s);const angular=[1,4,7,10].includes(house);
 return {id:'BVR-'+num,name,body,formed:dignity&&angular,evidence:body+' occupies '+signs[s]+', whole-sign house '+house+'.',conditions:'Requires '+body+' in '+signList.map(i=>signs[i]).join(', ')+' and in house 1, 4, 7 or 10.',source:'B. V. Raman · formation '+num}})}
export function dayWindows(c:Chart){const rise=c.events.find(e=>e[0]==='Sunrise')?.[1],set=c.events.find(e=>e[0]==='Sunset')?.[1];if(!rise||!set)return [];
 const start=Date.parse(rise),end=Date.parse(set);if(end<=start)return [];const segment=(end-start)/8;const day=new Date(rise.slice(0,10)+'T00:00:00Z').getUTCDay();
 return [['Rahu Kalam',[8,2,7,5,6,4,3]],['Yamaganda',[5,4,3,2,1,7,6]],['Gulika Kalam',[7,6,5,4,3,2,1]]].map(([name,arr])=>{const i=(arr as number[])[day]-1;return {name:String(name),start:start+i*segment,end:start+(i+1)*segment}})}

// Brihat Jataka X.1–3, Iyer translation, scan leaves 152–153.
export function avocation(c:Chart){
 const roles=['father','mother','an opponent','a friend','a sibling','a spouse','a servant'];
 const fields=['perfumes, gold and textiles','cultivation and water products','metals, minerals and work involving heat','writing, accounting and crafts','scholarship and mines','gems, silver and livestock','manual work and carrying goods'];
 const references=[{name:'Lagna',longitude:c.asc},...['Moon','Sun'].map(n=>c.planets.find(b=>b.name===n)!)];
 const rows=references.map(point=>{
   const tenth=mod(sign(point.longitude)+9,12);
   const occupants=c.planets.filter(b=>classical.includes(b.name)&&sign(b.longitude)===tenth);
   const lord=lords[tenth],planet=c.planets.find(b=>b.name===lord)!;
   const nav=division(planet.longitude,9);
   return {reference:point.name,tenth,occupants,lord,nav,navLord:lords[nav]};
 });
 const occupied=rows.slice(0,2).flatMap(r=>r.occupants.map(b=>b.name));
 const meaning=occupied.length?
   'For the occupied tenth from Lagna or Moon, the text associates '+[...new Set(occupied)].map(n=>n+' with '+roles[classical.indexOf(n)]).join(', ')+' as traditional sources of livelihood.':
   'With neither tenth occupied by a classical graha, the text examines these Navamsha lords: '+[...new Set(rows.map(r=>r.navLord))].map(n=>n+' ('+fields[classical.indexOf(n)]+')').join(', ')+'.';
 return {rows,meaning,source:'Brihat Jataka X.1–3 · N. Chidambaram Iyer (1885) · scan leaves 152–153'};
}

export function dignities(c:Chart){
 const exalted=[0,1,9,5,3,11,6];
 return classical.map((name,i)=>{
   const s=sign(c.planets.find(b=>b.name===name)!.longitude);
   const conditions=[];
   if(s===exalted[i])conditions.push('exaltation sign');
   if(s===(exalted[i]+6)%12)conditions.push('debilitation sign');
   if(lords[s]===name)conditions.push('own sign');
   return {name,s,dispositor:lords[s],condition:conditions.join(' and ')||'other sign'};
 });
}

const yoginis=["Mangala · Moon","Pingala · Sun","Dhanya · Jupiter","Bhramari · Mars","Bhadrika · Mercury","Ulka · Saturn","Siddha · Venus","Sankata · Rahu"];
// BPHS Yogini dasha, verses 195–199. The opening balance uses the traversed lunar arc.
export function yoginiPeriods(c:Chart){
 const arc=((c.planets[1].longitude%360)+360)%360*27/360;
 const ruler=(Math.floor(arc)+3)%8, year=365.25*86400000;
 let start=Date.parse(c.utc)-(arc%1)*(ruler+1)*year;
 return Array.from({length:24},(_,k)=>{
   const i=(ruler+k)%8,end=start+(i+1)*year;
   const p={lord:yoginis[i],start,end};start=end;return p;
 });
}
