// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
// Included inside astro to share its Swiss Ephemeris lock and FFI implementation.
#[derive(Serialize)]pub struct SkyEvent{at:String,body:String,kind:String,index:i32}
fn position(jd:f64,id:i32,flags:i32)->Result<[f64;6],String>{
 let mut pos=[0.;6];let mut buf=[0;256];let got=unsafe{swe_calc_ut(jd,id,flags,pos.as_mut_ptr(),buf.as_mut_ptr())};if got<0||got&SWISS==0{return Err(format!("Full ephemeris unavailable: {}",err(&buf)))}Ok(pos)
}
fn configure(i:&Input,path:&Path)->Result<(),String>{
 let ephe=CString::new(path.to_str().ok_or("Invalid ephemeris path")?).map_err(|e|e.to_string())?;
 unsafe{swe_set_ephe_path(ephe.as_ptr());swe_set_sid_mode(match i.ayanamsa.as_str(){"Raman"=>3,"Krishnamurti"=>5,_=>1},0.,0.)}Ok(())
}
pub fn calendar(i:&Input,path:&Path,days:u16)->Result<Vec<SkyEvent>,String>{
 check(i)?;if ![30,365].contains(&days){return Err("Choose a 30-day or annual interval".into())}
 let zone=tz(i)?;let start=as_jd(instant(i)?);let end=start+days as f64;let _guard=LOCK.lock().map_err(|_|"Ephemeris unavailable")?;configure(i,path)?;
 let mut events=Vec::new();let flags=SWISS|SPEED|SIDEREAL;
 for (name,id) in [("Sun",0),("Moon",1),("Mercury",2),("Venus",3),("Mars",4),("Jupiter",5),("Saturn",6),("Uranus",7),("Neptune",8),("Pluto",9)]{
 let mut t=start;let mut prev=position(t,id,flags)?;
 while t<end{
 let next=(t+0.5).min(end);let p=position(next,id,flags)?;
 for measure in 0..3{if measure==2&&id!=1{continue}
 let state=|v:&[f64;6]|match measure{0=>(v[0]/30.).floor() as i32,1=>if v[3]<0.{-1}else{1},_=>(v[0]*27./360.).floor() as i32};
 let before=state(&prev);let after=state(&p);if before==after{continue}
 let (mut l,mut r)=(t,next);while (r-l)*86400.>0.25{let mid=(l+r)*0.5;if state(&position(mid,id,flags)?)==before{l=mid}else{r=mid}}
 events.push(SkyEvent{body:name.into(),kind:["Ingress","Station","Nakshatra"][measure].into(),at:civil(r,zone).ok_or("Calendar error")?,index:after});}
 prev=p;t=next;}}
 events.sort_by_cached_key(|e|DateTime::parse_from_rfc3339(&e.at).map(|t|t.timestamp()).unwrap_or(0));Ok(events)
}
#[derive(Serialize)] pub struct OrbitPoint{name:String,lon:f64,lat:f64,au:f64}
pub fn heliocentric(i:&Input,path:&Path)->Result<Vec<OrbitPoint>,String>{
 check(i)?;let jd=as_jd(instant(i)?);let _guard=LOCK.lock().map_err(|_|"Ephemeris unavailable")?;configure(i,path)?;
 [("Mercury",2),("Venus",3),("Earth",14),("Mars",4),("Jupiter",5),("Saturn",6),("Uranus",7),("Neptune",8),("Pluto",9)].into_iter().map(|(name,id)|{let p=position(jd,id,SWISS|8)?;Ok(OrbitPoint{name:name.into(),lon:p[0],lat:p[1],au:p[2]})}).collect()
}
