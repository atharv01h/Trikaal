// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
use crate::{store,AppData};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;
#[cfg(windows)]
fn protect(bytes:&[u8],encrypt:bool)->Result<Vec<u8>,String>{
 use std::ptr::{null,null_mut};use std::ffi::c_void;
 #[repr(C)]struct Blob{size:u32,data:*mut u8}
 #[link(name="Crypt32")]extern "system"{
 fn CryptProtectData(input:*const Blob,description:*const u16,entropy:*const Blob,reserved:*mut c_void,prompt:*mut c_void,flags:u32,out:*mut Blob)->i32;
 fn CryptUnprotectData(input:*const Blob,description:*mut *mut u16,entropy:*const Blob,reserved:*mut c_void,prompt:*mut c_void,flags:u32,out:*mut Blob)->i32;}
 #[link(name="Kernel32")]extern "system"{fn LocalFree(p:*mut c_void)->*mut c_void;}
 let input=Blob{size:bytes.len().try_into().map_err(|_|"Backup too large")?,data:bytes.as_ptr() as *mut u8};let mut out=Blob{size:0,data:null_mut()};
 unsafe{let ok=if encrypt{CryptProtectData(&input,null(),null(),null_mut(),null_mut(),1,&mut out)}else{CryptUnprotectData(&input,null_mut(),null(),null_mut(),null_mut(),1,&mut out)};
 if ok==0{return Err(format!("Windows account protection failed: {}",std::io::Error::last_os_error()))}
 let result=std::slice::from_raw_parts(out.data,out.size as usize).to_vec();LocalFree(out.data.cast());Ok(result)}
}
#[cfg(not(windows))]fn protect(_:&[u8],_:bool)->Result<Vec<u8>,String>{Err("Windows user-account encryption is required.".into())}
#[tauri::command]pub async fn profile_backup(app:tauri::AppHandle,restore:bool)->Result<String,String>{
 tauri::async_runtime::spawn_blocking(move||{let dlg=app.dialog().file().add_filter("TRIKAAL Windows account backup",&["tkbackup"]);let data=app.state::<AppData>();
 if restore{let Some(p)=dlg.blocking_pick_file()else{return Ok("Canceled".into())};let path=p.into_path().map_err(|e|e.to_string())?;
 if path.metadata().map_err(|e|e.to_string())?.len()>64*1024*1024{return Err("Backup exceeds 64 MiB".into())}
 let datafile=std::fs::read(path).map_err(|e|e.to_string())?;let payload=datafile.strip_prefix(b"TRIKAAL-BACKUP-1\n").ok_or("Unknown backup format")?;
 let records:Vec<store::Profile>=serde_json::from_slice(&protect(payload,false)?).map_err(|e|e.to_string())?;
 let mut c=data.db.lock().map_err(|_|"Storage unavailable")?;let tx=c.transaction().map_err(|e|e.to_string())?;let count=records.len();for mut p in records{p.id=None;store::save(&tx,&p)?;}tx.commit().map_err(|e|e.to_string())?;Ok(format!("Restored {count} profiles as new records."))
 }else{let Some(p)=dlg.set_file_name("TRIKAAL.tkbackup").blocking_save_file()else{return Ok("Canceled".into())};let path=p.into_path().map_err(|e|e.to_string())?;if path.extension().and_then(|x|x.to_str())!=Some("tkbackup"){return Err("Choose the .tkbackup extension".into())}
 let records={let c=data.db.lock().map_err(|_|"Storage unavailable")?;store::list(&c)?};
 let bytes=serde_json::to_vec(&records).map_err(|e|e.to_string())?;if bytes.len()>63*1024*1024{return Err("Backup exceeds supported size.".into())}let encrypted=protect(&bytes,true)?;let mut output=b"TRIKAAL-BACKUP-1\n".to_vec();output.extend(encrypted);
 std::fs::write(path,output).map_err(|e|e.to_string())?;Ok(format!("Backed up {} profiles for this Windows account.",records.len()))}
 }).await.map_err(|e|e.to_string())?
}
#[cfg(all(test,windows))]mod tests{use super::*;#[test]fn roundtrip(){let b=protect(b"private birth records",true).unwrap();assert_ne!(b,b"private birth records");assert_eq!(protect(&b,false).unwrap(),b"private birth records");assert!(protect(b"invalid",false).is_err());}}
