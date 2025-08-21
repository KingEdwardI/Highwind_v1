// Minimal Tauri app with a system metrics command for CPU/memory/network snapshots

use serde::Serialize;
use sysinfo::{CpuRefreshKind, MemoryRefreshKind, Networks, RefreshKind, System};

#[derive(Serialize, Clone, Debug)]
pub struct MetricsSnapshot {
    pub timestamp_ms: u128,
    pub cpu_usage_percent: f32,
    pub mem_total_bytes: u64,
    pub mem_used_bytes: u64,
    pub net_total_received_bytes: u64,
    pub net_total_transmitted_bytes: u64,
}

#[tauri::command]
fn get_system_metrics() -> MetricsSnapshot {
    let mut sys = System::new_with_specifics(
        RefreshKind::new()
            .with_memory(MemoryRefreshKind::new())
            .with_cpu(CpuRefreshKind::everything()),
    );
    sys.refresh_memory();
    sys.refresh_cpu();

    // Aggregate network; sysinfo requires separate Networks instance
    let mut networks = Networks::new_with_refreshed_list();
    networks.refresh();

    let (mut rx, mut tx) = (0u64, 0u64);
    for (_name, data) in networks.iter() {
        rx = rx.saturating_add(data.total_received());
        tx = tx.saturating_add(data.total_transmitted());
    }

    let global_cpu = sys.global_cpu_info().cpu_usage();
    let total_mem = sys.total_memory();
    let used_mem = sys.used_memory();

    MetricsSnapshot {
        timestamp_ms: std::time::UNIX_EPOCH
            .elapsed()
            .map(|d| d.as_millis())
            .unwrap_or_default(),
        cpu_usage_percent: global_cpu,
        mem_total_bytes: total_mem,
        mem_used_bytes: used_mem,
        net_total_received_bytes: rx,
        net_total_transmitted_bytes: tx,
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![get_system_metrics])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
