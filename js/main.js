/* ==========================================================================
   RENI ROY — PORTFOLIO INTERACTIONS
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initScrollSpy();

    if (typeof projectsData !== 'undefined') {
        renderPortfolioCards('all');
        initPortfolioFilters();
        initModalController();
        checkUrlParams();
    }

    initSkillsFilter();
    initScrollReveal();
    initContactForm();
    initScrollTop();
    initImageViewer();
});

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Small helper: escape text before inserting into HTML strings */
function esc(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/* --------------------------------------------------------------------------
   Navigation & mobile drawer
   -------------------------------------------------------------------------- */
function initNavigation() {
    const navbar = document.querySelector('.navbar');
    const openBtn = document.querySelector('.mobile-menu-btn');
    const closeBtn = document.querySelector('.close-menu-btn');
    const mobileMenu = document.querySelector('.mobile-menu');

    if (navbar) {
        const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 20);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
    }

    if (!mobileMenu) return;

    const setOpen = (open) => {
        mobileMenu.classList.toggle('open', open);
        document.body.style.overflow = open ? 'hidden' : '';
        if (openBtn) openBtn.setAttribute('aria-expanded', String(open));
    };

    if (openBtn) openBtn.addEventListener('click', () => setOpen(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));
    mobileMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileMenu.classList.contains('open')) setOpen(false);
    });
}

/* Highlights the nav link of the section currently in view */
function initScrollSpy() {
    const links = document.querySelectorAll('.nav-link[href^="#"], .mobile-nav-link[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;

    const ids = [...new Set([...links].map(l => l.getAttribute('href').slice(1)))];
    const sections = ids.map(id => document.getElementById(id)).filter(Boolean);

    const setActive = (id) => {
        links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === `#${id}`));
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) setActive(entry.target.id);
        });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(s => observer.observe(s));

    // Clear the highlight while the hero is in view
    const hero = document.getElementById('top');
    if (hero) {
        new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) setActive(null);
        }, { rootMargin: '-45% 0px -50% 0px' }).observe(hero);
    }
}

/* --------------------------------------------------------------------------
   Portfolio cards & filtering
   -------------------------------------------------------------------------- */
function getVideoId(visual) {
    if (visual.videoId) return visual.videoId;
    if (!visual.video) return '';
    return visual.video.split('/').pop().split('?')[0];
}

function isMotionProject(project) {
    return project.category === 'motion' || project.isMotionShowcase;
}

function cardLayout(index, total) {
    // Pattern: wide, two cards, wide (reversed), two cards ...
    if (total === 1) return { featured: true, reversed: false };
    const featured = index % 3 === 0 && !(index === total - 1 && total % 3 === 2);
    return { featured, reversed: featured && (index / 3) % 2 === 1 };
}

/* Secondary badge, hidden when it just repeats the category */
function badgeChip(project) {
    if (!project.badge || project.categoryName.toLowerCase().includes(project.badge.toLowerCase())) return '';
    return `<span class="chip chip-muted">${esc(project.badge)}</span>`;
}

function renderPortfolioCards(filter = 'all') {
    const grid = document.querySelector('.portfolio-grid');
    if (!grid) return;

    const projects = filter === 'all'
        ? projectsData
        : projectsData.filter(p => p.category === filter);

    grid.innerHTML = '';

    projects.forEach((project, index) => {
        const motion = isMotionProject(project);
        const { featured, reversed } = cardLayout(index, projects.length);

        const badge = badgeChip(project);

        const count = motion && project.visuals
            ? `${project.visuals.length} reels`
            : project.sections
                ? `${project.sections.reduce((n, s) => n + s.items.length, 0)} pieces`
                : project.visuals && project.visuals.length > 1
                    ? `${project.visuals.length} screens`
                    : '';

        const highlights = featured && project.features && project.features.length
            ? `<div class="work-highlight">
                   <div class="work-highlight-label">Highlights</div>
                   <ul>${project.features.slice(0, 2).map(f => `<li><i class="ph ph-check-circle"></i>${esc(f)}</li>`).join('')}</ul>
               </div>`
            : '';

        const card = document.createElement('article');
        card.className = `work-card${featured ? ' is-featured' : ''}${reversed ? ' is-reversed' : ''}`;
        card.style.setProperty('--i', index);
        card.dataset.id = project.id;
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', `Open project: ${project.title}`);

        card.innerHTML = `
            <div class="work-media">
                <div class="work-media-inner">
                    <img src="${esc(project.image)}" alt="${esc(project.title)}" loading="lazy">
                </div>
            </div>
            <div class="work-body">
                <div class="work-meta">
                    <span class="chip">${esc(project.categoryName)}</span>
                    ${badge}
                </div>
                <h3 class="work-title">${esc(project.title)}</h3>
                <p class="work-desc">${esc(project.shortDesc)}</p>
                ${highlights}
                <div class="tag-row">
                    ${project.tools.map(tool => `<span class="tag">${esc(tool)}</span>`).join('')}
                </div>
                <div class="work-footer">
                    <span class="link-arrow">${motion ? 'Watch reels' : 'View project'} <i class="ph ph-arrow-up-right"></i></span>
                    ${count ? `<span class="work-count">${count}</span>` : ''}
                </div>
            </div>
        `;

        const open = () => openProjectModal(project.id, card);
        card.addEventListener('click', open);
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                open();
            }
        });

        grid.appendChild(card);
    });
}

function initPortfolioFilters() {
    const grid = document.querySelector('.portfolio-grid');
    const buttons = document.querySelectorAll('.filter-btn[data-filter]');

    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.classList.contains('active')) return;
            buttons.forEach(b => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-selected', String(b === btn));
            });

            const filter = btn.dataset.filter;
            if (prefersReducedMotion || !grid) {
                renderPortfolioCards(filter);
                return;
            }
            grid.classList.add('is-switching');
            setTimeout(() => {
                renderPortfolioCards(filter);
                grid.classList.remove('is-switching');
            }, 180);
        });
    });
}

/* --------------------------------------------------------------------------
   Project modal
   -------------------------------------------------------------------------- */
let lastFocusedCard = null;

function initModalController() {
    const overlay = document.getElementById('projectModal');
    const closeBtn = document.querySelector('.modal-close-btn');
    if (!overlay) return;

    if (closeBtn) closeBtn.addEventListener('click', closeProjectModal);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeProjectModal();
    });
    document.addEventListener('keydown', (e) => {
        const viewerOpen = document.getElementById('image-viewer')?.classList.contains('active');
        if (e.key === 'Escape' && overlay.classList.contains('active') && !viewerOpen) {
            closeProjectModal();
        }
    });
}

function buildMotionTheater(project) {
    const first = project.visuals[0];
    const firstId = getVideoId(first);

    return `
        <div class="motion-theater-container">
            <div class="motion-player-wrapper">
                <iframe id="activeMotionPlayer"
                        src="https://www.youtube.com/embed/${esc(firstId)}?autoplay=1&rel=0"
                        title="${esc(first.title)}"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowfullscreen></iframe>
            </div>

            <div class="active-video-details">
                <div class="active-video-info">
                    <div class="active-video-badge-row">
                        <span class="chip" id="activeVideoBadge">${esc(first.badge || 'Featured Reel')}</span>
                        <span class="chip chip-muted" id="activeVideoTag">${esc(first.tag || 'Motion Graphics')}</span>
                    </div>
                    <h3 class="active-video-title" id="activeVideoTitle">${esc(first.title)}</h3>
                    <p class="active-video-desc" id="activeVideoDesc">${esc(first.desc || '')}</p>
                    <div class="active-video-tools" id="activeVideoTools">
                        ${(first.tools || ['After Effects', 'Premiere Pro']).map(t => `<span class="tag">${esc(t)}</span>`).join('')}
                    </div>
                </div>
                <a id="activeVideoYoutubeLink" href="https://www.youtube.com/watch?v=${esc(firstId)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">
                    <i class="ph ph-youtube-logo"></i> Watch on YouTube
                </a>
            </div>

            <div class="motion-playlist-header">
                <h4><i class="ph ph-film-strip"></i> Select Motion Reel (${project.visuals.length} Videos)</h4>
                <span class="playlist-tip">Click any reel below to play instantly</span>
            </div>

            <div class="motion-playlist-grid">
                ${project.visuals.map((v, idx) => `
                    <button class="playlist-card${idx === 0 ? ' active' : ''}" data-video-id="${esc(getVideoId(v))}" data-index="${idx}" aria-label="Play ${esc(v.title)}">
                        <div class="playlist-card-badge">
                            <span class="reel-number">${String(idx + 1).padStart(2, '0')}</span>
                            <span class="reel-tag">${esc(v.badge || 'Reel')}</span>
                        </div>
                        <div class="playlist-card-content">
                            <h5 class="playlist-card-title">${esc(v.title)}</h5>
                            <p class="playlist-card-desc">${esc(v.tag || '')}</p>
                        </div>
                        <span class="playlist-play-icon"><i class="ph-fill ph-play"></i></span>
                    </button>
                `).join('')}
            </div>
        </div>
    `;
}

function buildSections(project) {
    return `
        <div class="project-sections-container">
            ${project.sections.map(sec => `
                <div class="project-details">
                    <div class="project-details-header">
                        <h3>${esc(sec.title)}</h3>
                        <span class="gallery-count-pill">${sec.items.length} ${sec.items.length === 1 ? 'Design' : 'Designs'}</span>
                    </div>
                    <div class="${esc(sec.layout || 'grid-gallery')}">
                        ${sec.items.map(item => `
                            <img src="${esc(item.img)}" alt="${esc(item.alt || item.title || 'Graphic Design')}" data-title="${esc(item.title || sec.title)}" loading="lazy" />
                        `).join('')}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function buildGallery(project) {
    return `
        <div class="modal-gallery-grid">
            ${project.visuals.map(v => `
                <figure class="modal-gallery-item">
                    <img src="${esc(v.img)}" alt="${esc(v.title || project.title)}" data-title="${esc(v.title || project.title)}" loading="lazy">
                    ${v.title ? `<figcaption class="gallery-caption">${esc(v.title)}</figcaption>` : ''}
                </figure>
            `).join('')}
        </div>
    `;
}

function openProjectModal(projectId, triggerEl) {
    const project = projectsData.find(p => p.id === projectId || (p.aliases && p.aliases.includes(projectId)));
    if (!project) return;

    const overlay = document.getElementById('projectModal');
    const modalBody = document.getElementById('modalContent');
    if (!overlay || !modalBody) return;

    lastFocusedCard = triggerEl || null;

    const hasVideos = project.visuals && project.visuals.some(v => v.videoId || v.videoUrl || v.video);
    let mediaHTML = '';

    if (hasVideos) {
        mediaHTML = buildMotionTheater(project);
    } else if (project.sections && project.sections.length) {
        mediaHTML = buildSections(project);
    } else if (project.youtubeId) {
        mediaHTML = `
            <div class="modal-media-wrapper">
                <iframe src="https://www.youtube.com/embed/${esc(project.youtubeId)}?autoplay=1&rel=0"
                        title="${esc(project.title)}"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowfullscreen></iframe>
            </div>`;
    } else if (project.visuals && project.visuals.length) {
        mediaHTML = buildGallery(project);
    }

    const pipelineHTML = project.pipeline && project.pipeline.length
        ? `<div class="modal-pipeline-section">
               <h4 class="modal-section-title">Motion Production Pipeline</h4>
               <div class="pipeline-grid">
                   ${project.pipeline.map(step => `
                       <div class="pipeline-step-card card">
                           <div class="pipeline-step-header">
                               <span class="pipeline-step-num">${esc(step.step)}</span>
                               <h5 class="pipeline-step-title">${esc(step.title)}</h5>
                           </div>
                           <p class="pipeline-step-desc">${esc(step.desc)}</p>
                       </div>`).join('')}
               </div>
           </div>`
        : '';

    modalBody.innerHTML = `
        <div class="modal-header-meta">
            <div class="work-meta">
                <span class="chip">${esc(project.categoryName)}</span>
                ${badgeChip(project)}
            </div>
            <h2 class="modal-title" id="modalTitle">${esc(project.title)}</h2>
            <p class="modal-subtitle">${esc(project.subtitle)}</p>
        </div>

        ${mediaHTML}

        <div class="modal-body-content">
            <div class="modal-desc-col">
                <h3 class="modal-section-title">Project Overview</h3>
                <p class="modal-overview">${esc(project.fullDesc)}</p>
                ${pipelineHTML}
                <h4 class="modal-section-title">Key Highlights & Deliverables</h4>
                <ul class="modal-features-list">
                    ${project.features.map(f => `<li><i class="ph ph-check-circle"></i> ${esc(f)}</li>`).join('')}
                </ul>
            </div>

            <aside class="modal-specs-card">
                <div class="spec-group">
                    <div class="spec-label">Domain Category</div>
                    <div class="spec-value">${esc(project.categoryName)}</div>
                </div>
                <div class="spec-group">
                    <div class="spec-label">Tools & Software</div>
                    <div class="tag-row">
                        ${project.tools.map(t => `<span class="tag">${esc(t)}</span>`).join('')}
                    </div>
                </div>
                <div class="spec-group">
                    <div class="spec-label">Experience Context</div>
                    <div class="spec-value">Kyurius Tech Studios</div>
                </div>
            </aside>
        </div>
    `;
    overlay.setAttribute('aria-labelledby', 'modalTitle');

    if (hasVideos) bindPlaylist(project, modalBody);

    overlay.classList.add('active');
    overlay.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    const closeBtn = overlay.querySelector('.modal-close-btn');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
}

function bindPlaylist(project, root) {
    const cards = root.querySelectorAll('.playlist-card');
    const player = root.querySelector('#activeMotionPlayer');
    const titleEl = root.querySelector('#activeVideoTitle');
    const badgeEl = root.querySelector('#activeVideoBadge');
    const tagEl = root.querySelector('#activeVideoTag');
    const descEl = root.querySelector('#activeVideoDesc');
    const toolsEl = root.querySelector('#activeVideoTools');
    const ytLink = root.querySelector('#activeVideoYoutubeLink');

    cards.forEach(card => {
        card.addEventListener('click', () => {
            cards.forEach(c => c.classList.toggle('active', c === card));

            const data = project.visuals[parseInt(card.dataset.index, 10)];
            const vidId = card.dataset.videoId;

            if (player) {
                player.src = `https://www.youtube.com/embed/${vidId}?autoplay=1&rel=0`;
                player.title = data.title;
            }
            if (titleEl) titleEl.textContent = data.title;
            if (badgeEl) badgeEl.textContent = data.badge || 'Reel';
            if (tagEl) tagEl.textContent = data.tag || 'Motion Graphics';
            if (descEl) descEl.textContent = data.desc || '';
            if (ytLink) ytLink.href = `https://www.youtube.com/watch?v=${vidId}`;
            if (toolsEl && data.tools) {
                toolsEl.innerHTML = data.tools.map(t => `<span class="tag">${esc(t)}</span>`).join('');
            }
        });
    });
}

function closeProjectModal() {
    const overlay = document.getElementById('projectModal');
    if (!overlay) return;
    overlay.classList.remove('active');
    document.body.style.overflow = '';

    // Clear content after the fade so embedded videos stop playing
    const modalBody = document.getElementById('modalContent');
    setTimeout(() => {
        if (modalBody && !overlay.classList.contains('active')) modalBody.innerHTML = '';
    }, 300);

    if (lastFocusedCard) lastFocusedCard.focus({ preventScroll: true });
}

function checkUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const projectId = params.get('id') || params.get('project');
    if (projectId) setTimeout(() => openProjectModal(projectId), 350);
}

/* --------------------------------------------------------------------------
   Skills filter
   -------------------------------------------------------------------------- */
function initSkillsFilter() {
    const buttons = document.querySelectorAll('.skill-filter-btn');
    const grid = document.querySelector('.skills-grid');
    const groups = document.querySelectorAll('.skill-group');
    if (!buttons.length || !grid) return;

    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.skillGroup;
            buttons.forEach(b => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-selected', String(b === btn));
            });
            grid.classList.toggle('is-filtered', target !== 'all');
            groups.forEach(g => {
                g.hidden = target !== 'all' && g.dataset.group !== target;
            });
        });
    });
}

/* --------------------------------------------------------------------------
   Scroll reveal
   -------------------------------------------------------------------------- */
function initScrollReveal() {
    const elements = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || prefersReducedMotion) {
        elements.forEach(el => el.classList.add('active'));
        return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    elements.forEach(el => observer.observe(el));
}

/* --------------------------------------------------------------------------
   Contact form — composes an email in the visitor's mail app
   -------------------------------------------------------------------------- */
function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const note = document.getElementById('formNote');
    const defaultNote = note ? note.textContent : '';
    const RECIPIENT = 'reniroy649@gmail.com';

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const name = form.formName.value.trim();
        const email = form.formEmail.value.trim();
        const subject = form.formSubject.value.trim();
        const message = form.formMessage.value.trim();

        const body = `${message}\n\n— ${name}\n${email}`;
        window.location.href =
            `mailto:${RECIPIENT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        if (note) {
            note.textContent = 'Your email app should open with the message ready. If it didn’t, email reniroy649@gmail.com directly.';
            note.classList.add('is-success');
            setTimeout(() => {
                note.textContent = defaultNote;
                note.classList.remove('is-success');
            }, 8000);
        }
    });
}

function initScrollTop() {
    const btn = document.getElementById('scrollTop');
    if (btn) btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' }));
}

/* --------------------------------------------------------------------------
   Lightbox
   -------------------------------------------------------------------------- */
function initImageViewer() {
    const viewer = document.getElementById('image-viewer');
    const fullImage = document.getElementById('full-image');
    const caption = document.getElementById('image-viewer-caption');
    const closeBtn = viewer ? viewer.querySelector('.close') : null;
    if (!viewer || !fullImage) return;

    const selector = '.project-details img, .modal-gallery-item img';

    document.addEventListener('click', (e) => {
        const img = e.target.closest(selector);
        if (!img) return;

        const title = img.dataset.title || img.alt || '';
        fullImage.src = img.getAttribute('src');
        fullImage.alt = title || 'Enlarged design preview';
        if (caption) caption.textContent = title && title !== 'Poster Design' ? title : '';

        viewer.classList.add('active');
        document.body.style.overflow = 'hidden';
        if (closeBtn) closeBtn.focus({ preventScroll: true });
    });

    const closeViewer = () => {
        viewer.classList.remove('active');
        const projectModal = document.getElementById('projectModal');
        if (!projectModal || !projectModal.classList.contains('active')) {
            document.body.style.overflow = '';
        }
    };

    if (closeBtn) closeBtn.addEventListener('click', closeViewer);
    viewer.addEventListener('click', (e) => {
        if (e.target === viewer) closeViewer();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && viewer.classList.contains('active')) closeViewer();
    });
}
