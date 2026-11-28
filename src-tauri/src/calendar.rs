// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
use crate::{astro,AppData};
use chrono::{TimeZone,Utc};
use tauri::State;
#[tauri::command]pub async fn solar_return(data:State<'_,AppData>,input:astro::Input,birth_utc:String,year:i32)->Result<astro::Chart,String>{
 if !(1801..=2398).contains(&year){return Err("Return year outside supported range".into())}
 let dir=data.resources.join("ephe");tauri::async_runtime::spawn_blocking(move||{
 let birth=astro::calculate(&input,&dir)?;
 if birth.utc!=birth_utc{return Err("Birth chart context changed. Reopen the profile.".into())}
 let start=Utc.with_ymd_and_hms(year,1,1,0,0,0).single().ok_or("Invalid year")?;let jd=2440587.5+start.timestamp() as f64/86400.;
 let t=astro::solar_crossing(&dir,birth.planets[0].tropical,jd)?;
 let mut i=input.clone();let zone:chrono_tz::Tz=i.zone.parse().map_err(|_|"Invalid zone")?;let instant=chrono::DateTime::from_timestamp(((t-2440587.5)*86400.).round() as i64,0).ok_or("Invalid solar return")?;
 i.local=instant.with_timezone(&zone).format("%Y-%m-%dT%H:%M:%S").to_string();i.fold=Some(0);if astro::instant(&i)?!=instant{i.fold=Some(1)}
 astro::calculate(&i,&dir)
 }).await.map_err(|e|e.to_string())?
}
#[tauri::command]pub fn matching(first:u8,second:u8,south:bool)->Result<Vec<String>,String>{
 if first>=108||second>=108{return Err("Invalid lunar pada".into())}
 let data=if south{include_str!("../../vendor/pyjhora/all_nak_pad_boy_girl_south.csv")}else{include_str!("../../vendor/pyjhora/all_nak_pad_boy_girl.csv")};
 let key=format!("{},{},{},{},",first/4+1,first%4+1,second/4+1,second%4+1);
 let row=data.lines().find_map(|line|line.strip_prefix(&key)).ok_or("No matching table entry")?;
 Ok(row.split(',').map(str::to_owned).collect())
}
#[cfg(test)]mod tests{use super::*;#[test]fn check_kootas(){let a=matching(0,0,false).unwrap();assert_eq!(a[8],"25.0");assert!(matching(108,0,false).is_err());for s in include_str!("../../vendor/pyjhora/all_nak_pad_boy_girl.csv").lines(){let vals:Vec<f64>=s.split(',').skip(4).take(9).map(|s|s.parse().unwrap()).collect();assert_eq!(vals.len(),9);assert_eq!(vals[..8].iter().sum::<f64>(),vals[8]);assert!(vals[8]<=36.)}}}
