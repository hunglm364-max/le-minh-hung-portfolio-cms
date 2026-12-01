(() => {
  const STORAGE_KEY = 'mhPlanningPortfolioDraft';
  const params = new URLSearchParams(window.location.search);
  let data = window.PORTFOLIO_DATA || {};
  if (params.get('preview') === '1') {
    try {
      const draft = localStorage.getItem(STORAGE_KEY);
      if (draft) data = JSON.parse(draft);
      document.getElementById('previewRibbon').hidden = false;
    } catch (error) { console.warn('Could not load local preview draft.', error); }
  }

  const $ = (id) => document.getElementById(id);
  const esc = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const setText = (id, value) => { if ($(id)) $(id).textContent = value || ''; };
  const sectionNodes = new Map(Array.from(document.querySelectorAll('[data-section]')).map(node => [node.dataset.section, node]));

  function applyDesign() {
    const design = data.design || {};
    if (design.accent) document.documentElement.style.setProperty('--accent', design.accent);
    if (design.background) document.documentElement.style.setProperty('--paper', design.background);
  }

  function renderProfile() {
    const p = data.profile || {};
    setText('navName', (p.name || 'LE MINH HUNG').toUpperCase());
    setText('footerName', (p.name || 'LE MINH HUNG').toUpperCase());
    setText('heroRole', p.role || 'MARKETING · PLANNING');
    $('heroHeadline').innerHTML = esc(p.headline || '').replace(/\n/g, '<br>').replace(/\*(.*?)\*/g, '<em>$1</em>');
    setText('heroIntro', p.intro);
    setText('availabilityText', p.availability);
    setText('heroLocation', (p.location || '').toUpperCase());
    $('aboutTitle').innerHTML = esc(p.aboutTitle || '').replace(/\*(.*?)\*/g, '<em>$1</em>');
    $('aboutBody').innerHTML = String(p.about || '').split(/\n\s*\n/).map(paragraph => `<p>${esc(paragraph)}</p>`).join('');
    setText('contactLocation', (p.location || '').toUpperCase());
    setText('contactAvailability', p.availability);
    const email = p.email || '';
    $('contactEmail').textContent = email;
    $('contactEmail').href = email ? `mailto:${esc(email)}` : '#';
    const links = [];
    if (p.linkedin) links.push(`<a href="${esc(p.linkedin)}" target="_blank" rel="noopener">LINKEDIN ↗</a>`);
    if (p.resume) links.push(`<a href="${esc(p.resume)}" target="_blank" rel="noopener">RESUME ↗</a>`);
    $('contactLinks').innerHTML = links.join('');
    document.title = `${p.name || 'Le Minh Hung'} — Planning Portfolio`;
    setText('currentYear', new Date().getFullYear());
  }

  function renderSections() {
    const main = document.querySelector('main');
    (data.sections || []).forEach((item) => {
      const node = sectionNodes.get(item.id);
      if (!node) return;
      node.hidden = item.visible === false;
      main.appendChild(node);
    });
  }

  function renderApproach() {
    $('approachList').innerHTML = (data.approach || []).map((item, index) => `
      <article class="approach-item"><span class="approach-number">${esc(item.number || String(index + 1).padStart(2,'0'))}</span><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p></article>
    `).join('');
  }

  const visualLabels = {sunplay:'SUNPLAY',uef:'UEF',commerce:'E-COMMERCE',sihub:'SIHUB'};
  function renderProjects() {
    $('projectGrid').innerHTML = (data.projects || []).filter(item => item.visible !== false).map((item, index) => {
      const visual = ['sunplay','uef','commerce','sihub'].includes(item.visual) ? item.visual : 'sunplay';
      const bg = item.coverImage ? `style="background-image:linear-gradient(#1d1c1a25,#1d1c1a25),url('${esc(item.coverImage)}');background-size:cover;background-position:center"` : '';
      return `<article class="project-card" role="button" tabindex="0" data-project-id="${esc(item.id)}" aria-label="Open ${esc(item.title)}">
        <div class="project-visual ${visual}" ${bg}><span class="cover-index">CASE / ${String(index + 1).padStart(2,'0')}</span><span class="cover-type">${esc(item.category || item.type || 'PROJECT')}</span><span class="cover-title">${esc(item.coverTitle || visualLabels[visual])}</span><span class="cover-orb"></span><span class="cover-stripe"></span></div>
        <div class="project-meta"><span>${esc(item.category || item.type || 'PROJECT')}</span><span>${esc(item.year || '')}</span></div>
        <h3>${esc(item.title)}</h3><p>${esc(item.summary)}</p>
        <div class="tag-row">${(item.tags || []).slice(0,4).map(tag => `<span class="tag">${esc(tag)}</span>`).join('')}</div>
      </article>`;
    }).join('');
    document.querySelectorAll('[data-project-id]').forEach(card => {
      const open = () => openProject(card.dataset.projectId);
      card.addEventListener('click', open);
      card.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } });
    });
  }

  function openProject(id) {
    const item = (data.projects || []).find(project => project.id === id);
    if (!item) return;
    const modal = $('projectModal');
    const visual = ['sunplay','uef','commerce','sihub'].includes(item.visual) ? item.visual : 'sunplay';
    const sections = [
      ['THE CHALLENGE', item.challenge], ['AUDIENCE / INSIGHT', item.insight], ['STRATEGIC DIRECTION', item.strategy], ['PLANNING & EXECUTION', item.execution], ['REFLECTION', item.reflection]
    ].filter(row => row[1]);
    $('modalContent').innerHTML = `<div class="modal-kicker">${esc(item.category || item.type || 'PROJECT')} · ${esc(item.year || '')}</div><h2 class="modal-title" id="modalTitle">${esc(item.title)}</h2><p class="modal-summary">${esc(item.summary)}</p><div class="modal-cover ${visual}">${esc(item.coverTitle || visualLabels[visual])}</div>${sections.map(row => `<section class="modal-section"><h3>${esc(row[0])}</h3><p>${esc(row[1])}</p></section>`).join('')}<div class="tag-row">${(item.tags || []).map(tag => `<span class="tag">${esc(tag)}</span>`).join('')}</div>`;
    modal.classList.add('is-open'); modal.setAttribute('aria-hidden','false'); document.body.style.overflow = 'hidden';
  }

  function closeProject() {
    $('projectModal').classList.remove('is-open'); $('projectModal').setAttribute('aria-hidden','true'); document.body.style.overflow = '';
  }

  function renderExperience() {
    $('experienceList').innerHTML = (data.experience || []).filter(item => item.visible !== false).map(item => `
      <article class="experience-item"><div class="experience-period">${esc(item.period || '')}</div><div><h3>${esc(item.role || '')}</h3><p class="experience-org">${esc(item.organisation || '')}</p><p class="experience-desc">${esc(item.description || '')}</p><span class="experience-kind">${esc(item.kind || 'Experience')}</span></div></article>
    `).join('');
  }

  function renderCapabilities() {
    const c = data.capabilities || {};
    const columns = [
      ['01','Strategic thinking',c.strategy || []],
      ['02','Planning & delivery',c.execution || []],
      ['03','Tools',c.tools || []]
    ];
    $('capabilityGrid').innerHTML = columns.map(column => `<div class="capability-column"><span class="cap-index">${column[0]} / CAPABILITY</span><h3>${esc(column[1])}</h3><ul>${column[2].map(value => `<li>${esc(value)}</li>`).join('')}</ul></div>`).join('');
  }

  document.querySelectorAll('[data-close-modal]').forEach(button => button.addEventListener('click', closeProject));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeProject(); });
  applyDesign(); renderProfile(); renderSections(); renderApproach(); renderProjects(); renderExperience(); renderCapabilities();
})();
