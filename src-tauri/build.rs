// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
fn main() {
    let source = "../vendor/swisseph";
    let mut lib = cc::Build::new();
    lib.include(source).define("_CRT_SECURE_NO_WARNINGS", None).warnings(false);
    for name in ["swecl","swedate","swehel","swehouse","swejpl","swemmoon","swemplan","sweph","swephlib"] {
        lib.file(format!("{source}/{name}.c"));
    }
    println!("cargo:rerun-if-changed={source}");
    lib.compile("swisseph");
    tauri_build::build();
}
