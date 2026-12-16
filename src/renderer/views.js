// Wedstra pages
/* global S, save, esc, ic, num, money, fmtDate, fmtTime, daysUntil, todayISO, uid, openModal, closeModal, confirmBox, readForm, opt, personName, personOptions, toast, $, $$, sum, pct, coupleNames, logoHtml, copyText, openExternal, render, go, TASK_STATUSES, TASK_CATEGORIES, RSVP, SIDES, GUEST_CATEGORIES, SUPPLIER_TYPES, SUPPLIER_STATUS, MOP, TIMELINE_LANES, ENTOURAGE_GROUPS, CALM_TIPS, CHECKLIST_TEMPLATES, ACTIONS, CHANGES, initials, pickFile, VOW_CONFIG, LICENSE, addDays */

const help = (text) => `<button class="help-dot" title="${esc(text)}" data-act="help" data-text="${esc(text)}">?</button>`;
const fval = (key, def = '') => (S.ui.filters[key] ?? def);
function setFilter(key, val) { S.ui.filters[key] = val; save(); render(); }

// ======================= calculations =======================
function supplierPaid(s) { return sum((s.payments || []).filter(p => p.paid), p => p.amount); }
function itemFigures(it) {
  const sup = it.supplierId ? S.suppliers.find(s => s.id === it.supplierId) : null;
  if (sup) {
    const actual = num(sup.price);
    return { estimate: num(it.estimate) || actual, actual, paid: supplierPaid(sup), linked: sup };
  }
  const actual = num(it.actual);
  const committed = actual || 0;
  const paid = it.fullyPaid ? committed : (it.depositPaid ? num(it.deposit) : 0);
  return { estimate: num(it.estimate), actual, paid, linked: null };
}
function budgetCalc() {
  const cats = S.budget.categories.map(c => {
    const items = S.budget.items.filter(i => i.catId === c.id);
    let estimate = 0, actual = 0, paid = 0, committed = 0;
    items.forEach(i => { const f = itemFigures(i); estimate += f.estimate; actual += f.actual; paid += f.paid; committed += f.actual || f.estimate; });
    return { ...c, items, estimate, actual, paid, committed, over: num(c.expected) > 0 && committed > num(c.expected) };
  });
  const total = num(S.setup.budget);
  const allocated = sum(cats, c => c.expected);
  const committed = sum(cats, c => c.committed);
  const actual = sum(cats, c => c.actual);
  const paid = sum(cats, c => c.paid);
  const saved = sum(S.budget.savings, s => s.amount);
  return { cats, total, allocated, committed, actual, paid, balance: committed - paid, remaining: total - committed, saved };
}
function paymentsDue() {
  const out = [];
  S.suppliers.filter(s => s.status !== 'Cancelled').forEach(s => (s.payments || []).forEach((p, idx) => {
    if (!p.paid && num(p.amount) > 0) out.push({ kind: 'sup', supId: s.id, idx, name: s.name || s.type, label: p.label, due: p.due, amount: num(p.amount), mop: s.mop });
  }));
  S.budget.items.filter(i => !i.supplierId && !i.fullyPaid && i.dueDate).forEach(i => {
    const f = itemFigures(i); const amt = (f.actual || f.estimate) - f.paid;
    if (amt > 0) out.push({ kind: 'item', itemId: i.id, name: i.name, label: 'Balance', due: i.dueDate, amount: amt });
  });
  return out.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
}
const openTasks = () => S.tasks.filter(t => t.status !== 'Done' && t.status !== 'Cancelled');
const overdueTasks = () => openTasks().filter(t => t.due && daysUntil(t.due) < 0);
function dueBadge(iso, done) {
  if (!iso) return '<span class="muted small">No date</span>';
  const d = daysUntil(iso);
  const txt = fmtDate(iso, { month: 'short', day: 'numeric' });
  if (done) return `<span class="small muted">${txt}</span>`;
  if (d < 0) return `<span class="pill bad">${txt} · ${-d}d late</span>`;
  if (d === 0) return `<span class="pill warn">Today</span>`;
  if (d <= 7) return `<span class="pill warn">${txt} · ${d}d</span>`;
  return `<span class="small">${txt}</span>`;
}
function statusPill(s) {
  const cls = { 'Done': 'good', 'Ongoing': 'accent', 'Waiting on Someone': 'warn', 'Cancelled': '', 'Not Started': '' }[s] || '';
  return `<span class="pill ${cls}">${esc(s)}</span>`;
}

// ======================= DASHBOARD =======================
function buildGantt() {
  const wed = S.setup.weddingDate;
  const tasks = S.tasks.filter(t => t.due && t.status !== 'Cancelled');
  if (!tasks.length) return `<div class="card" style="margin-bottom:18px"><div class="card-head"><h3>Your planning timeline</h3><button class="btn sm" data-act="go" data-page="tasks">Add to-dos →</button></div><div class="small muted">Load the expert checklist or add to-dos with due dates and they will lay out here as a timeline.</div></div>`;
  const today = todayISO();
  const dues = tasks.map(t => t.due);
  let start = dues.reduce((a, b) => a < b ? a : b); if (today < start) start = today;
  let end = wed || dues.reduce((a, b) => a > b ? a : b);
  const maxDue = dues.reduce((a, b) => a > b ? a : b); if (maxDue > end) end = maxDue;
  if (end <= start) end = addDays(start, 30);
  const span = (new Date(end) - new Date(start)) || 1;
  const pos = (iso) => Math.max(0, Math.min(100, (new Date(iso) - new Date(start)) / span * 100));
  const cats = TASK_CATEGORIES.filter(c => tasks.some(t => (t.category || '') === c));
  const other = tasks.filter(t => !TASK_CATEGORIES.includes(t.category || ''));
  const groups = cats.map(c => ({ c, ts: tasks.filter(t => (t.category || '') === c) }));
  if (other.length) groups.push({ c: 'Other', ts: other });
  // month gridlines
  const months = []; const endD = new Date(end); let m = new Date(start.slice(0, 7) + '-01');
  while (m <= endD) { const iso = m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0') + '-01'; const left = pos(iso < start ? start : iso); months.push({ label: m.toLocaleDateString(undefined, { month: 'short' }), year: m.getMonth() === 0 || months.length === 0, left }); m.setMonth(m.getMonth() + 1); }
  const grid = months.map(x => `<div class="gx" style="left:${x.left}%"></div>`).join('');
  const labels = months.map(x => x.left < 97 ? `<span class="gm" style="left:${x.left}%">${x.label}</span>` : '').join('');
  const todayL = pos(today), wedL = wed ? pos(wed) : null;
  const rows = groups.map(g => {
    const s = g.ts.map(t => t.due).reduce((a, b) => a < b ? a : b);
    const e = g.ts.map(t => t.due).reduce((a, b) => a > b ? a : b);
    const left = pos(s); const width = Math.max(2.5, pos(e) - left);
    const doneN = g.ts.filter(t => t.status === 'Done').length;
    const fill = g.ts.length ? Math.round(doneN / g.ts.length * 100) : 0;
    const overdue = g.ts.some(t => t.status !== 'Done' && daysUntil(t.due) < 0);
    return `<div class="grow-row"><button class="gl" data-act="go" data-page="tasks" title="${esc(g.c)}">${esc(g.c)}</button>
      <div class="gt">${grid}
        <div class="gbar ${overdue ? 'od' : ''}" style="left:${left}%;width:${width}%" title="${esc(g.c)}: ${doneN}/${g.ts.length} done">
          <div class="gfill" style="width:${fill}%"></div><span class="gcount">${doneN}/${g.ts.length}</span>
        </div>
      </div></div>`;
  }).join('');
  return `<div class="card gantt" style="margin-bottom:18px">
    <div class="card-head"><h3>Your planning timeline</h3><span class="muted small" style="flex:1">${esc(fmtDate(start, { month: 'short', year: 'numeric' }))} to ${esc(fmtDate(end, { month: 'short', year: 'numeric' }))}</span><button class="btn sm ghost" data-act="go" data-page="tasks">All to-dos →</button></div>
    <div class="gwrap">
      <div class="ghead"><div class="gl"></div><div class="gt" style="position:relative;height:18px">${labels}${wedL !== null ? `<span class="gm wed" style="left:${Math.min(wedL, 96)}%">💍 Wedding</span>` : ''}</div></div>
      ${rows}
      <div class="gtoday" style="left:calc(var(--gl-w) + (100% - var(--gl-w)) * ${todayL} / 100)"><span>Today</span></div>
      ${wedL !== null ? `<div class="gwed" style="left:calc(var(--gl-w) + (100% - var(--gl-w)) * ${wedL} / 100)"></div>` : ''}
    </div>
  </div>`;
}
function viewDashboard() {
  const st = S.setup;
  const d = daysUntil(st.weddingDate);
  const b = budgetCalc();
  const total = S.tasks.filter(t => t.status !== 'Cancelled').length;
  const done = S.tasks.filter(t => t.status === 'Done').length;
  const p = pct(done, total);
  const over = overdueTasks();
  const soon = openTasks().filter(t => t.due && daysUntil(t.due) >= 0 && daysUntil(t.due) <= 21).sort((a, c) => a.due.localeCompare(c.due)).slice(0, 6);
  const pays = paymentsDue().slice(0, 5);
  const attending = S.guests.filter(g => g.rsvp === 'Attending').length;
  const invited = S.guests.filter(g => g.rsvp !== 'Not Yet Invited').length;
  const seated = new Set(S.seating.tables.flatMap(t => t.seats || []).filter(Boolean)).size;
  const booked = S.suppliers.filter(s => s.status === 'Booked').length;
  const tip = 'Take a planning-free day every week';
  const budgetPct = pct(b.committed, b.total);
  const R = 40, C = 2 * Math.PI * R;
  const next = nextBestStep(b, over);

  return `
  <div class="hero" data-tour="hero">
    <div class="logo">${logoHtml()}</div>
    <div>
      <div class="muted small" style="text-transform:uppercase;letter-spacing:1px;font-weight:600">Welcome back</div>
      <h1>${esc(coupleNames())}</h1>
      <div class="muted">${st.weddingDate ? fmtDate(st.weddingDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : 'Set your wedding date in Settings'}${st.venue ? ' · ' + esc(st.venue) : ''}</div>
      <div class="calm">“${esc(tip)}”</div>
    </div>
    ${d !== null ? `<div class="countdown"><div class="n">${d >= 0 ? d : '🎉'}</div><div class="small muted">${d > 0 ? 'days to go' : d === 0 ? 'It\'s today!' : 'Married!'}</div></div>` : ''}
  </div>

  ${buildGantt()}
  ${S.ui.catchUp ? `<div class="notice info" style="margin-bottom:14px">${ic('info')}<div style="flex:1"><b>We added ${S.ui.catchUp} early-planning to-dos without a due date</b> because their usual time has already passed. You've probably done many of them - tick those off, and give the rest a date.</div><button class="btn sm" data-act="catchUpGo">Review them</button><button class="icon-btn" data-act="catchUpHide" title="Dismiss">${ic('x')}</button></div>` : ''}
  ${next ? `<div class="next-step card" style="margin-bottom:18px;border:0"><div style="font-size:26px">✨</div><div style="flex:1"><div class="small muted" style="font-weight:700;text-transform:uppercase;letter-spacing:.6px">Your next calm step</div><div style="font-size:15px;font-weight:600;margin-top:3px">${esc(next.text)}</div></div><button class="btn primary" data-act="go" data-page="${next.page}">${esc(next.cta)}</button></div>` : ''}

  <div class="grid g4" style="margin-bottom:18px">
    <div class="card" style="display:flex;gap:16px;align-items:center">
      <svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="${R}" fill="none" stroke="var(--surface-2)" stroke-width="10"/><circle cx="50" cy="50" r="${R}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C - (C * p) / 100}" transform="rotate(-90 50 50)"/><text x="50" y="56" text-anchor="middle" font-size="20" font-weight="700" fill="var(--ink)">${p}%</text></svg>
      <div class="stat"><span class="k">To-dos</span><span class="v">${done}/${total}</span><span class="s">${over.length ? `<span style="color:var(--bad);font-weight:600">${over.length} overdue</span>` : 'Nothing overdue 🌿'}</span></div>
    </div>
    <div class="card stat clickable" data-act="go" data-page="budget" style="cursor:pointer">
      <span class="k">Budget used</span><span class="v">${b.total ? budgetPct + '%' : money(b.committed)}</span>
      <div class="bar ${budgetPct > 100 ? 'over' : budgetPct > 90 ? 'near' : ''}"><div style="width:${Math.min(100, budgetPct)}%"></div></div>
      <span class="s">${b.total ? (b.remaining >= 0 ? money(b.remaining) + ' left of ' + money(b.total) : `<b style="color:var(--bad)">${money(-b.remaining)} over budget</b>`) : 'Set a total budget'}</span>
    </div>
    <div class="card stat" data-act="go" data-page="guests" style="cursor:pointer"><span class="k">Guests attending</span><span class="v">${attending}${st.guestTarget ? `<span class="muted" style="font-size:16px"> / ${st.guestTarget}</span>` : ''}</span><span class="s">${invited} invited · ${seated} seated</span></div>
    <div class="card stat" data-act="go" data-page="booked" style="cursor:pointer"><span class="k">Suppliers booked</span><span class="v">${booked}</span><span class="s">${money(b.balance)} balance still to pay</span></div>
  </div>

  <div class="grid g2">
    <div class="card">
      <div class="card-head"><h3>Coming up next</h3><button class="btn sm ghost" data-act="go" data-page="tasks">All to-dos →</button></div>
      ${over.length ? `<div class="notice bad" style="margin-bottom:10px">${ic('alert')}<div><b>${over.length} to-do${over.length > 1 ? 's are' : ' is'} overdue.</b> No stress - pick one, or move the date if it can wait.</div></div>` : ''}
      ${[...over.slice(0, 3), ...soon].slice(0, 7).map(t => `<div class="list-item"><input type="checkbox" class="check" data-chg="taskDone" data-id="${t.id}" style="width:18px;height:18px;accent-color:var(--accent)"><div class="grow"><div class="t">${esc(t.title)}</div><div class="tiny muted">${esc(personName(t.assignee) || 'Unassigned')} · ${esc(t.category || '')}</div></div>${dueBadge(t.due)}</div>`).join('') || '<div class="empty" style="padding:24px"><div class="big">All clear for the next 3 weeks</div><p>Enjoy the breathing room.</p></div>'}
    </div>
    <div class="card">
      <div class="card-head"><h3>Payments coming up</h3><button class="btn sm ghost" data-act="go" data-page="booked">Suppliers →</button></div>
      ${pays.map(x => `<div class="list-item"><div class="grow"><div class="t">${esc(x.name)}</div><div class="tiny muted">${esc(x.label || '')}${x.mop ? ' · ' + esc(x.mop) : ''}</div></div><b style="font-variant-numeric:tabular-nums">${money(x.amount)}</b>${dueBadge(x.due)}</div>`).join('') || '<div class="empty" style="padding:24px"><div class="big">No unpaid payments scheduled</div><p>Add payment schedules to your suppliers to see them here.</p></div>'}
    </div>
  </div>`;
}
function nextBestStep(b, over) {
  const st = S.setup;
  if (!st.weddingDate) return { text: 'Set your wedding date so we can plan your timeline.', page: 'settings', cta: 'Open settings' };
  if (!num(st.budget)) return { text: 'Set your total budget so we can warn you before you overspend.', page: 'settings', cta: 'Set budget' };
  if (over.length) return { text: `Finish or reschedule “${over[0].title}”.`, page: 'tasks', cta: 'Go to to-dos' };
  if (typeof unreadCount === 'function' && unreadCount()) return { text: `You have ${unreadCount()} new email repl${unreadCount() > 1 ? 'ies' : 'y'} from suppliers.`, page: 'outreach', cta: 'Read replies' };
  if (typeof followUpsDue === 'function' && followUpsDue().length) return { text: `Time to follow up with ${followUpsDue()[0].name || followUpsDue()[0].email}.`, page: 'outreach', cta: 'Open Outreach' };
  if (b.total && b.remaining < 0) return { text: `You're ${money(-b.remaining)} over budget. Review your biggest categories.`, page: 'budget', cta: 'Review budget' };
  if (!S.suppliers.length) return { text: 'Add your first supplier (venue, caterer or coordinator).', page: 'suppliers', cta: 'Add supplier' };
  if (!S.guests.length) return { text: 'Start your guest list - even rough names help.', page: 'guests', cta: 'Add guests' };
  const unseated = S.guests.filter(g => g.rsvp === 'Attending').length - new Set(S.seating.tables.flatMap(t => t.seats || []).filter(Boolean)).size;
  if (daysUntil(st.weddingDate) <= 30 && unseated > 0) return { text: `${unseated} attending guests still need a seat.`, page: 'seating', cta: 'Open seat planner' };
  if (daysUntil(st.weddingDate) <= 7) return { text: 'Print your day-of checklists and hand them to your coordinator.', page: 'print', cta: 'Print checklists' };
  return null;
}

// ======================= TASKS =======================
function viewTasks() {
  const q = fval('t_q').toLowerCase(), who = fval('t_who'), cat = fval('t_cat'), status = fval('t_status', 'open'), when = fval('t_when'), sort = fval('t_sort', 'due');
  let list = S.tasks.slice();
  const statusCount = (s) => s === 'open' ? openTasks().length : s === 'all' ? S.tasks.length : s === 'overdue' ? overdueTasks().length : S.tasks.filter(t => t.status === s).length;
  if (status === 'open') list = list.filter(t => t.status !== 'Done' && t.status !== 'Cancelled');
  else if (status === 'overdue') list = overdueTasks();
  else if (status !== 'all') list = list.filter(t => t.status === status);
  if (who === '__none') list = list.filter(t => !t.assignee); else if (who) list = list.filter(t => t.assignee === who);
  if (cat) list = list.filter(t => t.category === cat);
  if (when) list = list.filter(t => {
    const d = daysUntil(t.due);
    if (when === 'nodate') return !t.due;
    if (d === null) return false;
    return when === 'week' ? d >= 0 && d <= 7 : when === 'month' ? d >= 0 && d <= 31 : when === 'quarter' ? d >= 0 && d <= 92 : true;
  });
  if (q) list = list.filter(t => (t.title + ' ' + (t.notes || '') + ' ' + personName(t.assignee)).toLowerCase().includes(q));
  const pr = { High: 0, Normal: 1, Low: 2 };
  list.sort((a, b) => sort === 'due' ? (a.due || '9999').localeCompare(b.due || '9999') : sort === 'person' ? personName(a.assignee).localeCompare(personName(b.assignee)) : sort === 'priority' ? (pr[a.priority] ?? 1) - (pr[b.priority] ?? 1) : a.title.localeCompare(b.title));
  const chip = (val, label) => `<button class="chip ${status === val ? 'on' : ''}" data-act="filter" data-key="t_status" data-val="${val}">${label}<span class="n">${statusCount(val)}</span></button>`;
  const whoChips = S.people.map(p => { const n = openTasks().filter(t => t.assignee === p.id).length; return `<button class="chip ${who === p.id ? 'on' : ''}" data-act="filter" data-key="t_who" data-val="${who === p.id ? '' : p.id}">${esc(p.name)}<span class="n">${n}</span></button>`; }).join('');
  const any = q || who || cat || when || status !== 'open';

  return `
  <div class="page-head"><div class="grow"><h1>To-do list ${help('Every task has an owner and a due date. Use the filters to see only one person\'s tasks, only overdue ones, or what\'s due this week.')}</h1>
    <p>Assign every to-do to someone so nothing falls through the cracks. Click a name below to see just their list.</p></div>
    <button class="btn" data-act="managePeople">${ic('users')} Team & helpers</button>
    <button class="btn primary" data-act="addTask" data-tour="add-task">${ic('plus')} Add to-do</button>
  </div>
  <div class="chips" style="margin-bottom:10px">${chip('open', 'Open')}${chip('overdue', 'Overdue')}${chip('Ongoing', 'Ongoing')}${chip('Waiting on Someone', 'Waiting')}${chip('Done', 'Done')}${chip('all', 'All')}</div>
  <div class="row" style="margin-bottom:10px"><span class="small muted" style="font-weight:600">Assigned to:</span><div class="chips">${whoChips}<button class="chip ${who === '__none' ? 'on' : ''}" data-act="filter" data-key="t_who" data-val="${who === '__none' ? '' : '__none'}">Unassigned<span class="n">${openTasks().filter(t => !t.assignee).length}</span></button></div></div>
  <div class="filters">
    <input type="search" placeholder="Search to-dos…" value="${esc(fval('t_q'))}" data-chg="filterText" data-key="t_q">
    <select data-chg="filterSel" data-key="t_cat"><option value="">All categories</option>${opt(TASK_CATEGORIES, cat)}</select>
    <select data-chg="filterSel" data-key="t_when">${opt([['', 'Any due date'], ['week', 'Due this week'], ['month', 'Due in 31 days'], ['quarter', 'Due in 3 months'], ['nodate', 'No due date']], when)}</select>
    <select data-chg="filterSel" data-key="t_sort">${opt([['due', 'Sort: due date'], ['person', 'Sort: person'], ['priority', 'Sort: priority'], ['title', 'Sort: A - Z']], sort)}</select>
    ${any ? '<button class="btn sm ghost" data-act="clearTaskFilters">Clear filters</button>' : ''}
    <span class="muted small" style="margin-left:auto">${list.length} shown</span>
  </div>
  ${list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:34px"></th><th>To-do</th><th>Category</th><th>Due</th><th>Assigned to</th><th>Status</th><th></th></tr></thead><tbody>
  ${list.map(t => `<tr class="${t.status === 'Done' ? 'done' : ''}">
    <td><input type="checkbox" ${t.status === 'Done' ? 'checked' : ''} data-chg="taskDone" data-id="${t.id}" style="width:18px;height:18px;accent-color:var(--accent)" title="Mark done"></td>
    <td class="t-title clickable" data-act="editTask" data-id="${t.id}"><div style="font-weight:500">${t.priority === 'High' ? '<span class="pill bad" style="margin-right:6px">High</span>' : ''}${esc(t.title)}</div>${t.notes ? `<div class="tiny muted" style="margin-top:3px;max-width:420px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.notes)}</div>` : ''}</td>
    <td class="small muted">${esc(t.category || '')}</td>
    <td>${dueBadge(t.due, t.status === 'Done' || t.status === 'Cancelled')}</td>
    <td><select class="inline" data-chg="taskField" data-field="assignee" data-id="${t.id}">${personOptions(t.assignee)}</select></td>
    <td><select class="inline" data-chg="taskField" data-field="status" data-id="${t.id}">${opt(TASK_STATUSES, t.status)}</select></td>
    <td class="actions"><button class="icon-btn" data-act="editTask" data-id="${t.id}" title="Edit">${ic('edit')}</button><button class="icon-btn del" data-act="delTask" data-id="${t.id}" title="Delete">${ic('trash')}</button></td>
  </tr>`).join('')}</tbody></table></div>`
    : `<div class="card empty"><div class="big">${S.tasks.length ? 'Nothing matches these filters' : 'No to-dos yet'}</div><p>${S.tasks.length ? 'Try clearing the filters.' : 'Load our expert wedding checklist (timed to your date) or add your own.'}</p>${S.tasks.length ? '<button class="btn" data-act="clearTaskFilters">Clear filters</button>' : '<button class="btn primary" data-act="loadMasterTasks">Load expert checklist</button>'}</div>`}`;
}
function taskForm(t = {}) {
  return `<div class="modal-head"><h2>${t.id ? 'Edit to-do' : 'New to-do'}</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
  <div class="modal-body grid g2">
    <label class="field spanall">What needs to be done?<input type="text" name="title" value="${esc(t.title)}" placeholder="e.g., Book the photographer"></label>
    <label class="field">Who will do it?<select name="assignee">${personOptions(t.assignee)}</select><span class="hint"><a href="#" data-act="managePeople">+ Add a person</a></span></label>
    <label class="field">Due date<input type="date" name="due" value="${esc(t.due)}"></label>
    <label class="field">Category<select name="category">${opt(TASK_CATEGORIES, t.category || 'Planning')}</select></label>
    <label class="field">Status<select name="status">${opt(TASK_STATUSES, t.status || 'Not Started')}</select></label>
    <label class="field">Priority<select name="priority">${opt(['High', 'Normal', 'Low'], t.priority || 'Normal')}</select></label>
    <label class="field spanall">Notes / links<textarea name="notes" placeholder="Anything useful: links, contact person, reminders">${esc(t.notes)}</textarea></label>
  </div>
  <div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveTask" data-id="${t.id || ''}">Save to-do</button></div>`;
}
function peopleModal() {
  openModal(`<div class="modal-head"><div style="flex:1"><h2>Team & helpers</h2><p class="muted small" style="margin:6px 0 0">These are the people you can assign to-dos, checklist items and timeline tasks to.</p></div><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
  <div class="modal-body"><div id="peopleList">${S.people.map(p => `<div class="row" style="margin-bottom:8px"><input type="text" value="${esc(p.name)}" data-chg="personField" data-field="name" data-id="${p.id}" style="flex:2"><input type="text" value="${esc(p.role || '')}" placeholder="Role (e.g., MOH)" data-chg="personField" data-field="role" data-id="${p.id}" style="flex:1"><input type="text" value="${esc(p.contact || '')}" placeholder="Phone / email" data-chg="personField" data-field="contact" data-id="${p.id}" style="flex:1.4"><button class="icon-btn del" data-act="delPerson" data-id="${p.id}">${ic('trash')}</button></div>`).join('')}</div>
  <div class="row" style="margin-top:12px"><input type="text" id="newPerson" placeholder="Name of person to add"><button class="btn primary" data-act="addPerson">${ic('plus')} Add</button></div></div>
  <div class="modal-foot"><button class="btn primary" data-act="closeModalRender">Done</button></div>`);
}

// ======================= BUDGET =======================
const BUDGET_COLORS = ['#135f6e', '#e07a52', '#caa43f', '#7a9e7e', '#9a6a8e', '#5b8ca8', '#d58aa0', '#b5744f', '#6b7bb0', '#4f9d8c', '#c77d5a', '#8a8f98'];
function budgetDonut(cats) {
  const data = cats.filter(c => c.committed > 0).map(c => ({ name: c.name, v: c.committed, over: c.over }));
  const total = data.reduce((s, d) => s + d.v, 0);
  if (!total) return '';
  const R = 80, r = 50, cx = 94, cy = 94;
  let segs;
  if (data.length === 1) {
    segs = `<circle cx="${cx}" cy="${cy}" r="${(R + r) / 2}" fill="none" stroke="${BUDGET_COLORS[0]}" stroke-width="${R - r}"><title>${esc(data[0].name)}: ${money(data[0].v)}</title></circle>`;
  } else {
    let a = -Math.PI / 2; const parts = [];
    data.forEach((d, i) => {
      const frac = d.v / total, a2 = a + frac * 2 * Math.PI, large = frac > 0.5 ? 1 : 0;
      const x1 = cx + R * Math.cos(a), y1 = cy + R * Math.sin(a), x2 = cx + R * Math.cos(a2), y2 = cy + R * Math.sin(a2);
      const xr1 = cx + r * Math.cos(a2), yr1 = cy + r * Math.sin(a2), xr2 = cx + r * Math.cos(a), yr2 = cy + r * Math.sin(a);
      parts.push(`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L${xr1.toFixed(1)} ${yr1.toFixed(1)} A${r} ${r} 0 ${large} 0 ${xr2.toFixed(1)} ${yr2.toFixed(1)} Z" fill="${BUDGET_COLORS[i % BUDGET_COLORS.length]}"><title>${esc(d.name)}: ${money(d.v)}</title></path>`);
      a = a2;
    });
    segs = parts.join('');
  }
  const legend = data.map((d, i) => `<div class="lg-row"><span class="lg-dot" style="background:${BUDGET_COLORS[i % BUDGET_COLORS.length]}"></span><span class="lg-name">${esc(d.name)}${d.over ? ' <span class="pill bad" style="padding:0 6px">over</span>' : ''}</span><span class="lg-val">${money(d.v)} <span class="muted">· ${Math.round(d.v / total * 100)}%</span></span></div>`).join('');
  return `<div class="card budget-chart" style="margin-bottom:18px">
    <div class="card-head"><h3>Where your money goes</h3><span class="small muted">By committed spend · ${money(total)} total</span></div>
    <div class="donut-wrap">
      <svg viewBox="0 0 188 188" width="176" height="176" class="donut" aria-label="Spending by category">${segs}
        <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-c1">${money(total)}</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" class="donut-c2">committed</text></svg>
      <div class="lg">${legend}</div>
    </div></div>`;
}
const LANE_COLORS = { 'Couple': '#135f6e', 'Family': '#caa43f', 'Coordinator': '#e07a52', 'Entourage': '#9a6a8e', 'Guests': '#5b8ca8', 'Hair & Makeup': '#d58aa0', 'Food': '#7a9e7e', 'Suppliers': '#b5744f', 'Program': '#6b7bb0', 'Other': '#8a8f98' };
const laneColor = (l) => LANE_COLORS[l] || '#8a8f98';
function buildScheduleBoard(laneFilter) {
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  let items = S.timeline.filter(x => x.time && (!laneFilter || x.lane === laneFilter));
  const untimed = S.timeline.filter(x => !x.time && (!laneFilter || x.lane === laneFilter)).length;
  if (!items.length) return `<div class="card empty"><div class="big">Nothing to plot yet</div><p>Add moments with a time${untimed ? ', or set times on your untimed moments,' : ''} and they'll appear on the schedule.</p></div>`;
  const mins = items.map(x => toMin(x.time));
  let start = Math.floor(Math.min(...mins) / 60) * 60, end = Math.ceil((Math.max(...mins) + 30) / 60) * 60;
  if (end - start < 120) end = start + 120;
  const PPM = 2.1, H = (end - start) * PPM;
  const present = TIMELINE_LANES.filter(l => items.some(x => x.lane === l));
  const hasOther = items.some(x => !TIMELINE_LANES.includes(x.lane));
  const cols = (laneFilter ? present : present).concat(hasOther ? ['Other'] : []);
  const hhmm = (t) => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  let gLines = '', cLines = '';
  for (let t = start; t <= end; t += 60) { const top = (t - start) * PPM; gLines += `<div class="sb-hr" style="top:${top}px"><span>${fmtTime(hhmm(t))}</span></div>`; cLines += `<div class="sb-hr" style="top:${top}px"></div>`; }
  const colHtml = cols.map(l => {
    const its = items.filter(x => (cols.includes(x.lane) ? x.lane : 'Other') === l).sort((a, b) => a.time.localeCompare(b.time));
    const cards = its.map(x => {
      const top = (toMin(x.time) - start) * PPM;
      return `<div class="sb-card" style="top:${top}px;border-left-color:${laneColor(l)}" title="${esc(x.title)}">
        <div class="sb-time">${fmtTime(x.time)}</div>
        <div class="sb-title">${esc(x.title || '(untitled)')}</div>
        ${x.location ? `<div class="sb-meta">${ic('pin')} ${esc(x.location)}</div>` : ''}
        ${x.lead ? `<div class="sb-meta">${ic('users')} ${esc(leadName(x.lead))}</div>` : ''}
      </div>`;
    }).join('');
    return `<div class="sb-col"><div class="sb-colhead" style="--lc:${laneColor(l)}">${esc(l)}<span class="sb-n">${its.length}</span></div><div class="sb-track" style="height:${H}px">${cLines}${cards}</div></div>`;
  }).join('');
  return `<div class="sb-wrap"><div class="sb-gutter"><div class="sb-colhead ghost">Time</div><div class="sb-track" style="height:${H}px">${gLines}</div></div><div class="sb-cols">${colHtml}</div></div>
  ${untimed ? `<p class="small muted" style="margin-top:10px">${untimed} moment${untimed > 1 ? 's' : ''} without a time ${untimed > 1 ? "aren't" : "isn't"} shown here - add a time in List view to place ${untimed > 1 ? 'them' : 'it'} on the schedule.</p>` : ''}`;
}
function viewBudget() {
  const b = budgetCalc();
  const usedPct = pct(b.committed, b.total);
  const d = daysUntil(S.setup.weddingDate);
  const needSave = Math.max(0, b.balance - b.saved);
  return `
  <div class="page-head"><div class="grow"><h1>Budget ${help('Each category has a budget. Items inside it show the estimate and the actual price. Supplier prices and payments flow in automatically when a supplier is linked to a category.')}</h1>
    <p>See instantly where your money goes. Categories turn red when you go over. Supplier prices update here automatically.</p></div>
    <button class="btn" data-act="addCategory">${ic('plus')} Category</button>
    <button class="btn primary" data-act="addItem">${ic('plus')} Expense</button>
  </div>
  ${b.total && b.remaining < 0 ? `<div class="notice bad" style="margin-bottom:14px">${ic('alert')}<div><b>You're ${money(-b.remaining)} over your total budget of ${money(b.total)}.</b> Look at the red categories below - trimming one or two items usually fixes it. You can also raise the total budget in Settings.</div></div>` : b.total && usedPct >= 90 ? `<div class="notice warn" style="margin-bottom:14px">${ic('alert')}<div><b>Heads up: ${usedPct}% of your budget is committed.</b> Only ${money(b.remaining)} left. Keep your buffer for surprises.</div></div>` : b.total ? `<div class="notice good" style="margin-bottom:14px">${ic('heart')}<div>You're within budget - ${money(b.remaining)} still free. Nicely done.</div></div>` : ''}
  <div class="grid g4" style="margin-bottom:18px">
    <div class="card stat"><span class="k">Total budget</span><span class="v">${money(b.total)}</span><span class="s"><a href="#" data-act="go" data-page="settings">Change</a> · ${money(b.allocated)} allocated</span></div>
    <div class="card stat"><span class="k">Committed</span><span class="v" style="${b.remaining < 0 ? 'color:var(--bad)' : ''}">${money(b.committed)}</span><div class="bar ${usedPct > 100 ? 'over' : usedPct > 90 ? 'near' : ''}"><div style="width:${Math.min(100, usedPct)}%"></div></div></div>
    <div class="card stat"><span class="k">Paid so far</span><span class="v">${money(b.paid)}</span><span class="s">${money(b.balance)} still to pay</span></div>
    <div class="card stat"><span class="k">Savings</span><span class="v">${money(b.saved)}</span><span class="s">${needSave > 0 && d > 0 ? `Save ${money(needSave / d)}/day or ${money(needSave / Math.max(1, d / 30.4))}/month` : needSave > 0 ? money(needSave) + ' short' : 'Balance fully covered 🎉'}</span></div>
  </div>
  ${budgetDonut(b.cats)}
  ${b.cats.map(c => {
    const p = pct(c.committed, c.expected);
    return `<div class="card" style="margin-bottom:12px;padding:0;overflow:hidden">
      <div style="display:flex;gap:14px;align-items:center;padding:14px 18px;${c.over ? 'background:var(--bad-soft)' : ''}">
        <div style="flex:1;min-width:0"><div style="display:flex;gap:8px;align-items:center"><h3 style="margin:0">${esc(c.name)}</h3>${c.over ? `<span class="pill bad">${money(c.committed - c.expected)} over</span>` : ''}</div>
        <div class="bar ${c.over ? 'over' : p > 90 ? 'near' : ''}" style="margin-top:8px;max-width:420px"><div style="width:${Math.min(100, p)}%"></div></div></div>
        <div class="small" style="text-align:right"><div><b>${money(c.committed)}</b> <span class="muted">of</span></div></div>
        <input type="number" value="${c.expected || ''}" data-chg="catBudget" data-id="${c.id}" style="width:130px" title="Category budget" placeholder="Budget">
        <button class="icon-btn" data-act="addItem" data-cat="${c.id}" title="Add expense">${ic('plus')}</button>
        <button class="icon-btn" data-act="renameCategory" data-id="${c.id}" title="Rename">${ic('edit')}</button>
        <button class="icon-btn del" data-act="delCategory" data-id="${c.id}" title="Delete">${ic('trash')}</button>
      </div>
      ${c.items.length ? `<table class="tbl"><thead><tr><th>Item</th><th class="num">Estimate</th><th class="num">Actual</th><th class="num">Paid</th><th class="num">Balance</th><th>Due</th><th></th></tr></thead><tbody>
      ${c.items.map(i => { const f = itemFigures(i); const bal = (f.actual || f.estimate) - f.paid; return `<tr>
        <td class="clickable" data-act="editItem" data-id="${i.id}"><div style="font-weight:500">${esc(i.name)}</div>${f.linked ? `<div class="tiny muted">${ic('store').replace('<svg', '<svg style="width:11px;height:11px;vertical-align:-1px"')} Linked to supplier ${esc(f.linked.name)}</div>` : i.note ? `<div class="tiny muted">${esc(i.note)}</div>` : ''}</td>
        <td class="num muted">${f.estimate ? money(f.estimate) : ' - '}</td>
        <td class="num" style="${f.estimate && f.actual > f.estimate ? 'color:var(--bad);font-weight:600' : ''}">${f.actual ? money(f.actual) : ' - '}</td>
        <td class="num">${money(f.paid)}</td>
        <td class="num">${bal > 0 ? `<b>${money(bal)}</b>` : '<span class="pill good">Paid</span>'}</td>
        <td>${i.supplierId ? '<span class="tiny muted">see supplier</span>' : dueBadge(i.dueDate, bal <= 0)}</td>
        <td class="actions"><button class="icon-btn" data-act="editItem" data-id="${i.id}">${ic('edit')}</button><button class="icon-btn del" data-act="delItem" data-id="${i.id}">${ic('trash')}</button></td></tr>`; }).join('')}
      </tbody></table>` : `<div class="small muted" style="padding:0 18px 14px">No expenses yet. <a href="#" data-act="addItem" data-cat="${c.id}">Add one</a></div>`}
    </div>`;
  }).join('') || '<div class="card empty"><div class="big">No budget categories</div><p>Load our recommended split (based on your total budget) or add your own.</p><button class="btn primary" data-act="loadBudgetSplit">Use recommended categories</button></div>'}
  <div class="card" style="margin-top:18px">
    <div class="card-head"><h3>Savings tracker</h3><button class="btn sm" data-act="addSaving">${ic('plus')} Add savings</button></div>
    ${S.budget.savings.length ? `<table class="tbl"><thead><tr><th>Date</th><th>Where (bank / wallet)</th><th class="num">Amount</th><th>Note</th><th></th></tr></thead><tbody>${S.budget.savings.slice().sort((a, c) => (c.date || '').localeCompare(a.date || '')).map(s => `<tr><td>${fmtDate(s.date)}</td><td>${esc(s.source)}</td><td class="num">${money(s.amount)}</td><td class="muted small">${esc(s.note || '')}</td><td class="actions"><button class="icon-btn del" data-act="delSaving" data-id="${s.id}">${ic('trash')}</button></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">Total saved</td><td class="num">${money(b.saved)}</td><td colspan="2"></td></tr></tfoot></table>` : '<div class="small muted">Log money you set aside for the wedding. We\'ll tell you how much more to save per day and per month.</div>'}
  </div>`;
}
function itemForm(i = {}, catId) {
  return `<div class="modal-head"><h2>${i.id ? 'Edit expense' : 'New expense'}</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
  <div class="modal-body grid g2">
    <label class="field spanall">Item<input type="text" name="name" value="${esc(i.name)}" placeholder="e.g., Bridesmaid gifts"></label>
    <label class="field">Category<select name="catId">${S.budget.categories.map(c => `<option value="${c.id}" ${c.id === (i.catId || catId) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="field">Or new category<input type="text" name="newCat" placeholder="e.g., Personal, Other"><span class="hint">For expenses not tied to a supplier.</span></label>
    <label class="field">Linked supplier<select name="supplierId"><option value="">None (enter amounts here)</option>${S.suppliers.map(s => `<option value="${s.id}" ${s.id === i.supplierId ? 'selected' : ''}>${esc(s.name || s.type)}</option>`).join('')}</select><span class="hint">Linked items take price & payments from the supplier.</span></label>
    <label class="field">Estimate<input type="number" name="estimate" value="${i.estimate ?? ''}" placeholder="What you expect to pay"></label>
    <label class="field">Actual price<input type="number" name="actual" value="${i.actual ?? ''}" placeholder="Final agreed price"></label>
    <label class="field">Deposit / down payment<input type="number" name="deposit" value="${i.deposit ?? ''}"></label>
    <label class="field">Balance due date<input type="date" name="dueDate" value="${esc(i.dueDate)}"></label>
    <label class="check"><input type="checkbox" name="depositPaid" ${i.depositPaid ? 'checked' : ''}> Deposit paid</label>
    <label class="check"><input type="checkbox" name="fullyPaid" ${i.fullyPaid ? 'checked' : ''}> Fully paid</label>
    <label class="field spanall">Note<input type="text" name="note" value="${esc(i.note)}" placeholder="Why / details"></label>
  </div>
  <div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveItem" data-id="${i.id || ''}">Save</button></div>`;
}

// ======================= SUPPLIERS =======================
function supOnline(s) { if (s.online === true) return true; if (s.online === false) return false; return /e-?wallet|bank|card|gcash|maya|paypal|online/i.test(s.mop || ''); }
function mealTotal(s) { return sum((s.meals || []), m => num(m.qty)); }
function crewMealTotal() {
  let t = 0;
  S.suppliers.filter(s => s.status === 'Booked').forEach(s => {
    const prov = providedMeals(s).map(m => m[0]);
    (s.meals || []).forEach(m => { const d = S.crewMenu.find(x => x.id === m.dishId); if (d && prov.includes(d.meal || 'L')) t += num(m.qty) * num(d.price); });
  });
  return t;
}
const MEALS = [['B', 'Breakfast'], ['L', 'Lunch'], ['D', 'Dinner']];
const providedMeals = (s) => MEALS.filter(m => (m[0] === 'B' && s.mealB) || (m[0] === 'L' && s.mealL) || (m[0] === 'D' && s.mealD));
const dishMeal = (id) => ((S.crewMenu.find(d => d.id === id) || {}).meal || 'L');
function mealSummary(s) {
  const parts = [];
  providedMeals(s).forEach(m => {
    const items = (s.meals || []).filter(x => num(x.qty) > 0 && dishMeal(x.dishId) === m[0]);
    if (items.length) parts.push(m[1] + ': ' + items.map(x => esc((S.crewMenu.find(d => d.id === x.dishId) || {}).name || '?') + ' ×' + num(x.qty)).join(', '));
  });
  return parts.join('  |  ');
}
const mealsProvided = (s) => [s.mealB && 'Breakfast', s.mealL && 'Lunch', s.mealD && 'Dinner'].filter(Boolean).join(', ');

// ---------- Supplier Search (compare shortlist) ----------
function viewSuppliers() {
  const q = fval('s_q').toLowerCase(), type = fval('s_type'), view = fval('s_view', 'all');
  let list = S.suppliers.slice();
  if (type) list = list.filter(s => s.type === type);
  if (q) list = list.filter(s => [s.name, s.type, s.contactPerson, s.inclusions, s.addons, s.notes].join(' ').toLowerCase().includes(q));
  if (view === 'online') list = list.filter(supOnline);
  else if (view === 'addons') list = list.filter(s => (s.addons || '').trim());
  else if (view === 'fewcrew') list = list.filter(s => num(s.crew) > 0);
  else if (view === 'top') list = list.filter(s => num(s.rating) > 0);
  if (view === 'cheapest') list.sort((a, b) => (num(a.price) || Infinity) - (num(b.price) || Infinity));
  else if (view === 'fewcrew') list.sort((a, b) => num(a.crew) - num(b.crew));
  else if (view === 'top') list.sort((a, b) => num(b.rating) - num(a.rating));
  const btns = [['all', 'All'], ['cheapest', 'Cheapest first'], ['online', 'Accepts online payment'], ['addons', 'Has add-ons / freebies'], ['fewcrew', 'Fewest crew to feed'], ['top', 'Top rated']];
  return `
  <div class="page-head"><div class="grow"><h1>Supplier Search ${help('Your shortlist of suppliers to compare. Use the buttons to sort and filter by what matters - price, payment, add-ons and more. Book one and it moves to your Suppliers section.')}</h1>
    <p>List the suppliers you are considering with the info that helps you decide, then use the buttons to compare them the way a bride actually thinks.</p></div>
    <button class="btn" data-act="go" data-page="questions">${ic('chat')} Questions log</button>
    <button class="btn" data-act="importSuppliers">${ic('upload')} Import Excel / CSV</button>
    <button class="btn primary" data-act="addSupplier">${ic('plus')} Add supplier</button>
  </div>
  <div class="filters">
    <input type="search" placeholder="Search suppliers…" value="${esc(fval('s_q'))}" data-chg="filterText" data-key="s_q">
    <select data-chg="filterSel" data-key="s_type"><option value="">All types</option>${opt(SUPPLIER_TYPES, type)}</select>
    <span class="muted small" style="margin-left:auto">${list.length} supplier${list.length === 1 ? '' : 's'}</span>
  </div>
  <div class="chips" style="margin-bottom:16px">${btns.map(b => `<button class="chip ${view === b[0] ? 'on' : ''}" data-act="supView" data-v="${b[0]}">${esc(b[1])}</button>`).join('')}</div>
  ${list.length ? `<div class="grid g3 sup-grid">${list.map(s => supCard(s)).join('')}</div>`
    : `<div class="card empty"><div class="big">${S.suppliers.length ? 'No suppliers match these filters' : 'No suppliers yet'}</div><p>Add suppliers you are considering - venue, caterer, photographer, HMUA… then compare them here.</p><button class="btn primary" data-act="addSupplier">${ic('plus')} Add your first supplier</button></div>`}`;
}
function supCard(s) {
  const booked = s.status === 'Booked';
  const chips = [`<span class="pill ${booked ? 'good' : s.status === 'Shortlisted' ? 'accent' : ''}">${esc(s.status || 'Inquiring')}</span>`];
  if (supOnline(s)) chips.push('<span class="pill">Online pay</span>');
  if ((s.addons || '').trim()) chips.push('<span class="pill">Add-ons</span>');
  if (num(s.crew) > 0) chips.push(`<span class="pill">Feeds ${num(s.crew)} crew</span>`);
  if (num(s.rating) > 0) chips.push(`<span class="pill">★ ${esc(String(s.rating))}</span>`);
  return `<div class="card sup-card">
    <div class="sup-top"><div class="grow"><div class="sup-name clickable" data-act="editSupplier" data-id="${s.id}">${esc(s.name || '(no name)')}</div><div class="tiny muted">${esc(s.type || '')}${s.contactPerson ? ' · ' + esc(s.contactPerson) : ''}</div></div><div class="sup-price">${s.price ? money(s.price) : '<span class="muted" style="font-size:13px">No price yet</span>'}</div></div>
    <div class="chips" style="margin:10px 0 0">${chips.join('')}</div>
    ${s.inclusions ? `<div class="small muted sup-incl">${esc(s.inclusions)}</div>` : ''}
    <div class="sup-foot"><div class="tiny muted">${s.phone ? esc(s.phone) : ''}</div><div class="row" style="gap:4px">
      ${booked ? '' : `<button class="btn sm" data-act="bookSupplier" data-id="${s.id}">Mark booked</button>`}
      <button class="icon-btn" data-act="emailSupplier" data-id="${s.id}" title="Email">${ic('chat')}</button>
      <button class="icon-btn" data-act="editSupplier" data-id="${s.id}">${ic('edit')}</button>
      <button class="icon-btn del" data-act="delSupplier" data-id="${s.id}">${ic('trash')}</button>
    </div></div>
  </div>`;
}

// ---------- Suppliers section (booked + crew-meal form) ----------
function viewBooked() {
  const tab = fval('bkTab', 'booked');
  const booked = S.suppliers.filter(s => s.status === 'Booked');
  return `
  <div class="page-head"><div class="grow"><h1>Booked suppliers ${help('Everything about the suppliers you have booked, plus the crew meals you provide them and a cost summary.')}</h1>
    <p>Your booked suppliers in one place, with full details, payments and the crew meals you provide on the day.</p></div>
    <button class="btn" data-act="go" data-page="suppliers">${ic('search')} Supplier Search</button>
  </div>
  <div class="chips" style="margin-bottom:18px">
    <button class="chip ${tab === 'booked' ? 'on' : ''}" data-act="bkTab" data-v="booked">Booked suppliers${booked.length ? ` <span class="n">${booked.length}</span>` : ''}</button>
    <button class="chip ${tab === 'form' ? 'on' : ''}" data-act="bkTab" data-v="form">Crew meal form</button>
    <button class="chip ${tab === 'summary' ? 'on' : ''}" data-act="bkTab" data-v="summary">Crew meal summary</button>
  </div>
  ${tab === 'form' ? bookedForm(booked) : tab === 'summary' ? crewSummary(booked) : bookedList(booked)}`;
}
function bookedList(booked) {
  if (!booked.length) return `<div class="card empty"><div class="big">No booked suppliers yet</div><p>In Supplier Search, set a supplier's status to Booked (or tap "Mark booked") and it shows up here with all its details.</p><button class="btn primary" data-act="go" data-page="suppliers">${ic('search')} Go to Supplier Search</button></div>`;
  const pays = paymentsDue();
  return `<div class="grid g2">${booked.map(s => bookedCard(s)).join('')}</div>
  ${pays.length ? `<div class="card" style="margin-top:18px"><h3>Payment schedule (unpaid)</h3><table class="tbl"><thead><tr><th>Due</th><th>Supplier / item</th><th>Payment</th><th class="num">Amount</th><th></th></tr></thead><tbody>${pays.map(p => `<tr><td>${dueBadge(p.due)}</td><td>${esc(p.name)}</td><td class="small muted">${esc(p.label || '')}${p.mop ? ' · ' + esc(p.mop) : ''}</td><td class="num"><b>${money(p.amount)}</b></td><td class="actions">${p.kind === 'sup' ? `<button class="btn sm" data-act="markPaid" data-id="${p.supId}" data-idx="${p.idx}">Mark paid</button>` : `<button class="btn sm" data-act="markItemPaid" data-id="${p.itemId}">Mark paid</button>`}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3">Total still to pay</td><td class="num">${money(sum(pays, p => p.amount))}</td><td></td></tr></tfoot></table></div>` : ''}`;
}
function bookedCard(s) {
  const paid = supplierPaid(s); const bal = num(s.price) - paid;
  const nxt = (s.payments || []).filter(p => !p.paid && num(p.amount) > 0).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'))[0];
  const row = (k, v) => v ? `<div class="kv"><span class="k">${k}</span><span class="v">${v}</span></div>` : '';
  const meals = mealSummary(s);
  return `<div class="card sup-detail">
    <div class="sup-top"><div class="grow"><div class="sup-name clickable" data-act="editSupplier" data-id="${s.id}">${esc(s.name || '(no name)')}</div><div class="tiny muted">${esc(s.type || '')}${s.contactPerson ? ' · ' + esc(s.contactPerson) : ''}</div></div>
      <div class="row" style="gap:4px"><button class="icon-btn" data-act="emailSupplier" data-id="${s.id}" title="Email">${ic('chat')}</button><button class="icon-btn" data-act="editSupplier" data-id="${s.id}">${ic('edit')}</button></div></div>
    <div class="kvs">
      ${row('Phone', s.phone ? esc(s.phone) : '')}
      ${row('Price', s.price ? money(s.price) : '')}
      ${row('Paid', num(s.price) ? money(paid) + (bal > 0 ? ` · <b>${money(bal)}</b> left` : ' · fully paid') : '')}
      ${row('Next payment', nxt ? money(nxt.amount) + ' ' + (nxt.due ? 'due ' + fmtDate(nxt.due) : '') : '')}
      ${row('Arrival on the day', fmtTime(s.arrival))}
      ${row('Crew to feed', num(s.crew) ? num(s.crew) + ' pax' : '')}
      ${row('Crew meals you provide', mealsProvided(s))}
      ${row('Crew meal choices', meals)}
    </div>
    ${s.inclusions ? `<div class="small muted" style="margin-top:8px"><b>Inclusions:</b> ${esc(s.inclusions)}</div>` : ''}
    ${s.requirements ? `<div class="small muted" style="margin-top:4px"><b>They need:</b> ${esc(s.requirements)}</div>` : ''}
  </div>`;
}
function bookedForm(booked) {
  const menu = S.crewMenu;
  return `
  <div class="card" style="margin-bottom:18px">
    <div class="card-head"><h3>Crew meal menu</h3><span class="small muted">Dishes you can serve the crew, grouped by meal. For each supplier below, tick the meals you'll provide, then set the dishes.</span></div>
    ${MEALS.map(m => { const ds = menu.filter(d => (d.meal || 'L') === m[0]); return `<div class="menu-cat"><div class="menu-cat-h">${m[1]}</div><div class="chips">${ds.length ? ds.map(d => `<span class="pill" style="padding-right:4px">${esc(d.name)} <button class="icon-btn del" data-act="delDish" data-id="${d.id}" title="Remove" style="width:16px;height:16px;padding:0">${ic('x')}</button></span>`).join('') : '<span class="small muted">None yet</span>'}</div></div>`; }).join('')}
    <div class="row" style="margin-top:14px;gap:6px"><select id="newDishMeal" style="width:auto;min-width:120px">${MEALS.map(m => `<option value="${m[0]}">${m[1]}</option>`).join('')}</select><input type="text" id="newDish" placeholder="Add a dish e.g. Beef caldereta" style="flex:1" data-enter="addDish"><button class="btn sm" data-act="addDish">${ic('plus')} Add dish</button></div>
  </div>
  ${booked.length ? `
    <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:12px;gap:10px;flex-wrap:wrap"><div class="small muted">For each booked supplier, set how many crew you'll feed, tick which meals you'll provide, then pick their dishes. This fills in each supplier's card.</div><button class="btn sm" data-act="shareCrewForm">${ic('upload')} Create a shareable form</button></div>
    <div class="grid g2">${booked.map(s => crewCard(s, menu)).join('')}</div>`
    : `<div class="card empty"><div class="big">No booked suppliers yet</div><p>Book a supplier first and it appears here so you can set their crew meals.</p><button class="btn primary" data-act="go" data-page="suppliers">${ic('search')} Go to Supplier Search</button></div>`}`;
}
function crewCard(s, menu) {
  const crew = num(s.crew);
  const prov = providedMeals(s);
  const toggles = `<div class="meal-toggles"><span class="small muted">Meals you'll provide this crew:</span>${MEALS.map(m => { const on = (m[0] === 'B' && s.mealB) || (m[0] === 'L' && s.mealL) || (m[0] === 'D' && s.mealD); return `<label class="check"><input type="checkbox" data-chg="mealProvide" data-id="${s.id}" data-meal="${m[0]}" ${on ? 'checked' : ''}>${m[1]}</label>`; }).join('')}</div>`;
  const body = prov.length ? prov.map(m => {
    const dishes = menu.filter(d => (d.meal || 'L') === m[0]);
    const tot = sum(dishes, d => { const x = (s.meals || []).find(y => y.dishId === d.id); return num(x && x.qty); });
    const warn = crew && tot !== crew;
    return `<div class="meal-sec"><div class="meal-head">${m[1]}<span class="small" style="font-weight:600;margin-left:8px;${warn ? 'color:var(--warn)' : 'color:var(--muted)'}">${tot}${crew ? ` of ${crew}` : ''}${warn ? ' · off by ' + Math.abs(crew - tot) : ''}</span></div>
      <div class="meal-grid">${dishes.length ? dishes.map(d => { const x = (s.meals || []).find(y => y.dishId === d.id); return `<label class="meal-row"><span>${esc(d.name)}</span><input type="number" min="0" placeholder="0" value="${x && num(x.qty) ? num(x.qty) : ''}" data-chg="mealQty" data-id="${s.id}" data-dish="${d.id}"></label>`; }).join('') : `<span class="small muted">No ${m[1].toLowerCase()} dishes in the menu yet - add some up top.</span>`}</div></div>`;
  }).join('') : `<div class="small muted" style="margin-top:10px">Tick the meals you'll provide this crew above to choose their dishes.</div>`;
  return `<div class="card">
    <div class="sup-top"><div class="grow"><div class="sup-name">${esc(s.name || '(no name)')}</div><div class="tiny muted">${esc(s.type || '')}</div></div>
      <label class="field" style="width:120px;margin:0">Crew to feed<input type="number" min="0" value="${s.crew ?? ''}" data-chg="supCrew" data-id="${s.id}"></label></div>
    ${toggles}
    ${body}
  </div>`;
}
function crewSummary(booked) {
  const priceEditor = `<div class="card" style="margin-bottom:18px">
    <div class="card-head"><h3>Price per crew meal</h3><span class="small muted">Set your cost per dish. Different dishes can have different prices. The totals below use these.</span></div>
    ${MEALS.map(m => { const ds = S.crewMenu.filter(d => (d.meal || 'L') === m[0]); return ds.length ? `<div class="menu-cat"><div class="menu-cat-h">${m[1]}</div><div class="price-grid">${ds.map(d => `<label class="price-row"><span>${esc(d.name)}</span><div class="price-in"><span class="cur">${esc(S.setup.currency || '')}</span><input type="number" min="0" placeholder="0" value="${d.price ?? ''}" data-chg="dishPrice" data-id="${d.id}"></div></label>`).join('')}</div></div>` : ''; }).join('')}
  </div>`;
  if (!booked.length) return priceEditor + `<div class="card empty"><div class="big">No booked suppliers yet</div><p>Book a supplier and set their crew meals to see the cost summary.</p></div>`;
  const rows = booked.map(s => {
    const prov = providedMeals(s); let cost = 0, pax = 0;
    prov.forEach(m => { S.crewMenu.filter(d => (d.meal || 'L') === m[0]).forEach(d => { const x = (s.meals || []).find(y => y.dishId === d.id); const q = num(x && x.qty); cost += q * num(d.price); pax += q; }); });
    return `<tr><td>${esc(s.name || '(no name)')}</td><td class="small">${prov.map(m => m[0]).join('/') || '<span class="muted">none</span>'}</td><td class="num">${pax || '-'}</td><td class="num">${cost ? money(cost) : '-'}</td></tr>`;
  }).join('');
  const total = crewMealTotal();
  const on = fval('crewBudget') === '1';
  return priceEditor + `<div class="card">
    <div class="card-head"><h3>Crew meal summary</h3><span class="small muted">What you will spend feeding every supplier's crew.</span></div>
    <table class="tbl"><thead><tr><th>Supplier</th><th>Meals</th><th class="num">Meals (pax)</th><th class="num">Cost</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="3">Total crew meal cost</td><td class="num"><b>${money(total)}</b></td></tr></tfoot></table>
    <label class="check" style="margin-top:16px"><input type="checkbox" data-chg="crewBudgetToggle" ${on ? 'checked' : ''}> Add this total to my Food budget as an expected cost</label>
    ${on ? '<div class="small muted" style="margin-top:4px">Added to your budget under Food as "Crew meals (auto)". It updates automatically as you change quantities or prices.</div>' : ''}
  </div>`;
}

function supplierForm(s = {}) {
  const pays = s.payments && s.payments.length ? s.payments : [{ label: 'Booking fee', due: '', amount: '', paid: false }, { label: '2nd payment', due: '', amount: '', paid: false }, { label: 'Final payment', due: S.setup.weddingDate || '', amount: '', paid: false }];
  const linkedItem = s.id ? S.budget.items.find(i => i.supplierId === s.id) : null;
  return `<div class="modal-head"><h2>${s.id ? 'Edit supplier' : 'New supplier'}</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
  <div class="modal-body grid g3" id="supForm">
    <label class="field span2">Supplier / business name<input type="text" name="name" value="${esc(s.name)}" placeholder="e.g., The Masterpiece Band"></label>
    <label class="field">Type<select name="type">${opt(SUPPLIER_TYPES, s.type || 'Venue')}</select></label>
    <label class="field">Status<select name="status">${opt(SUPPLIER_STATUS, s.status || 'Booked')}</select></label>
    <label class="field">Contact person<input type="text" name="contactPerson" value="${esc(s.contactPerson)}"></label>
    <label class="field">Phone / Viber<input type="tel" name="phone" value="${esc(s.phone)}"></label>
    <label class="field">Email<input type="text" name="email" value="${esc(s.email)}"></label>
    <label class="field span2">Facebook / Instagram page<input type="text" name="facebook" value="${esc(s.facebook)}" placeholder="https://facebook.com/…"></label>
    <label class="field">Total price<input type="number" name="price" value="${s.price ?? ''}" id="supPrice"></label>
    <label class="field">Budget category<select name="catId"><option value="">Don't add to budget</option>${S.budget.categories.map(c => `<option value="${c.id}" ${(linkedItem ? linkedItem.catId : s._catGuess) === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><span class="hint">Shows this price in your budget.</span></label>
    <label class="field span2">Inclusions<textarea name="inclusions" placeholder="What's in the package">${esc(s.inclusions)}</textarea></label>
    <label class="field">Add-ons / freebies<textarea name="addons">${esc(s.addons)}</textarea></label>
    <div class="spanall"><div class="small" style="font-weight:700;color:var(--muted);margin-bottom:8px">Payment schedule</div>
      <div id="payRows">${pays.map((p, i) => payRow(p, i)).join('')}</div>
      <button class="btn sm" data-act="addPayRow" style="margin-top:6px">${ic('plus')} Add payment</button>
      <span class="small muted" id="payCheck" style="margin-left:10px"></span>
    </div>
    <label class="field">Payment method<select name="mop"><option value=""></option>${opt(MOP, s.mop)}</select></label>
    <div class="field"><span>Online payment</span><div class="row"><label class="check"><input type="checkbox" name="online" ${s.online ? 'checked' : ''}>Accepts online payment</label></div></div>
    <label class="field">Your rating (1-5)<input type="number" name="rating" min="1" max="5" step="0.5" value="${s.rating ?? ''}" placeholder="Optional"></label>
    <label class="field">Arrival time on the day<input type="time" name="arrival" value="${esc(s.arrival)}"></label>
    <label class="field">Crew head count (for meals)<input type="number" name="crew" value="${s.crew ?? ''}"></label>
    <label class="field">Who hands over the final payment?<select name="releasedBy">${opt(LEADS, s.releasedBy || 'coord')}</select><span class="hint">Goes into that person's day-of packet.</span></label>
    <div class="field"><span>Crew meals you provide</span><div class="row"><label class="check"><input type="checkbox" name="mealB" ${s.mealB ? 'checked' : ''}>Breakfast</label><label class="check"><input type="checkbox" name="mealL" ${s.mealL ? 'checked' : ''}>Lunch</label><label class="check"><input type="checkbox" name="mealD" ${s.mealD ? 'checked' : ''}>Dinner</label></div></div>
    <label class="field">Who they cover<input type="text" name="coverage" value="${esc(s.coverage)}" placeholder="e.g., Couple, entourage, guests"></label>
    <label class="field">Contract<input type="text" name="contract" value="${esc(s.contract)}" placeholder="Signed / file name / link"></label>
    <label class="field spanall">What they need from you (requirements)<textarea name="requirements" placeholder="e.g., power outlet, table, meals, final song list 1 month before">${esc(s.requirements)}</textarea></label>
    <label class="field spanall">Notes<textarea name="notes">${esc(s.notes)}</textarea></label>
  </div>
  <div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveSupplier" data-id="${s.id || ''}">Save supplier</button></div>`;
}
const payRow = (p, i) => `<div class="row pay-row" style="margin-bottom:6px"><input type="text" class="p-label" value="${esc(p.label)}" placeholder="Label" style="flex:1.3"><input type="date" class="p-due" value="${esc(p.due)}" style="flex:1"><input type="number" class="p-amt" value="${p.amount ?? ''}" placeholder="Amount" style="flex:1"><label class="check"><input type="checkbox" class="p-paid" ${p.paid ? 'checked' : ''}>Paid</label><button class="icon-btn del" data-act="delPayRow">${ic('x')}</button></div>`;

function viewQuestions() {
  const st = fval('q_status');
  const list = S.questions.filter(x => !st || x.status === st).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return `<div class="page-head"><div class="grow"><h1>Supplier questions</h1><p>Keep every question you asked a supplier and the answer you got, so nobody has to scroll through chats again.</p></div>
    <button class="btn primary" data-act="addQuestion">${ic('plus')} Add question</button></div>
    <div class="chips" style="margin-bottom:12px">${['', 'Open', 'Resolved'].map(v => `<button class="chip ${st === v ? 'on' : ''}" data-act="filter" data-key="q_status" data-val="${v}">${v || 'All'}<span class="n">${v ? S.questions.filter(x => x.status === v).length : S.questions.length}</span></button>`).join('')}</div>
    ${list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Ask</th><th>Question</th><th>Answer</th><th>Status</th><th></th></tr></thead><tbody>${list.map(x => `<tr><td class="small">${fmtDate(x.date)}</td><td class="small">${esc((S.suppliers.find(s => s.id === x.supplierId) || {}).name || x.to || '')}</td><td style="max-width:320px">${esc(x.question)}</td><td style="max-width:260px" class="small">${esc(x.answer || '')}</td><td>${x.status === 'Resolved' ? '<span class="pill good">Resolved</span>' : '<span class="pill warn">Open</span>'}</td><td class="actions"><button class="icon-btn" data-act="editQuestion" data-id="${x.id}">${ic('edit')}</button><button class="icon-btn del" data-act="delQuestion" data-id="${x.id}">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="card empty"><div class="big">No questions logged</div><p>Example: “Do you provide the cake knife?” → “Yes, included.”</p></div>'}`;
}
function questionForm(x = {}) {
  return `<div class="modal-head"><h2>${x.id ? 'Edit question' : 'New question'}</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
  <div class="modal-body grid g2">
    <label class="field">Supplier<select name="supplierId"><option value=""> - choose - </option>${S.suppliers.map(s => `<option value="${s.id}" ${s.id === x.supplierId ? 'selected' : ''}>${esc(s.name || s.type)}</option>`).join('')}</select></label>
    <label class="field">Date asked<input type="date" name="date" value="${esc(x.date || todayISO())}"></label>
    <label class="field spanall">Question<textarea name="question">${esc(x.question)}</textarea></label>
    <label class="field spanall">Answer<textarea name="answer">${esc(x.answer)}</textarea></label>
    <label class="field">Status<select name="status">${opt(['Open', 'Resolved'], x.status || 'Open')}</select></label>
  </div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveQuestion" data-id="${x.id || ''}">Save</button></div>`;
}

// ======================= GUESTS =======================
function rsvpCode(g) {
  const base = ('VS' + initials(g.name || g.household || 'G') + (g.side || 'B')[0]).toUpperCase().replace(/[^A-Z]/g, '');
  let code; do { code = base + Math.floor(100 + Math.random() * 900); } while (S.guests.some(x => x.code === code));
  return code;
}
function guestTable(gid) { for (const t of S.seating.tables) if ((t.seats || []).includes(gid)) return t.name; return ''; }
function viewGuests() {
  const q = fval('g_q').toLowerCase(), side = fval('g_side'), cat = fval('g_cat'), rs = fval('g_rsvp'), mgr = fval('g_mgr'), seat = fval('g_seat');
  let list = S.guests.slice();
  if (side) list = list.filter(g => g.side === side);
  if (cat) list = list.filter(g => g.category === cat);
  if (rs) list = list.filter(g => g.rsvp === rs);
  if (mgr) list = list.filter(g => g.manager === mgr);
  if (seat) list = list.filter(g => seat === 'seated' ? guestTable(g.id) : !guestTable(g.id));
  if (q) list = list.filter(g => [g.name, g.household, g.code, g.email, g.notes].join(' ').toLowerCase().includes(q));
  list.sort((a, b) => (a.household || a.name).localeCompare(b.household || b.name) || a.name.localeCompare(b.name));
  const count = (r) => S.guests.filter(g => g.rsvp === r).length;
  const target = num(S.setup.guestTarget);
  const att = count('Attending');
  return `
  <div class="page-head"><div class="grow"><h1>Guest list ${help('Add each person as their own row. Use “Household / group” to keep families together - the seat planner uses it too. RSVP codes are created automatically.')}</h1>
    <p>Track invitations, RSVPs, dietary needs and who's in charge of inviting each guest. Families stay grouped together.</p></div>
    <button class="btn" data-act="importGuests">${ic('upload')} Import Excel / CSV</button>
    <button class="btn" data-act="inviteTemplate">${ic('chat')} Invite message</button>
    <button class="btn primary" data-act="addGuest">${ic('plus')} Add guest</button>
  </div>
  ${target && att > target ? `<div class="notice warn" style="margin-bottom:12px">${ic('alert')}<div><b>${att} attending is more than your target of ${target}.</b> Check with your venue and caterer about capacity and cost per head.</div></div>` : ''}
  <div class="chips" style="margin-bottom:12px">
    <button class="chip ${!rs ? 'on' : ''}" data-act="filter" data-key="g_rsvp" data-val="">All<span class="n">${S.guests.length}</span></button>
    ${RSVP.map(r => `<button class="chip ${rs === r ? 'on' : ''}" data-act="filter" data-key="g_rsvp" data-val="${r}">${r}<span class="n">${count(r)}</span></button>`).join('')}
  </div>
  <div class="filters">
    <input type="search" placeholder="Search name, household, code…" value="${esc(fval('g_q'))}" data-chg="filterText" data-key="g_q">
    <select data-chg="filterSel" data-key="g_side"><option value="">Both sides</option>${opt(SIDES, side)}</select>
    <select data-chg="filterSel" data-key="g_cat"><option value="">All categories</option>${opt(GUEST_CATEGORIES, cat)}</select>
    <select data-chg="filterSel" data-key="g_mgr"><option value="">Any inviter</option>${S.people.map(p => `<option value="${p.id}" ${mgr === p.id ? 'selected' : ''}>Invited by ${esc(p.name)}</option>`).join('')}</select>
    <select data-chg="filterSel" data-key="g_seat">${opt([['', 'Seated or not'], ['seated', 'Has a seat'], ['unseated', 'No seat yet']], seat)}</select>
    <span class="muted small" style="margin-left:auto">${list.length} shown · ${att} attending${target ? ' of ' + target + ' target' : ''}</span>
  </div>
  ${list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Guest</th><th>Household / group</th><th>Side</th><th>Category</th><th>RSVP</th><th>Code</th><th>Table</th><th>Dietary</th><th></th></tr></thead><tbody>
  ${list.map(g => `<tr>
    <td class="clickable" data-act="editGuest" data-id="${g.id}"><div style="font-weight:500">${esc(g.name)}${g.kid ? ' <span class="pill">Kid</span>' : ''}</div><div class="tiny muted">${g.manager ? 'Invited by ' + esc(personName(g.manager)) : ''}</div></td>
    <td class="small">${esc(g.household || '')}</td><td class="small">${esc(g.side || '')}</td><td class="small">${esc(g.category || '')}</td>
    <td><select class="inline" data-chg="guestRsvp" data-id="${g.id}">${opt(RSVP, g.rsvp)}</select></td>
    <td><code style="font-size:12px">${esc(g.code || '')}</code></td>
    <td class="small">${esc(guestTable(g.id)) || '<span class="muted"> - </span>'}</td>
    <td class="small">${esc(g.dietary || '')}</td>
    <td class="actions"><button class="icon-btn" data-act="copyInvite" data-id="${g.id}" title="Copy invite message">${ic('copy')}</button><button class="icon-btn" data-act="editGuest" data-id="${g.id}">${ic('edit')}</button><button class="icon-btn del" data-act="delGuest" data-id="${g.id}">${ic('trash')}</button></td></tr>`).join('')}
  </tbody></table></div>` : `<div class="card empty"><div class="big">${S.guests.length ? 'No guests match' : 'Your guest list is empty'}</div><p>Add guests one by one, or import your existing Excel / Google Sheets list (save it as .xlsx or .csv).</p><div class="row" style="justify-content:center"><button class="btn" data-act="importGuests">${ic('upload')} Import</button><button class="btn primary" data-act="addGuest">${ic('plus')} Add guest</button></div></div>`}`;
}
function guestForm(g = {}) {
  return `<div class="modal-head"><h2>${g.id ? 'Edit guest' : 'Add guest'}</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
  <div class="modal-body grid g3">
    <label class="field span2">Full name<input type="text" name="name" value="${esc(g.name)}" placeholder="e.g., Maria Santos"></label>
    <label class="field">Household / group<input type="text" name="household" value="${esc(g.household)}" placeholder="e.g., Santos Family" list="hhList"><datalist id="hhList">${[...new Set(S.guests.map(x => x.household).filter(Boolean))].map(h => `<option value="${esc(h)}">`).join('')}</datalist></label>
    <label class="field">Side<select name="side">${opt(SIDES, g.side || 'Both')}</select></label>
    <label class="field">Category<select name="category">${opt(GUEST_CATEGORIES, g.category || 'Friends')}</select></label>
    <label class="field">RSVP<select name="rsvp">${opt(RSVP, g.rsvp || 'Not Yet Invited')}</select></label>
    <label class="field">Invited by<select name="manager">${personOptions(g.manager, ' - ')}</select></label>
    <label class="field">Email<input type="email" name="email" value="${esc(g.email)}"></label>
    <label class="field">Phone<input type="tel" name="phone" value="${esc(g.phone)}"></label>
    <label class="field span2">Mailing address (for physical invitation)<input type="text" name="address" value="${esc(g.address)}"></label>
    <label class="field">Dietary needs / allergies<input type="text" name="dietary" value="${esc(g.dietary)}"></label>
    <label class="field">Song request<input type="text" name="song" value="${esc(g.song)}"></label>
    <label class="field">RSVP code<input type="text" name="code" value="${esc(g.code)}" placeholder="Auto-generated"></label>
    <div class="field"><span>&nbsp;</span><div class="row"><label class="check"><input type="checkbox" name="kid" ${g.kid ? 'checked' : ''}>Kid</label><label class="check"><input type="checkbox" name="physical" ${g.physical ? 'checked' : ''}>Physical invite</label></div></div>
    <label class="field spanall">Notes<textarea name="notes" placeholder="Message to the couple, special needs…">${esc(g.notes)}</textarea></label>
  </div>
  <div class="modal-foot">${g.id ? '' : '<button class="btn" data-act="saveGuest" data-again="1">Save & add another</button>'}<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveGuest" data-id="${g.id || ''}">Save guest</button></div>`;
}
function inviteMessage(g) {
  const tpl = S.setup.inviteTemplate || 'Hi {name}! Save the date for our wedding on {date}! 💍\n\nWe would love to celebrate with you. Kindly confirm using the link and code below:\n\n{link}\nYour RSVP code: {code}\n\nWith love,\n{couple}';
  return tpl.replace(/\{name\}/g, g.household || g.name).replace(/\{code\}/g, g.code || '').replace(/\{date\}/g, fmtDate(S.setup.weddingDate, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })).replace(/\{link\}/g, S.setup.rsvpLink || '').replace(/\{couple\}/g, coupleNames());
}

// ======================= DAY-OF TIMELINE =======================
function viewTimeline() {
  const lane = fval('o_lane');
  const view = fval('o_view') || 'board';
  const list = S.timeline.filter(x => !lane || x.lane === lane).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const head = `<div class="page-head"><div class="grow"><h1>Day-of timeline ${help('This becomes the printable run sheet for your coordinator, suppliers and entourage.')}</h1><p>The minute-by-minute plan for the big day. The Schedule view shows what's happening, when, and who's on it - side by side, so overlaps are easy to spot. Set who handles each moment and it flows into the Coordinator, Maid of Honor and Best Man packets.</p></div>
    <button class="btn" data-act="go" data-page="print">${ic('printer')} Print</button><button class="btn primary" data-act="addTimeline">${ic('plus')} Add moment</button></div>
  <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
    <div class="chips" style="margin:0"><button class="chip ${!lane ? 'on' : ''}" data-act="filter" data-key="o_lane" data-val="">All</button>${TIMELINE_LANES.map(l => `<button class="chip ${lane === l ? 'on' : ''}" data-act="filter" data-key="o_lane" data-val="${l}">${l}<span class="n">${S.timeline.filter(x => x.lane === l).length}</span></button>`).join('')}</div>
    <div class="seg"><button class="seg-btn ${view === 'board' ? 'on' : ''}" data-act="filter" data-key="o_view" data-val="board">${ic('clock')} Schedule</button><button class="seg-btn ${view === 'list' ? 'on' : ''}" data-act="filter" data-key="o_view" data-val="list">${ic('list')} List</button></div>
  </div>
  ${!S.timeline.length ? '<div class="card empty"><div class="big">No timeline yet</div><p>Add moments, or load our suggested schedule based on your ceremony time.</p><button class="btn primary" data-act="loadTimeline">Load suggested timeline</button></div>' : ''}`;
  if (!S.timeline.length) return head;
  if (view === 'board') return head + buildScheduleBoard(lane);
  return head + `${list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:120px">Time</th><th>What happens</th><th>Group</th><th>Handled by</th><th>Where</th><th></th></tr></thead><tbody>
  ${list.map(x => `<tr><td><input type="time" value="${esc(x.time)}" data-chg="tlField" data-field="time" data-id="${x.id}"></td>
    <td><input type="text" value="${esc(x.title)}" data-chg="tlField" data-field="title" data-id="${x.id}"></td>
    <td><select class="inline" data-chg="tlField" data-field="lane" data-id="${x.id}">${opt(TIMELINE_LANES, x.lane)}</select></td>
    <td><select class="inline" data-chg="tlField" data-field="lead" data-id="${x.id}"><option value=""> - </option>${opt(LEADS, x.lead)}</select></td>
    <td><input type="text" value="${esc(x.location)}" data-chg="tlField" data-field="location" data-id="${x.id}" placeholder="Room / area"></td>
    <td class="actions"><button class="icon-btn del" data-act="delTimeline" data-id="${x.id}">${ic('trash')}</button></td></tr>`).join('')}
  </tbody></table></div>` : `<div class="card empty"><div class="big">Nothing in ${esc(lane)}</div><p>Add a moment to this group, or switch the filter to All.</p></div>`}`;
}

// ======================= CHECKLISTS / KITS =======================
function viewChecklists() {
  return `<div class="page-head"><div class="grow"><h1>Packing lists & kits ${help('Simple checklists for the things you need to bring, make, or buy. Each item can have a person assigned.')}</h1><p>Emergency kit, bride & groom essentials, ceremony and reception essentials, questions for the church - tick them off as you go. “For” decides whose day-of packet the list goes in.</p></div>
    <button class="btn primary" data-act="addChecklist">${ic('plus')} New list</button></div>
  <div class="grid g2">${S.checklists.map(c => { const d = c.items.filter(i => i.done).length; return `<div class="card">
    <div class="card-head"><h3>${esc(c.name)}</h3><select class="inline" title="Which day-of packet this list goes in" style="width:auto;padding:4px 6px;font-size:12px;border-radius:8px;border:1px solid var(--line);background:var(--surface)" data-chg="ckFor" data-id="${c.id}"><option value="">For: anyone</option>${LEADS.map(([k, n]) => `<option value="${k}" ${c.for === k ? 'selected' : ''}>For: ${n}</option>`).join('')}</select><span class="pill ${d === c.items.length && d ? 'good' : ''}">${d}/${c.items.length}</span><button class="icon-btn" data-act="renameChecklist" data-id="${c.id}">${ic('edit')}</button><button class="icon-btn del" data-act="delChecklist" data-id="${c.id}">${ic('trash')}</button></div>
    ${c.items.map(i => `<div class="list-item"><input type="checkbox" ${i.done ? 'checked' : ''} data-chg="ckDone" data-list="${c.id}" data-id="${i.id}" style="width:18px;height:18px;accent-color:var(--accent)"><div class="grow" style="${i.done ? 'text-decoration:line-through;color:var(--muted)' : ''}">${esc(i.text)}</div><select class="inline" style="padding:4px 6px;font-size:12px;width:auto;border-radius:8px;border:1px solid var(--line);background:var(--surface)" data-chg="ckWho" data-list="${c.id}" data-id="${i.id}">${personOptions(i.assignee, ' - ')}</select><button class="icon-btn del" data-act="delCkItem" data-list="${c.id}" data-id="${i.id}">${ic('x')}</button></div>`).join('')}
    <div class="row" style="margin-top:10px"><input type="text" placeholder="Add an item and press Enter" data-enter="addCkItem" data-list="${c.id}"></div>
  </div>`; }).join('')}</div>
  ${S.checklists.length ? '' : '<div class="card empty"><div class="big">No lists yet</div><button class="btn primary" data-act="loadChecklists">Load starter kits</button></div>'}`;
}

// ======================= MUSIC =======================
const MUSIC_TYPES = ['Prenup', 'Entourage Entrance', 'Bride Entrance', 'Ceremony', 'Recessional', 'Cocktails', 'Dinner', 'Grand Entrance', 'First Dance', 'Cake Cutting', 'Party', 'Send-off'];
function viewMusic() {
  const list = S.music.slice().sort((a, b) => MUSIC_TYPES.indexOf(a.type) - MUSIC_TYPES.indexOf(b.type));
  return `<div class="page-head"><div class="grow"><h1>Music & program</h1><p>Your song list per moment, ready to send to your band or DJ.</p></div><button class="btn" data-act="copySongs">${ic('copy')} Copy list for band/DJ</button><button class="btn primary" data-act="addSong">${ic('plus')} Add song</button></div>
  ${list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Moment</th><th>Song</th><th>Artist</th><th>Setup / notes</th><th>Link</th><th></th></tr></thead><tbody>${list.map(m => `<tr>
    <td><select class="inline" data-chg="songField" data-field="type" data-id="${m.id}">${opt(MUSIC_TYPES, m.type)}</select></td>
    <td><input type="text" value="${esc(m.title)}" data-chg="songField" data-field="title" data-id="${m.id}"></td>
    <td><input type="text" value="${esc(m.artist)}" data-chg="songField" data-field="artist" data-id="${m.id}"></td>
    <td><input type="text" value="${esc(m.notes)}" data-chg="songField" data-field="notes" data-id="${m.id}" placeholder="e.g., instrumental, full band"></td>
    <td><input type="url" value="${esc(m.link)}" data-chg="songField" data-field="link" data-id="${m.id}" placeholder="Spotify / YouTube"></td>
    <td class="actions">${m.link && /^https:/.test(m.link) ? `<button class="icon-btn" data-act="openLink" data-url="${esc(m.link)}">${ic('music')}</button>` : ''}<button class="icon-btn del" data-act="delSong" data-id="${m.id}">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="card empty"><div class="big">No songs yet</div><p>Start with your entrance song and first dance.</p></div>'}`;
}

// ======================= VENUE FINDER =======================
const PLACE_KINDS = ['wedding venue', 'church', 'reception hall', 'garden venue', 'beach resort', 'hotel', 'caterer', 'hair and makeup', 'photographer', 'bridal shop', 'florist', 'bakery cake'];
function viewVenues() {
  const v = S.venues;
  const query = v.location ? `${v.kind} near ${v.location}` : '';
  return `<div class="page-head"><div class="grow"><h1>Find places near you ${help('Type a city or area, pick what you are looking for, and we show nearby places on Google Maps.')}</h1><p>Type your preferred area and see venues, churches and suppliers nearby on the map. Save the ones you like to your shortlist.</p></div></div>
  <div class="notice warn" style="margin-bottom:14px">${ic('info')}<div><b>Please note:</b> places on this map are shown only because they are <b>near the location you typed</b> (geolocation). They are <b>not recommendations</b> and have not been checked for quality, price, or reliability. Always visit, read reviews and ask for a contract before booking.</div></div>
  <div class="card" style="margin-bottom:16px"><div class="row">
    <input type="text" id="vLoc" placeholder="City or area, e.g., Tagaytay, Cavite" value="${esc(v.location)}" style="flex:2;min-width:220px">
    <select id="vKind" style="flex:1;min-width:160px">${opt(PLACE_KINDS, v.kind)}</select>
    <button class="btn primary" data-act="venueSearch">${ic('search')} Show on map</button>
    ${query ? `<button class="btn" data-act="openLink" data-url="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}">Open in Google Maps</button>` : ''}
  </div></div>
  <div class="grid" style="grid-template-columns:1.6fr 1fr">
    <div>${query ? `<iframe class="map-frame" referrerpolicy="no-referrer-when-downgrade" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed"></iframe><div class="tiny muted" style="margin-top:6px">Map data © Google. Needs an internet connection.</div>` : '<div class="card empty" style="height:460px;display:grid;place-items:center"><div><div class="big">Where are you dreaming of?</div><p>Type a city or area above to see places nearby.</p></div></div>'}</div>
    <div class="card"><div class="card-head"><h3>Your shortlist</h3><button class="btn sm" data-act="addVenue">${ic('plus')} Add</button></div>
      ${v.shortlist.length ? v.shortlist.map(x => `<div class="list-item" style="align-items:flex-start"><div class="grow"><div class="t">${esc(x.name)}</div><div class="tiny muted">${esc(x.kind || '')}${x.address ? ' · ' + esc(x.address) : ''}</div>${x.notes ? `<div class="small" style="margin-top:4px">${esc(x.notes)}</div>` : ''}<div class="row" style="margin-top:6px;gap:6px"><span class="pill ${x.status === 'Visited' ? 'accent' : x.status === 'Booked' ? 'good' : ''}">${esc(x.status || 'To visit')}</span>${x.price ? `<span class="pill">${money(x.price)}</span>` : ''}</div></div><div class="row" style="flex-direction:column;gap:2px"><button class="icon-btn" data-act="openLink" data-url="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.name + ' ' + (x.address || ''))}" title="Directions">${ic('pin')}</button><button class="icon-btn" data-act="editVenue" data-id="${x.id}">${ic('edit')}</button><button class="icon-btn del" data-act="delVenue" data-id="${x.id}">${ic('trash')}</button></div></div>`).join('') : '<div class="small muted">Spotted something on the map? Add it here with your notes, price and visit status.</div>'}
    </div>
  </div>`;
}
function venueForm(x = {}) {
  return `<div class="modal-head"><h2>${x.id ? 'Edit place' : 'Add to shortlist'}</h2><button class="icon-btn" data-act="closeModal">${ic('x')}</button></div>
  <div class="modal-body grid g2">
    <label class="field">Name<input type="text" name="name" value="${esc(x.name)}"></label>
    <label class="field">Type<select name="kind">${opt(PLACE_KINDS, x.kind || S.venues.kind)}</select></label>
    <label class="field spanall">Address / area<input type="text" name="address" value="${esc(x.address || S.venues.location)}"></label>
    <label class="field">Price quote<input type="number" name="price" value="${x.price ?? ''}"></label>
    <label class="field">Status<select name="status">${opt(['To visit', 'Visited', 'Booked', 'Not for us'], x.status)}</select></label>
    <label class="field spanall">Notes (capacity, parking, what you liked)<textarea name="notes">${esc(x.notes)}</textarea></label>
  </div><div class="modal-foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="saveVenue" data-id="${x.id || ''}">Save</button></div>`;
}

// ======================= STUDIO (premium upsell) =======================
function viewStudio() {
  const premium = LICENSE.state === 'active' && (LICENSE.edition === 'premium' || LICENSE.edition === 'owner');
  const feat = (icon, t, d) => `<div class="feature"><div class="ico">${ic(icon)}</div><div><b>${t}</b><div class="small muted" style="margin-top:3px;line-height:1.5">${d}</div></div></div>`;
  return `<div class="studio-hero" style="margin-bottom:20px"><div class="small" style="text-transform:uppercase;letter-spacing:1.2px;font-weight:700;opacity:.85">${premium ? 'Premium · Active' : 'Premium add-on'}</div><h1 style="margin:6px 0 8px">Website & Invitation Studio</h1><p style="margin:0;max-width:560px;line-height:1.6;opacity:.92">Your own wedding website on your own domain, with online RSVP, plus matching invitation and save-the-date graphics - designed for you, in your theme and with your logo.</p>
    <div class="row" style="margin-top:18px">${premium ? `<button class="btn lg" data-act="openLink" data-url="${esc(VOW_CONFIG.studioRequestUrl)}">${ic('sparkle')} Start my website & invitation</button>` : `<button class="btn lg" data-act="openLink" data-url="${esc(VOW_CONFIG.upgradeUrl)}">${ic('lock')} Upgrade to Premium</button><button class="btn lg ghost" style="color:inherit" data-act="showActivate">I have a Premium code</button>`}</div></div>
  <div class="grid g2">
    <div class="card grid" style="gap:18px">${feat('globe', 'Wedding website with your own domain', 'e.g., www.anaandmark.com - story, schedule, venue map, attire guide, FAQs and gallery.')}${feat('check', 'Online RSVP with unique codes', 'Guests confirm with the RSVP codes already in your Wedstra guest list.')}${feat('image', 'Invitation & save-the-date graphics', 'Printable and phone-friendly designs that match your color theme.')}</div>
    <div class="card grid" style="gap:18px">${feat('wand', 'Monogram & logo design', 'A wedding logo for your signage, mirror decals and souvenirs.')}${feat('printer', 'Signage pack', 'Welcome sign, seating chart board, table numbers and thank-you sign.')}${feat('heart', 'Done for you', 'Send your details from Wedstra; our team handles the design and setup.')}</div>
  </div>`;
}

// ---------- Gifts & Souvenirs ----------
function viewGifts() {
  const tab = fval('giftTab', 'give');
  const activeN = S.gifts.filter(g => g.status !== 'cancelled').length;
  return `
  <div class="page-head"><div class="grow"><h1>Gifts & Souvenirs ${help('Track gifts and souvenirs you give (sponsors, guests, crew) - these flow into your Budget - and keep a gift registry you can share with guests.')}</h1>
    <p>What you give out, and what you'd love to receive. Prices here feed your Budget automatically.</p></div></div>
  <div class="chips" style="margin-bottom:18px">
    <button class="chip ${tab === 'give' ? 'on' : ''}" data-act="giftTab" data-v="give">Gifts you give${activeN ? ` <span class="n">${activeN}</span>` : ''}</button>
    <button class="chip ${tab === 'registry' ? 'on' : ''}" data-act="giftTab" data-v="registry">Gift registry${S.registry.length ? ` <span class="n">${S.registry.length}</span>` : ''}</button>
  </div>
  ${tab === 'registry' ? giftRegistry() : giftGive()}`;
}
function giftGive() {
  const totB = sum(S.gifts.filter(g => g.status === 'budget'), g => num(g.price) * (num(g.qty) || 1));
  const totE = sum(S.gifts.filter(g => g.status === 'expense'), g => num(g.price) * (num(g.qty) || 1));
  const rows = S.gifts.map(g => {
    const total = num(g.price) * (num(g.qty) || 1);
    return `<tr${g.status === 'cancelled' ? ' class="muted"' : ''}>
      <td><input type="text" value="${esc(g.name)}" data-chg="giftField" data-field="name" data-id="${g.id}" placeholder="e.g., Wooden fans" style="min-width:150px"></td>
      <td><input list="giftRecips" type="text" value="${esc(g.recipient)}" data-chg="giftField" data-field="recipient" data-id="${g.id}" placeholder="For..." style="min-width:150px"></td>
      <td><input type="number" min="0" value="${g.qty ?? ''}" data-chg="giftField" data-field="qty" data-id="${g.id}" style="width:70px" placeholder="1"></td>
      <td><input type="number" min="0" value="${g.price ?? ''}" data-chg="giftField" data-field="price" data-id="${g.id}" style="width:100px" placeholder="0"></td>
      <td class="num">${total ? money(total) : '-'}</td>
      <td><select class="inline" data-chg="giftField" data-field="status" data-id="${g.id}">${opt(GIFT_STATUS, g.status || 'budget')}</select></td>
      <td class="actions"><button class="icon-btn del" data-act="delGift" data-id="${g.id}">${ic('trash')}</button></td></tr>`;
  }).join('');
  return `<datalist id="giftRecips">${GIFT_RECIPIENTS.map(r => `<option value="${esc(r)}"></option>`).join('')}</datalist>
  <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:10px">
    <div class="small muted" style="max-width:62ch">Set a status on each: <b>Budgeting</b> counts as an estimate, <b>Expense</b> as money spent, <b>Cancelled</b> is excluded. These show in your Budget under "Gifts & Souvenirs".</div>
    <button class="btn primary" data-act="addGift">${ic('plus')} Add gift</button></div>
  ${S.gifts.length ? `<div class="card"><table class="tbl"><thead><tr><th>Gift / souvenir</th><th>For</th><th>Qty</th><th>Unit price</th><th class="num">Total</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody>
    <tfoot><tr><td colspan="4">Budgeting ${money(totB)} &nbsp;+&nbsp; Expenses ${money(totE)}</td><td class="num"><b>${money(totB + totE)}</b></td><td colspan="2"></td></tr></tfoot></table></div>`
    : `<div class="card empty"><div class="big">No gifts yet</div><p>Add souvenirs for guests, and gifts for your sponsors, entourage and crew. Each one flows into your budget.</p><button class="btn primary" data-act="addGift">${ic('plus')} Add your first gift</button></div>`}`;
}
function giftRegistry() {
  const rows = S.registry.map(r => `<tr${r.reserved ? ' class="muted"' : ''}>
    <td><input type="text" value="${esc(r.name)}" data-chg="regField" data-field="name" data-id="${r.id}" placeholder="e.g., Stand mixer" style="min-width:160px"></td>
    <td><input type="number" min="0" value="${r.price ?? ''}" data-chg="regField" data-field="price" data-id="${r.id}" style="width:110px" placeholder="approx"></td>
    <td><input type="url" value="${esc(r.link)}" data-chg="regField" data-field="link" data-id="${r.id}" placeholder="https://store..." style="min-width:180px"></td>
    <td><input type="text" value="${esc(r.note)}" data-chg="regField" data-field="note" data-id="${r.id}" placeholder="Color, size..." style="min-width:120px"></td>
    <td style="text-align:center"><input type="checkbox" ${r.reserved ? 'checked' : ''} data-chg="regReserved" data-id="${r.id}" title="Mark as already received"></td>
    <td class="actions"><button class="icon-btn del" data-act="delReg" data-id="${r.id}">${ic('trash')}</button></td></tr>`).join('');
  return `
  <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:10px">
    <div class="small muted" style="max-width:60ch">A wishlist your guests can view. Save it as a page and share the link, or host it with your wedding website.</div>
    <div class="row" style="gap:6px"><button class="btn" data-act="saveRegistry">${ic('download')} Save shareable page</button><button class="btn primary" data-act="addReg">${ic('plus')} Add item</button></div></div>
  ${S.registry.length ? `<div class="card"><table class="tbl"><thead><tr><th>Item</th><th>Approx price</th><th>Where to buy</th><th>Note</th><th style="width:70px">Received</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
    : `<div class="card empty"><div class="big">Your registry is empty</div><p>Add things you'd love to receive. Guests can view the list and the store links you add.</p><button class="btn primary" data-act="addReg">${ic('plus')} Add your first item</button></div>`}`;
}

// ---------- Ceremony program ----------
function viewCeremony() {
  const c = S.ceremony; const types = Object.keys(CEREMONY_FORMATS);
  return `<div class="page-head"><div class="grow"><h1>Ceremony program ${help('Pick your type of wedding and load a suggested ceremony order, then customize it with your officiant.')}</h1>
    <p>Choose your wedding type for a suggested program order, then make it yours.</p></div></div>
  <div class="card" style="margin-bottom:16px"><div class="row" style="gap:10px;align-items:flex-end;flex-wrap:wrap">
    <label class="field" style="min-width:260px;margin:0">Type of wedding<select data-chg="ceremonyType"><option value="">Choose a format...</option>${types.map(t => `<option value="${esc(t)}" ${c.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    <button class="btn primary" data-act="loadCeremony">${ic('refresh')} Load suggested program</button>
    ${c.steps.length ? `<button class="btn" data-act="copyCeremony">${ic('copy')} Copy program</button>` : ''}
  </div><p class="small muted" style="margin:10px 0 0">Suggested orders are general starting points. Always confirm the exact order with your officiant, church or celebrant.</p></div>
  ${c.steps.length ? `<div class="card"><div class="card-head"><h3>${c.type ? esc(c.type) + ' - ' : ''}Program order</h3><button class="btn sm" data-act="addCeremonyStep">${ic('plus')} Add step</button></div>
    ${c.steps.map((s, i) => `<div class="list-item"><b class="small" style="width:24px">${i + 1}</b><input type="text" value="${esc(s.text)}" data-chg="ceremonyField" data-id="${s.id}" style="flex:1"><button class="icon-btn" data-act="moveCeremony" data-id="${s.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>▲</button><button class="icon-btn" data-act="moveCeremony" data-id="${s.id}" data-dir="1" ${i === c.steps.length - 1 ? 'disabled' : ''}>▼</button><button class="icon-btn del" data-act="delCeremony" data-id="${s.id}">${ic('x')}</button></div>`).join('')}
    <div class="row" style="margin-top:10px"><input type="text" placeholder="+ Add a step (press Enter)" data-enter="addCeremonyStep"></div></div>`
    : `<div class="card empty"><div class="big">No program yet</div><p>Pick your wedding type above and load a suggested order to get started.</p></div>`}`;
}
