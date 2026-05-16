const DAYS_NO = ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn'];
const MONTHS_NO = ['Jan','Feb','Mar','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Des'];

async function renderDailyStats() {
  try {
    const res = await apiFetch('/api/stats/daily');
    const data = await res.json();
    const pct = data.total > 0 ? Math.round(data.done / data.total * 100) : 0;

    document.getElementById('statsContent').innerHTML = `
      <div class="stats-summary">
        <div class="summary-card">
          <span class="summary-val">${data.done}</span>
          <span class="summary-lbl">Fullført</span>
        </div>
        <div class="summary-card">
          <span class="summary-val">${data.total - data.done}</span>
          <span class="summary-lbl">Gjenstår</span>
        </div>
        <div class="summary-card">
          <span class="summary-val">${pct}%</span>
          <span class="summary-lbl">Score</span>
        </div>
      </div>
    `;
  } catch {}
}

async function renderWeeklyStats() {
  try {
    const res = await apiFetch('/api/stats/weekly');
    const data = await res.json();
    const today = new Date().toISOString().split('T')[0];

    const totalDone = data.reduce((s, d) => s + d.done, 0);
    const totalPossible = data.reduce((s, d) => s + (d.total || 9), 0);
    const avgPct = totalPossible > 0 ? Math.round(totalDone / totalPossible * 100) : 0;
    const bestDay = data.reduce((best, d) => {
      const p = d.total > 0 ? d.done / d.total : 0;
      return p > (best.p || 0) ? { ...d, p } : best;
    }, {});

    const bars = data.map((d, i) => {
      const pct = d.total > 0 ? d.done / d.total : 0;
      const h = Math.round(pct * 100);
      const isToday = d.date === today;
      return `
        <div class="bar-col">
          <div class="bar-fill-wrap">
            <div class="bar-fill ${isToday ? 'today' : ''}" style="height:${h}%"></div>
          </div>
          <span class="bar-label">${DAYS_NO[i]}</span>
        </div>`;
    }).join('');

    document.getElementById('statsContent').innerHTML = `
      <div class="bar-chart">${bars}</div>
      <div class="stats-summary">
        <div class="summary-card">
          <span class="summary-val">${totalDone}</span>
          <span class="summary-lbl">Denne uken</span>
        </div>
        <div class="summary-card">
          <span class="summary-val">${avgPct}%</span>
          <span class="summary-lbl">Snitt</span>
        </div>
        <div class="summary-card">
          <span class="summary-val">${bestDay.done ?? 0}</span>
          <span class="summary-lbl">Beste dag</span>
        </div>
      </div>
    `;
  } catch {}
}

async function renderMonthlyStats() {
  try {
    const res = await apiFetch('/api/stats/monthly');
    const data = await res.json();
    const today = new Date().toISOString().split('T')[0];

    const totalDone = data.reduce((s, d) => s + d.done, 0);
    const activeDays = data.filter(d => d.done > 0).length;
    const perfectDays = data.filter(d => d.total > 0 && d.done === d.total).length;

    const firstDate = data.length > 0 ? new Date(data[0].date) : new Date();
    const startDow = (firstDate.getDay() + 6) % 7;

    let cells = '';
    for (let i = 0; i < startDow; i++) {
      cells += `<div class="month-cell" style="background:transparent"></div>`;
    }

    data.forEach(d => {
      const pct = d.total > 0 ? d.done / d.total : 0;
      let level = '0';
      if (pct > 0 && pct < 0.4)        level = 'low';
      else if (pct >= 0.4 && pct < 0.7) level = 'mid';
      else if (pct >= 0.7 && pct < 1)   level = 'high';
      else if (pct === 1 && d.total > 0) level = 'full';
      const dayNum = new Date(d.date).getDate();
      const isToday = d.date === today;
      cells += `<div class="month-cell${isToday ? ' today-cell' : ''}" data-pct="${level}" title="${dayNum}. — ${d.done}/${d.total || '?'} mål"></div>`;
    });

    const month = MONTHS_NO[new Date().getMonth()];

    document.getElementById('statsContent').innerHTML = `
      <p style="font-family:var(--font-mono);font-size:0.72rem;color:var(--muted);margin-bottom:1rem;text-transform:uppercase;letter-spacing:0.1em">${month} ${new Date().getFullYear()}</p>
      <div class="month-grid">${cells}</div>
      <div class="month-legend">
        <span>Mindre</span>
        <div class="legend-dots">
          <div class="legend-dot" style="background:var(--bg3)"></div>
          <div class="legend-dot" style="background:rgba(200,240,96,0.15)"></div>
          <div class="legend-dot" style="background:rgba(200,240,96,0.35)"></div>
          <div class="legend-dot" style="background:rgba(200,240,96,0.65)"></div>
          <div class="legend-dot" style="background:var(--accent)"></div>
        </div>
        <span>Mer</span>
      </div>
      <div class="stats-summary" style="margin-top:1.5rem">
        <div class="summary-card">
          <span class="summary-val">${totalDone}</span>
          <span class="summary-lbl">Fullført</span>
        </div>
        <div class="summary-card">
          <span class="summary-val">${activeDays}</span>
          <span class="summary-lbl">Aktive dager</span>
        </div>
        <div class="summary-card">
          <span class="summary-val">${perfectDays}</span>
          <span class="summary-lbl">Perfekte dager</span>
        </div>
      </div>
    `;
  } catch {}
}

function initStatsTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      if (tab === 'daily')   renderDailyStats();
      if (tab === 'weekly')  renderWeeklyStats();
      if (tab === 'monthly') renderMonthlyStats();
    });
  });
}
