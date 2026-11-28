// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
use crate::{store::Profile, AppData};
use rusqlite::params;
use serde_json::Value;
use tauri::State;

pub fn migrate(c: &rusqlite::Connection) -> rusqlite::Result<()> {
    c.execute_batch("CREATE TABLE IF NOT EXISTS knowledge(
            profile INTEGER PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
            document TEXT NOT NULL, markdown TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS conversations(
            id TEXT PRIMARY KEY, profile INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
            title TEXT NOT NULL, scope TEXT NOT NULL, updated INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS conversations_profile ON conversations(profile,updated);
        CREATE TABLE IF NOT EXISTS messages(
            sequence INTEGER PRIMARY KEY, conversation TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
            body TEXT NOT NULL);
        CREATE TRIGGER IF NOT EXISTS invalidate_knowledge AFTER UPDATE OF payload ON profiles
        BEGIN DELETE FROM knowledge WHERE profile=NEW.id; END;")
}
#[tauri::command]
pub fn save_knowledge(data:State<AppData>, profile:Profile, document:Value, markdown:String)->Result<(),String>{
    let id=profile.id.ok_or("A saved profile is required")?;
    if document["schema"]!=1 || document["profile"]["id"]!=id || markdown.len()>2_000_000 {return Err("Invalid knowledge document".into())}
    let json=document.to_string();
    if json.len()>3_000_000{return Err("Knowledge document too large".into())}
    let c=data.db.lock().map_err(|_|"Storage unavailable")?;
    let saved:String=c.query_row("SELECT payload FROM profiles WHERE id=?",[id],|r|r.get(0)).map_err(|_|"Profile unavailable")?;
    let mut expected:Value=serde_json::from_str(&saved).map_err(|_|"Profile unreadable")?;
    expected["id"]=id.into();
    if expected!=serde_json::to_value(profile).map_err(|_|"Invalid profile")?{return Err("Profile has changed".into())}
    c.execute("INSERT INTO knowledge VALUES(?,?,?) ON CONFLICT(profile) DO UPDATE SET document=excluded.document,markdown=excluded.markdown",
        params![id,json,markdown]).map_err(|_|"Unable to save profile knowledge")?;Ok(())
}
#[tauri::command]
pub fn conversations(data:State<AppData>,profile:i64,scope:String)->Result<Vec<Value>,String>{
    let c=data.db.lock().map_err(|_|"Storage unavailable")?;
    let mut q=c.prepare("SELECT id,title FROM conversations WHERE profile=? AND scope=? ORDER BY updated DESC,rowid DESC").map_err(|_|"Conversation history unavailable")?;
    let items=q.query_map(params![profile,scope],|r|Ok(serde_json::json!({"id":r.get::<_,String>(0)?,"title":r.get::<_,String>(1)?}))).map_err(|_|"Conversation history unavailable")?;
    items.collect::<Result<Vec<_>,_>>().map_err(|_|"Conversation history unreadable".into())
}
#[tauri::command]
pub fn conversation_turns(data:State<AppData>,profile:i64,scope:String,id:String)->Result<Vec<Value>,String>{
    let c=data.db.lock().map_err(|_|"Storage unavailable")?;
    let mut q=c.prepare("SELECT body FROM messages JOIN conversations ON conversation=id WHERE id=? AND profile=? AND scope=? ORDER BY sequence").map_err(|_|"Conversation unavailable")?;
    let rows=q.query_map(params![id,profile,scope],|r|r.get::<_,String>(0)).map_err(|_|"Conversation unavailable")?;
    rows.map(|r|serde_json::from_str(&r.map_err(|_|"Message unreadable")?).map_err(|_|"Invalid message".into())).collect()
}
#[tauri::command]
pub fn edit_conversation(data:State<AppData>,profile:i64,scope:String,id:String,action:String,title:String,turn:Option<Value>)->Result<(),String>{
    if scope.len()>1024 || id.len()>64 || title.len()>512{return Err("Invalid conversation".into())}
    let mut c=data.db.lock().map_err(|_|"Storage unavailable")?;
    let tx=c.transaction().map_err(|_|"Storage busy")?;
    let key=params![id,profile,scope];
    match action.as_str(){
        "append"=>{
            let body=turn.ok_or("Missing response")?.to_string();
            if body.len()>200_000{return Err("Response too large".into())}
            tx.execute("INSERT INTO conversations VALUES(?1,?2,?4,?3,unixepoch()) ON CONFLICT(id) DO NOTHING",params![id,profile,scope,title]).map_err(|_|"Could not open conversation")?;
            if tx.execute("UPDATE conversations SET updated=unixepoch() WHERE id=? AND profile=? AND scope=?",key).map_err(|_|"Conversation unavailable")?!=1{return Err("Conversation scope changed".into())}
            tx.execute("INSERT INTO messages(conversation,body) VALUES(?,?)",params![id,body]).map_err(|_|"Could not save message")?;
        },
        "rename"=>{if title.trim().is_empty(){return Err("Enter a title".into())}tx.execute("UPDATE conversations SET title=?4 WHERE id=?1 AND profile=?2 AND scope=?3",params![id,profile,scope,title]).map_err(|_|"Could not rename conversation")?;},
        "delete"=>{tx.execute("DELETE FROM conversations WHERE id=? AND profile=? AND scope=?",key).map_err(|_|"Could not delete conversation")?;},
        _=>return Err("Unknown conversation operation".into())
    }
    tx.commit().map_err(|_|"Could not finish saving".into())
}

#[cfg(test)]
mod tests{
 use super::*;
 #[test]
 fn profile_edits_invalidate_knowledge_and_deletion_removes_history(){
    let c=rusqlite::Connection::open_in_memory().unwrap();
    c.execute_batch("PRAGMA foreign_keys=ON; CREATE TABLE profiles(id INTEGER PRIMARY KEY,payload TEXT);").unwrap();
    migrate(&c).unwrap();
    c.execute_batch("INSERT INTO profiles VALUES(1,'old');INSERT INTO knowledge VALUES(1,'{}','md');
      INSERT INTO conversations VALUES('a',1,'Talk','settings',0);INSERT INTO messages VALUES(1,'a','{}');
      UPDATE profiles SET payload='new' WHERE id=1;").unwrap();
    assert_eq!(c.query_row("SELECT count(*) FROM knowledge",[],|r|r.get::<_,i64>(0)).unwrap(),0);
    c.execute("DELETE FROM profiles WHERE id=1",[]).unwrap();
    assert_eq!(c.query_row("SELECT count(*) FROM messages",[],|r|r.get::<_,i64>(0)).unwrap(),0);
 }
}
