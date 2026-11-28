// Verify preservation of one synthetic profile across an actual NSIS upgrade.
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import {chromium} from "playwright-core";
const mode=process.env.TRIKAAL_UPGRADE_CHECK,marker=".cache/qa/installer-profile.json";
const browser=await chromium.connectOverCDP(process.env.TRIKAAL_TEST_CDP);
try{
 const context=browser.contexts()[0],page=context.pages()[0]||await context.waitForEvent("page");
 await page.waitForFunction(()=>typeof window.__TAURI_INTERNALS__?.invoke==="function");
 await context.setOffline(true);
 const invoke=(cmd,args={})=>page.evaluate(([cmd,args])=>window.__TAURI_INTERNALS__.invoke(cmd,args),[cmd,args]);
 if(mode==="before"){
  await fs.mkdir(".cache/qa",{recursive:true});
  const profile={id:null,name:"Installer verification fixture",group:"Installer QA "+crypto.randomUUID(),notes:"Synthetic preservation marker",favorite:false,accuracy:"Confirmed",place:"Ujjain, India",input:{local:"2000-01-01T17:30:00",zone:"Asia/Kolkata",lat:23.1765,lon:75.7885,ayanamsa:"Lahiri",houses:"Whole sign",node:"True",fold:null}};
  const handle=await fs.open(marker,"wx");
  try{profile.id=await invoke("save_profile",{profile});await handle.writeFile(JSON.stringify(profile))}finally{await handle.close()}
  console.log("Saved a synthetic profile using the installed baseline.");
 }else if(mode==="after"){
  const baseline=JSON.parse(await fs.readFile(marker,"utf8"));
  const record=(await invoke("profiles")).find(p=>p.id===baseline.id&&p.group===baseline.group);
  assert.deepEqual(record,baseline);assert.equal((await invoke("calculate",{input:record.input})).jd,2451545);
  await invoke("delete_profile",{id:record.id});await fs.unlink(marker);
  console.log("Installed upgrade preserved the complete profile and reproduced its chart while the WebView was offline.");
 }else throw Error("Choose before or after");
}finally{await browser.close()}

