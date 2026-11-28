// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
use chrono::{DateTime, Datelike, Duration, LocalResult, NaiveDateTime, TimeZone, Utc};
use chrono_tz::Tz;
use serde::{Deserialize, Serialize};
use std::{ffi::{c_char,CStr,CString},path::Path,sync::Mutex};
static LOCK: Mutex<()> = Mutex::new(());
const SWISS:i32=2;
const SPEED:i32=256;
const SIDEREAL:i32=65536;
extern "C" {
 fn swe_set_ephe_path(path:*const c_char);
 fn swe_set_sid_mode(mode:i32,t0:f64,a:f64);
 fn swe_get_ayanamsa_ut(jd:f64)->f64;
 fn swe_calc_ut(jd:f64,id:i32,flags:i32,pos:*mut f64,err:*mut c_char)->i32;
 fn swe_houses_ex(jd:f64,flag:i32,lat:f64,lon:f64,hs:i32,cusps:*mut f64,axes:*mut f64)->i32;
 fn swe_solcross_ut(lon:f64,jd:f64,flags:i32,err:*mut c_char)->f64;
 fn swe_version(s:*mut c_char)->*mut c_char;
 fn swe_sidtime(jd:f64)->f64;
 fn swe_rise_trans(jd:f64,id:i32,star:*const c_char,flag:i32,mode:i32,geo:*mut f64,pressure:f64,temp:f64,time:*mut f64,err:*mut c_char)->i32;
 fn swe_sol_eclipse_when_glob(jd:f64,flag:i32,kind:i32,times:*mut f64,back:i32,err:*mut c_char)->i32;
 fn swe_lun_eclipse_when(jd:f64,flag:i32,kind:i32,times:*mut f64,back:i32,err:*mut c_char)->i32;
}
#[derive(Clone,Deserialize,Serialize)]
pub struct Input { pub local:String,pub zone:String,pub lat:f64,pub lon:f64,pub ayanamsa:String,pub node:String,pub houses:String,pub fold:Option<u8> }
#[derive(Serialize)]
pub struct Planet {pub name:String,pub longitude:f64,pub tropical:f64,pub speed:f64,pub distance:f64}
#[derive(Serialize)]
pub struct Chart {pub utc:String,pub local:String,pub jd:f64,pub version:String,pub ayanamsa:f64,pub sidereal_time:f64,pub asc:f64,pub mc:f64,pub cusps:Vec<f64>,pub planets:Vec<Planet>,pub events:Vec<(String,Option<String>)>}
fn tz(i:&Input)->Result<Tz,String>{i.zone.parse().map_err(|_|"Choose a valid IANA time zone.".into())}
pub fn instant(i:&Input)->Result<DateTime<Utc>,String>{
 let zone=tz(i)?;
 let n=NaiveDateTime::parse_from_str(&i.local,"%Y-%m-%dT%H:%M:%S").or_else(|_|NaiveDateTime::parse_from_str(&i.local,"%Y-%m-%dT%H:%M")).map_err(|_|"Enter a complete local date and time.")?;
 if !(1800..=2398).contains(&n.year()) {return Err("Supported years are 1800 through 2398.".into())}
 match zone.from_local_datetime(&n) {
 LocalResult::Single(t)=>Ok(t.to_utc()),LocalResult::None=>Err("This local time did not occur during the clock change.".into()),
 LocalResult::Ambiguous(a,b)=>match i.fold{Some(0)=>Ok(a.to_utc()),Some(1)=>Ok(b.to_utc()),_=>Err("This local time occurs twice. Select the earlier or later occurrence.".into())}}
}
impl Input {
 pub fn at_utc(mut self, utc: &str) -> Result<Self, String> {
    let instant = DateTime::parse_from_rfc3339(utc).map_err(|e| e.to_string())?.to_utc();
    let local = instant.with_timezone(&tz(&self)?);
    self.local = local.format("%Y-%m-%dT%H:%M:%S").to_string();
    self.fold = Some(0);
    if crate::astro::instant(&self)?.timestamp() != instant.timestamp() {
        self.fold = Some(1);
    }
    Ok(self)
 }
}
pub fn check(i:&Input)->Result<(),String>{
 instant(i)?;
 if !i.lat.is_finite() || i.lat.abs()>=90. || !i.lon.is_finite() || i.lon.abs()>180. {return Err("Latitude must lie between the poles and longitude within ±180°.".into())}
 if !["Lahiri","Raman","Krishnamurti"].contains(&i.ayanamsa.as_str()) || !["True","Mean"].contains(&i.node.as_str()) || !["Whole sign","Placidus","Equal"].contains(&i.houses.as_str()){return Err("Unsupported calculation settings.".into())}
 Ok(())
}
fn as_jd(t:DateTime<Utc>)->f64{2440587.5+t.timestamp() as f64/86400.}
fn civil(j:f64,zone:Tz)->Option<String>{DateTime::from_timestamp(((j-2440587.5)*86400.).round() as i64,0).map(|t|t.with_timezone(&zone).to_rfc3339())}
fn err(buf:&[c_char])->String{unsafe{CStr::from_ptr(buf.as_ptr())}.to_string_lossy().into_owned()}
pub fn calculate(i:&Input,path:&Path)->Result<Chart,String>{
 check(i)?;
 let t=instant(i)?;let zone=tz(i)?;let jd=as_jd(t);
 for f in ["semo_18.se1","sepl_18.se1"] {if !path.join(f).is_file(){return Err(format!("Missing Swiss Ephemeris file {f}."))}}
 let path=CString::new(path.to_str().ok_or("Invalid ephemeris directory")?).map_err(|e|e.to_string())?;
 let _lock=LOCK.lock().map_err(|_|"Calculation lock unavailable")?;
 let mut msg=[0;256]; let mut version=[0;256]; let mut planets=Vec::new();
 // The C library holds mutable per-thread settings. Set them on every invocation.
 unsafe{
 swe_set_ephe_path(path.as_ptr());swe_set_sid_mode(match i.ayanamsa.as_str(){"Raman"=>3,"Krishnamurti"=>5,_=>1},0.,0.);swe_version(version.as_mut_ptr());
 for (name,id) in [("Sun",0),("Moon",1),("Mars",4),("Mercury",2),("Jupiter",5),("Venus",3),("Saturn",6),("Rahu",if i.node=="True"{11}else{10}),("Uranus",7),("Neptune",8),("Pluto",9)]{
 let mut pos=[0.;6];let mut tropical=[0.;6];
 for (arr,flags) in [(&mut pos,SWISS|SPEED|SIDEREAL),(&mut tropical,SWISS|SPEED)]{
 let ret=swe_calc_ut(jd,id,flags,arr.as_mut_ptr(),msg.as_mut_ptr());
 if ret<0 || ret&SWISS==0 {return Err(format!("{name}: full Swiss Ephemeris unavailable. {}",err(&msg)))}
 }
 planets.push(Planet{name:name.into(),longitude:pos[0],tropical:tropical[0],speed:pos[3],distance:pos[2]});
 if name=="Rahu"{planets.push(Planet{name:"Ketu".into(),longitude:(pos[0]+180.)%360.,tropical:(tropical[0]+180.)%360.,speed:pos[3],distance:pos[2]})}
 }
 let mut cusps=[0.;13];let mut axes=[0.;10];
 let system=match i.houses.as_str(){"Placidus"=>b'P',"Equal"=>b'A',_=>b'W'};
 if swe_houses_ex(jd,SIDEREAL,i.lat,i.lon,system as i32,cusps.as_mut_ptr(),axes.as_mut_ptr())<0{return Err("Selected house system is undefined at this latitude. Choose Whole sign or Equal.".into())}
 let date=t.with_timezone(&zone).date_naive();
 let day_start=(0..1440).find_map(|m|zone.from_local_datetime(&(date.and_hms_opt(0,0,0)?+Duration::minutes(m))).earliest()).ok_or("No civil day at this location")?;
 let mut events=Vec::new(); let mut geo=[i.lon,i.lat,0.];
 for (name,id,mode) in [("Sunrise",0,1),("Sunset",0,2),("Moonrise",1,1),("Moonset",1,2)]{
 let mut at=0.;let ret=swe_rise_trans(as_jd(day_start.to_utc())-0.000001,id,std::ptr::null(),SWISS,mode,geo.as_mut_ptr(),0.,15.,&mut at,msg.as_mut_ptr());
 if ret == -1 {return Err(err(&msg))}
 let when=if ret==0{civil(at,zone).filter(|s|s.starts_with(&date.to_string()))}else{None};
 events.push((name.into(),when));}
 for (name,solar) in [("Next solar eclipse (global)",true),("Next lunar eclipse (global)",false)]{
 let mut times=[0.;10];let ret=if solar{swe_sol_eclipse_when_glob(jd,SWISS,0,times.as_mut_ptr(),0,msg.as_mut_ptr())}else{swe_lun_eclipse_when(jd,SWISS,0,times.as_mut_ptr(),0,msg.as_mut_ptr())};
 events.push((name.into(),if ret>0{civil(times[0],zone)}else{None}));
 }
 Ok(Chart{utc:t.to_rfc3339(),local:t.with_timezone(&zone).to_rfc3339(),jd,version:err(&version),ayanamsa:swe_get_ayanamsa_ut(jd),sidereal_time:swe_sidtime(jd),asc:axes[0],mc:axes[1],cusps:cusps[1..].to_vec(),planets,events})
 }
}
#[cfg(test)]
mod tests{
 use super::*;
 fn input()->Input{Input{local:"2000-01-01T12:00".into(),zone:"UTC".into(),lat:0.,lon:0.,ayanamsa:"Lahiri".into(),node:"True".into(),houses:"Whole sign".into(),fold:None}}
 #[test]fn dst(){let mut i=input();i.zone="America/New_York".into();i.local="2024-03-10T02:30".into();assert!(instant(&i).is_err());i.local="2024-11-03T01:30".into();assert!(instant(&i).is_err());i.fold=Some(0);let a=instant(&i).unwrap();i.fold=Some(1);assert_eq!((instant(&i).unwrap()-a).num_hours(),1);}
 #[test]fn horizons(){let c=calculate(&input(),Path::new("resources/ephe")).unwrap();assert_eq!(c.jd,2451545.);let refs:std::collections::HashMap<String,f64>=serde_json::from_str(include_str!("../../tests/fixtures/horizons.json")).unwrap();assert_eq!(refs.len(),10);for (n,v) in refs{let p=c.planets.iter().find(|p|p.name==n).unwrap();assert!((p.tropical-v).abs()<0.005,"{n}: {} vs {v}",p.tropical)}}
 #[test]
 fn horizons_current_and_repeated_hour_transits(){
     #[derive(Deserialize)]struct Epoch{utc:String,tropical:std::collections::BTreeMap<String,f64>}
     let samples:Vec<Epoch>=serde_json::from_str(include_str!("../../tests/fixtures/horizons-transits.json")).unwrap();
     assert_eq!(samples.len(),3);
     for sample in samples{
         let mut site=input();site.zone="America/New_York".into();
         let chart=calculate(&site.at_utc(&sample.utc).unwrap(),Path::new("resources/ephe")).unwrap();
         assert_eq!(sample.tropical.len(),5);
         for (name,expected) in sample.tropical{
             let measured=chart.planets.iter().find(|b|b.name==name).unwrap().tropical;
             let error=(measured-expected+180.).rem_euclid(360.)-180.;
             assert!(error.abs()<0.005,"{} {name}: {measured} vs {expected}",sample.utc);
         }
     }
 }
 #[test]fn missing_files(){assert!(calculate(&input(),Path::new("absent")).is_err())}
 #[test]
 fn preserve_observation_instant_through_repeated_hour() {
    let mut site = input();
    site.zone = "America/New_York".into();
    for (utc, fold) in [("2024-11-03T05:30:00Z", 0), ("2024-11-03T06:30:00Z", 1)] {
        let live = site.clone().at_utc(utc).unwrap();
        assert_eq!(live.local, "2024-11-03T01:30:00");
        assert_eq!(live.fold, Some(fold));
        assert_eq!(instant(&live).unwrap(), DateTime::parse_from_rfc3339(utc).unwrap());
    }
 }
}

pub fn solar_crossing(dir:&Path,lon:f64,jd:f64)->Result<f64,String>{let _guard=LOCK.lock().map_err(|_|"Ephemeris lock unavailable")?;let path=CString::new(dir.to_str().ok_or("Invalid directory")?).map_err(|e|e.to_string())?;let mut buf=[0;256];unsafe{swe_set_ephe_path(path.as_ptr());let t=swe_solcross_ut(lon,jd,SWISS,buf.as_mut_ptr());if t<=jd{return Err(err(&buf))}Ok(t)}}

include!("sky.rs");
