// Shared by the index and full-page journal views. Only read records after unlock.
function progressLabel(project) {
  if (project.stage) return escapeHtml(project.stage);
  return project.progress == null ? "In progress" : project.progress + "%";
}

function progressBar(project) {
  if (project.progress == null) return "";
  return '<div class="bar" style="--value:' + Number(project.progress) + '%"><span></span></div>';
}

function projectHistory(project, days) {
  const byDate = new Map(days.map(day => [day.date, day.id]));
  const timeline = project.log.slice().sort((a, b) => b.date.localeCompare(a.date)).map(item => {
    const id = byDate.get(item.date);
    const label = id
      ? '<a class="history-link" href="detail.html#day:' + encodeURIComponent(id) + '">' + formatDate(item.date) + '</a>'
      : formatDate(item.date);
    const progress = item.percent == null ? "" : " · " + Number(item.percent) + "%";
    return '<li><strong>' + label + '</strong>' + progress + '<br>' + escapeHtml(item.note) + '</li>';
  }).join("");
  const last = project.log.map(entry => entry.date).sort().at(-1);
  return `
    <div class="detail-top">
      <div>
        <div class="title-line"><h2>${escapeHtml(project.name)}</h2>${categoryLabelHtml(project)}</div>
        <p class="hint">${project.overview ? escapeHtml(project.overview) : "Dated progress and milestones"}</p>
      </div>
      <div class="stage">${progressLabel(project)}</div>
    </div>
    ${progressBar(project)}
    <div class="info-grid">
      <div class="info"><span>${project.firstRecorded ? "First recorded" : "Started"}</span><strong>${formatDate(project.startDate)}</strong></div>
      <div class="info"><span>Last update</span><strong>${last ? formatDate(last) : "—"}</strong></div>
      <div class="info"><span>Records</span><strong>${project.log.length}</strong></div>
      <div class="info"><span>Finished</span><strong>${project.finishDate ? formatDate(project.finishDate) : "—"}</strong></div>
    </div>
    <div class="history-block"><h3>Progress history</h3><ul class="timeline">${timeline}</ul></div>`;
}

function journalHistory(day, days, projects) {
  const ordered = days.slice().sort((a,b) => a.date.localeCompare(b.date));
  const i = ordered.findIndex(d => d.id === day.id);
  const jump = (item, text) => item
    ? '<a class="history-link" href="detail.html#day:' + encodeURIComponent(item.id) + '">' + text + '</a>' : "";
  const projectLogs = projects.flatMap(p => p.log.filter(entry => entry.date === day.date)
    .map(entry => ({ ...entry, project: p })));
  const label = p => '<a class="history-link" href="detail.html#project:' + encodeURIComponent(p.id) + '">' + escapeHtml(p.name) + '</a>';
  const entries = day.done.map(note => {
    const entry = projectLogs.find(e => e.note === note);
    const prefix = entry ? label(entry.project) + '<br>' : "";
    return '<li>' + prefix + escapeHtml(note) + '</li>';
  }).join("");
  const extra = projectLogs.filter(item => !day.done.includes(item.note)).map(item =>
    '<li>' + label(item.project) + (item.percent == null ? "" : ' · ' + Number(item.percent) + '%') + '<br>' + escapeHtml(item.note) + '</li>'
  ).join("");
  const block = (heading, html) => html ? '<section class="history-block"><h3>' + heading + '</h3>' + html + '</section>' : "";
  return `
    <div class="detail-top">
      <div><h2>${formatDate(day.date,{ weekday:"long", month:"long", day:"2-digit", year:"numeric" })}</h2>
      <p class="hint">${escapeHtml(day.summary || "Daily entry")}</p></div>
      <nav class="day-navigation" aria-label="Journal entries">${jump(ordered[i-1],"Earlier")} ${jump(ordered[i+1],"Later")}</nav>
    </div>
    ${block(day.reconstructed ? "Work and milestones" : "What I did",entries && '<ul class="timeline">' + entries + '</ul>')}
    ${block("Project updates",extra && '<ul class="timeline">' + extra + '</ul>')}
    ${block("Plans",day.plans.length ? listHtml(day.plans) : "")}
    ${block("Thoughts",day.thoughts && '<p class="summary">' + escapeHtml(day.thoughts) + '</p>')}
    ${day.reconstructed && day.done.length ? '<p class="hint">Reconstructed from dated chats and project records · Singapore time</p>' : ""}`;
}
