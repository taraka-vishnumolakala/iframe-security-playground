const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

app.use(express.static(path.join(__dirname, 'public')));

// Serve shared attacker UI at /vulnerable/* from the repo-level iframe_exploits folder
const sharedAttackerDir = path.join(__dirname, '..', 'iframe_exploits');
app.use('/vulnerable', express.static(sharedAttackerDir));

// Support /vulnerable.html by redirecting to /vulnerable/
app.get('/vulnerable.html', (_req, res) => {
  res.redirect(302, '/vulnerable/');
});

app.listen(PORT, () => {
  console.log(`http://iframelabs.trusted.com:3000 server is running.`);
});