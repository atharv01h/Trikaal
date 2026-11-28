// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
use crate::astro::{self,Input};
use rusqlite::{params,Connection};
use serde::{Serialize,Deserialize};
use std::path::Path;
#[derive(Serialize,Deserialize,Clone)]
pub struct Profile { pub id:Option<i64>,pub name:String,pub place:String,pub input:Input,pub accuracy:String,pub notes:String,#[serde(default)]pub favorite:bool,#[serde(default)]pub group:String }
pub fn open(path:&Path)->Result<Connection,String>{
 let mut c=Connection::open(path).map_err(|e|e.to_string())?;
 c.pragma_update(None,"secure_delete",true).map_err(|e|e.to_string())?;
 let version:i64=c.query_row("PRAGMA user_version",[],|r|r.get(0)).map_err(|e|e.to_string())?;
 c.pragma_update(None,"foreign_keys",true).map_err(|e|e.to_string())?;
 if version>3{return Err("Database created by a newer TRIKAAL version.".into())}
 if version==0{
 let tx=c.transaction().map_err(|e|e.to_string())?;tx.execute_batch(include_str!("../migrations/001.sql")).map_err(|e|e.to_string())?;
 let entries:Vec<[String;3]>=serde_json::from_str(include_str!("../resources/library.json")).map_err(|e|e.to_string())?;
 for [title,body,source] in entries{tx.execute("INSERT INTO library(title,body,source) VALUES(?,?,?)",params![title,body,source]).map_err(|e|e.to_string())?;}
 tx.commit().map_err(|e|e.to_string())?;
 }
 if version<2{
 let tx=c.transaction().map_err(|e|e.to_string())?;
 let pages:Vec<[String;3]>=serde_json::from_str(include_str!("../resources/classical.json")).map_err(|e|e.to_string())?;
 for [title,body,source] in pages{tx.execute("INSERT INTO library(title,body,source) VALUES(?,?,?)",params![title,body,source]).map_err(|e|e.to_string())?;}
 tx.pragma_update(None,"user_version",2).map_err(|e|e.to_string())?;tx.commit().map_err(|e|e.to_string())?;
 }
 if version<3{let tx=c.transaction().map_err(|e|e.to_string())?;crate::consultation::migrate(&tx).map_err(|e|e.to_string())?;tx.pragma_update(None,"user_version",3).map_err(|e|e.to_string())?;tx.commit().map_err(|e|e.to_string())?;}
 Ok(c)
}
pub fn save(c:&Connection,p:&Profile)->Result<i64,String>{
 astro::check(&p.input)?;
 if p.name.trim().is_empty()||p.name.len()>256||p.place.len()>256||p.notes.len()>65536||p.group.len()>256||!["Confirmed","Estimated","Unknown"].contains(&p.accuracy.as_str()){return Err("Check profile name, accuracy and field lengths.".into())}
 let json=serde_json::to_string(p).map_err(|e|e.to_string())?;
 if let Some(id)=p.id{
 if c.execute("UPDATE profiles SET name=?1,payload=?2 WHERE id=?3",params![p.name,json,id]).map_err(|e|e.to_string())?!=1{return Err("This profile no longer exists.".into())} Ok(id)
 }else{c.execute("INSERT INTO profiles(name,payload) VALUES(?,?)",params![p.name,json]).map_err(|e|e.to_string())?;Ok(c.last_insert_rowid())}
}
pub fn list(c:&Connection)->Result<Vec<Profile>,String>{
 let mut q=c.prepare("SELECT id,payload FROM profiles ORDER BY name COLLATE NOCASE,id").map_err(|e|e.to_string())?;
 let rows=q.query_map([],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,String>(1)?))).map_err(|e|e.to_string())?;
 rows.map(|r|{let (id,s)=r.map_err(|e|e.to_string())?;let mut p:Profile=serde_json::from_str(&s).map_err(|e|e.to_string())?;p.id=Some(id);Ok(p)}).collect()
}
pub fn search(c:&Connection,query:&str)->Result<Vec<[String;3]>,String>{
 let tokens:Vec<_>=query.split(|c:char|!c.is_alphanumeric()).filter(|s|!s.is_empty()).take(10).map(|s|format!("\"{s}\"*")).collect();
 let (sql,args)=if tokens.is_empty(){("SELECT title,body,source FROM library ORDER BY rowid LIMIT 30",vec![])}else{("SELECT title,body,source FROM library WHERE library MATCH ? ORDER BY rank LIMIT 50",vec![tokens.join(" OR ")])};
 let mut q=c.prepare(sql).map_err(|e|e.to_string())?;
 let rows=q.query_map(rusqlite::params_from_iter(args),|r|Ok([r.get(0)?,r.get(1)?,r.get(2)?])).map_err(|e|e.to_string())?;
 rows.collect::<Result<Vec<_>,_>>().map_err(|e|e.to_string())
}
