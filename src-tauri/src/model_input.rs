// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
use std::{fs::File,io::Write,os::windows::io::{AsRawHandle,FromRawHandle},process::Child,time::{Duration,Instant}};
use windows_sys::Win32::{Foundation::{ERROR_PIPE_CONNECTED,ERROR_PIPE_LISTENING,INVALID_HANDLE_VALUE},
 Storage::FileSystem::{FILE_FLAG_FIRST_PIPE_INSTANCE,PIPE_ACCESS_OUTBOUND},
 System::Pipes::{CreateNamedPipeW,ConnectNamedPipe,GetNamedPipeClientProcessId,PIPE_NOWAIT,PIPE_REJECT_REMOTE_CLIENTS}};

pub struct ModelInput{pub name:String,file:File}
impl ModelInput{
    pub fn new()->Result<Self,String>{
        let name=format!(r"\\.\pipe\trikaal-{}",uuid::Uuid::new_v4());
        let wide:Vec<u16>=name.encode_utf16().chain(Some(0)).collect();
        let handle=unsafe{CreateNamedPipeW(wide.as_ptr(),PIPE_ACCESS_OUTBOUND|FILE_FLAG_FIRST_PIPE_INSTANCE,PIPE_NOWAIT|PIPE_REJECT_REMOTE_CLIENTS,1,131072,1024,0,std::ptr::null())};
        if handle==INVALID_HANDLE_VALUE{return Err("Cannot open the local model input channel.".into())}
        Ok(Self{name,file:unsafe{File::from_raw_handle(handle)}})
    }
    pub fn deliver(mut self,child:&mut Child,prompt:&str)->Result<(),String>{
        let deadline=Instant::now()+Duration::from_secs(20);
        let handle=self.file.as_raw_handle();
        loop{
            if unsafe{ConnectNamedPipe(handle,std::ptr::null_mut())}!=0 {break}
            match std::io::Error::last_os_error().raw_os_error().map(|v|v as u32){
                Some(ERROR_PIPE_CONNECTED)=>break,
                Some(ERROR_PIPE_LISTENING) if Instant::now()<deadline=>{
                    if child.try_wait().map_err(|_|"Cannot inspect model process")?.is_some(){return Err("Model exited before reading the chart.".into())}
                    std::thread::sleep(Duration::from_millis(15))
                },
                _=>return Err("The model did not open its chart input.".into())
            }
        }
        let mut pid=0;
        if unsafe{GetNamedPipeClientProcessId(handle,&mut pid)}==0 || pid!=child.id(){return Err("Unexpected model input reader.".into())}
        self.file.write_all(prompt.as_bytes()).map_err(|_|"Could not send the chart to the local model")?;
        // Closing the server end sends EOF after the buffered bytes have been consumed.
        Ok(())
    }
}
