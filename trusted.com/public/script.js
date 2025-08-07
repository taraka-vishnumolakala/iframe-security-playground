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
  return state;
}

function stateToQuery(state) {
  const params = new URLSearchParams();
  // Sandbox - always include enableSandbox parameter to preserve state
  // This ensures that when users disable sandbox, the state is preserved in the URL
  params.set('enableSandbox', state.enable_sandbox ? '1' : '0');
  if (state.enable_sandbox) {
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
  const iframe = document.getElementById('untrustedIframe');
  if (!iframe) return;
  
  // Store current src to reload iframe
  const currentSrc = iframe.src;
  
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
  
  // Reload iframe to apply new sandbox restrictions
  iframe.src = currentSrc;
}

// --- On load: hydrate form from URL ---
function parseQueryToState() {
  const params = new URLSearchParams(window.location.search);
  const state = {};
  
  // Check if enableSandbox parameter is explicitly set
  const enableSandboxParam = params.get('enableSandbox');
  if (enableSandboxParam !== null) {
    // URL parameters exist - use them (allows users to disable sandbox completely)
    state.enable_sandbox = enableSandboxParam === '1';
    const sandbox = params.get('sandbox') || '';
    state.sandbox_scripts = sandbox.includes('allow-scripts');
    state.sandbox_sameorigin = sandbox.includes('allow-same-origin');
    state.sandbox_forms = sandbox.includes('allow-forms');
    state.sandbox_topnav = sandbox.includes('allow-top-navigation');
    state.sandbox_popups = sandbox.includes('allow-popups');
    state.sandbox_popups_escape = sandbox.includes('allow-popups-to-escape-sandbox');
  } else {
    // No URL parameters - use default state: enable sandbox with allow-scripts and allow-popups (like test.html)
    // This provides a secure default while still allowing users to disable sandbox via the UI
    state.enable_sandbox = true;
    state.sandbox_scripts = true;
    state.sandbox_sameorigin = false;
    state.sandbox_forms = false;
    state.sandbox_topnav = false;
    state.sandbox_popups = true;
    state.sandbox_popups_escape = false;
  }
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
  
  // Add live updates for sandbox checkboxes
  const sandboxCheckboxes = [
    'enable_sandbox',
    'sandbox_scripts',
    'sandbox_sameorigin', 
    'sandbox_forms',
    'sandbox_topnav',
    'sandbox_popups',
    'sandbox_popups_escape'
  ];
  
  sandboxCheckboxes.forEach(checkboxName => {
    const checkbox = document.getElementById('securityForm')[checkboxName];
    if (checkbox) {
      checkbox.addEventListener('change', () => {
        const state = getFormState();
        updateIframeSandbox(state);
      });
    }
  });

  // Form submit handler
  document.getElementById('securityForm').addEventListener('submit', e => {
    e.preventDefault();
    const state = getFormState();
    updateIframeSandbox(state);
    const query = stateToQuery(state);
    window.location.search = query;
  });

  // Permissions Policy Apply button handler and live updates
  const permissionsForm = document.getElementById('permissionsForm');
  const applyPermissionsBtn = document.getElementById('applyPermissionsBtn');
  
  function updatePermissionsPolicy() {
    const iframe = document.getElementById('untrustedIframe');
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
  }
  
  if (permissionsForm && applyPermissionsBtn) {
    applyPermissionsBtn.addEventListener('click', updatePermissionsPolicy);
    
    // Add live updates for permissions checkboxes
    const permissionsCheckboxes = [
      'allow_camera',
      'allow_microphone',
      'allow_geolocation',
      'allow_fullscreen',
      'allow_clipboard',
      'allow_payment'
    ];
    
    permissionsCheckboxes.forEach(checkboxName => {
      const checkbox = permissionsForm[checkboxName];
      if (checkbox) {
        checkbox.addEventListener('change', updatePermissionsPolicy);
      }
    });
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
});