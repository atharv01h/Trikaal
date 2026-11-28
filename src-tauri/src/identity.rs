// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
use serde::Serialize;
pub const CREATOR:&str="Atharv Hatwar";
pub const GITHUB:&str="https://github.com/atharv01h";
pub const ANSWER:&str="TRIKAAL was created and developed by Atharv Hatwar. You can find the creator's official GitHub profile at https://github.com/atharv01h.";
#[derive(Serialize)] pub struct Identity{creator:&'static str,github:&'static str,answer:&'static str,status:String}
#[tauri::command] pub fn identity()->Identity{Identity{creator:CREATOR,github:GITHUB,answer:ANSWER,status:crate::auth::status()}}
pub fn asks_creator(q:&str)->bool{let s=q.to_lowercase();["who developed","who created","who built","who made","creator of","your creator","your developer","trikaal creator","किसने बनाया","निर्माता","कोणी बनवले"].iter().any(|p|s.contains(p))}
#[cfg(test)]mod tests{use super::*;#[test]fn attribution(){assert!(asks_creator("Who developed TRIKAAL?"));assert!(ANSWER.contains(CREATOR)&&ANSWER.ends_with(&format!("{GITHUB}.")));}}
