// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import {describe,it,expect} from 'vitest';
import {division,mansion,mod,subperiods,kp,numerology,vargas,positionHouse} from './domain';
describe('calculation boundaries',()=>{
 it('wraps the zodiac and moves into a new pada on its lower bound',()=>{expect(mansion(360).name).toBe('Ashwini');expect(mansion(10).pada).toBe(4);expect(mansion(359.99).pada).toBe(4);expect(mod(-1)).toBe(359)});
 it('uses sign-specific hora and unequal Trimshamsha',()=>{expect(division(0,2)).toBe(4);expect(division(30,2)).toBe(3);expect(division(5,30)).toBe(10);expect(division(35,30)).toBe(5);expect(division(45,9)).toBe(1)});
 it('returns valid signs for every supported division',()=>{for(const n of Object.keys(vargas).map(Number))for(let v=0;v<360;v+=0.625){const s=division(v,n);if(!Number.isInteger(s)||s<0||s>11)throw Error(n+' / '+v)}});
 it('partitions the whole period in order and proportion',()=>{const q=subperiods({lord:'Venus',start:10,end:130});expect(q[0]).toEqual({lord:'Venus',start:10,end:30});expect(q[8].end).toBe(130);expect(q.every((p,i)=>!i||p.start===q[i-1].end)).toBe(true)});
 it('anchors KP at the start of Ashwini',()=>expect(kp(0)).toEqual(['Ketu','Ketu','Ketu']));
 it('maps wraparound houses',()=>expect(positionHouse(0,Array.from({length:12},(_,i)=>(350+30*i)%360))).toBe(1));
 it('shows unsupported transliteration explicitly',()=>{expect(numerology('1990-01-01','अजय').expression).toBeNull();expect(numerology('1990-01-01','ABC').expression).toBe(6)});
});
