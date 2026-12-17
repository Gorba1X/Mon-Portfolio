"use strict";

/* =========================================================
   OUTILS
   ========================================================= */
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

// Vrai si la personne a désactivé les animations dans son système
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* =========================================================
   1. ÉCRAN DE CHARGEMENT : compteur 00 → 100
   ========================================================= */
function initLoader() {
  const loader = $("#loader");
  const counter = $("#loaderCount");

  // Si le loader n'existe pas, on affiche directement le site
  if (!loader || !counter) {
    document.body.classList.add("is-loaded");
    return;
  }

  const duration = reduceMotion ? 200 : 1600;
  const start = performance.now();
  document.body.classList.add("no-scroll");

  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);         // ralentit vers la fin
    counter.textContent = String(Math.round(eased * 100)).padStart(2, "0");

    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      loader.classList.add("is-hidden");                  // le rideau monte
      document.body.classList.remove("no-scroll");
      document.body.classList.add("is-loaded");           // déclenche l'entrée du Hero
    }
  }
  requestAnimationFrame(tick);
}

/* =========================================================
   2. NAVBAR : fond au scroll + lien actif
   ========================================================= */
function initNavbar() {
  const navbar = $("#navbar");

  const onScroll = () => navbar.classList.toggle("is-scrolled", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Met en évidence le lien de la section actuellement visible
  const links = $$(".navbar__link");
  const sections = $$("main section[id]");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) =>
          link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`)
        );
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }   // la section au milieu de l'écran est la "courante"
  );
  sections.forEach((section) => observer.observe(section));
}

/* =========================================================
   3. MENU MOBILE (burger)
   ========================================================= */
function initMobileMenu() {
  const burger = $("#burger");
  const menu = $("#navMenu");

  function setMenu(open) {
    burger.classList.toggle("is-open", open);
    menu.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    document.body.classList.toggle("no-scroll", open);
  }

  burger.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));

  // Le menu se ferme quand on clique sur un lien
  $$(".navbar__link").forEach((link) => link.addEventListener("click", () => setMenu(false)));

  // ... ou avec la touche Échap
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
  });
}

/* =========================================================
   4. APPARITION AU SCROLL
   ========================================================= */
function initReveal() {
  const targets = $$(
    ".section__title, .about__photo, .about__content, .timeline__item, .carousel, " +
    ".skill, .marquee, .exp-card, .project__badge, .project__intro, .project__visual, " +
    ".project__summary, .architecture__block, " +
    ".project__box, .contact__intro, .contact__form-wrap, .contact__lead, " +
    ".contact__mail, .contact__form"
  );

  // Décalage entre frères : le 1er apparaît tout de suite, le 2e un peu après...
  targets.forEach((el) => {
    const siblings = [...el.parentElement.children].filter((child) => targets.includes(child));
    el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 5) * 0.09}s`;
    el.classList.add("reveal");
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add("is-visible");
        observer.unobserve(el);

        // Une fois l'animation finie, on retire les classes pour que
        // les effets de survol d'origine (cartes, boutons) reprennent la main
        setTimeout(() => {
          el.classList.remove("reveal", "is-visible");
          el.style.transitionDelay = "";
        }, 1500);
      });
    },
    { threshold: 0.12 }
  );
  targets.forEach((el) => observer.observe(el));
}

/* =========================================================
   5. COMPTEURS ANIMÉS (section À propos)
   ========================================================= */
function initCounters() {
  const counters = $$("[data-count]");

  function animate(el) {
    const target = Number(el.dataset.count);
    const duration = reduceMotion ? 1 : 1400;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      el.textContent = Math.round((1 - Math.pow(1 - progress, 3)) * target);
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animate(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.6 }
  );
  counters.forEach((el) => observer.observe(el));
}

/* =========================================================
   6. BARRES DE COMPÉTENCES
   ========================================================= */
function initSkillBars() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        // Le CSS anime la largeur de 0 jusqu'au pourcentage indiqué
        entry.target.style.width = `${entry.target.dataset.level}%`;
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.5 }
  );
  $$(".skill__fill").forEach((bar) => observer.observe(bar));
}

/* =========================================================
   7. CARROUSEL DES CERTIFICATIONS
   ========================================================= */
function initCarousel() {
  const track = $("#certTrack");
  const prev = $("#certPrev");
  const next = $("#certNext");
  const index = $("#certIndex");
  const cards = $$(".cert-card", track);
  if (!track || cards.length === 0) return;

  // Largeur d'une carte + l'espace entre deux cartes
  const stepSize = () => cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).gap || 0);
  const atEnd = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;

  function updateIndex() {
    const current = atEnd() ? cards.length : Math.round(track.scrollLeft / stepSize()) + 1;
    index.textContent = `${Math.min(current, cards.length)} / ${cards.length}`;
  }

  next.addEventListener("click", () => {
    // À la dernière carte, on revient à la première
    if (atEnd()) track.scrollTo({ left: 0, behavior: "smooth" });
    else track.scrollBy({ left: stepSize(), behavior: "smooth" });
  });
  prev.addEventListener("click", () => track.scrollBy({ left: -stepSize(), behavior: "smooth" }));

  let ticking = false;
  track.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { updateIndex(); ticking = false; });
  }, { passive: true });

  updateIndex();
}

/* =========================================================
   8. BOUTONS MAGNÉTIQUES (ordinateur uniquement)
   ========================================================= */
function initMagneticButtons() {
  const hasMouse = window.matchMedia("(pointer: fine)").matches;
  if (!hasMouse || reduceMotion) return;

  $$(".btn").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;   // le bouton "suit" la souris
    });
    btn.addEventListener("mouseleave", () => { btn.style.transform = ""; });
  });
}

/* =========================================================
   9. FORMULAIRE DE CONTACT
   Site statique (sans serveur) : on ouvre le logiciel de mail
   de la personne avec le message déjà rempli.
   ========================================================= */
function initContactForm() {
  const form = $("#contactForm");
  const status = document.createElement("p");
  status.className = "form-status";
  status.setAttribute("role", "status");
  form.appendChild(status);

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = $("#name").value.trim();
    const email = $("#email").value.trim();
    const message = $("#message").value.trim();

    if (!name || !email || !message) {
      status.textContent = "Remplis tous les champs avant d'envoyer.";
      status.className = "form-status is-error";
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      status.textContent = "L'adresse e-mail n'est pas valide.";
      status.className = "form-status is-error";
      return;
    }

    const subject = encodeURIComponent(`Contact portfolio — ${name}`);
    const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
    window.location.href = `mailto:sibsamuel112@gmail.com?subject=${subject}&body=${body}`;

    status.textContent = "Ton application de mail s'ouvre. Il ne reste qu'à envoyer.";
    status.className = "form-status is-ok";
    form.reset();
  });
}
/* =========================================================
   10. AGRANDISSEMENT DES CERTIFICATS (lightbox)
   ========================================================= */
function initLightbox() {
  const box = $("#lightbox");
  const img = $("#lightboxImg");
  const close = $("#lightboxClose");
  if (!box) return;

  let lastFocus = null;     // pour rendre le focus au bouton d'origine à la fermeture

  function open(src, alt) {
    lastFocus = document.activeElement;
    img.src = src;
    img.alt = alt;
    box.hidden = false;
    document.body.classList.add("no-scroll");
    close.focus();
  }

  function hide() {
    box.hidden = true;
    img.removeAttribute("src");
    document.body.classList.remove("no-scroll");
    if (lastFocus) lastFocus.focus();
  }

  $$(".cert-card__img").forEach((btn) =>
    btn.addEventListener("click", () => open(btn.dataset.full, $("img", btn).alt))
  );
  close.addEventListener("click", hide);
  box.addEventListener("click", (e) => { if (e.target === box) hide(); });   // clic à côté de l'image
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) hide(); });
}

/* =========================================================
   LANCEMENT : on démarre tout quand la page est prête
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  initLoader();
  initNavbar();
  initMobileMenu();
  initReveal();
  initCounters();
  initSkillBars();
  initCarousel();
  initMagneticButtons();
  initContactForm();
});
