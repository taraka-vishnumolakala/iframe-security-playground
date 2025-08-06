// --- Schema for controls (for future dynamic rendering) ---
const controlSchema = {
  xfo: ['DENY', 'SAMEORIGIN'],
  csp: ["frame-ancestors 'none'", "frame-ancestors 'self'"],
  sandbox: [
    'allow-scripts',
    'allow-same-origin',
    'allow-forms',
    'allow-top-navigation',
    'allow-popups',
    'allow-popups-to-escape-sandbox',
  ],
};

// --- State helpers ---
function getFormState() {
  const form = document.getElementById('securityForm');
  const data = new FormData(form);
  const state = {};
  for (const [key, value] of data.entries()) {
    if (state[key]) {
      if (Array.isArray(state[key])) state[key].push(value);
      else state[key] = [state[key], value];
    } else {
      state[key] = value;
    }
  }
  // Checkboxes not checked are missing; handle manually
  form.querySelectorAll('input[type=checkbox]').forEach(cb => {
    if (!data.has(cb.name)) {
      if (!state[cb.name]) state[cb.name] = false;
    } else {
      state[cb.name] = true;
    }
  });
  // Textareas
  form.querySelectorAll('textarea').forEach(ta => {
    state[ta.name] = ta.value;
  });
  // Text inputs
  form.querySelectorAll('input[type=text]').forEach(inp => {
    state[inp.name] = inp.value;
  });
  return state;
}

function stateToQuery(state) {
  const params = new URLSearchParams();
  // Sandbox
  if (state.enable_sandbox) {
    params.set('enableSandbox', '1');
    let sandbox = [];
    if (state.sandbox_scripts) sandbox.push('allow-scripts');
    if (state.sandbox_sameorigin) sandbox.push('allow-same-origin');
    if (state.sandbox_forms) sandbox.push('allow-forms');
    if (state.sandbox_topnav) sandbox.push('allow-top-navigation');
    if (state.sandbox_popups) sandbox.push('allow-popups');
    if (state.sandbox_popups_escape) sandbox.push('allow-popups-to-escape-sandbox');
    if (sandbox.length) params.set('sandbox', sandbox.join(' '));
  }
  return params.toString();
}

function applyStateToForm(state) {
  const form = document.getElementById('securityForm');
  // Sandbox
  form.enable_sandbox.checked = !!state.enable_sandbox;
  form.sandbox_scripts.checked = !!state.sandbox_scripts;
  form.sandbox_sameorigin.checked = !!state.sandbox_sameorigin;
  form.sandbox_forms.checked = !!state.sandbox_forms;
  form.sandbox_topnav.checked = !!state.sandbox_topnav;
  form.sandbox_popups.checked = !!state.sandbox_popups;
  form.sandbox_popups_escape.checked = !!state.sandbox_popups_escape;
}

function updateIframeSandbox(state) {
  const iframe = document.getElementById('maliciousIframe');
  if (!iframe) return;
  // Sandbox
  if (!state.enable_sandbox) {
    iframe.removeAttribute('sandbox');
  } else {
    let sandbox = [];
    if (state.sandbox_scripts) sandbox.push('allow-scripts');
    if (state.sandbox_sameorigin) sandbox.push('allow-same-origin');
    if (state.sandbox_forms) sandbox.push('allow-forms');
    if (state.sandbox_topnav) sandbox.push('allow-top-navigation');
    if (state.sandbox_popups) sandbox.push('allow-popups');
    if (state.sandbox_popups_escape) sandbox.push('allow-popups-to-escape-sandbox');
    iframe.setAttribute('sandbox', sandbox.join(' '));
  }
  // Permissions Policy (allow attribute)
  let allow = [];
  if (state.allow_camera) allow.push('camera');
  if (state.allow_microphone) allow.push('microphone');
  if (state.allow_geolocation) allow.push('geolocation');
  if (state.allow_fullscreen) allow.push('fullscreen');
  if (state.allow_clipboard) allow.push('clipboard-write');
  if (state.allow_payment) allow.push('payment');
  if (allow.length > 0) {
    iframe.setAttribute('allow', allow.join('; '));
  } else {
    iframe.removeAttribute('allow');
  }
}

// --- On load: hydrate form from URL ---
function parseQueryToState() {
  const params = new URLSearchParams(window.location.search);
  const state = {};
  // Sandbox
  state.enable_sandbox = params.get('enableSandbox') === '1'; // default false
  const sandbox = params.get('sandbox') || '';
  state.sandbox_scripts = sandbox.includes('allow-scripts');
  state.sandbox_sameorigin = sandbox.includes('allow-same-origin');
  state.sandbox_forms = sandbox.includes('allow-forms');
  state.sandbox_topnav = sandbox.includes('allow-top-navigation');
  state.sandbox_popups = sandbox.includes('allow-popups');
  state.sandbox_popups_escape = sandbox.includes('allow-popups-to-escape-sandbox');
  return state;
}

// --- In-page DevTools Console overrides ---
function appendToConsole(msg, type = 'log') {
  const pre = document.getElementById('consoleOutput');
  if (!pre) return;
  pre.textContent += `[${type}] ${msg}\n`;
}

const origLog = console.log;
const origError = console.error;

console.log = function(...args) {
  origLog.apply(console, args);
  appendToConsole(args.join(' '), 'log');
};

console.error = function(...args) {
  origError.apply(console, args);
  appendToConsole(args.join(' '), 'error');
};

window.addEventListener('error', function(event) {
  appendToConsole(event.message, 'error');
});

window.addEventListener('unhandledrejection', function(event) {
  appendToConsole(event.reason, 'error');
});

document.addEventListener('DOMContentLoaded', () => {
  // Hydrate form
  const state = parseQueryToState();
  applyStateToForm(state);
  updateIframeSandbox(state);

  // Disable/enable sandbox flag checkboxes based on master checkbox
  function updateSandboxFlagEnabling() {
    const form = document.getElementById('securityForm');
    const enabled = form.enable_sandbox.checked;
    [
      form.sandbox_scripts,
      form.sandbox_sameorigin,
      form.sandbox_forms,
      form.sandbox_topnav,
      form.sandbox_popups,
      form.sandbox_popups_escape
    ].forEach(cb => {
      cb.disabled = !enabled;
    });
  }
  updateSandboxFlagEnabling();
  document.getElementById('securityForm').enable_sandbox.addEventListener('change', updateSandboxFlagEnabling);

  // Form submit handler
  document.getElementById('securityForm').addEventListener('submit', e => {
    e.preventDefault();
    const state = getFormState();
    const query = stateToQuery(state);
    window.location.search = query;
    // updateIframeSandbox will be called on reload
  });

  // Fetch and display headers
  fetch('/echo-headers' + window.location.search)
    .then(r => r.json())
    .then(headers => {
      const headerOutput = document.getElementById('headerOutput');
      if (headerOutput) {
        headerOutput.textContent = JSON.stringify(headers, null, 2);
      }
    });

  // CSP violation log (listen for reports)
  window.addEventListener('securitypolicyviolation', e => {
    const log = document.getElementById('cspLog');
    if (log) {
      log.textContent += `CSP Violation: ${e.violatedDirective} - ${e.blockedURI}\n`;
    }
  });

  // Inject custom JS
  if (state.custom_js) {
    try {
      // eslint-disable-next-line no-eval
      eval(state.custom_js);
    } catch (e) {
      const consoleOutput = document.getElementById('consoleOutput');
      if (consoleOutput) {
        consoleOutput.textContent += `Custom JS Error: ${e.message}\n`;
      }
    }
  }

  // Live network request logging
  const networkLog = document.getElementById('networkLog');
  if (networkLog) {
    function formatEntry(entry) {
      return `<div class="network-request"><strong>${entry.initiatorType.toUpperCase()}</strong>: ${entry.name}\n  Start: ${new Date(entry.startTime + performance.timeOrigin).toLocaleTimeString()}\n  Duration: ${entry.duration.toFixed(2)} ms</div>`;
    }
    function logExistingRequests() {
      const entries = performance.getEntriesByType('resource');
      networkLog.innerHTML = entries.map(formatEntry).join('');
    }
    logExistingRequests();
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        networkLog.innerHTML += formatEntry(entry);
      }
    });
    observer.observe({ type: 'resource', buffered: true });
  }

  // Demonstration: Try to execute JS in the iframe if allow-scripts is not set
  const iframe = document.getElementById('maliciousIframe');
  if (iframe) {
    try {
      // This will throw if allow-scripts is not set
      iframe.contentWindow.eval('console.log("Iframe script executed")');
    } catch (e) {
      appendToConsole('Iframe script blocked: ' + e.message, 'error');
    }
  }

  // Permissions Policy Apply button handler
  const permissionsForm = document.getElementById('permissionsForm');
  const applyPermissionsBtn = document.getElementById('applyPermissionsBtn');
  if (permissionsForm && applyPermissionsBtn) {
    applyPermissionsBtn.addEventListener('click', () => {
      const iframe = document.getElementById('maliciousIframe');
      if (!iframe) return;
      const data = new FormData(permissionsForm);
      const allow = [];
      if (data.get('allow_camera')) allow.push('camera');
      if (data.get('allow_microphone')) allow.push('microphone');
      if (data.get('allow_geolocation')) allow.push('geolocation');
      if (data.get('allow_fullscreen')) allow.push('fullscreen');
      if (data.get('allow_clipboard')) allow.push('clipboard-write');
      if (data.get('allow_payment')) allow.push('payment');
      if (allow.length > 0) {
        iframe.setAttribute('allow', allow.join('; '));
      } else {
        iframe.removeAttribute('allow');
      }
    });
  }

  // Remove the window.addEventListener('message', ...) handler for 'sandbox-attack' messages.
});