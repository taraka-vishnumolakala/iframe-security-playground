# IFrame Security Interactive Application

## Project Overview
An educational, interactive web-based sandbox for exploring iframe security. This project consists of two cooperating sites:

- **trusted.com**: Host page with controls for toggling iframe sandbox flags and permissions policy (allow attribute). Users can see the effects of these settings in real time, with panels for DevTools Console and Network Requests.
- **untrusted.com**: Attacker simulation page that runs a suite of iframe-based attacks (cookie theft, postMessage exfiltration, frame breakout, clickjacking, and more).

## Targeted Security Scenarios
This playground is designed to help you understand and demo the following real-world web security scenarios:

### 1. **IFrame Sandboxing**
- Experiment with the `<iframe sandbox>` attribute and its flags:
  - `allow-scripts`, `allow-same-origin`, `allow-forms`, `allow-top-navigation`, `allow-popups`, `allow-popups-to-escape-sandbox`
- See how these flags restrict or enable attacker actions in an embedded iframe.
- Demo how sandboxing can prevent or allow attacks such as script execution, form submission, top-level navigation, and popup creation.

### 2. **IFrame Permissions Policy (allow attribute)**
- Control which browser features the embedded iframe can access:
  - Camera, microphone, geolocation, fullscreen, clipboard-write, payment
- See how omitting or enabling these features affects the attacker's ability to request permissions or access sensitive APIs.

### 3. **Attack Simulation**
- The attacker page (untrusted.com) provides buttons to simulate common attack techniques:
  - **Steal Cookie**: Attempts to exfiltrate cookies from the iframe
  - **postMessage Exfiltration**: Sends data to the parent via postMessage
  - **Frame Breakout**: Tries to navigate the top-level window
  - **XHR with Credentials**: Attempts cross-origin requests with credentials
  - **Clickjacking Demo**: Overlays a transparent element to trick users into clicking
- The effect of each attack depends on the sandbox and permissions policy settings applied by the trusted site.

### 4. **Live Feedback**
- DevTools Console and Network Requests panels show the technical impact of your settings and the attack attempts in real time.

## Prerequisites
- Node.js ≥ 14

## Install
```bash
cd trusted.com && npm install
cd ../untrusted.com && npm install
```

## Run
```bash
# Terminal 1
cd trusted.com && node server.js     # serves on http://localhost:3000
# Terminal 2
cd untrusted.com && node server.js      # serves on http://localhost:4000
```

## Usage
- Open [http://localhost:3000](http://localhost:3000) to experiment with iframe security toggles
- [http://localhost:4000](http://localhost:4000) hosts the simulated attacker page

## Local Domain Setup
To simulate cross-domain behavior, add the following lines to your `/etc/hosts` file:

```
127.0.0.1   iframelabs.trusted.com
127.0.0.1   iframelabs.untrusted.com
```

This allows you to access the servers using http://trusted.com:3000 and http://untrusted.com:4000 in your browser.

---

## TODO Markers
Inside each stub file, look for `// TODO:` comments for:
- Implementing the Express middleware logic (headers, CSP report endpoint)
- Rendering and wiring up the checkbox UI
- Writing attack functions in attacker.js
- Wiring CSP-violation/log panels and HAR-export logic