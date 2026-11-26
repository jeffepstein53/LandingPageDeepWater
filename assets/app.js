(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)');
  var large = window.matchMedia('(min-width: 1100px)');
  var racine = document.documentElement;
  var peutObserver = 'IntersectionObserver' in window;

  function quandVu(el, fn, seuil) {
    if (!el) return;
    if (!peutObserver) { fn(); return; }
    var o = new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { o.disconnect(); fn(); }
    }, { threshold: seuil || 0.25 });
    o.observe(el);
  }

  /* ---------- globe ---------- */
  var globe = window.DWGlobe && window.DWGlobe($('#globe'), [
    { nom: 'Fed', taux: '4.00%', lat: 38.9, lon: -77.0 },
    { nom: 'BCE', taux: '2.50%', lat: 50.1, lon: 8.7 },
    { nom: 'BoE', taux: '4.00%', lat: 53.4, lon: -2.2 },
    { nom: 'BoJ', taux: '1.25%', lat: 35.7, lon: 139.7 },
    { nom: 'BNS', taux: '0.00%', lat: 45.6, lon: 7.4 },
    { nom: 'BdC', taux: '2.50%', lat: 47.6, lon: -76.9 },
    { nom: 'RBA', taux: '4.85%', lat: -33.9, lon: 151.2 },
    { nom: 'RBNZ', taux: '2.75%', lat: -41.3, lon: 174.8 }
  ]);

  /* ---------- en-tête : horloge UTC et progression ---------- */
  function utc() {
    var d = new Date();
    $('#utc').textContent = 'UTC ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
  }
  utc(); setInterval(utc, 15000);

  /* ---------- bandeau : la liste est doublée pour boucler sans coupure ---------- */
  var piste = $('#piste');
  $$('li', piste).forEach(function (li) {
    var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.classList.add('double'); piste.appendChild(c);
  });

  /* ---------- poussière dorée ---------- */
  (function () {
    var t = $('#poussiere'), c = t.getContext('2d');
    if (!c) return;
    var grains = [], l, h, boucle = 0, avant = 0;
    function semer() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      l = window.innerWidth; h = window.innerHeight;
      t.width = l * dpr; t.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = l < 700 ? 34 : 80;
      grains = [];
      for (var i = 0; i < n; i++) grains.push({ x: Math.random() * l, y: Math.random() * h, r: 0.5 + Math.random() * 1.4, v: 4 + Math.random() * 12, p: Math.random() * 6.3 });
    }
    function pas(m) {
      boucle = 0;
      var dt = Math.min(0.05, (m - avant) / 1000 || 0); avant = m;
      c.clearRect(0, 0, l, h);
      c.fillStyle = getComputedStyle(racine).getPropertyValue('--accent') || '#fcd700';
      for (var i = 0; i < grains.length; i++) {
        var g = grains[i];
        g.y += g.v * dt; g.p += dt * 0.7; g.x += Math.sin(g.p) * dt * 5;
        if (g.y > h + 3) { g.y = -3; g.x = Math.random() * l; }
        c.globalAlpha = 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(g.p * 1.7));
        c.beginPath(); c.arc(g.x, g.y, g.r, 0, 6.3); c.fill();
      }
      lancer();
    }
    function lancer() {
      if (!boucle && !calme.matches && !document.hidden) boucle = requestAnimationFrame(pas);
    }
    semer(); lancer();
    window.addEventListener('resize', semer);
    document.addEventListener('visibilitychange', function () { avant = performance.now(); lancer(); });
    calme.addEventListener('change', function () { c.clearRect(0, 0, l, h); lancer(); });
  })();

  /* ---------- apparitions ---------- */
  $$('.titre-section, .scene .legendes, .panneau, .claude-texte, .claude-demo, .geant, .lignes > div, .themes, .etapes li, .liste-questions details').forEach(function (el, i) {
    el.classList.add('apparait');
    el.style.setProperty('--retard', (i % 4) * 70 + 'ms');
    quandVu(el, function () { el.classList.add('vu'); }, 0.12);
  });

  /* les petits titres se tapent, avec le curseur du programme */
  $$('[data-frappe]').forEach(function (el) {
    var texte = el.textContent;
    el.setAttribute('aria-label', texte);
    var zone = document.createElement('span'); zone.setAttribute('aria-hidden', 'true');
    el.textContent = ''; el.appendChild(zone);
    zone.textContent = calme.matches ? texte : '';
    quandVu(el, function () {
      if (calme.matches) { zone.textContent = texte; return; }
      var i = 0;
      var m = setInterval(function () { zone.textContent = texte.slice(0, ++i); if (i >= texte.length) clearInterval(m); }, 55);
    }, 0.6);
  });

  /* compteurs */
  $$('[data-compte]').forEach(function (el) {
    var but = +el.getAttribute('data-compte');
    quandVu(el, function () {
      if (calme.matches) return;
      var debut = performance.now();
      (function pas(m) {
        var p = Math.min(1, Math.max(0, (m - debut) / 1100));
        el.textContent = Math.round(but * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(pas);
      })(debut);
    }, 0.4);
  });

  /* ---------- la fenêtre qui se redresse au défilement ---------- */
  var scene = $('#scene'), cadreVue = $('#cadre-vue');
  function redresser() {
    if (calme.matches) { cadreVue.style.transform = ''; return; }
    var r = scene.getBoundingClientRect(), v = window.innerHeight;
    var p = Math.min(1, Math.max(0, (v - r.top) / (v * 0.85)));
    var e = 1 - Math.pow(1 - p, 2);
    cadreVue.style.transform = 'perspective(1800px) rotateX(' + ((1 - e) * 26).toFixed(2) + 'deg) scale(' + (0.9 + 0.1 * e).toFixed(4) + ')';
  }

  /* repères de la vue d'ensemble */
  var reperes = $$('.repere'), boutonsLegende = $$('#legendes button'), projecteur = $('#projecteur');
  var actif = -1, ronde = null, touche = false;
  function eclairer(i) {
    actif = i;
    reperes.forEach(function (b, n) { b.setAttribute('aria-pressed', String(n === i)); });
    boutonsLegende.forEach(function (b, n) { b.classList.toggle('actif', n === i); });
    if (i < 0) { projecteur.classList.remove('actif'); return; }
    var z = reperes[i].getAttribute('data-zone').split(',').map(Number);
    projecteur.style.left = z[0] + '%'; projecteur.style.top = z[1] + '%';
    projecteur.style.width = (z[2] - z[0]) + '%'; projecteur.style.height = (z[3] - z[1]) + '%';
    projecteur.classList.add('actif');
  }
  function choisir(i) {
    touche = true; clearInterval(ronde);
    eclairer(actif === i ? -1 : i);
  }
  reperes.forEach(function (b, i) { b.addEventListener('click', function (e) { e.stopPropagation(); choisir(i); }); });
  boutonsLegende.forEach(function (b, i) { b.addEventListener('click', function () { choisir(i); }); });
  quandVu(cadreVue, function () {
    if (calme.matches || touche) return;
    var n = 0;
    ronde = setInterval(function () {
      if (touche || n > reperes.length) { clearInterval(ronde); if (!touche) eclairer(-1); return; }
      eclairer(n < reperes.length ? n : -1); n++;
    }, 1900);
  }, 0.6);

  /* ---------- la visite des 8 onglets ---------- */
  var chapitres = $$('.chapitre'), pages = [];
  chapitres.forEach(function (chap) {
    var corps = document.createElement('div'); corps.className = 'chap-corps';
    while (chap.firstChild) corps.appendChild(chap.firstChild);
    chap.appendChild(corps);
    var boutons = $$('.pages button', chap), onglet = $('h3', chap).textContent;
    chap.style.setProperty('--n', boutons.length);
    var ici = [];
    boutons.forEach(function (b) {
      var p = { chap: chap, onglet: onglet, nom: b.textContent.trim(), img: b.getAttribute('data-img'), desc: b.getAttribute('data-desc'), bouton: b };
      b.setAttribute('aria-pressed', 'false');
      pages.push(p); ici.push(p);
    });
    chap.pages = ici;
    // sous 1100 px : chaque onglet porte sa propre image
    var fig = document.createElement('figure'); fig.className = 'cadre chap-image';
    fig.innerHTML = '<button type="button" class="cadre-image" aria-label="Agrandir la capture"><img alt="" width="1440" height="900" loading="lazy" class="visible"><span class="sans-capture" hidden><b>Pas de capture pour cette page</b>Elle lit les données de Myfxbook avec votre propre compte. Aucun compte n\'est connecté sur le profil d\'essai.</span></button><figcaption></figcaption>';
    corps.appendChild(fig);
    chap.figure = fig;
    $('button', fig).addEventListener('click', function () { ouvrirLoupe(chap.courante); });
    montrerDansChapitre(ici[0]);
  });

  function chemin(img, taille) { return 'assets/captures/' + img + (taille === 'grand' ? '' : '-1440') + '.webp'; }
  function jeu(img) { return chemin(img) + ' 1440w, ' + chemin(img, 'grand') + ' 2880w'; }
  function alt(p) { return 'Capture de Deepwater : ' + p.onglet + ', ' + p.nom + '. ' + p.desc; }

  function montrerDansChapitre(p) {
    var fig = p.chap.figure, im = $('img', fig), vide = $('.sans-capture', fig);
    p.chap.courante = p;
    vide.hidden = !!p.img; im.hidden = !p.img;
    if (p.img) { im.sizes = '(min-width: 1100px) 62vw, 100vw'; im.srcset = jeu(p.img); im.src = chemin(p.img); im.alt = alt(p); }
    $('figcaption', fig).textContent = p.desc;
    p.chap.pages.forEach(function (q) { q.bouton.setAttribute('aria-pressed', String(q === p)); });
  }

  var courante = null, demande = 0;
  var imA = $('#visite-a'), imB = $('#visite-b'), cadreVisite = $('#cadre-visite');
  function montrer(p) {
    if (p === courante) return;
    courante = p; var n = ++demande;
    pages.forEach(function (q) { if (q.chap === p.chap) q.bouton.setAttribute('aria-pressed', String(q === p)); });
    p.chap.courante = p;
    chapitres.forEach(function (c) { c.classList.toggle('actif', c === p.chap); });
    $('#visite-chemin').textContent = p.onglet + ' › ' + p.nom;
    $('#visite-compteur').textContent = (pages.indexOf(p) + 1) + ' / ' + pages.length;
    $('#visite-desc').textContent = p.desc;
    $('#sans-capture').hidden = !!p.img;
    var devant = imA.classList.contains('visible') ? imA : imB, derriere = devant === imA ? imB : imA;
    if (!p.img) { imA.classList.remove('visible'); imB.classList.remove('visible'); return; }
    function echanger() {
      if (n !== demande) return;
      derriere.classList.add('visible'); devant.classList.remove('visible'); devant.alt = '';
      cadreVisite.classList.remove('change'); void cadreVisite.offsetWidth; cadreVisite.classList.add('change');
      var suivante = pages[pages.indexOf(p) + 1];
      if (large.matches && suivante && suivante.img) { var a = new Image(); a.sizes = '62vw'; a.srcset = jeu(suivante.img); }
    }
    derriere.onload = echanger;
    // l'échange attend « load » : juste après le changement, l'ancienne image se dit encore chargée
    derriere.sizes = '(min-width: 1100px) 62vw, 100vw';
    derriere.srcset = jeu(p.img); derriere.src = chemin(p.img); derriere.alt = alt(p);
  }

  // après un clic, la visite ne suit le défilement qu'une fois la page atteinte (ou si le visiteur reprend la main)
  var but = null, butAvant = 0;
  ['wheel', 'touchstart', 'keydown'].forEach(function (e) { window.addEventListener(e, function () { but = null; }, { passive: true }); });
  function suivreVisite() {
    if (!large.matches) return;
    if (but !== null) {
      if (Math.abs(window.scrollY - but) > 3 && performance.now() < butAvant) return;
      but = null;
    }
    var milieu = window.innerHeight * 0.52, choisie = null;
    for (var i = 0; i < chapitres.length; i++) {
      var r = chapitres[i].getBoundingClientRect();
      if (r.top <= milieu && r.bottom > milieu) {
        var ps = chapitres[i].pages;
        var f = (milieu - r.top) / r.height;
        choisie = ps[Math.min(ps.length - 1, Math.max(0, Math.floor(f * ps.length)))];
        break;
      }
    }
    if (choisie) montrer(choisie);
  }
  pages.forEach(function (p) {
    p.bouton.addEventListener('click', function () {
      if (!large.matches) { montrerDansChapitre(p); return; }
      var r = p.chap.getBoundingClientRect(), ps = p.chap.pages;
      var cible = window.scrollY + r.top + r.height * ((ps.indexOf(p) + 0.5) / ps.length) - window.innerHeight * 0.52;
      but = Math.max(0, Math.min(racine.scrollHeight - window.innerHeight, Math.round(cible)));
      butAvant = performance.now() + 4000;
      montrer(p);
      window.scrollTo({ top: but, behavior: calme.matches ? 'auto' : 'smooth' });
    });
  });
  montrer(pages[0]);

  /* ---------- loupe ---------- */
  var loupe = $('#loupe'), loupeImg = $('#loupe-img'), loupeZone = $('#loupe-zone'), boutonTaille = $('#loupe-taille');
  function ouvrirLoupe(p) {
    if (!p || !p.img || !loupe.showModal) { if (p && p.img) window.open(chemin(p.img, 'grand'), '_blank', 'noopener'); return; }
    loupeImg.src = chemin(p.img, 'grand'); loupeImg.alt = alt(p);
    $('#loupe-titre').textContent = p.onglet + ' › ' + p.nom;
    loupeZone.classList.remove('reel'); boutonTaille.textContent = 'Taille réelle';
    loupe.showModal();
  }
  $('#visite-ouvrir').addEventListener('click', function () { ouvrirLoupe(courante); });
  $('.cadre-image', cadreVue).addEventListener('click', function () { ouvrirLoupe(pages[0]); });
  function basculerTaille() {
    var reel = loupeZone.classList.toggle('reel');
    loupeImg.style.width = reel ? Math.max(1440, 2880 / (window.devicePixelRatio || 1)) + 'px' : '';
    boutonTaille.textContent = reel ? 'Ajuster à l\'écran' : 'Taille réelle';
  }
  boutonTaille.addEventListener('click', basculerTaille);
  loupeImg.addEventListener('click', basculerTaille);
  $('#loupe-fermer').addEventListener('click', function () { loupe.close(); });
  loupe.addEventListener('close', function () { loupeImg.style.width = ''; });

  /* ---------- heures de marché, calculées comme dans le programme ---------- */
  (function () {
    var places = [
      { nom: 'Sydney', zone: 'Australia/Sydney', o: 7, f: 16, c: '#a78bfa' },
      { nom: 'Tokyo', zone: 'Asia/Tokyo', o: 9, f: 18, c: '#e0666b' },
      { nom: 'Londres', zone: 'Europe/London', o: 8, f: 17, c: '#35a7b8' },
      { nom: 'New York', zone: 'America/New_York', o: 8, f: 17, c: '#c9a514' }
    ];
    var formats = {};
    function parties(zone, date) {
      var f = formats[zone] || (formats[zone] = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
      var o = {};
      f.formatToParts(date).forEach(function (p) { if (p.type !== 'literal') o[p.type] = +p.value; });
      return o;
    }
    function decalage(zone, instant) {
      var p = parties(zone, new Date(instant));
      return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(instant / 1000) * 1000;
    }
    function instantDe(zone, jour, heure) {
      var brut = jour + heure * 3600000, d = decalage(zone, brut), t = brut - d, d2 = decalage(zone, t);
      return d2 === d ? t : brut - d2;
    }
    // les séances du lundi au vendredi autour d'aujourd'hui, pour une place
    function seances(pl, maintenant) {
      var p = parties(pl.zone, new Date(maintenant)), base = Date.UTC(p.year, p.month - 1, p.day), l = [];
      for (var i = -2; i <= 7; i++) {
        var jour = base + i * 86400000, sem = new Date(jour).getUTCDay();
        if (sem === 0 || sem === 6) continue;
        l.push([instantDe(pl.zone, jour, pl.o), instantDe(pl.zone, jour, pl.f)]);
      }
      return l;
    }
    function duree(ms) {
      var m = Math.max(1, Math.ceil(ms / 60000)), j = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), r = m % 60;
      if (j) return j + ' j ' + h + ' h';
      if (h) return h + ' h ' + String(r).padStart(2, '0');
      return r + ' min';
    }
    var frise = $('#frise'), liste = $('#sessions');
    places.forEach(function (pl) {
      var rang = document.createElement('div'); rang.className = 'rang'; rang.style.setProperty('--c', pl.c);
      rang.innerHTML = '<span class="rang-nom">' + pl.nom + '</span><span class="rang-fond"></span>';
      frise.appendChild(rang); pl.fond = $('.rang-fond', rang);
      var li = document.createElement('li'); li.style.setProperty('--c', pl.c);
      li.innerHTML = '<span class="s-nom">' + pl.nom + '</span><span class="s-etat"></span><span class="s-heure"></span><span class="s-reste"></span><span class="s-jauge"><i></i></span>';
      liste.appendChild(li); pl.li = li;
    });
    var curseur = document.createElement('div'); curseur.className = 'curseur'; curseur.innerHTML = '<i></i>'; frise.appendChild(curseur);

    function rafraichir() {
      var t = Date.now(), d = new Date(t);
      var minuit = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), fin = minuit + 86400000;
      $('#heure-locale').textContent = 'chez vous ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      curseur.firstChild.style.left = ((t - minuit) / 864000).toFixed(3) + '%';
      places.forEach(function (pl) {
        var s = seances(pl, t), ouverte = null, prochaine = null;
        pl.fond.textContent = '';
        s.forEach(function (x) {
          if (t >= x[0] && t < x[1]) ouverte = x;
          if (x[0] > t && !prochaine) prochaine = x;
          var a = Math.max(x[0], minuit), b = Math.min(x[1], fin);
          if (b > a) {
            var i = document.createElement('i');
            i.style.left = ((a - minuit) / 864000) + '%'; i.style.width = ((b - a) / 864000) + '%';
            if (t >= x[0] && t < x[1]) i.className = 'ouverte';
            pl.fond.appendChild(i);
          }
        });
        var p = parties(pl.zone, d);
        pl.li.classList.toggle('ouverte', !!ouverte);
        $('.s-etat', pl.li).textContent = ouverte ? 'Ouvert' : 'Fermé';
        $('.s-heure', pl.li).textContent = String(p.hour % 24).padStart(2, '0') + ':' + String(p.minute).padStart(2, '0');
        $('.s-reste', pl.li).textContent = ouverte ? 'ferme dans ' + duree(ouverte[1] - t) : prochaine ? 'ouvre dans ' + duree(prochaine[0] - t) : '';
        $('.s-jauge i', pl.li).style.width = ouverte ? ((t - ouverte[0]) / (ouverte[1] - ouverte[0]) * 100) + '%' : '0%';
      });
    }
    try { rafraichir(); setInterval(rafraichir, 10000); }
    catch (e) { $('.panneau-heures').hidden = true; }
  })();

  /* ---------- jauge de risque ---------- */
  (function () {
    var g = $('#jauge-segments'), aiguille = $('#aiguille'), valeur = $('#jauge-valeur'), segments = [], NS = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < 50; i++) {
      var v = i * 2 + 1, a = (210 - v * 2.4) * Math.PI / 180, l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', (160 + Math.cos(a) * 112).toFixed(2)); l.setAttribute('y1', (150 - Math.sin(a) * 112).toFixed(2));
      l.setAttribute('x2', (160 + Math.cos(a) * 138).toFixed(2)); l.setAttribute('y2', (150 - Math.sin(a) * 138).toFixed(2));
      l.setAttribute('class', v < 40 ? 'seg off' : v <= 60 ? 'seg neutre' : 'seg on');
      g.appendChild(l); segments.push({ el: l, v: v });
    }
    function poser(x) {
      aiguille.setAttribute('transform', 'rotate(' + (x * 2.4 - 30).toFixed(2) + ' 160 150)');
      valeur.textContent = Math.round(x);
      segments.forEach(function (s) { s.el.classList.toggle('allume', s.v <= x + 0.6); });
    }
    poser(calme.matches ? 13 : 50);
    quandVu($('.panneau-jauge'), function () {
      if (calme.matches) { poser(13); return; }
      var debut = performance.now() + 250;
      (function pas(m) {
        var p = Math.min(1, Math.max(0, (m - debut) / 1600));
        var e = 1 - Math.pow(1 - p, 3) * Math.cos(p * 4.2);
        poser(50 + (13 - 50) * e);
        if (p < 1) requestAnimationFrame(pas); else poser(13);
      })(performance.now());
    }, 0.5);
  })();

  quandVu($('.panneau-taux'), function () { $('.panneau-taux').classList.add('remplit'); }, 0.35);

  /* ---------- conversation avec Claude (exemple) ---------- */
  (function () {
    var lignes = $$('#echanges li'), tour = 0;
    var textes = lignes.map(function (li) { return li.innerHTML; });
    function toutMontrer() { lignes.forEach(function (li, i) { li.innerHTML = textes[i]; li.className = li.className.replace(/ ?(cachee|tape)/g, ''); }); }
    function jouer() {
      var n = ++tour;
      if (calme.matches) { toutMontrer(); return; }
      toutMontrer();
      lignes.forEach(function (li) { li.classList.add('cachee'); });
      var i = 0;
      (function suivante() {
        if (n !== tour || i >= lignes.length) return;
        var li = lignes[i], rang = i++;
        li.classList.remove('cachee');
        if (li.classList.contains('outil')) { setTimeout(suivante, 750); return; }
        var texte = li.textContent, c = 0, vitesse = li.classList.contains('vous') ? 2 : 3;
        li.classList.add('tape');
        // le texte complet reste en place, invisible, pour que la hauteur ne bouge pas
        var vu = document.createElement('span'), reste = document.createElement('span');
        reste.className = 'invisible'; li.textContent = ''; li.appendChild(vu); li.appendChild(reste); reste.textContent = texte;
        (function frappe() {
          if (n !== tour) return;
          c = Math.min(texte.length, c + vitesse);
          vu.textContent = texte.slice(0, c); reste.textContent = texte.slice(c);
          if (c < texte.length) setTimeout(frappe, 28);
          else { li.innerHTML = textes[rang]; li.classList.remove('tape'); setTimeout(suivante, 480); }
        })();
      })();
    }
    quandVu($('#terminal'), jouer, 0.45);
    $('#rejouer').addEventListener('click', jouer);
    var outils = $$('.outils li');
    if (!calme.matches) setInterval(function () {
      if (document.hidden) return;
      outils.forEach(function (o) { o.classList.remove('lu'); });
      outils[Math.floor(Math.random() * outils.length)].classList.add('lu');
    }, 1400);
  })();

  /* ---------- les 10 thèmes du programme (couleurs de Theme.cpp) ---------- */
  (function () {
    function t(id, nom, bg, panel, line, text, dim, section, accent, up, down, oi, oo, lb, gr, halo, clair) {
      return { id: id, nom: nom, bg: bg, panel: panel, line: line, text: text, dim: dim, section: section, accent: accent, up: up, down: down, oceanInner: oi, oceanOuter: oo, landBorder: lb, graticule: gr, halo: halo, clair: !!clair };
    }
    var themes = [
      t('deepwater', 'Deepwater', '#060402', '#0b0803', '#2a2618', '#f5f2eb', '#a9a7a0', '#605c55', '#fcd700', '#4fd1da', '#e0666b', '#222630', '#08090c', '#5a5c62', '#3a3e48', '#c48a1a'),
      t('ember', 'Braise', '#171310', '#1c1713', '#332a22', '#ece3d6', '#9a8c7c', '#7d6f60', '#e8c468', '#8dbfa8', '#e07a4f', '#241c17', '#120e0c', '#4a3e33', '#3a3027', '#5a4530'),
      t('abyss', 'Abysse', '#0a1317', '#0d191e', '#1b2e36', '#d9ecef', '#7f9ba4', '#5f7f89', '#6fe0d6', '#6fd3bf', '#ee8a6a', '#0f2430', '#061015', '#2a4651', '#173039', '#1f6a7c'),
      t('jade', 'Jade', '#0d1411', '#111a16', '#1f2e27', '#e2ede6', '#8aa497', '#6a8778', '#5cc98f', '#7fd6a4', '#e8866a', '#13241e', '#07100c', '#33503f', '#1b2e25', '#2e6b4b'),
      t('oxide', 'Oxyde', '#160f0d', '#1b1210', '#36231d', '#f0e2dc', '#a88a80', '#8a6c62', '#d9573a', '#8dbfa8', '#ef6a4c', '#26150f', '#110a08', '#57342a', '#3a241d', '#7a3422'),
      t('nova', 'Nova', '#110c19', '#161020', '#2a2039', '#ece6f6', '#9d91b6', '#7e7298', '#b98cff', '#79d6b0', '#f07a8a', '#1c1430', '#0a0711', '#46365f', '#251c37', '#6b42a8'),
      t('bloomberg', 'Bloomberg', '#000000', '#080808', '#2b2b2b', '#ffa028', '#c27d22', '#e8e8e8', '#ffffff', '#3ddc6a', '#ff433d', '#07101c', '#000000', '#5c3b0c', '#16161a', '#4a3006'),
      t('glacier', 'Glacier', '#eef3f6', '#f7fafc', '#d8e2ea', '#1c2a35', '#5d7181', '#788c9a', '#2b7fc0', '#18916b', '#cf4f34', '#d9e6ef', '#bed0de', '#b4c6d3', '#c6d5e0', '#9cc2de', true),
      t('dune', 'Dune', '#f4ecdc', '#f9f3e7', '#e6d8bf', '#3a2a1a', '#7a6550', '#957d63', '#c4661f', '#3d8b5e', '#b8402c', '#e9dcc2', '#d6c29f', '#cdb48c', '#dccaa8', '#e0a868', true),
      t('sakura', 'Sakura', '#f9eef1', '#fcf5f7', '#ecd6dd', '#3b2430', '#7a5a67', '#997583', '#cf3f72', '#2e9466', '#c23b2e', '#f1dbe2', '#dfbfc9', '#d3a8b6', '#e4c6cf', '#f0a3b8', true)
    ];
    var liste = $('#pastilles'), meta = $('meta[name="theme-color"]');
    function appliquer(th) {
      var s = racine.style;
      if (th.id === 'deepwater') ['--bg', '--panel', '--line', '--text', '--dim', '--accent', '--up', '--down', '--halo', '--sur-accent'].forEach(function (v) { s.removeProperty(v); });
      else {
        ['bg', 'panel', 'line', 'text', 'dim', 'accent', 'up', 'down', 'halo'].forEach(function (k) { s.setProperty('--' + k, th[k]); });
        s.setProperty('--sur-accent', th.clair ? '#ffffff' : '#120c06');
      }
      racine.classList.toggle('clair', th.clair);
      meta.setAttribute('content', th.bg);
      if (globe) globe.theme(th);
      $$('button', liste).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-id') === th.id)); });
    }
    themes.forEach(function (th) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.setAttribute('data-theme-id', th.id); b.setAttribute('aria-pressed', String(th.id === 'deepwater'));
      b.innerHTML = '<span class="echantillon" style="--a:' + th.bg + ';--b:' + th.accent + ';--c:' + th.up + ';--d:' + th.down + '"><i></i><i></i><i></i></span>' + th.nom;
      b.addEventListener('click', function () { appliquer(th); });
      li.appendChild(b); liste.appendChild(li);
    });
  })();

  /* ---------- dernière version publiée ---------- */
  fetch('https://api.github.com/repos/jeffepstein53/DeepwaterMark4/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (v) {
      var base = 'https://github.com/jeffepstein53/DeepwaterMark4/releases/download/';
      var f = (v.assets || []).filter(function (a) { return /win64\.exe$/i.test(a.name) && a.browser_download_url.indexOf(base) === 0; })[0];
      if (!f) return;
      var numero = (String(v.tag_name).match(/\d+(\.\d+)+/) || [''])[0];
      var date = new Date(v.published_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
      var mo = (f.size / 1e6).toFixed(1).replace('.', ',');
      $$('[data-telecharger]').forEach(function (a) { a.href = f.browser_download_url; });
      $$('[data-version-ligne]').forEach(function (p) {
        p.textContent = (numero ? 'Version ' + numero + ' · ' : '') + mo + ' Mo · publiée le ' + date + ' · Windows 64 bits';
      });
    })
    .catch(function () { /* le bouton mène alors à la page de la dernière version */ });

  /* ---------- copier le lien (téléphone) ---------- */
  var copier = $('#copier');
  copier.addEventListener('click', function () {
    var lien = location.href.split('#')[0];
    var fait = function () { copier.textContent = 'Lien copié'; };
    var rate = function () { copier.textContent = lien; };
    if (navigator.clipboard) navigator.clipboard.writeText(lien).then(fait, rate); else rate();
  });

  /* ---------- défilement ---------- */
  var attente = false;
  function defile() {
    attente = false;
    var max = racine.scrollHeight - window.innerHeight;
    racine.style.setProperty('--lu', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    redresser(); suivreVisite();
  }
  function surDefilement() { if (!attente) { attente = true; requestAnimationFrame(defile); } }
  window.addEventListener('scroll', surDefilement, { passive: true });
  window.addEventListener('resize', surDefilement);
  calme.addEventListener('change', surDefilement);
  defile();
})();
