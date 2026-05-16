const CORE_GOALS = [
  { key: 'steps',             icon: '👟', name: '10 000 skritt',      desc: 'Gå minst 10 000 skritt i dag' },
  { key: 'workout',           icon: '🏋️', name: 'Tren',               desc: 'Styrke, kardio eller sport – beveg kroppen' },
  { key: 'learn_random',      icon: '🎲', name: 'Lær noe tilfeldig',  desc: 'Noe utenfor din comfort zone – nysgjerrighet!' },
  { key: 'learn_professional',icon: '📚', name: 'Lær noe faglig',     desc: 'Relatert til din fagkompetanse eller karriere' },
  { key: 'clean',             icon: '🧹', name: 'Rydd',               desc: 'Rydd ett rom, en skuff eller et område' }
];

const OPTIONAL_GOALS = [
  { key: 'anki',   icon: '🃏', name: 'Anki',            desc: 'Fullfør dagens Anki-økt med repetisjon' },
  { key: 'sleep',  icon: '😴', name: 'Sov 8 timer',     desc: 'Prioriter søvn – fundamentet for alt annet' },
  { key: 'water',  icon: '💧', name: 'Drikk 3 liter',   desc: 'Hold deg godt hydrert gjennom dagen' },
  { key: 'screen', icon: '📵', name: 'Max 30 min scrolling', desc: 'Begrens passiv bruk av sosiale medier' }
];

function createGoalCard(goal, isOptional = false) {
  const card = document.createElement('div');
  card.className = 'goal-card' + (isOptional ? ' optional-card' : '');
  card.dataset.key = goal.key;
  card.innerHTML = `
    <span class="goal-icon">${goal.icon}</span>
    <div class="goal-info">
      <div class="goal-name">${goal.name}</div>
      <div class="goal-desc">${goal.desc}</div>
    </div>
    <div class="goal-check">✓</div>
  `;
  card.addEventListener('click', () => toggleGoal(card, goal.key));
  return card;
}

function renderGoals() {
  const coreEl = document.getElementById('coreGoals');
  const optEl = document.getElementById('optionalGoals');
  coreEl.innerHTML = '';
  optEl.innerHTML = '';
  CORE_GOALS.forEach(g => coreEl.appendChild(createGoalCard(g, false)));
  OPTIONAL_GOALS.forEach(g => optEl.appendChild(createGoalCard(g, true)));
}

async function toggleGoal(card, key) {
  const isDone = card.classList.contains('done');
  const newState = !isDone;

  if (newState) {
    card.classList.add('done');
    card.querySelector('.goal-icon').style.transform = 'scale(1.15) rotate(-5deg)';
    setTimeout(() => card.querySelector('.goal-icon').style.transform = '', 300);
  } else {
    card.classList.remove('done');
  }

  updateRing();

  try {
    await apiFetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal_key: key, completed: newState })
    });
  } catch {}
}

async function loadTodayGoals() {
  try {
    const res = await apiFetch('/api/goals');
    const data = await res.json();
    const completed = data.completed;

    document.querySelectorAll('.goal-card').forEach(card => {
      if (completed[card.dataset.key]) card.classList.add('done');
    });

    updateRing();
  } catch {}
}

function updateRing() {
  const all = document.querySelectorAll('.goal-card');
  const done = document.querySelectorAll('.goal-card.done');
  const total = all.length;
  const count = done.length;
  const pct = total > 0 ? count / total : 0;

  const circumference = 534;
  document.getElementById('ringFill').style.strokeDashoffset = circumference - pct * circumference;
  document.getElementById('ringCount').textContent = `${count}/${total}`;
  document.getElementById('statPercent').querySelector('.stat-val').textContent =
    Math.round(pct * 100) + '%';
}
