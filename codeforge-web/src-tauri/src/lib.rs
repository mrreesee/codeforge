use std::process::Command;

#[tauri::command]
fn execute_terminal_command(command_str: String) -> Result<String, String> {
    let output = if cfg!(target_os = "windows") {
        Command::new("powershell")
            .args(["-Command", &command_str])
            .output()
            .map_err(|e| e.to_string())?
    } else {
        Command::new("sh")
            .arg("-c")
            .arg(&command_str)
            .output()
            .map_err(|e| e.to_string())?
    };

    let mut result = match String::from_utf8(output.stdout) {
        Ok(v) => v,
        Err(_) => String::from("Error parsing stdout"),
    };
    
    if !output.stderr.is_empty() {
        let err_str = String::from_utf8_lossy(&output.stderr);
        result.push_str("\n[STDERR]:\n");
        result.push_str(&err_str);
    }
    
    Ok(result)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![execute_terminal_command])
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
