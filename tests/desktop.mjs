// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
// Launch the packaged application with the test-only loopback WebView2 CDP port.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const browser=await chromium.connectOverCDP(process.env.TRIKAAL_TEST_CDP || 'http://127.0.0.1:19242');
const context=browser.contexts()[0];
const page=context.pages()[0] || await context.waitForEvent('page');
await page.waitForFunction(()=>typeof window.__TAURI_INTERNALS__?.invoke==='function');
await context.setOffline(true);
assert.equal(await page.evaluate(()=>navigator.onLine),false);
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const native=(name,args={})=>page.evaluate(([n,a])=>window.__TAURI_INTERNALS__.invoke(n,a),[name,args]);
const nav=name=>page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
const id=await native('identity');assert.equal(id.creator,'Atharv Hatwar');
await page.getByRole('heading',{name:'D1 · Rashi',exact:true}).waitFor();
assert.equal(await page.getByLabel('Chart layout').inputValue(),'North Indian');
assert.equal(await page.locator('.chart polygon').count(),12);
await page.getByRole('button',{name:'Support TRIKAAL'}).click();
await page.getByRole('dialog').getByText('hatwaratharv@ybl',{exact:true}).waitFor();
await page.getByRole('button',{name:'Close',exact:true}).click();
await nav('Observatory');
await page.getByRole('heading',{name:'Panchang',exact:true}).waitFor();
const welcome=page.getByRole('button',{name:'Get started'});if(await welcome.count())await welcome.click();
await fs.mkdir('.cache/qa',{recursive:true});await page.screenshot({path:'.cache/qa/observatory.png'});
let profileId,secondId;
const name='Tara Example';const group=process.env.TRIKAAL_TEST_GROUP||'QA '+crypto.randomUUID();
try{
 await nav('Kundli');await page.getByLabel('Chart layout').selectOption('South Indian');
 await nav('Birth profiles');await page.getByRole('button',{name:'New profile',exact:true}).click();
 await page.getByLabel('Full name').fill(name);await page.getByLabel('Group',{exact:true}).fill(group);await page.getByLabel('Local birth date and time').fill('2000-01-01T17:30:00');await page.getByRole('button',{name:'Save profile',exact:true}).click();
 await page.getByRole('heading',{name:'D1 · Rashi'}).waitFor();
 const record=(await native('profiles')).find(x=>x.name===name&&x.group===group);profileId=record.id;
 assert.equal(await page.getByLabel('Chart layout').inputValue(),'North Indian');
 const natalChart=await native('calculate',{input:record.input});
 console.log(execFileSync('python',['tests/knowledge.py',String(profileId),group],{encoding:'utf8'}).trim());
 const labels=await page.locator('.chart [role="button"]').evaluateAll(cells=>cells.map(cell=>cell.getAttribute('aria-label')));
 const signs='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
 for(let i=0;i<12;i++){
   const s=(Math.floor(natalChart.asc/30)+i)%12;
   const entries=[...(i===0?['Ascendant']:[]),...natalChart.planets.filter(b=>Math.floor(b.longitude/30)===s&&!['Uranus','Neptune','Pluto'].includes(b.name)).map(b=>b.name)];
   assert.equal(labels[i],signs[s]+': '+entries.join(', '));
 }
 await page.getByLabel('Show outer planets').check();
 assert.match((await page.locator('.chart svg').textContent()),/Neptune/);
 await page.getByLabel('Show outer planets').uncheck();
 await page.locator('main .panel').first().screenshot({path:'.cache/qa/kundli-study.png'});
 await page.locator('.chart svg').screenshot({path:'.cache/qa/north-indian-rashi.png'});
 await page.getByLabel('House 1 reference').selectOption('Moon');
 assert.match(await page.locator('.chart [role="button"]').first().getAttribute('aria-label'),/Moon/);
 await page.getByLabel('House 1 reference').selectOption('Lagna');
 assert.match(await page.locator('.chart [role="button"]').first().getAttribute('aria-label'),/Ascendant/);
 await page.getByRole('heading',{name:'Livelihood in Brihat Jataka'}).waitFor();
 await page.getByRole('button',{name:/^[A-Za-z]+: .*Moon/}).click();
 await page.locator('.chart p[aria-live]').filter({hasText:'Moon'}).waitFor();
 await nav('Dashas');await page.getByRole('heading',{name:'Vimshottari · Mahadasha'}).waitFor();await page.locator('tbody button').first().click();await page.getByRole('heading',{name:'Vimshottari · Antardasha'}).waitFor();await page.getByLabel('Dasha system').selectOption('Yogini');await page.getByRole('heading',{name:'Yogini · Mahadasha'}).waitFor();assert.equal(await page.locator('tbody tr').count(),24);
 await nav('KP astrology');await page.getByText('Cusp 12',{exact:true}).waitFor();
 await nav('Planetary strength');await page.getByText('Sarva',{exact:true}).waitFor();
 await nav('AI Jyotish');await page.getByRole('button',{name:'Who developed TRIKAAL?'}).click();await page.getByText(id.answer,{exact:true}).waitFor();
 await page.getByText(/^Conversations \(/).click();
 await page.getByLabel('Conversation title').fill('Saved QA consultation');await page.getByRole('button',{name:'Rename',exact:true}).click();
 await page.getByRole('button',{name:'Saved QA consultation'}).waitFor();
 await nav('Divisional charts');
 await page.getByRole('heading',{name:'Shodashavarga · one point across 16 charts'}).waitFor();
 await page.getByRole('button',{name:'Read D9 with AI',exact:true}).click();
 await page.getByText(/^Conversations \(/).click();await page.getByRole('button',{name:'Saved QA consultation'}).click();await page.locator('summary').filter({hasText:'Who developed TRIKAAL?'}).waitFor();
 assert.equal(await page.getByLabel('Reading focus').inputValue(),'D9');
 await page.getByText(/Inspect all profile and chart evidence/).click();
 const search=page.getByLabel('Find a chart, planet or detail');
 await search.fill('D60 Shashtiamsha');await page.locator('.evidence-list').getByText('D60 Shashtiamsha',{exact:true}).waitFor();
 await search.fill('D9 Navamsha');
 const firstD9=await page.locator('.evidence-list .record p').first().innerText();
 const d9sign=longitude=>Math.floor(((longitude*9)%360)/30);
 const d9lagna=d9sign(natalChart.asc);
 for(const b of natalChart.planets){
   const s=d9sign(b.longitude);
   assert.ok(firstD9.includes(b.name+' '+signs[s]+' H'+((s-d9lagna+12)%12+1)),b.name+' D9 evidence');
 }
 const secondName='Kiran Example';
 secondId=await native('save_profile',{profile:{...record,id:null,name:secondName,notes:'QA chart context passage',input:{...record.input,local:'1994-06-12T05:45:00'}}});
 await page.reload();await nav('AI Jyotish');
 await page.locator('.profile-picker select').selectOption(String(secondId));
 await page.getByRole('heading',{name:'Read '+secondName+'’s chart',exact:true}).waitFor();
 await page.getByText(/Inspect all profile and chart evidence/).click();
 await search.fill('Consultation notes');await page.locator('.evidence-list').getByText('QA chart context passage',{exact:true}).waitFor();
 await search.fill('D9 Navamsha');assert.notEqual(await page.locator('.evidence-list .record p').first().innerText(),firstD9);
 await page.locator('.profile-picker select').selectOption(String(profileId));
 await page.getByRole('heading',{name:'Read '+name+'’s chart',exact:true}).waitFor();
 await page.getByText(/Inspect all profile and chart evidence/).click();
 await search.fill('QA chart context passage');assert.equal(await page.locator('.evidence-list .record').count(),0);
 await search.fill('D9 Navamsha');assert.equal(await page.locator('.evidence-list .record p').first().innerText(),firstD9);
 if(process.env.TRIKAAL_TEST_READING==='1'){
   await nav('Settings');await page.getByRole('combobox',{name:/^Intelligence/}).selectOption('Maharishi');await page.getByLabel('GPU layers (0 uses CPU)').fill('12');
   await nav('AI Jyotish');await page.getByRole('button',{name:'Compare my Moon in D1 and D9'}).click();
   const response=page.locator('article[aria-live="polite"]');
   await response.waitFor({timeout:240000});
   console.log('Reading through UI:',await response.innerText());
   assert.match(await response.innerText(),/Maharishi · local model reading/);
   await page.getByRole('heading',{name:'Chart findings'}).waitFor();
   await page.getByText(/D1 Rashi: Libra, whole-sign house 5; D9 Navamsha: Pisces/).first().waitFor();
   if(process.env.TRIKAAL_TEST_DATING==='1'){
     await page.getByRole('button',{name:'When will I get a girlfriend?',exact:true}).click();
     await response.getByRole('heading',{name:'Relationship timing',exact:true}).waitFor({timeout:440000});
     await page.getByRole('button',{name:'Ask Maharishi',exact:true}).waitFor({timeout:90000});
     const text=await response.innerText();await fs.writeFile('.cache/qa/maharishi-relationship.txt',text);
     assert.match(text,/seventh sign from Lagna is Sagittarius/i);assert.match(text,/Jupiter Antardasha/);assert.match(text,/cannot determine when/i);
     assert.doesNotMatch(text,/numerology|personal year|Lo Shu/i);
     console.log('Dating question:',text.length,'characters;',await response.locator('small').first().innerText());
     await page.getByLabel('Question',{exact:true}).fill('What is the capital of France?');
     await page.getByRole('button',{name:'Ask Maharishi',exact:true}).click();
     await response.getByText(/general conversation · no chart evidence/).waitFor({timeout:240000});
     assert.match(await response.innerText(),/Paris/i);
     console.log('General question: Paris returned without chart evidence.');
   }
   if(process.env.TRIKAAL_TEST_DEEP==='1'){
     await page.locator('form textarea').fill('Explain my active dasha and transits for 2026-11-27 together. What can the chart support?');
     await page.getByRole('button',{name:'Ask Maharishi',exact:true}).click();
     await page.getByRole('heading',{name:'Transits to the natal chart',exact:true}).waitFor({timeout:440000});
     await page.getByRole('button',{name:'Ask Maharishi',exact:true}).waitFor({timeout:120000});
     const full=await response.innerText();await fs.writeFile('.cache/qa/maharishi-timing.txt',full);
     assert.match(full,/Dasha timing/); assert.match(full,/Maharishi · local model reading/);
     const evidence=page.locator('details').filter({has:page.locator('summary').filter({hasText:/^Evidence for this answer/})}).first();
     for(const level of ['Mahadasha','Antardasha','Pratyantardasha'])assert.ok((await evidence.innerText()).includes('Active Vimshottari '+level));
     assert.match(await evidence.innerText(),/2026-11-27T06:30:00/);
     console.log('Combined timing reading:',full.length,'characters;',await response.locator('small').first().innerText());
   }
   await page.locator('.profile-picker select').selectOption(String(secondId));
   await page.getByRole('heading',{name:'Read '+secondName+'’s chart',exact:true}).waitFor();
   await page.getByLabel('Question',{exact:true}).fill('What are my consultation notes?');
   await page.getByRole('button',{name:'Ask Maharishi',exact:true}).click();
   await response.waitFor({timeout:240000});
   assert.match(await response.innerText(),/Maharishi/);
   await page.getByText('QA chart context passage',{exact:true}).first().waitFor();
   console.log('Second profile model route:',await response.locator('small').innerText());
   await page.locator('.profile-picker select').selectOption(String(profileId));
   await page.getByRole('heading',{name:'Read '+name+'’s chart',exact:true}).waitFor();
   assert.equal(await page.locator('article[aria-live="polite"]').count(),0);
 }
 await nav('Compatibility');await page.getByLabel('Second profile').selectOption(String(secondId));
 await page.getByRole('heading',{name:'D9 comparison'}).waitFor();
 await page.locator('select').filter({has:page.locator('option[value="South"]')}).selectOption('South');
 await page.getByText('Minimum Porutham',{exact:true}).waitFor();
 assert.equal(await page.getByText('Varna',{exact:true}).count(),0);
 await nav('Varshaphal');await page.getByRole('heading',{name:'Solar-return positions'}).waitFor();
 await nav('Jaimini');await page.getByText('Atma Karaka',{exact:true}).waitFor();
 await nav('Numerology');await page.getByRole('heading',{name:'Lo Shu grid'}).waitFor();await page.locator('.numerology .tiles').screenshot({path:'.cache/qa/numerology.png'});
 await nav('Yogas');await page.getByRole('heading',{name:'Ruchaka Yoga'}).waitFor();
 await nav('Muhurta');await page.getByText('Rahu Kalam',{exact:true}).waitFor();
 await nav('Birth-time study');await page.getByRole('button',{name:'Compare times'}).click();
 await page.getByText('Sampled endpoints and midpoint.',{exact:false}).waitFor();
 await nav('Reports');await page.getByRole('heading',{name:'Janma Kundli · Chart record'}).waitFor();
 await page.getByRole('heading',{name:'Divisional placements',exact:true}).waitFor();
 await page.getByRole('button',{name:'Preview PDF',exact:true}).click();
 const preview=page.getByTitle('PDF preview');await preview.waitFor({timeout:90000});
 const data=await preview.evaluate(async el=>Array.from(new Uint8Array(await (await fetch(el.src)).arrayBuffer())));
 await fs.writeFile('.cache/qa/report.pdf',Buffer.from(data));await page.getByRole('button',{name:'Close preview'}).click();
 const chart=await native('calculate',{input:record.input});assert.equal(chart.jd,2451545);assert.equal(chart.planets.length,12);
 const sun=chart.planets.find(p=>p.name==='Sun');assert.ok(Math.abs(sun.tropical-280.3689092)<.005);
 if(process.env.TRIKAAL_TEST_MAHARISHI==='1'){
   // Opt-in on a host with the catalog-matched model installed and Vulkan available.
   const facts=['Sun','Moon'].map(name=>{
     const body=chart.planets.find(p=>p.name===name);
     return name+' sidereal longitude: '+body.longitude.toFixed(4)+' degrees. [Swiss Ephemeris]';
   });
   for(const layers of [0,12]){
     const answer=await native('ask',{name:'Maharishi',question:'What is the Moon sidereal longitude?',facts,threads:4,layers});
     assert.equal(answer.engine,'Maharishi · llama.cpp evidence selection');
     assert.ok(facts.includes(answer.text));
     console.log('Maharishi',layers,'GPU layers:',answer.elapsed_ms,'ms. Selected',answer.text);
   }
 }
 const orbits=await native('heliocentric',{input:record.input});assert.equal(orbits.length,9);
 const repeated={...record.input,zone:'America/New_York',local:'2024-11-03T01:30:00',fold:1};
 const later=await native('calculate',{input:repeated});
 const earlier={...repeated,fold:0};
 assert.notDeepEqual(await native('heliocentric',{input:earlier}),await native('heliocentric',{input:repeated}));
 assert.deepEqual(await native('heliocentric',{input:earlier,utc:later.utc}),await native('heliocentric',{input:repeated}));
 // A profile can have a different birth date from the time shown in Live cosmos.
 const natalInput={...earlier,local:record.input.local};
 assert.deepEqual(await native('transit_calendar',{input:natalInput,utc:later.local,days:30}),await native('transit_calendar',{input:repeated,days:30}));
 const start=performance.now();const events=await native('transit_calendar',{input:record.input,days:30});assert.ok(events.length>25);
 const elapsed=Math.round(performance.now()-start);
 await nav('Live cosmos');
 await page.getByLabel('Observation time',{exact:true}).fill('2000-01-01T17:30:00');
 await page.getByText('Geocentric apparent longitude',{exact:false}).filter({hasText:chart.utc}).waitFor();
 await page.getByRole('button',{name:'Calculate 3D positions'}).click();
 await page.getByText('Earth',{exact:true}).waitFor();
 await nav('Transits');await page.getByRole('button',{name:'Calculate calendar'}).click();
 await page.getByText(events.length+' transitions from '+chart.local.replace('T',' '),{exact:true}).waitFor();
 await nav('Classical library');await page.getByRole('textbox').fill('Vimshottari');await page.getByRole('heading',{name:'Vimshottari balance'}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('Desktop smoke passed. Calendar events',events.length,'in',elapsed,'ms. Swiss Ephemeris',chart.version);
}finally{
 try{
   if(secondId)await native('delete_profile',{id:secondId});
   const cleanupId=profileId??(await native('profiles')).find(p=>p.name===name&&p.group===group)?.id;
   if(cleanupId)await native('delete_profile',{id:cleanupId});
 }finally{await browser.close()}
}
