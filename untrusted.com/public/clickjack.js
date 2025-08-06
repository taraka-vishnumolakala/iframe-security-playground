window.addEventListener('DOMContentLoaded', () => {
  const overlay = document.createElement('div');
  overlay.style.position = 'fixed';
  overlay.style.top = 0;
  overlay.style.left = 0;
  overlay.style.width = '100vw';
  overlay.style.height = '100vh';
  overlay.style.background = 'rgba(255,255,255,0.01)';
  overlay.style.zIndex = 9999;
  overlay.style.cursor = 'pointer';
  overlay.title = 'Clickjacking Overlay';
  overlay.onclick = (e) => {
    e.preventDefault();
    const logPane = document.getElementById('log');
    if (logPane) logPane.textContent += '[Clickjacking] Overlay clicked!\n';
  };
  document.body.appendChild(overlay);
});