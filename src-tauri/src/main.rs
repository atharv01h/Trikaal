#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
mod model_input;mod report;mod consultation;mod backup;mod calendar;mod astro;mod auth;mod identity;mod models;mod store;
use std::{path::PathBuf,sync::Mutex};
use serde::Serialize;
use tauri::{Manager,State};
use tauri_plugin_dialog::DialogExt;
struct AppData {db:Mutex<rusqlite::Connection>,resources:PathBuf,models:PathBuf}
#[tauri::command]async fn calculate(data:State<'_,AppData>,input:astro::Input)->Result<astro::Chart,String>{
 let dir=data.resources.join("ephe");tauri::async_runtime::spawn_blocking(move||astro::calculate(&input,&dir)).await.map_err(|e|e.to_string())?
}
#[tauri::command]async fn calculate_live(data:State<'_,AppData>,input:astro::Input,utc:String)->Result<astro::Chart,String>{
 calculate(data,input.at_utc(&utc)?).await
}
#[tauri::command]async fn transit_calendar(data:State<'_,AppData>,input:astro::Input,days:u16,utc:Option<String>)->Result<Vec<astro::SkyEvent>,String>{
 let input=match utc{Some(t)=>input.at_utc(&t)?,None=>input};
 let dir=data.resources.join("ephe");tauri::async_runtime::spawn_blocking(move||astro::calendar(&input,&dir,days)).await.map_err(|e|e.to_string())?
}
#[tauri::command]async fn heliocentric(data:State<'_,AppData>,input:astro::Input,utc:Option<String>)->Result<Vec<astro::OrbitPoint>,String>{
 let input=match utc{Some(t)=>input.at_utc(&t)?,None=>input};
 let dir=data.resources.join("ephe");tauri::async_runtime::spawn_blocking(move||astro::heliocentric(&input,&dir)).await.map_err(|e|e.to_string())?
}
#[tauri::command]fn profiles(data:State<AppData>)->Result<Vec<store::Profile>,String>{let c=data.db.lock().map_err(|_|"Storage unavailable")?;store::list(&c)}
#[tauri::command]fn save_profile(data:State<AppData>,profile:store::Profile)->Result<i64,String>{let c=data.db.lock().map_err(|_|"Storage unavailable")?;store::save(&c,&profile)}
#[tauri::command]fn delete_profile(data:State<AppData>,id:i64)->Result<(),String>{let c=data.db.lock().map_err(|_|"Storage unavailable")?;c.execute("DELETE FROM profiles WHERE id=?",[id]).map_err(|e|e.to_string())?;Ok(())}
#[tauri::command]fn library(data:State<AppData>,query:String)->Result<Vec<[String;3]>,String>{let c=data.db.lock().map_err(|_|"Storage unavailable")?;store::search(&c,&query)}
#[derive(Serialize)]struct City {name:String,country:String,lat:f64,lon:f64,zone:String}
#[tauri::command]async fn cities(query:String)->Result<Vec<City>,String>{let q=query.trim().to_lowercase();if q.chars().count()<2{return Ok(vec![])}
 Ok(include_str!("../resources/cities.tsv").lines().filter_map(|s|{let f:Vec<_>=s.split('\t').collect();if f.len()!=6||!(f[0].to_lowercase().starts_with(&q)||f[1].to_lowercase().starts_with(&q)){return None}
 Some(City{name:f[0].into(),country:f[2].into(),lat:f[3].parse().ok()?,lon:f[4].parse().ok()?,zone:f[5].into()})}).take(20).collect())}
#[tauri::command]async fn export_file(app:tauri::AppHandle,kind:String,bytes:Vec<u8>)->Result<bool,String>{
 if !["svg","png","json","txt","md","pdf"].contains(&kind.as_str())||bytes.len()>20_000_000{return Err("Unsupported export".into())}
 tauri::async_runtime::spawn_blocking(move||{let Some(p)=app.dialog().file().add_filter(&kind,&[&kind]).set_file_name(format!("TRIKAAL.{kind}")).blocking_save_file()else{return Ok(false)};
 let p=p.into_path().map_err(|e|e.to_string())?;if p.extension().and_then(|x|x.to_str()).map(|s|s.to_lowercase())!=Some(kind){return Err("Use the selected file extension.".into())}std::fs::write(p,bytes).map_err(|e|e.to_string())?;Ok(true)}).await.map_err(|e|e.to_string())?
}
#[tauri::command]async fn import_profile(app:tauri::AppHandle)->Result<Option<i64>,String>{
 tauri::async_runtime::spawn_blocking(move||{let Some(p)=app.dialog().file().add_filter("TRIKAAL profile",&["json"]).blocking_pick_file()else{return Ok(None)};
 let path=p.into_path().map_err(|e|e.to_string())?;if path.metadata().map_err(|e|e.to_string())?.len()>100000{return Err("Profile is too large".into())}
 let mut profile:store::Profile=serde_json::from_slice(&std::fs::read(path).map_err(|e|e.to_string())?).map_err(|e|e.to_string())?;profile.id=None;
 let data=app.state::<AppData>();let conn=data.db.lock().map_err(|_|"Storage unavailable")?;store::save(&conn,&profile).map(Some)}).await.map_err(|e|e.to_string())?
}
#[tauri::command]fn open_creator()->Result<(),String>{
 #[cfg(windows)]std::process::Command::new("explorer.exe").arg(identity::GITHUB).spawn().map_err(|e|e.to_string())?;Ok(())
}
fn main(){tauri::Builder::default().plugin(tauri_plugin_dialog::init()).manage(models::Jobs::default()).setup(|app|{
 let dir=app.path().app_local_data_dir()?;let models=dir.join("models");std::fs::create_dir_all(&models)?;
 let db=store::open(&dir.join("trikaal.sqlite3")).map_err(std::io::Error::other)?;
 app.manage(AppData{resources:app.path().resource_dir()?.join("resources"),models,db:Mutex::new(db)});Ok(())
 }).invoke_handler(tauri::generate_handler![report::report_pdf,consultation::save_knowledge,consultation::conversations,consultation::conversation_turns,consultation::edit_conversation,backup::profile_backup,heliocentric,transit_calendar,calendar::solar_return,calendar::matching,calculate,calculate_live,profiles,save_profile,delete_profile,library,cities,export_file,import_profile,open_creator,identity::identity,models::models,models::hardware,models::download,models::pause_download,models::remove_model,models::import_model,models::ask,models::stop_generation]).run(tauri::generate_context!()).expect("TRIKAAL · Created & Developed by Atharv Hatwar");}
