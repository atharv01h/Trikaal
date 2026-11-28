<div align="center">

<img src="resources/branding/trikaal.svg" width="96" alt="TRIKAAL emblem" />

# TRIKAAL · त्रिकाल

**Ancient Wisdom. Cosmic Intelligence.**

*An offline-first Windows x64 Indian astrology (Jyotish) and astronomical observatory — powered by the Swiss Ephemeris C kernel, classical Sanskrit source texts, and optional local GGUF AI reasoning.*

Created & Developed by **[Atharv Hatwar](https://github.com/atharv01h)**

[![Platform](https://img.shields.io/badge/Platform-Windows%20x64-0078D6?style=flat-square&logo=windows)](https://github.com/atharv01h/Trikaal)
[![Built With](https://img.shields.io/badge/Built%20with-Tauri%20v2%20%7C%20Rust%20%7C%20React%2019-e2c58c?style=flat-square)](src-tauri/Cargo.toml)
[![Ephemeris](https://img.shields.io/badge/Ephemeris-Swiss%20Ephemeris%202.10.04-755319?style=flat-square)](DATA_SOURCES.md)
[![Offline](https://img.shields.io/badge/Privacy-100%25%20Offline%20%26%20Local-3f8f6b?style=flat-square)](PRIVACY.md)
[![License](https://img.shields.io/badge/License-AGPL--3.0--only-blue?style=flat-square)](LICENSE)
[![Release](https://img.shields.io/github/v/release/atharv01h/Trikaal?style=flat-square&label=Windows%20x64%20Release&color=e2c58c)](https://github.com/atharv01h/Trikaal/releases/latest)

[Features](#-core-capabilities) · [UI Showcase](#-desktop-ui-showcase) · [Local AI Jyotish](#-local-ai-jyotish) · [Run Locally](#-run-locally) · [Build & Verify](#-build-and-verify) · [Architecture](#-architecture--tech-stack) · [Support](#-creator--support)

</div>

---

![TRIKAAL Observatory showing live geocentric sidereal dial, Panchang cards, Natal Kundli, and Transit aspects](docs/images/observatory.png)

## Why TRIKAAL?

Most astrology software either forces your private birth records onto cloud servers, relies on simplified approximations, or blends unverified AI prose with actual chart math. **TRIKAAL** is engineered around three principles:

1. **Zero Cloud, Zero Telemetry:** Birth profiles, consultation notes, chart knowledge, and conversations live strictly on your Windows machine inside local SQLite and DPAPI-encrypted backups. No account, no API keys, no background network calls.
2. **One Canonical Astronomical Engine:** Every chart, divisional calculation, transit event, PDF report, and AI citation pulls from the exact same **Swiss Ephemeris (`2.10.04`)** calculation (`1800–2398`), validated against **NASA/JPL Horizons** fixtures within `0.005°`.
3. **Verifiable Classical & AI Reasoning:** Traditional calculations cite their exact adopted conventions ([DATA_SOURCES.md](DATA_SOURCES.md)). Local AI readings explicitly separate calculated facts, source passages, and model prose — with full evidence inspection on every answer.

---

## 📸 Desktop UI Showcase

> All captures below were taken directly from the packaged Windows x64 application running offline using the fictional `Tara Example` QA profile (`Ujjain, India · 2000-01-01 17:30:00 +05:30`).

### Kundli (`D1 · Rashi`) & Chart Studies
Interactive North Indian (fixed-house) and South Indian chart layouts, Lagna/Moon/Sun reference rotations, motion-specific retrograde (`R`) and combustion (`c`) indicators, outer planet toggle, one-click SVG/PNG exports, and classical house/dignity tables.

![TRIKAAL Kundli workspace with North Indian D1 Rashi chart and Ascendant details](docs/images/kundli.png)

### Side-by-Side Divisional Charts (`D1`–`D60`)
Compare any two of the **16 Parashari Shodashavarga** divisions from the same canonical birth sky, inspect whole-sign house placements across all 16 charts, or jump directly into an AI reading for any specific division.

![TRIKAAL Divisional Charts comparing D9 Navamsha and D1 Rashi side by side](docs/images/divisional.png)

<details>
<summary><b>Explore more workspaces: Dashas, AI Jyotish, Live 3D Cosmos, Numerology & PDF Reports</b></summary>

<br />

#### Nested Vimshottari & Yogini Dashas
Drill down through **Mahadasha → Antardasha → Pratyantardasha → Sookshma → Prana** with exact UTC bounds, plus Yogini major periods.
![TRIKAAL Dashas workspace showing Vimshottari Antardasha breakdown](docs/images/dashas.png)

#### Local AI Jyotish (`Sutra` & Local GGUF Models)
Ask questions in natural language (including relationship/timing queries), choose response depth, inspect retrieved chart & classical evidence, and manage scoped consultation history offline.
![TRIKAAL AI Jyotish consultation view showing deterministic Sutra findings](docs/images/ai-jyotish.png)

#### Live Cosmos & 3D Heliocentric Projection
Travel to any civil date between `1800` and `2398`, inspect the geocentric sidereal dial, or rotate/tilt the **Sun-centered logarithmic 3D heliocentric sky**.
![TRIKAAL Live Cosmos showing the 3D heliocentric planetary projection](docs/images/sky-cosmos.png)

#### Integrated Numerology (`Indian · Western · Chaldean · Lo Shu`)
Analyze Mulank, Bhagyank, Expression, Pinnacles, Challenges, Personal Year/Month/Day cycles, Lo Shu frequency lines, alternate name spellings, and profile-to-profile comparisons.
![TRIKAAL Numerology workspace with core numbers and Lo Shu grid](docs/images/numerology.png)

#### Print-Ready Janma Kundli PDF Reports
Generate structured, page-numbered PDF dossiers with vector chart diagrams, cusps, divisional placements, Vimshottari timelines, Panchang, strengths, transits, and numerology.
![TRIKAAL Reports screen showing Janma Kundli PDF preview and table of contents](docs/images/reports.png)

</details>

---

## ✨ Core Capabilities

| Workspace | What's Built In |
| :--- | :--- |
| **Observatory** | Live minute-updating sky dial over your configured site (`GeoNames cities15000` + `chrono-tz`), live Panchang cards, Natal/Moment Kundli preview, and active `3°` transit aspects. |
| **Kundli & Vargas** | **D1** through all **16 Shodashavarga divisions** (`D1, D2, D3, D4, D7, D9, D10, D12, D16, D20, D24, D27, D30, D40, D45, D60`), North & South Indian charts, Lagna/Moon/Sun rotations, cusp occupants, and SVG/PNG exports. |
| **Timing & Methods** | **Vimshottari** (down to Prana) & **Yogini** Dashas, **KP Astrology** (Star/Sub/Sub-sub lords + Placidus cusps), **Jaimini** (7/8 Charakarakas), **Varshaphal** (Solar Return + Muntha), and **Birth-time sensitivity** sweeps. |
| **Strength, Yogas & Matching** | **Ashtakavarga** (Bhinna, Sarva, reductions & pinda), sign dignities, **Pancha Mahapurusha** yogas, sourced *Brihat Jataka* X.1–3 livelihood study, **Ashtakoota** (North), and **Porutham** (South) compatibility. |
| **Sky & Calendar** | Astrological Time Machine (`1800–2398`), DST fold selector for repeated civil hours, **3D Heliocentric projection**, **30/365-day Transit Calendar** (stations, ingresses, nakshatra transitions), **Panchang**, eclipses, and daytime **Muhurta** (Rahu Kalam, etc.). |
| **AI Jyotish & Library** | Built-in deterministic **Sutra** engine + optional local GGUF inference (`llama.cpp` over CPU or Vulkan GPU), searchable **285 leaves of 1885 *Brihat Jataka* OCR**, 7 calculation method notes, and full evidence inspection. |
| **Numerology** | Indian **Mulank / Bhagyank**, Western (Hans Decoz) **Expression / Soul Urge / Personality**, Chaldean sums, master/debt numbers, **Pinnacles & Challenges**, **Lo Shu grid**, and profile comparison. |
| **Reports & Vault** | Multi-section **PDF export & preview**, individual profile JSON export, and Windows **DPAPI-encrypted `.tkbackup`** profile vault backups. |

---

## 🧠 Local AI Jyotish

TRIKAAL ships with **Sutra** (instant, deterministic evidence retrieval that requires zero downloads) and an **Intelligence Manager** for optional local GGUF models powered by `llama.cpp` over a process-checked Windows named pipe:

| Intelligence | Upstream Model | License | Notes |
| :--- | :--- | :--- | :--- |
| **Sutra** | Built-in deterministic engine | `AGPL-3.0-only` | Instant chart & dossier retrieval; works out of the box |
| **Shruti** | `LiquidAI/LFM2.5-1.2B-Instruct-GGUF` | LFM Open License 1.0 | Compact local instruct model |
| **Maharishi** | `UX4567/Kartik-Kundli-AI-3B-v3.0` | Apache-2.0 declared | Tested on CPU & 12 Vulkan GPU layers (`GTX 1650`) |
| **Medha** | `unsloth/Qwen3.5-4B-GGUF` | Apache-2.0 declared | General-purpose local reasoning |
| **Prajna** | `iamaigeek/astro-v2-8b-gguf` | Apache-2.0 declared | Larger astrology-tuned GGUF option |

> **No model weights are bundled in the installer.** You can import a catalog-verified GGUF file offline (`Intelligence manager → Import GGUF`) or initiate an explicit user-triggered download from Hugging Face. See [MODEL_LICENSES.md](MODEL_LICENSES.md) for upstream details and provenance notes.

---

## 🚀 Run Locally

Download the latest Windows x64 binaries from **[GitHub Releases](https://github.com/atharv01h/Trikaal/releases/latest)**:

1. **Installer (Recommended):** Download and run **`TRIKAAL_0.1.3_x64-setup.exe`** (current-user NSIS installer, includes Microsoft's offline **WebView2** runtime installer).
2. **Portable ZIP:** On Windows machines that already have the WebView2 Runtime, download **`TRIKAAL-0.1.3-windows-x64-portable.zip`**, extract the entire archive into one folder (keeping `trikaal.exe` alongside its `resources` directory), and run `trikaal.exe`.

Both editions ship with the Swiss Ephemeris data files (`sepl_18.se1`, `semo_18.se1`), `GeoNames cities15000`, classical reference tables, and the local inference runtime. Profiles and settings are stored locally under `%LOCALAPPDATA%\in.trikaal.desktop`.

---

## 🛠 Build and Verify

### Prerequisites (Windows x64)
- **Node.js 24+** & **npm**
- **Python 3.11+**
- **Rust (MSVC toolchain)** + Visual C++ Build Tools & Windows SDK

> Note: Initial provisioning of dependencies, NSIS, and Microsoft's offline WebView2 installer (`scripts/runtime.py`) requires network access on the build machine.

### Build & Test Commands
Run the full verified pipeline from the repository root in PowerShell:

```powershell
./scripts/build.ps1
```

This runs:
1. `npm ci` & runtime asset provisioning (`python scripts/runtime.py`)
2. Frontend unit tests (`npm test` via Vitest) & TypeScript/Vite build (`npm run build`)
3. Rust backend & Swiss Ephemeris tests (`cargo test --release --locked --manifest-path src-tauri/Cargo.toml -j 3`)
4. Notice & portable input verification (`scripts/notices.py`, `scripts/portable.py --review-inputs`)
5. NSIS installer + Portable ZIP + `SHA256SUMS.txt` generation in `artifacts/`
6. Offline packaged desktop E2E smoke test:
   ```powershell
   python tests/packaged.py artifacts/TRIKAAL-0.1.3-windows-x64-portable.zip
   ```
   *(Connects over isolated loopback WebView2 CDP, disables networking, creates and cleans up temporary QA profiles, validates North Indian house order, chart studies, PDF export, and ephemeris fixtures. Set `TRIKAAL_TEST_MAHARISHI=1` and `TRIKAAL_TEST_READING=1` on Vulkan/CPU hosts with Maharishi installed to run local LLM tests.)*

Verify local build hashes with PowerShell:
```powershell
Get-FileHash -Algorithm SHA256 artifacts/TRIKAAL-0.1.3-windows-x64-portable.zip
```

---

## 🏗 Architecture & Tech Stack

```
TRIKAAL
├── src/                    # React 19 + TypeScript + Vite frontend (23 desktop views, SVG charts, PDF export via pdf-lib)
├── src-tauri/
│   ├── src/
│   │   ├── astro.rs        # Swiss Ephemeris C bindings, sidereal/tropical longitudes, houses, DST folds
│   │   ├── sky.rs          # Heliocentric 3D coordinates, rise/set, eclipses
│   │   ├── calendar.rs     # 30/365-day transit bisection calendar (ingresses, stations, nakshatras)
│   │   ├── store.rs        # Local SQLite (rusqlite) profile, knowledge & conversation persistence
│   │   ├── backup.rs       # Windows DPAPI encrypted .tkbackup export/restore
│   │   ├── models.rs       # Local llama.cpp child process lifecycle, Vulkan offload & named-pipe IPC
│   │   ├── consultation.rs # Grounded consultation orchestration & output validation checks
│   │   └── report.rs       # Native PDF report support & metadata
│   └── resources/          # Ephemeris (.se1), GeoNames cities.tsv, classical.json, library.json, catalog.json
├── vendor/
│   ├── swisseph/           # Astrodienst Swiss Ephemeris C sources
│   └── pyjhora/            # Adopted Vedic convention tables & notices
└── tests/                  # Vitest unit suites, JPL Horizons fixtures, & packaged WebView2 CDP smoke tests
```

---

## 👤 Creator & Support

**TRIKAAL** is created, designed, and developed by **[Atharv Hatwar](https://github.com/atharv01h)**.

If TRIKAAL helps your study, research, or practice, contributions help Atharv Hatwar maintain the offline Windows application, verify classical calculations, and expand documented astronomical features:

- **UPI ID:** `hatwaratharv@ybl`
- Or scan the QR code below in any UPI app (your app displays the payee and lets you choose the amount):

<img src="resources/branding/support-upi.png" width="160" alt="UPI donation QR for hatwaratharv@ybl" />

---

## 📚 Documentation, Sources & Legal

- **Documentation:** [User Manual](USER_MANUAL.md) · [Feature Coverage](FEATURE_COVERAGE.md) · [Known Limitations](KNOWN_LIMITATIONS.md) · [Changelog](CHANGELOG.md)
- **Transparency & Privacy:** [Data & Calculation Sources](DATA_SOURCES.md) · [Local Privacy](PRIVACY.md) · [Security Policy](SECURITY.md) · [Model Terms](MODEL_LICENSES.md)
- **Attribution & License:** [Authors](AUTHORS.md) · [Third-Party Notices](THIRD_PARTY_NOTICES.md) · [SBOM](SBOM.json) · [Contributing](CONTRIBUTING.md) · [License (AGPL-3.0-only)](LICENSE)

TRIKAAL is distributed under **AGPL-3.0-only**. It builds upon open work from Astrodienst (Swiss Ephemeris), PyJHora, GeoNames, `llama.cpp`, and other upstream projects listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
