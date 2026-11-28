// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
use ed25519_dalek::{VerifyingKey,Signature,Verifier};
use serde::Deserialize;
use sha2::{Sha256,Digest};
use std::{fs, path::{Component,Path},io};
pub fn digest(path:&Path)->Result<String,String>{let mut f=fs::File::open(path).map_err(|e|e.to_string())?;let mut h=Sha256::new();io::copy(&mut f,&mut h).map_err(|e|e.to_string())?;Ok(format!("{:x}",h.finalize()))}
fn decode(s:&str)->Result<Vec<u8>,String>{if !s.is_ascii()||s.len()%2!=0{return Err("Invalid hexadecimal data".into())}(0..s.len()).step_by(2).map(|i|u8::from_str_radix(&s[i..i+2],16).map_err(|e|e.to_string())).collect()}
#[derive(Deserialize)]struct Manifest{creator:String,version:String,files:std::collections::BTreeMap<String,String>}
fn verify(dir:&Path,key:&str)->Result<(),String>{
 let bytes=fs::read(dir.join("release.json")).map_err(|e|e.to_string())?;
 let sig=fs::read(dir.join("release.sig")).map_err(|e|e.to_string())?;
 let key=VerifyingKey::from_bytes(&decode(key)?.try_into().map_err(|_|"Invalid key length")?).map_err(|e|e.to_string())?;
 key.verify(&bytes,&Signature::from_slice(&sig).map_err(|e|e.to_string())?).map_err(|e|e.to_string())?;
 let m:Manifest=serde_json::from_slice(&bytes).map_err(|e|e.to_string())?;
 if m.creator!=crate::identity::CREATOR||m.version!=env!("CARGO_PKG_VERSION")||!m.files.keys().any(|f|f.eq_ignore_ascii_case("trikaal.exe")){return Err("Manifest identity mismatch".into())}
 for (name,expected) in m.files{let p=Path::new(&name);if !p.components().all(|c|matches!(c,Component::Normal(_)))||digest(&dir.join(p))?!=expected{return Err(format!("Integrity failure: {name}"))}}
 Ok(())
}
pub fn status()->String{
 let Some(key)=option_env!("TRIKAAL_RELEASE_PUBLIC_KEY") else{return "Unsigned development build".into()};
 match std::env::current_exe().ok().and_then(|p|p.parent().map(|d|verify(d,key))){Some(Ok(()))=>"Verified official build".into(),_=>"Official verification failed".into()}
}
