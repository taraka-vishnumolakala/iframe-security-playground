const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

// Middleware to parse JSON bodies for CSP reports
app.use(express.json({ type: ['application/json', 'application/csp-report'] }));

// Header middleware: parses req.query and sets headers accordingly
app.use((req, res, next) => {
  // X-Frame-Options
  if (req.query.xfo) {
    if (req.query.xfo === 'DENY') {
      res.setHeader('X-Frame-Options', 'DENY');
    } else if (req.query.xfo === 'SAMEORIGIN') {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    }
  }

  // Content-Security-Policy & Report-Only
  if (req.query.csp) {
    let cspHeader = 'Content-Security-Policy';
    let cspValue = req.query.csp;
    if (req.query.cspReportOnly === '1') {
      cspHeader = 'Content-Security-Policy-Report-Only';
    }
    if (req.query.cspReportUri) {
      cspValue += `; report-uri ${req.query.cspReportUri}`;
    }
    res.setHeader(cspHeader, cspValue);
  }

  // CORS
  if (req.query.cors === '1') {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }

  // Custom headers (JSON-encoded in ?customHeaders)
  if (req.query.customHeaders) {
    try {
      const customHeaders = JSON.parse(req.query.customHeaders);
      for (const [header, value] of Object.entries(customHeaders)) {
        res.setHeader(header, value);
      }
    } catch (e) {
      // Ignore parse errors
    }
  }

  next();
});

// CSP report endpoint
app.post('/csp-report', (req, res) => {
  // For demo: just log the report
  console.log('CSP Violation Report:', JSON.stringify(req.body, null, 2));
  res.status(204).end();
});

// Echo headers endpoint for frontend header viewer
app.get('/echo-headers', (req, res) => {
  res.json(res.getHeaders());
});

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`http://iframelabs.trusted.com:3000 server is running.`);
});