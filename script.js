
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
$('#copyrightYear').textContent = new Date().getFullYear();
const picker = $('#dayPicker'), today = new Date(); const localDate = d => { const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return x.toISOString().slice(0, 10) };
picker.value = localDate(today);
function key() { return 'daily-routine-v1-' + picker.value }
function read() { try { return JSON.parse(localStorage.getItem(key())) || { checks: {}, prayers: [], custom: [], water: 0 } } catch { return { checks: {}, prayers: [], custom: [], water: 0 } } }
function save(data) { localStorage.setItem(key(), JSON.stringify(data)) }
function pretty() { const d = new Date(picker.value + 'T12:00:00'); $('#prettyDate').textContent = d.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) }
function render() {
    const data = read(); pretty();
    $('#waterGlasses').value = String(data.water || 0);
    $('#waterHabit').classList.toggle('done', Number(data.water || 0) >= 5);
    $$('.check').forEach(el => { el.checked = !!data.checks[el.id]; el.closest('.habit').classList.toggle('done', el.checked) });
    $$('.prayer-check').forEach(el => el.checked = data.prayers.includes(el.value));
    $('#prayerTag').textContent = data.prayers.length + '/5';
    const prayerDone = data.prayers.length === 5;
    const base = $$('.check').length, custom = data.custom.length;
    const total = base + custom + 2, done = $$('.check:checked').length + data.custom.filter(t => t.done).length + (prayerDone ? 1 : 0) + (Number(data.water || 0) >= 5 ? 1 : 0);
    const pct = Math.round(done / total * 100);
    $('#percent').textContent = pct; $('#bar').style.width = pct + '%'; $('#doneCount').textContent = done; $('#totalCount').textContent = total;
    $('#message').textContent = pct === 100 ? 'Amazing! 🎉' : pct >= 60 ? 'Great work! 💪' : pct >= 25 ? 'Keep going 🌱' : 'Start today ✨';
    const list = $('#customList'); list.innerHTML = '';
    if (!custom) list.innerHTML = '<div class="empty">No extra tasks yet. Add one below.</div>';
    data.custom.forEach((t, i) => {
        const div = document.createElement('div'); div.className = 'habit' + (t.done ? ' done' : ''); div.style.marginBottom = '9px';
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.className = 'check'; cb.checked = !!t.done; cb.setAttribute('aria-label', 'Complete ' + t.name);
        cb.addEventListener('change', () => { const d = read(); d.custom[i].done = cb.checked; save(d); render() });
        const label = document.createElement('label'); label.textContent = t.name; label.style.fontWeight = '650';
        const rm = document.createElement('button'); rm.className = 'remove'; rm.type = 'button'; rm.textContent = '×'; rm.setAttribute('aria-label', 'Remove ' + t.name); rm.onclick = () => { const d = read(); d.custom.splice(i, 1); save(d); render() };
        div.append(cb, label, rm); list.append(div)
    });
}
$$('.check').forEach(el => el.addEventListener('change', () => { const d = read(); d.checks[el.id] = el.checked; save(d); render() }));
$$('.prayer-check').forEach(el => el.addEventListener('change', () => { const d = read(); d.prayers = $$('.prayer-check:checked').map(x => x.value); save(d); render() }));
$('#waterGlasses').addEventListener('change', () => { const d = read(); d.water = Number($('#waterGlasses').value); save(d); render() });
picker.addEventListener('change', render);
$('#addForm').addEventListener('submit', e => { e.preventDefault(); const input = $('#newTask'), name = input.value.trim(); if (!name) return; const d = read(); d.custom.push({ name, done: false }); save(d); input.value = ''; render() });
$('#resetBtn').addEventListener('click', () => { if (confirm('Clear all progress and extra tasks for ' + picker.value + '?')) { localStorage.removeItem(key()); render() } });
$('#printBtn').addEventListener('click', () => window.print());

function dayStats(dateKey) {
    const raw = localStorage.getItem('daily-routine-v1-' + dateKey);
    if (!raw) return { done: 0, total: 0, pct: 0, logged: false };
    let d; try { d = JSON.parse(raw) } catch { return { done: 0, total: 0, pct: 0, logged: false } }
    const checks = d.checks || {}, custom = d.custom || [], prayers = d.prayers || [];
    const coreTotal = $$('.check').length;
    const total = coreTotal + custom.length + 2;
    const done = Object.values(checks).filter(Boolean).length + custom.filter(x => x.done).length + (prayers.length === 5 ? 1 : 0) + ((Number(d.water) || 0) >= 5 ? 1 : 0);
    const any = done > 0 || custom.length > 0 || prayers.length > 0 || Number(d.water) > 0;
    return { done, total, pct: total ? Math.round(done / total * 100) : 0, logged: any };
}
function renderMonth() {
    const val = $('#monthPicker').value; if (!val) return;
    const [yy, mm] = val.split('-').map(Number), first = new Date(yy, mm - 1, 1), days = new Date(yy, mm, 0).getDate();
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; const cal = $('#monthCalendar'); cal.innerHTML = '';
    names.forEach(n => { const el = document.createElement('div'); el.className = 'weekday'; el.textContent = n; cal.append(el) });
    for (let i = 0; i < first.getDay(); i++) { const el = document.createElement('div'); el.className = 'daycell emptyday'; cal.append(el) }
    let sum = 0, logged = 0, perfect = 0;
    for (let day = 1; day <= days; day++) {
        const dateKey = yy + '-' + String(mm).padStart(2, '0') + '-' + String(day).padStart(2, '0');
        const s = dayStats(dateKey); if (s.logged) { sum += s.pct; logged++ } if (s.logged && s.pct === 100) perfect++;
        const el = document.createElement('button'); el.type = 'button'; el.className = 'daycell' + (s.logged ? ' logged' : '') + (s.pct === 100 && s.logged ? ' full' : '') + (picker.value === dateKey ? ' selected' : '');
        el.innerHTML = '<span class="num">' + day + '</span><span class="pct">' + (s.logged ? s.pct + '%' : '—') + '</span>';
        el.title = dateKey + (s.logged ? ' · ' + s.pct + '% complete' : ' · No activity recorded');
        el.addEventListener('click', () => { picker.value = dateKey; render(); renderMonth() }); cal.append(el);
    }
    $('#monthAverage').textContent = (logged ? Math.round(sum / logged) : 0) + '%';
    $('#monthLogged').textContent = logged + '/' + days;
    $('#monthPerfect').textContent = perfect;
}
function renderYear() {
    const year = Number($('#yearPicker').value); $('#yearHeading').textContent = String(year);
    const chart = $('#yearChart'); chart.innerHTML = '';
    for (let m = 0; m < 12; m++) {
        const count = new Date(year, m + 1, 0).getDate(); let sum = 0, logged = 0;
        for (let d = 1; d <= count; d++) { const k = year + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); const s = dayStats(k); if (s.logged) { sum += s.pct; logged++ } }
        const avg = logged ? Math.round(sum / logged) : 0;
        const col = document.createElement('div'); col.className = 'year-col';
        const label = document.createElement('b'); label.textContent = logged ? avg + '%' : '';
        const track = document.createElement('div'); track.className = 'year-track'; track.title = new Date(year, m, 1).toLocaleString(undefined, { month: 'long' }) + ': ' + avg + '% average · ' + logged + ' active days';
        const fill = document.createElement('div'); fill.className = 'year-fill'; fill.style.height = avg + '%'; track.append(fill);
        const month = document.createElement('small'); month.textContent = new Date(year, m, 1).toLocaleString(undefined, { month: 'short' });
        col.append(label, track, month); chart.append(col);
    }
}
const monthNow = localDate(today).slice(0, 7); $('#monthPicker').value = monthNow;
const yearNow = today.getFullYear(); for (let y = yearNow - 2; y <= yearNow + 1; y++) { const o = document.createElement('option'); o.value = y; o.textContent = y; $('#yearPicker').append(o) } $('#yearPicker').value = yearNow;
$('#monthPicker').addEventListener('change', renderMonth);
$('#yearPicker').addEventListener('change', renderYear);
$('#exportMonth').addEventListener('click', () => {
    const val = $('#monthPicker').value; if (!val) return; const [yy, mm] = val.split('-').map(Number), days = new Date(yy, mm, 0).getDate();
    const rows = [['Date', 'Progress %', 'Completed items', 'Total items', 'Prayers completed', 'Water glasses', 'Custom tasks']];
    for (let day = 1; day <= days; day++) {
        const k = yy + '-' + String(mm).padStart(2, '0') + '-' + String(day).padStart(2, '0'); const raw = localStorage.getItem('daily-routine-v1-' + k); if (!raw) continue;
        let d; try { d = JSON.parse(raw) } catch { continue }
        const checks = d.checks || {}, custom = d.custom || [], prayers = d.prayers || [], s = dayStats(k);
        rows.push([k, s.pct, s.done, s.total, prayers.length, Number(d.water) || 0, custom.map(t => (t.done ? '[x] ' : '[ ] ') + t.name).join('; ')]);
    }
    const csv = rows.map(r => r.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'daily-routine-' + val + '.csv'; a.click(); URL.revokeObjectURL(url);
});
render(); renderMonth(); renderYear();
