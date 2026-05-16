let currentTab = 'login';

function switchTab(tab) {
  currentTab = tab;
  document.getElementById('tabLogin').classList.toggle('active', tab === 'login');
  document.getElementById('tabRegister').classList.toggle('active', tab === 'register');
  document.getElementById('authSubmit').textContent = tab === 'login' ? 'Logg inn' : 'Registrer';
  document.getElementById('authPassword').autocomplete = tab === 'login' ? 'current-password' : 'new-password';
  document.getElementById('authError').classList.remove('visible');
}

async function handleAuth(event) {
  event.preventDefault();
  const username = document.getElementById('authUsername').value.trim();
  const password = document.getElementById('authPassword').value;
  const errorEl = document.getElementById('authError');
  const submitBtn = document.getElementById('authSubmit');

  errorEl.classList.remove('visible');
  submitBtn.disabled = true;

  const endpoint = currentTab === 'login' ? '/api/login' : '/api/register';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (!res.ok) {
      errorEl.textContent = data.error || 'Noe gikk galt';
      errorEl.classList.add('visible');
    } else {
      document.getElementById('authOverlay').style.display = 'none';
      document.getElementById('appHeader').style.display = '';
      document.getElementById('appMain').style.display = '';
      document.getElementById('usernameDisplay').textContent = data.username;
      initApp();
    }
  } catch {
    errorEl.textContent = 'Tilkoblingsfeil. Prøv igjen.';
    errorEl.classList.add('visible');
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleLogout() {
  await fetch('/api/logout', { method: 'POST' });
  window.location.reload();
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, options);
  if (res.status === 401) {
    document.getElementById('authOverlay').style.display = 'flex';
    document.getElementById('appHeader').style.display = 'none';
    document.getElementById('appMain').style.display = 'none';
    throw new Error('Session expired');
  }
  return res;
}
