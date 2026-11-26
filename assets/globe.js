/* Globe de points : portage fidèle de src/ui/DotGlobe.cpp (Deepwater Mark 4).
   Sphère bleu nuit éclairée d'en haut à gauche, terres en grille de points de 1,1° (Natural Earth)
   qui passent à l'or du côté éclairé, méridiens tous les 15°, caméra à 3 rayons. */
(function () {
  'use strict';

  var D = 3, HORIZON = 1 / D, RAD = Math.PI / 180;
  var LUM = (function () { var x = -0.5, y = 0.3, z = 0.81, n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; })();

  function unit(lat, lon) {
    var a = lat * RAD, o = lon * RAD;
    return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)];
  }
  function rgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : a) + ')'; }
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }); }

  var DEFAUT = {
    mer: [[0, [34, 38, 48]], [0.45, [20, 23, 31]], [0.85, [12, 14, 19]], [1, [8, 9, 12]]],
    bord: 'rgba(60,62,68,.47)', grille: 'rgb(58,62,72)',
    gris: [70, 72, 78], or: [214, 190, 92], vif: [238, 214, 110], halo: [196, 138, 26],
    etiquette: 'rgba(8,6,2,.86)', texte: '#f5f2eb', accent: '#fcd700'
  };

  // couleurs d'un thème du programme (rôles de Theme.cpp)
  function palette(t) {
    if (!t || t.id === 'deepwater') return DEFAUT;
    var interieur = hex(t.oceanInner), exterieur = hex(t.oceanOuter);
    var terre = hex(t.landBorder), accent = hex(t.accent);
    return {
      mer: [[0, t.clair ? interieur : mix(interieur, [255, 255, 255], 0.06)], [0.5, interieur], [0.9, exterieur], [1, exterieur]],
      bord: rgb(terre, 0.6), grille: t.graticule,
      gris: t.clair ? mix(terre, hex(t.section), 0.55) : terre,
      or: accent, vif: mix(accent, hex(t.text), 0.2), halo: hex(t.halo),
      etiquette: rgb(hex(t.panel), 0.9), texte: t.text, accent: t.accent
    };
  }

  function lireMasque(tampon) {
    var o = new Uint8Array(tampon), i = 0, mots = [];
    while (mots.length < 3 && i < o.length) {
      while (i < o.length && o[i] <= 32) i++;
      if (o[i] === 35) { while (i < o.length && o[i] !== 10) i++; continue; }
      var s = '';
      while (i < o.length && o[i] > 32) s += String.fromCharCode(o[i++]);
      mots.push(s);
    }
    i++;
    if (mots[0] !== 'P4') throw new Error('masque illisible');
    var l = +mots[1], h = +mots[2], ligne = Math.ceil(l / 8), debut = i;
    return {
      l: l, h: h,
      terre: function (x, y) { return (o[debut + y * ligne + (x >> 3)] >> (7 - (x & 7))) & 1; }
    };
  }

  function grillePoints(masque) {
    var pas = 1.1, sortie = [];
    for (var lat = -84; lat <= 84; lat += pas) {
      var n = Math.max(1, Math.round(360 * Math.cos(lat * RAD) / pas));
      for (var k = 0; k < n; k++) {
        var lon = -180 + (k + 0.5) * 360 / n;
        var px = Math.min(masque.l - 1, Math.max(0, Math.floor((lon + 180) / 360 * masque.l)));
        var py = Math.min(masque.h - 1, Math.max(0, Math.floor((90 - lat) / 180 * masque.h)));
        if (masque.terre(px, py)) { var u = unit(lat, lon); sortie.push(u[0], u[1], u[2]); }
      }
    }
    return new Float32Array(sortie);
  }

  window.DWGlobe = function (toile, reperes) {
    var ctx = toile.getContext('2d');
    if (!ctx) return null;
    var points = null, pal = DEFAUT;
    // départ sur l'Europe et l'Afrique, du côté éclairé
    var lon = 34, inclinaison = 24, vitesse = 4.5, elan = 0;
    var l = 0, h = 0, R = 100, cx = 0, cy = 0, dpr = 1;
    var corps = document.createElement('canvas');
    var visible = true, boucle = 0, avant = 0, tenu = null;
    var calme = window.matchMedia('(prefers-reduced-motion: reduce)');
    var cc, sc, ct, st, k;

    function camera() {
      cc = Math.cos(lon * RAD); sc = Math.sin(lon * RAD);
      ct = Math.cos(inclinaison * RAD); st = Math.sin(inclinaison * RAD);
      k = R * Math.sqrt(D * D - 1);
    }
    function vue(x, y, z) {
      var x1 = x * cc - z * sc, z1 = z * cc + x * sc;
      return [x1, y * ct - z1 * st, y * st + z1 * ct];
    }
    function ecran(v) { var w = D - v[2]; return [cx + k * v[0] / w, cy - k * v[1] / w]; }

    function peindreCorps() {
      var cote = Math.ceil(R * 2.62);
      corps.width = Math.ceil(cote * dpr); corps.height = Math.ceil(cote * dpr);
      var b = corps.getContext('2d');
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      var c = cote / 2;
      var halo = b.createRadialGradient(c, c, R * 0.92, c, c, R * 1.29);
      halo.addColorStop(0, rgb(pal.halo, 0.66));
      halo.addColorStop(0.24, rgb(pal.halo, 0.36));
      halo.addColorStop(0.58, rgb(pal.halo, 0.1));
      halo.addColorStop(1, rgb(pal.halo, 0));
      b.fillStyle = halo; b.beginPath(); b.arc(c, c, R * 1.29, 0, 7); b.fill();
      var g = b.createRadialGradient(c - R * 0.35, c - R * 0.4, 0, c - R * 0.35, c - R * 0.4, R * 1.45);
      pal.mer.forEach(function (a) { g.addColorStop(a[0], rgb(a[1])); });
      b.fillStyle = g; b.beginPath(); b.arc(c, c, R, 0, 7); b.fill();
      b.strokeStyle = pal.bord; b.lineWidth = 1; b.stroke();
    }

    function grille() {
      ctx.strokeStyle = pal.grille; ctx.lineWidth = 1; ctx.beginPath();
      function trace(point, n) {
        var ouvert = false;
        for (var i = 0; i <= n; i++) {
          var u = point(i), v = vue(u[0], u[1], u[2]);
          if (v[2] <= HORIZON) { ouvert = false; continue; }
          var p = ecran(v);
          if (ouvert) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
          ouvert = true;
        }
      }
      for (var la = -75; la <= 75; la += 15) trace(function (i) { return unit(la, -180 + i * 6); }, 60);
      for (var lo = -180; lo < 180; lo += 15) trace(function (i) { return unit(-90 + i * 5, lo); }, 36);
      ctx.stroke();
    }

    function terres() {
      if (!points) return;
      var seaux = [[], [], [], [], [], [], [], [], [], []];
      var echelle = Math.max(0.45, R / 269);
      for (var i = 0; i < points.length; i += 3) {
        var v = vue(points[i], points[i + 1], points[i + 2]);
        if (v[2] <= HORIZON + 0.01) continue;
        var eclaire = v[0] * LUM[0] + v[1] * LUM[1] + v[2] * LUM[2];
        var f = Math.min(1, Math.max(0, (eclaire - 0.74) / 0.14));
        var limbe = Math.min(1, (v[2] - HORIZON) * 3.4);
        var niveau = Math.round(f * 4) * 2 + (limbe > 0.6 ? 1 : 0);
        var taille = (1.5 + 1.25 * limbe) * echelle, p = ecran(v);
        seaux[niveau].push(p[0] - taille / 2, p[1] - taille / 2, taille);
      }
      for (var n = 0; n < 10; n++) {
        var s = seaux[n];
        if (!s.length) continue;
        var part = Math.floor(n / 2) / 4;
        ctx.fillStyle = rgb(mix(pal.gris, part > 0.85 ? pal.vif : pal.or, part), n % 2 ? 1 : 0.59);
        for (var j = 0; j < s.length; j += 3) ctx.fillRect(s[j], s[j + 1], s[j + 2], s[j + 2]);
      }
    }

    function marques() {
      if (!reperes) return;
      var poses = [], petit = l < 520;
      ctx.font = '600 ' + (petit ? 10 : 12) + 'px "JetBrains Mono", ui-monospace, monospace';
      ctx.textBaseline = 'middle';
      reperes.forEach(function (r) {
        var u = unit(r.lat, r.lon), v = vue(u[0], u[1], u[2]);
        if (v[2] < 0.52) return;
        var p = ecran(v), alpha = Math.min(1, (v[2] - 0.52) * 4);
        var texte = r.nom + ' ' + r.taux, large = ctx.measureText(texte).width + 14, haut = petit ? 18 : 22;
        // quatre places essayées autour du repère : la première libre est prise
        var coté = p[0] >= cx - R * 0.15 ? 1 : -1;
        var places = [[coté, -24], [coté, 8], [-coté, -24], [-coté, 8], [coté, -48], [coté, 32]];
        var x, y, droite, libre = false;
        for (var i = 0; i < places.length && !libre; i++) {
          droite = places[i][0] > 0;
          x = Math.max(4, Math.min(l - large - 4, droite ? p[0] + 16 : p[0] - 16 - large));
          y = p[1] + places[i][1];
          libre = poses.every(function (q) { return x > q[0] + q[2] + 3 || x + large + 3 < q[0] || y > q[1] + q[3] + 3 || y + haut + 3 < q[1]; });
        }
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = pal.accent; ctx.fillStyle = pal.accent; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(p[0], p[1], 4.5, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.arc(p[0], p[1], 1.6, 0, 7); ctx.fill();
        if (libre) {
          poses.push([x, y, large, haut]);
          ctx.globalAlpha = alpha * 0.6;
          ctx.beginPath(); ctx.moveTo(p[0] + (droite ? 4 : -4), p[1] - 3); ctx.lineTo(droite ? x : x + large, y + haut / 2); ctx.stroke();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = pal.etiquette; ctx.fillRect(x, y, large, haut);
          ctx.strokeRect(x + 0.5, y + 0.5, large - 1, haut - 1);
          ctx.fillStyle = pal.texte; ctx.fillText(texte, x + 7, y + haut / 2 + 1);
        }
        ctx.globalAlpha = 1;
      });
    }

    function dessiner() {
      if (!l) return;
      camera();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, l, h);
      var cote = Math.ceil(R * 2.62);
      ctx.drawImage(corps, cx - cote / 2, cy - cote / 2, cote, cote);
      grille(); terres(); marques();
    }

    function mesurer() {
      var r = toile.getBoundingClientRect();
      if (!r.width || !r.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      l = r.width; h = r.height;
      toile.width = Math.round(l * dpr); toile.height = Math.round(h * dpr);
      R = Math.min(l, h) * 0.38; cx = l / 2; cy = h / 2;
      peindreCorps(); dessiner();
    }

    function pas(t) {
      boucle = 0;
      var dt = Math.min(0.05, (t - avant) / 1000 || 0); avant = t;
      if (!tenu) {
        lon += ((calme.matches ? 0 : vitesse) + elan) * dt;
        elan *= Math.pow(0.12, dt);
        if (Math.abs(elan) < 0.4) elan = 0;
      }
      dessiner();
      relancer();
    }
    function relancer() {
      if (boucle || !visible || document.hidden) return;
      if (calme.matches && !elan) return;
      boucle = requestAnimationFrame(pas);
    }

    toile.addEventListener('pointerdown', function (e) {
      tenu = { x: e.clientX, y: e.clientY, t: performance.now(), v: 0 };
      toile.setPointerCapture(e.pointerId); toile.classList.add('tenu');
    });
    toile.addEventListener('pointermove', function (e) {
      if (!tenu) return;
      var dx = e.clientX - tenu.x, dy = e.clientY - tenu.y, t = performance.now();
      var d = -dx / R * 62;
      lon += d;
      if (e.pointerType !== 'touch') inclinaison = Math.max(-20, Math.min(62, inclinaison + dy / R * 40));
      tenu.v = d / Math.max(0.008, (t - tenu.t) / 1000);
      tenu.x = e.clientX; tenu.y = e.clientY; tenu.t = t;
      dessiner();
    });
    function lacher() {
      if (!tenu) return;
      elan = performance.now() - tenu.t < 90 && !calme.matches ? Math.max(-160, Math.min(160, tenu.v)) : 0;
      tenu = null; toile.classList.remove('tenu'); avant = performance.now(); relancer();
    }
    toile.addEventListener('pointerup', lacher);
    toile.addEventListener('pointercancel', lacher);

    if ('ResizeObserver' in window) new ResizeObserver(mesurer).observe(toile);
    else window.addEventListener('resize', mesurer);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; avant = performance.now(); relancer(); }).observe(toile);
    }
    document.addEventListener('visibilitychange', function () { avant = performance.now(); relancer(); });
    calme.addEventListener('change', function () { avant = performance.now(); dessiner(); relancer(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(dessiner);

    mesurer(); relancer();
    fetch('assets/globe-land.pbm')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (t) { points = grillePoints(lireMasque(t)); dessiner(); })
      .catch(function () { /* sans le masque, le globe garde sa sphère et ses méridiens */ });

    return {
      theme: function (t) { pal = palette(t); peindreCorps(); dessiner(); }
    };
  };
})();
