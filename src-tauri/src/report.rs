// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
use std::{sync::mpsc,time::Duration};
use webview2_com::{PrintToPdfStreamCompletedHandler,Microsoft::Web::WebView2::Win32::ICoreWebView2_16};
use windows_core::Interface;

#[tauri::command]
pub async fn report_pdf(window:tauri::WebviewWindow)->Result<tauri::ipc::Response,String>{
 let (send,receive)=mpsc::channel::<Result<Vec<u8>,String>>();
 window.with_webview(move |webview|unsafe{
    let completed=send.clone();
    let handler=PrintToPdfStreamCompletedHandler::create(Box::new(move |status,stream|{
        let result=(||{
            status.map_err(|_|"Windows could not render the report")?;
            let stream=stream.ok_or("The PDF stream was empty")?;
            let mut bytes=Vec::new();
            let mut buffer=[0u8;32768];
            loop{
                let mut read=0;
                stream.Read(buffer.as_mut_ptr().cast(),buffer.len() as u32,Some(&mut read)).ok().map_err(|_|"Could not read the PDF")?;
                bytes.extend_from_slice(&buffer[..read as usize]);
                if bytes.len()>20_000_000{return Err("The report exceeds the PDF export limit".into())}
                if read==0{break}
            }
            Ok(bytes)
        })();
        let _=completed.send(result);
        Ok(())
    }));
    let started=webview.controller().CoreWebView2().and_then(|c|c.cast::<ICoreWebView2_16>()).and_then(|c|c.PrintToPdfStream(None,&handler));
    if started.is_err(){let _=send.send(Err("Update the installed WebView2 Runtime to export a PDF.".into()));}
 }).map_err(|_|"The report window is unavailable")?;
 let data=tauri::async_runtime::spawn_blocking(move||receive.recv_timeout(Duration::from_secs(90))).await.map_err(|_|"PDF worker stopped")?.map_err(|_|"PDF rendering timed out")??;
 Ok(tauri::ipc::Response::new(data))
}
