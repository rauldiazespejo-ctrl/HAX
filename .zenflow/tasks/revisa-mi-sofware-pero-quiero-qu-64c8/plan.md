# HAX — Ethical Hacking Suite
## macOS Native Desktop App (Electron + React + Node.js/Express)

### Project Vision
Suite completa de pentesting y hacking ético para macOS. App de escritorio nativa con Electron, frontend React, backend Node.js/Express local, e integración con herramientas de seguridad del sistema (nmap, nikto, tcpdump, etc.).

### Architecture
- **Frontend**: Electron + React + TypeScript (dark hacker UI)
- **Backend**: Node.js/Express (servidor local, puerto 3001)
- **IPC**: Electron IPC Bridge para comunicación frontend ↔ main process ↔ backend
- **Tools Integration**: child_process para nmap, nikto, dig, whois, tcpdump, etc.

### Modules
1. Recon & OSINT (DNS, puertos, subdominios, whois, geolocalización)
2. Web Pentesting (crawler, SQLi, XSS, headers, SSL, dirbusting)
3. Network Analysis (WiFi scan, ARP, packet capture, host discovery)
4. Reporting (PDF/HTML profesional, evidencias, export)

---

### [x] Step 1: Project Foundation
- Initialize Electron + React + TypeScript app (Vite + Electron builder)
- Setup project structure: `hax/` con `electron/`, `src/`, `backend/`
- Configure electron-builder for macOS
- Dark terminal-style UI shell with sidebar navigation
- Main window with module routing (Recon, Web, Network, Reports)

### [x] Step 2: Backend API (Node.js/Express)
- Local Express server on port 3001
- Routes: `/api/recon`, `/api/web`, `/api/network`, `/api/reports`
- Tool executor service (child_process wrapper for system tools)
- WebSocket support for real-time streaming of tool output
- Check & report installed tools (nmap, nikto, etc.)

### [x] Step 3: Recon & OSINT Module
- **Port Scanner**: nmap integration (TCP/UDP, version detection, OS fingerprint)
- **DNS Enumeration**: dig, host, nslookup wrappers + brute force subdomains
- **Whois + IP Geo**: whois lookup + IP geolocation API
- **Service Detection**: banner grabbing, service version identification
- Results displayed in real-time in the UI

### [x] Step 4: Web Pentesting Module
- **HTTP Analyzer**: headers, cookies, security misconfigurations
- **Directory Brute Force**: common wordlist fuzzing (dirb-style)
- **SQLi Scanner**: basic SQL injection probe patterns
- **XSS Detector**: reflected XSS probe patterns
- **SSL/TLS Checker**: certificate info, weak ciphers, expiry
- **Spider/Crawler**: link extraction and sitemap generation

### [x] Step 5: Network Analysis Module
- **Host Discovery**: ARP scan, ping sweep (nmap -sn)
- **WiFi Scanner**: airport utility integration (macOS native)
- **Packet Capture**: tcpdump wrapper with live output streaming
- **Network Map**: visual topology of discovered hosts

### [x] Step 6: Reporting Module
- Generate professional pentest reports
- Sections: Executive Summary, Findings, Evidence, Recommendations
- Export to PDF and HTML
- Severity classification (Critical/High/Medium/Low/Info)
- Save/load sessions
