// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
use crate::{auth::digest,identity,AppData};
use serde::{Serialize,Deserialize};
use std::{fs::{self,File,OpenOptions},io::{Read,Write},path::{Path,PathBuf},process::{Command,Stdio},sync::{Mutex,atomic::{AtomicBool,Ordering}},time::{Duration,Instant}};
use tauri::{Manager,State};
use tauri_plugin_dialog::DialogExt;
#[derive(Clone,Serialize,Deserialize)]
pub struct Model {name:String,description:String,repo:String,revision:String,file:String,sha256:String,bytes:u64,license:String}
fn catalog()->Vec<Model>{serde_json::from_str(include_str!("../resources/catalog.json")).expect("build-time catalog")}
fn entry(name:&str)->Result<Model,String>{catalog().into_iter().find(|m|m.name==name).ok_or("Unknown intelligence".into())}
#[derive(Default)]pub struct Jobs {transfer:Mutex<()>,infer:Mutex<()>,verified:Mutex<Option<(PathBuf,File)>>,request:Mutex<Option<String>>,pause:AtomicBool,stop:AtomicBool}
#[derive(Serialize)]pub struct Installed {model:Model,installed:bool,partial:u64}
#[tauri::command]pub fn models(data:State<AppData>)->Vec<Installed>{catalog().into_iter().map(|m|Installed{installed:data.models.join(&m.file).is_file(),partial:data.models.join(format!("{}.part",m.file)).metadata().map(|s|s.len()).unwrap_or(0),model:m}).collect()}
#[tauri::command]pub fn pause_download(jobs:State<Jobs>){jobs.pause.store(true,Ordering::Release)}
fn validate(p:&Path,m:&Model)->Result<(),String>{
 let f=File::open(p).map_err(|e|e.to_string())?;if f.metadata().map_err(|e|e.to_string())?.len()!=m.bytes{return Err("Incorrect GGUF size".into())}
 let mut h=[0;8];(&f).read_exact(&mut h).map_err(|e|e.to_string())?;
 if &h[..4]!=b"GGUF"||u32::from_le_bytes(h[4..].try_into().unwrap())!=3{return Err("Invalid GGUF header".into())}
 if digest(p)?!=m.sha256{return Err("Model checksum mismatch".into())}Ok(())
}
// Hold the verified file read-only. Windows denies modifications and replacement
// for the lifetime of the handle, including the gaps between reading sections.
fn verify_for_reading(jobs:&Jobs,path:&Path,model:&Model)->Result<(),String>{
 use std::os::windows::fs::OpenOptionsExt;
 let mut cache=jobs.verified.lock().map_err(|_|"Model verification unavailable")?;
 if cache.as_ref().is_some_and(|(p,_)|p==path){return Ok(())}
 let file=OpenOptions::new().read(true).share_mode(1).open(path).map_err(|_|"Cannot open model for verification")?;
 validate(path,model)?;
 *cache=Some((path.to_owned(),file));Ok(())
}
fn capacity(dir:&Path,needed:u64)->Result<(),String>{
 let disks=sysinfo::Disks::new_with_refreshed_list();let available=disks.iter().filter(|d|dir.starts_with(d.mount_point())).max_by_key(|d|d.mount_point().components().count()).map(|d|d.available_space());
 if available.is_some_and(|a|a<needed+32*1024*1024){return Err("Insufficient free disk space.".into())}Ok(())
}
fn fetch(dir:&Path,m:&Model,jobs:&Jobs)->Result<String,String>{
 let _lock=jobs.transfer.try_lock().map_err(|_|"A model transfer is active")?;
 jobs.pause.store(false,Ordering::Release);
 let dest=dir.join(&m.file);let part=dir.join(format!("{}.part",m.file));
 if dest.exists(){validate(&dest,m)?;return Ok("Installed".into())}
 let mut offset=part.metadata().map(|s|s.len()).unwrap_or(0);
 if offset>m.bytes{return Err("Invalid partial file. Discard it and retry.".into())}
 capacity(dir,m.bytes-offset)?;
 let client=reqwest::blocking::Client::builder().https_only(true).connect_timeout(Duration::from_secs(20)).timeout(Duration::from_secs(150)).build().map_err(|e|e.to_string())?;
 let url=format!("https://huggingface.co/{}/resolve/{}/{}",m.repo,m.revision,m.file);
 while offset<m.bytes{
 if jobs.pause.load(Ordering::Acquire){return Ok("Paused".into())}
 let end=(offset+8*1024*1024-1).min(m.bytes-1);
 let mut res=client.get(&url).header("Range",format!("bytes={offset}-{end}")).send().map_err(|e|e.to_string())?.error_for_status().map_err(|e|e.to_string())?;
 let limit=if res.status().as_u16()==206{
 let wanted=format!("bytes {offset}-{end}/{}",m.bytes);
 if res.headers().get("content-range").and_then(|v|v.to_str().ok())!=Some(wanted.as_str()){return Err("Unexpected download range".into())}end+1
 }else if offset==0&&res.status().as_u16()==200{m.bytes}else{return Err("Server declined resume. Discard the partial download to restart.".into())};
 let mut f=OpenOptions::new().create(true).append(true).open(&part).map_err(|e|e.to_string())?;
 let mut buf=[0;65536];
 while offset<limit {if jobs.pause.load(Ordering::Acquire){return Ok("Paused".into())}
 let n=res.read(&mut buf).map_err(|e|e.to_string())?;if n==0||n as u64>limit-offset{return Err("Incomplete or oversized response; retry the download.".into())}
 f.write_all(&buf[..n]).map_err(|e|e.to_string())?;offset+=n as u64;}
 }
 if let Err(e)=validate(&part,m){fs::remove_file(&part).map_err(|err|err.to_string())?;return Err(e)}
 fs::rename(part,dest).map_err(|e|e.to_string())?;Ok("Installed".into())
}
#[tauri::command]pub async fn download(app:tauri::AppHandle,name:String)->Result<String,String>{
 let m=entry(&name)?;tauri::async_runtime::spawn_blocking(move||fetch(&app.state::<AppData>().models,&m,&app.state::<Jobs>())).await.map_err(|e|e.to_string())?
}
#[tauri::command]pub fn remove_model(data:State<AppData>,jobs:State<Jobs>,name:String,partial:bool)->Result<(),String>{
 let _t=jobs.transfer.try_lock().map_err(|_|"Pause the download first.")?;let _i=jobs.infer.try_lock().map_err(|_|"Stop generation first.")?;
 if !partial{jobs.verified.lock().map_err(|_|"Model verification unavailable")?.take();}
 let m=entry(&name)?;let p=data.models.join(if partial{format!("{}.part",m.file)}else{m.file});fs::remove_file(p).map_err(|e|e.to_string())
}
#[tauri::command]pub async fn import_model(app:tauri::AppHandle,name:String)->Result<String,String>{let m=entry(&name)?;
 tauri::async_runtime::spawn_blocking(move||{let jobs=app.state::<Jobs>();let _guard=jobs.transfer.try_lock().map_err(|_|"Another transfer is active")?;
 let Some(path)=app.dialog().file().add_filter("GGUF",&["gguf"]).blocking_pick_file()else{return Ok("Canceled".to_string())};
 let path=path.into_path().map_err(|e|e.to_string())?;let data=app.state::<AppData>();let dest=data.models.join(&m.file);if dest.exists(){return Err("Already installed".into())}
 capacity(&data.models,m.bytes)?;let tmp=data.models.join(format!("{}.import",m.file));fs::copy(path,&tmp).map_err(|e|e.to_string())?;if let Err(e)=validate(&tmp,&m){let _=fs::remove_file(tmp);return Err(e)}fs::rename(tmp,dest).map_err(|e|e.to_string())?;Ok("Imported".into())}).await.map_err(|e|e.to_string())?
}
fn hidden(c:&mut Command){#[cfg(windows)]{use std::os::windows::process::CommandExt;c.creation_flags(0x08000000);} }
#[derive(Serialize)]pub struct Hardware{arch:String,cpu:String,ram:u64,free:u64,threads:usize,gpu:String}
#[tauri::command]pub async fn hardware()->Result<Hardware,String>{tauri::async_runtime::spawn_blocking(||{let mut s=sysinfo::System::new();s.refresh_memory();s.refresh_cpu_all();let mut gpu="GPU memory measurement unavailable".to_string();
 #[cfg(windows)]if let Some(root)=std::env::var_os("SystemRoot"){let mut c=Command::new(PathBuf::from(root).join("System32/nvidia-smi.exe"));hidden(&mut c);if let Ok(o)=c.args(["--query-gpu=name,memory.total,memory.free","--format=csv,noheader"]).output(){if o.status.success(){gpu=String::from_utf8_lossy(&o.stdout).trim().into()}}}
 Hardware{arch:std::env::consts::ARCH.into(),cpu:s.cpus().first().map(|c|c.brand().to_string()).unwrap_or_default(),threads:s.cpus().len(),ram:s.total_memory(),free:s.available_memory(),gpu}}).await.map_err(|e|e.to_string())}
#[tauri::command]pub fn stop_generation(jobs:State<Jobs>,request_id:Option<String>){
 if let Ok(active)=jobs.request.lock(){if request_id.is_none()||*active==request_id {jobs.stop.store(true,Ordering::Release)}}
}
#[derive(Serialize)]pub struct Answer {text:String,engine:String,elapsed_ms:u128}
#[tauri::command]pub async fn ask(app:tauri::AppHandle,name:String,question:String,facts:Vec<String>,threads:u8,layers:u8,overview:Option<String>,request_id:Option<String>,depth:Option<String>,general_conversation:Option<bool>)->Result<Answer,String>{
 let started=Instant::now();if identity::asks_creator(&question){return Ok(Answer{text:identity::ANSWER.into(),engine:"Native identity".into(),elapsed_ms:0})}
 let general=general_conversation==Some(true);
 let reading = overview.is_some()&&!general;
 let (lines,tokens)=match depth.as_deref(){Some("Quick Answer")=>(2,"144"),Some("Comprehensive Research")=>(10,"800"),_=>(6,"500")};
 if question.trim().is_empty() || question.chars().count()>1024 || facts.len()>30
    || facts.iter().any(|p|p.len()>2400) || overview.as_ref().is_some_and(|v|v.len()>12000) {
    return Err("Question or evidence outside supported bounds".into());
 }
 if facts.is_empty()&&!general {
    return Ok(Answer{text:"No matching chart evidence was found. Choose a chart or name a planet, method or profile detail.".into(),engine:"Chart evidence".into(),elapsed_ms:0});
 }
 if name=="Sutra" {
    let text=if general {"Free-form conversation needs a local language model. Select an installed intelligence in Settings. Sutra can show verified profile calculations offline.".into()}else if reading {facts.iter().take(5).cloned().collect::<Vec<_>>().join("\n\n")} else {deterministic(&question,&facts)};
    return Ok(Answer{text,engine:"Trikaal Sutra · deterministic".into(),elapsed_ms:started.elapsed().as_millis()});
 }
 let m=entry(&name)?;
 if ["what model are you", "which model are you", "what model do you use", "which model do you use", "your underlying model", "which model powers maharishi", "which model does maharishi use"].iter().any(|phrase|question.to_lowercase().contains(phrase)){return Ok(Answer{text:format!("{} uses {} ({}). {}",m.name,m.repo,m.file,m.license),engine:"Model catalog".into(),elapsed_ms:0})}
 tauri::async_runtime::spawn_blocking(move||{
 let jobs=app.state::<Jobs>();let _guard=jobs.infer.try_lock().map_err(|_|"An inference is already running")?;{let mut active=jobs.request.lock().map_err(|_|"Inference state unavailable")?;*active=request_id;jobs.stop.store(false,Ordering::Release);}
 let data=app.state::<AppData>();let path=data.models.join(&m.file);if !path.is_file(){return Err("Install this intelligence first.".into())}
 let exe=data.resources.join("inference/llama-completion.exe");
 let evidence=facts.iter().enumerate().map(|(i,f)|format!("[E{}] {f}",i+1)).collect::<Vec<_>>().join("\n");
 let mut prompt=if general {question.clone()}else if let Some(context)=overview {
    let level=depth.as_deref().unwrap_or("Detailed Analysis");
    format!("Profile and calculation settings\n{context}\n\nCited observations and sources\n{evidence}\n\n{level} · {question}\n\nResponse format: evidence ID followed by interpretation.")
 } else {
    let options=facts.iter().enumerate().map(|(i,f)|format!("E{i}: {f}")).collect::<Vec<_>>().join("\n");
    format!("Evidence options:\n{options}\nQuestion: {question}\nRelevant evidence ID:")
 };
 if reading||general{
    let local=app.path().app_local_data_dir().map_err(|_|"Local settings unavailable")?.join("reading-guidance.txt");
    let guide=(!general).then(||File::open(local).ok()).flatten().and_then(|f|{let mut s=String::new();f.take(4096).read_to_string(&mut s).ok().map(|_|s)}).unwrap_or_default();
    if m.name=="Maharishi"{
        let clean=|s:&str|s.replace("<|","‹|").replace("|>","|›");
        let system=if guide.trim().is_empty(){String::new()}else{format!("<|im_start|>system\n{}<|im_end|>\n",clean(&guide))};
        prompt=format!("{system}<|im_start|>user\n{}<|im_end|>\n<|im_start|>assistant\n",clean(&prompt));
    }else if !guide.is_empty(){prompt=format!("{guide}\n{prompt}")}
 }
 if option_env!("TRIKAAL_RELEASE_PUBLIC_KEY").is_some() && !crate::auth::status().starts_with("Verified"){return Err("Official release integrity verification failed".into())}
 verify_for_reading(&jobs,&path,&m)?;
 let mut c=Command::new(&exe);hidden(&mut c);
 if layers>0{
 let mut probe=Command::new(&exe);hidden(&mut probe);let out=probe.arg("--list-devices").output().map_err(|e|e.to_string())?;
 let listing=format!("{}{}",String::from_utf8_lossy(&out.stdout),String::from_utf8_lossy(&out.stderr));
 let devices:Vec<_>=listing.lines().filter_map(|l|{let (id,title)=l.trim().split_once(':')?;if id.strip_prefix("Vulkan")?.parse::<u16>().is_ok(){Some((id,title))}else{None}}).collect();
 let device=devices.iter().find(|(_,name)|name.contains("NVIDIA")).or_else(||devices.first()).ok_or("No Vulkan device available. Select 0 GPU layers in Settings.")?;
 c.args(["--device",device.0]);
 }

 let grammar=if reading {
    let ids=(1..=facts.len()).map(|i|format!("\"[E{i}]\"")).collect::<Vec<_>>().join(" | ");
    format!("root ::= claim (\"\\n\" claim){{0,{}}}\nclaim ::= id \" \" [^\\[\\]\\r\\n]+\nid ::= {ids}",lines-1)
 }else{
    format!("root ::= {}",(0..facts.len()).map(|i|format!("\"E{i}\"")).collect::<Vec<_>>().join(" | "))
 };
 if !general{c.args(["--grammar",&grammar]);}
 let channel=crate::model_input::ModelInput::new()?;
 let mut child=c.arg("-m").arg(&path).args(["--file",&channel.name,"--no-display-prompt","-n",if reading||general {tokens}else{"8"},
    "-c",if reading||general {"4096"}else{"2048"},"-b","256","-t",&threads.clamp(1,16).to_string(),"-ngl",&layers.min(99).to_string(),
    "--temp","0","--no-conversation","--no-warmup","-r","\nQuestion:"]).stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::null()).spawn().map_err(|e|format!("Cannot start local llama.cpp: {e}"))?;
 if let Err(e)=channel.deliver(&mut child,&prompt){let _=child.kill();let _=child.wait();return Err(e)}
 // Drain output concurrently to prevent a child blocked on a full pipe.
 let mut stdout=child.stdout.take().ok_or("Missing inference pipe")?;let reader=std::thread::spawn(move||{let mut out=Vec::new();let _=stdout.by_ref().take(65536).read_to_end(&mut out);out});
 let deadline=Instant::now()+Duration::from_secs(240);
 let status=loop{if jobs.stop.load(Ordering::Acquire)||Instant::now()>=deadline{let _=child.kill();let _=child.wait();return Err("Generation stopped or timed out".into())}
 if let Some(s)=child.try_wait().map_err(|e|e.to_string())?{break s}std::thread::sleep(Duration::from_millis(80));};
 let out=reader.join().map_err(|_|"Unable to read inference output")?;if !status.success(){return Err("Inference failed. Try CPU offload 0 or a smaller installed intelligence.".into())}
 if general{
    let raw=String::from_utf8_lossy(&out);
    let text=raw.trim().trim_end_matches("[end of text]").trim().trim_end_matches("<|im_end|>").trim();
    if text.is_empty(){return Err("The local model returned no response.".into())}
    return Ok(Answer{text:text.to_owned(),engine:format!("{} · general conversation · no chart evidence",m.name),elapsed_ms:started.elapsed().as_millis()});
 }
 if reading {
    let output=String::from_utf8_lossy(&out);
    let text=output.trim().trim_end_matches("[end of text]").trim().trim_end_matches("</s>").trim();
    if text.is_empty() {return Err("The local model returned an empty reading.".into())}
    let grounded=grounded_lines(text,&facts);
    if grounded.is_empty() {
        return Ok(Answer{text:facts.iter().take(3).cloned().collect::<Vec<_>>().join("\n\n"),engine:format!("{} · verified evidence fallback",m.name),elapsed_ms:started.elapsed().as_millis()});
    }
    let text=grounded.join("\n\n");
    return Ok(Answer{text:text.into(),engine:format!("{} · local model reading",m.name),elapsed_ms:started.elapsed().as_millis()});
 }
 let id=String::from_utf8_lossy(&out);let selected=id.trim().trim_end_matches("[end of text]").trim().strip_prefix('E').and_then(|s|s.trim().parse::<usize>().ok()).and_then(|i|facts.get(i));
 Ok(Answer{text:selected.cloned().unwrap_or_else(||deterministic(&question,&facts)),engine:if selected.is_some(){format!("{} · llama.cpp evidence selection",m.name)}else{"Trikaal Sutra · output validation fallback".into()},elapsed_ms:started.elapsed().as_millis()})
 }).await.map_err(|e|e.to_string())?
}
fn deterministic(q:&str,facts:&[String])->String{let s=q.to_lowercase();let words:Vec<_>=s.split(|c:char|!c.is_alphanumeric()).filter(|w|w.len()>2).collect();let scored:Vec<_>=facts.iter().map(|f|(words.iter().filter(|w|f.to_lowercase().contains(**w)).count(),f)).collect();let best=scored.iter().map(|x|x.0).max().unwrap_or(0);if best==0{return "No supported chart evidence matches this question. Ask about a planet, tithi, ascendant or dasha.".into()}scored.into_iter().filter(|x|x.0==best).take(3).map(|x|x.1.clone()).collect::<Vec<_>>().join("\n\n")}

// Comparison evidence serializes each division as "D<n> <name>: <sign>, whole-sign house <h>".
// Validate locally associated sign/house pairs as well as the vocabulary of the entire row.
fn comparison_agrees(fact:&str,claim:&str)->bool{
 const SIGNS:[&str;12]=["aries","taurus","gemini","cancer","leo","virgo","libra","scorpio","sagittarius","capricorn","aquarius","pisces"];
 fn words(s:&str)->Vec<&str>{s.split(|c:char|!c.is_alphanumeric()).filter(|s|!s.is_empty()).collect()}
 let source=words(fact);
 let output=words(claim);
 for window in source.windows(7){
   let [division,_,sign,"whole","sign","house",house]=window else{continue};
   if !division.strip_prefix('d').is_some_and(|n|n.parse::<u8>().is_ok())||!SIGNS.contains(sign){continue}
   for (i,token) in output.iter().enumerate(){
     if token!=division{continue}
     if i>=2&&output[i-1]=="in"&&SIGNS.contains(&output[i-2]){
        if output[i-2]!=*sign{return false}
        continue;
     }
     let tail=output[i+1..].iter().take(9).take_while(|w| !["and","while","but","whereas","versus"].contains(w)&&!w.strip_prefix('d').is_some_and(|n|n.parse::<u8>().is_ok())).copied().collect::<Vec<_>>();
     if tail.iter().find(|w|SIGNS.contains(w)).is_some_and(|v|v!=sign){return false}
     if tail.windows(2).any(|w|w[0]=="house"&&w[1].parse::<u8>().is_ok()&&w[1]!=*house){return false}
   }
 }
 true
}

// Keep complete, cited model claims. Zodiac signs must occur in the cited row.
// The UI also displays the actual calculation and its source under each reading.
fn supported_sentence(complete:&str,fact:&str)->bool{
 const CHART_TERMS:&[&str]=&["sun","moon","mars","mercury","jupiter","venus","saturn","rahu","ketu","uranus","neptune","pluto","aries","taurus","gemini","cancer","leo","virgo","libra","scorpio","sagittarius","capricorn","aquarius","pisces"];
   let lower=complete.to_lowercase();
   if ["guaranteed","certainly will","will definitely","inevitable","past life proves"].iter().any(|t|lower.contains(t)){return false}
   if fact.starts_with("active vimshottari ") && ["covers the birth","includes the birth","at birth","since birth","born under","born during"].iter().any(|w|lower.contains(w)&&!fact.contains(w)){return false}
   if fact.starts_with("transit and active dasha lord ")||fact.starts_with("transit to natal "){
       for unsupported in ["challenging","favourable","favorable","emotional","spiritual","financial","auspicious","contemplation","obstacle","good luck","bad luck"]{
           if lower.contains(unsupported)&&!fact.contains(unsupported){return false}
       }
       if let Some((_,rest))=lower.split_once("aspect to "){
          let target=rest.split(|c:char|!c.is_alphabetic()).find(|w|!w.is_empty()&&*w!="the"&&*w!="natal");
          if let Some(body)=target.filter(|v|CHART_TERMS[..12].contains(v)){
             if !fact.contains(&format!("to natal {body}")){return false}
          }
       }
   }
   if !comparison_agrees(fact,&lower){return false}
   if fact.starts_with("partnership ") && ["you will meet","you will get","you will find","will enter your life","will become your","you are destined","most likely to meet","you will marry","will start dating","you'll meet","will definitely","best chance","high probability","certain to"].iter().any(|t|lower.contains(t)){return false}
   if fact.contains("vargottama criterion is unmet")&&lower.contains("vargottama")&&!["not","unmet","differ","no ","changes"].iter().any(|w|lower.contains(w)){return false}
   let conditions=["exalted","debilitated","retrograde","combust","vargottama","mahadasha","antardasha","pratyantardasha","strong influence","afflicted"];
   if conditions.iter().any(|t|lower.contains(t)&&!fact.contains(t)){return false}
   for word in lower.split(|ch:char|!ch.is_alphabetic()){
       if CHART_TERMS.contains(&word)&&!fact.split(|c:char|!c.is_alphabetic()).any(|w|w==word){return false}
   }
   let values=|s:&str|s.split(|c:char|!c.is_ascii_digit() && c!='.').map(|v|v.trim_matches('.')).filter(|v|!v.is_empty()).map(str::to_owned).collect::<Vec<_>>();
   let available=values(fact);
   if values(complete).iter().any(|v|!available.contains(v)){return false}
   true
}
fn grounded_lines(text:&str,facts:&[String])->Vec<String>{
 text.lines().filter_map(|line|{
   let (id,body)=line.trim().strip_prefix("[E")?.split_once(']')?;
   let index=id.parse::<usize>().ok()?.checked_sub(1)?;
   let fact=facts.get(index)?.to_lowercase();
   let mut start=0;
   let mut accepted=Vec::new();
   for (offset,ch) in body.char_indices(){
      let end=offset+ch.len_utf8();
      if !matches!(ch,'.'|'!'|'?'|'।')||!body[end..].chars().next().is_none_or(char::is_whitespace){continue}
      let sentence=body[start..end].trim();
      start=end;
      if sentence.chars().any(char::is_alphabetic)&&supported_sentence(sentence,&fact){
          accepted.push(sentence);
      }
   }
   if accepted.is_empty(){None}else{Some(format!("[E{id}] {}",accepted.join(" ")))}
 }).collect()
}

#[cfg(test)]mod reading_tests {
 use super::grounded_lines;
 #[test]fn rejects_swapped_divisions_and_houses_even_when_both_values_are_in_the_evidence(){
    let facts=vec!["Moon across D1 and D9 — D1 Rashi: Libra, whole-sign house 5; D9 Navamsha: Pisces, whole-sign house 3.".to_string()];
    for wrong in ["[E1] D9 Navamsha: Libra.","[E1] Pisces in D1.","[E1] D1 Libra in house 3."]{
       assert!(grounded_lines(wrong,&facts).is_empty(),"{wrong}");
    }
    assert_eq!(grounded_lines("[E1] Libra in D1 and Pisces in D9.",&facts).len(),1);
 }
 #[test]fn rejects_unsupported_timing_and_transit_interpretations(){
   let facts=vec!["Active Vimshottari Mahadasha — Saturn is active now in Aries.".into(),"Transit and active dasha lord Saturn — transits to natal Saturn within 3 degrees: Moon 60 degrees.".into()];
   for line in ["[E1] The interval covers the birth time.","[E2] A challenging emotional response is likely.","[E2] The aspect to the Moon is 60 degrees."]{
      assert!(grounded_lines(line,&facts).is_empty(),"{line}");
   }
 }
 #[test]fn claims_need_a_matching_source_and_complete_sentence(){
    let facts=vec![String::from("The cited sign is Libra.")];
    assert_eq!(grounded_lines("[E1] Libra is present. More detail ab",&facts),vec!["[E1] Libra is present."]);
    assert_eq!(grounded_lines("[E1] Libra is present. Saturn is in Gemini. Libra rises.",&facts),vec!["[E1] Libra is present. Libra rises."]);
    for text in ["[E0] Libra.","[E2] Libra.","[E1] Gemini rises.","[E1] Incomplete","[E1] Libra at 42 degrees.","[E1] Saturn rises."]{
       assert!(grounded_lines(text,&facts).is_empty());
    }
 }
}
