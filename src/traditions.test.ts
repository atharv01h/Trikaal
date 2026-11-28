// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import {describe,it,expect} from 'vitest';
import {type Chart} from './domain';
import {classical,strengths,formations} from './traditions';
const positions=[9,0,8,8,6,10,0,0,6];
const c={asc:210,planets:[...classical,'Rahu','Ketu'].map((name,i)=>({name,longitude:positions[i]*30}))} as Chart;
describe('PVR chart 7 · PyJHora ashtakavarga.py',()=>{
 it('matches all twelve published Sarvashtakavarga values',()=>expect(strengths(c).sav).toEqual([27,24,25,26,34,35,31,28,26,26,34,21]));
 it('matches the Sun row and alternate Shodhya Pinda totals',()=>{const a=strengths(c);expect(a.bav[0]).toEqual([4,2,3,4,6,5,5,3,2,6,6,2]);expect(a.pinda.map(x=>x.total)).toEqual([233,140,95,128,124,208,225])});
 it('requires both dignity and whole-sign angular placement',()=>{const x={...c,asc:0,planets:c.planets.map(p=>({...p,longitude:p.name==='Mars'?0:p.longitude}))};expect(formations(x)[0].formed).toBe(true);expect(formations({...x,asc:30})[0].formed).toBe(false)});
});
