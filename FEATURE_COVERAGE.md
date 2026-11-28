# Feature coverage

| Area | Implemented scope | Evidence |
| --- | --- | --- |
| Astronomy | Full Swiss files, geocentric sidereal and tropical positions, true or mean lunar nodes, ascendant, MC and 12 cusps. Lahiri, Raman and Krishnamurti settings. | Rust compares ten tropical longitudes to the JPL Horizons J2000 fixture within 0.005°. DST gap, fold and missing-file tests. |
| Live sky | Minute refresh, time machine, heliocentric projection, current aspects, transit-to-natal aspects, transit through natal houses, ingress and station calendar and lunar nakshatra changes. | Packaged desktop smoke exercises native positions, orbits and a 30-day calendar. Annual calendar uses the same engine. |
| Kundli | Default North Indian D1, shared North/South layout, Lagna/Moon/Sun references, cusp occupants and dispositors, 16 divisions from D1 to D60, side-by-side comparison, SVG/PNG exports and printable report. | Frontend tests include sign boundaries, unequal D30 and range checks. Desktop smoke opens D1 and generates a report. |
| Timing and traditions | Vimshottari through Prana, KP star/sub/sub-sub lords, seven/eight Jaimini karakas, Panchang, daytime Muhurta intervals, solar return with Muntha, numerology and birth-time sensitivity. | Vimshottari partition and KP origin tests. Individual methods have different validation depths. |
| Strength, formations and matching | Ashtakavarga contributions, reductions and pinda, sign dignities, a sourced Brihat Jataka X.1–3 livelihood study, five Pancha Mahapurusha rules, Northern Ashtakoota and Southern Porutham lookups. | PyJHora reference chart 7, rule conditions and northern table sum tests. See the PyJHora notice in the source and bundled legal material. |
| Sources and local reasoning | Seven method notes and 285 searchable leaves of 1885 Brihat Jataka OCR. Sutra retrieves evidence. The AI screen indexes the selected record, 16 vargas, notes, natal, KP, annual and transit calculations. Local models generate cited readings and show their underlying evidence. Maharishi is Kartik Kundli AI v3.0 Q4_K_M. | Desktop library search and creator attribution. The native Maharishi command selected the calculated Moon longitude from two chart facts on CPU and with 12 layers on a GTX 1650. OCR quality varies by leaf. |
| Windows application | Local SQLite profiles, DPAPI backups, preferences, optional model manager, UPI support dialog, Vulkan/CPU settings, NSIS setup and portable application directory. | Native backup round trip and packaged desktop smoke. See the current handoff for packaging checks. |

The source checkout includes the validation record in `PROGRESS.md`. [Known limitations](KNOWN_LIMITATIONS.md) describes the remaining coverage and verification work.

### 0.1.2 additions

Core chart knowledge now includes three active Vimshottari levels with their exact UTC bounds and natal positions, current transits to active period lords, the Yogini major timeline and the expanded numerology dataset. The schema stores derived data locally and retains the canonical natal, auxiliary and observation charts. Chat depth, selection, section-based retrieval, scoped history, conversation export, numeric chart indicators and native PDF export are available in the Windows application.
