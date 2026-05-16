document.addEventListener('DOMContentLoaded', () => {
  if (!IS_AUTHENTICATED) return;
  initApp();
});

async function initApp() {
  const now = new Date();
  const options = { weekday: 'long', day: 'numeric', month: 'long' };
  document.getElementById('todayLabel').textContent =
    now.toLocaleDateString('no-NO', options);

  renderGoals();
  await loadTodayGoals();

  try {
    const sRes = await apiFetch('/api/stats/streaks');
    const sData = await sRes.json();
    document.getElementById('streakCount').textContent = sData.current_streak;
  } catch {}

  initStatsTabs();
  renderDailyStats();
}
