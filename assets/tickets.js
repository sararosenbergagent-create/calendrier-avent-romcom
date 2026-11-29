// Le calendrier de l'avent de la romcom — version « tickets de cinéma »
(function () {
  "use strict";

  var ANNEE = 2026;
  var BASE = window.BASE || "";
  // Les tickets sont mélangés, comme au fond d'un sac à main (même ordre que la version précédente)
  var ORDRE = [7, 18, 3, 22, 11, 1, 15, 9, 24, 5, 13, 20, 2, 17, 10, 6, 23, 12, 4, 19, 14, 8, 21, 16];
  var CLE_STOCKAGE = "romcom-avent-" + ANNEE + "-ouvertes"; // la même clé qu'avant : les tickets déjà ouverts le restent
  // Les couleurs des tickets, et la couleur de chacun dans l'ordre d'affichage du tas.
  // 16 couleurs : le rouge et l'encre foncée donnent un texte crème, les autres un texte presque noir.
  var PALETTE = [
    ["#ff4f9a", "#1a0f14"], ["#ff2ea6", "#1a0f14"], ["#ff7a1a", "#1a0f14"], ["#ff6f61", "#1a0f14"],
    ["#ffd21f", "#1a0f14"], ["#c6d93b", "#1a0f14"], ["#1fbf86", "#1a0f14"], ["#7fe3c4", "#1a0f14"],
    ["#17c3d4", "#1a0f14"], ["#8ed1ff", "#1a0f14"], ["#2f5bff", "#fff6e8"], ["#b08cff", "#1a0f14"],
    ["#5b2e6b", "#fff6e8"], ["#7b1e3a", "#fff6e8"], ["#e8322b", "#fff6e8"], ["#8a8fa3", "#fff6e8"]
  ];
  // une couleur par case du tas, choisie pour que deux tickets voisins ne se ressemblent jamais
  var MELANGE = [10, 0, 4, 12, 8, 2, 7, 14, 11, 5, 1, 15, 3, 6, 9, 13, 4, 1, 8, 12, 5, 11, 7, 14];
  var ROTATIONS = [-2.5, -1.5, -0.8, 0.6, 1.2, 2, 2.8, -2, 1.6, -1.1];
  var JOURS_COURTS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];

  var films = window.FILMS || [];
  var params = new URLSearchParams(location.search);
  var apercu = params.has("apercu");
  var simule = false;

  function aujourdhuiParis() {
    var forcee = params.get("date");
    if (forcee && /^\d{4}-\d{2}-\d{2}$/.test(forcee)) {
      var p = forcee.split("-").map(Number);
      return { a: p[0], m: p[1], j: p[2] };
    }
    var morceaux = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    var d = {};
    morceaux.forEach(function (x) { d[x.type] = Number(x.value); });
    return { a: d.year, m: d.month, j: d.day };
  }
  var auj = aujourdhuiParis();
  var avant = !apercu && (auj.a < ANNEE || (auj.a === ANNEE && auj.m < 12));
  var pendant = !apercu && auj.a === ANNEE && auj.m === 12 && auj.j <= 24;
  var debloquees = apercu ? 24 : avant ? 0 : pendant ? auj.j : 24;

  function lireOuvertes() {
    try { return JSON.parse(localStorage.getItem(CLE_STOCKAGE)) || []; } catch (e) { return []; }
  }
  function enregistrerOuverte(jour) {
    if (apercu || simule) return;
    var liste = lireOuvertes();
    if (liste.indexOf(jour) === -1) liste.push(jour);
    try { localStorage.setItem(CLE_STOCKAGE, JSON.stringify(liste)); } catch (e) {}
  }
  var ouvertes = apercu ? films.map(function (f) { return f.jour; }) : lireOuvertes();
  // Relecture : ?date=2026-12-09&vus=1-6 simule des tickets déjà déchirés (rien n'est enregistré)
  var vus = params.get("date") && params.get("vus");
  if (vus && /^\d{1,2}-\d{1,2}$/.test(vus)) {
    var bornes = vus.split("-").map(Number);
    ouvertes = [];
    for (var v = bornes[0]; v <= bornes[1]; v++) ouvertes.push(v);
    simule = true;
  }

  function film(jour) { return films[jour - 1]; }
  function estDebloquee(jour) { return jour <= debloquees; }
  function estOuverte(jour) { return estDebloquee(jour) && ouvertes.indexOf(jour) !== -1; }
  function jourSemaine(jour) {
    return new Date(Date.UTC(ANNEE, 11, jour)).toLocaleDateString("fr-FR", { weekday: "long", timeZone: "UTC" });
  }
  function jourCourt(jour) { return JOURS_COURTS[new Date(Date.UTC(ANNEE, 11, jour)).getUTCDay()]; }
  function dateTexte(jour) { return (jour === 1 ? "1er" : jour) + " décembre"; }
  function numHTML(jour) { return jour === 1 ? '1<sup>er</sup>' : String(jour); }
  function echapper(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function src(chemin) { return BASE + chemin; }
  var COULEUR_DU_JOUR = {};
  ORDRE.forEach(function (jour, i) { COULEUR_DU_JOUR[jour] = PALETTE[MELANGE[i]]; });
  function couleur(jour) { return COULEUR_DU_JOUR[jour] || PALETTE[0]; }
  function rotation(jour) { return ROTATIONS[(jour * 7) % ROTATIONS.length]; }

  // Bord déchiré : le talon a été arraché
  var DECHIRE = (function () {
    var pts = ["0 0", "calc(100% - 14px) 0"], n = 14;
    for (var i = 1; i < n; i++) pts.push((i % 2 ? "100%" : "calc(100% - 12px)") + " " + (i * 100 / n).toFixed(1) + "%");
    pts.push("calc(100% - 14px) 100%", "0 100%");
    return "polygon(" + pts.join(",") + ")";
  })();

  // ---------- Le ticket vedette : celui du jour (ou le 1er avant le début) ----------
  // Pas de ticket mis en avant : comme dans un vrai calendrier de l'avent, on cherche le sien.
  var vedette = null;

  // ---------- Mise en page du tas (ordinateur : 8 colonnes, sans trou) ----------
  var RANGS_3 = [[3, 3, 2], [2, 3, 3], [3, 2, 3]];
  function largeurs(n, avecVedette) {
    var spans = [];
    if (avecVedette) { spans.push(3, 2, 2, 3); n -= 4; } // à côté du grand ticket, deux rangées de 5 colonnes
    // des rangées de 3 tickets (3+3+2) et quelques rangées de 4 (2+2+2+2), pour remplir 8 colonnes sans trou
    var k = 0;
    for (var essai = 1; essai <= 6; essai++) { if (n - 4 * essai >= 0 && (n - 4 * essai) % 3 === 0) { k = essai; break; } }
    var r3 = Math.floor((n - 4 * k) / 3), rangs = [];
    for (var a = 0; a < r3; a++) rangs.push(3);
    for (var b = 0; b < k; b++) rangs.splice(Math.round((b + 1) * (rangs.length + 1) / (k + 1)), 0, 4);
    var i3 = 0;
    rangs.forEach(function (t) {
      if (t === 4) spans.push(2, 2, 2, 2);
      else spans.push.apply(spans, RANGS_3[i3++ % 3]);
    });
    return spans;
  }

  var tas = document.getElementById("tas");

  function contenuTicket(jour) {
    var f = film(jour), v = jour === vedette;
    var seance = '<span class="petit">Séance du ' + jourCourt(jour) + " " + numHTML(jour) + " déc.</span>";
    if (estOuverte(jour)) {
      return '<span class="ticket">' +
        '<span class="photo"><img src="' + src(f.affiche) + '" alt="" loading="lazy" width="500" height="750"></span>' +
        '<span class="infos">' + seance + '<span class="titre' + (f.titre.length > 15 ? " long" : "") + '">' + echapper(f.titre) + "</span>" +
          '<span class="petit">' + f.annee + " · " + echapper(f.realisation[0] || "") + "</span></span>" +
        '<span class="num-vu" aria-hidden="true">' + jour + "</span>" +
      "</span>";
    }
    var talon = "Entrée · n° 00" + (jour < 10 ? "0" : "") + jour;
    var tampon = "";
    if (v && estDebloquee(jour)) tampon = '<span class="tampon" aria-hidden="true">Ce<br>soir&nbsp;!</span>';
    else if (v) tampon = '<span class="tampon" aria-hidden="true">Première<br>séance</span>';
    return '<span class="ticket">' +
      '<span class="corps">' + seance + '<span class="gros" aria-hidden="true">' + jour + "</span></span>" +
      '<span class="talon" aria-hidden="true"><span>' + talon + "</span></span>" + tampon +
    "</span>";
  }

  function majTicket(b) {
    var jour = Number(b.dataset.jour), f = film(jour);
    var debloq = estDebloquee(jour), ouverte = estOuverte(jour);
    b.classList.toggle("futur", !debloq);
    b.classList.toggle("prete", debloq && !ouverte);
    b.classList.toggle("vu", ouverte);
    b.innerHTML = contenuTicket(jour);
    if (ouverte) b.setAttribute("aria-label", "Séance du " + dateTexte(jour) + " : " + f.titre + ". Voir la fiche");
    else if (debloq) b.setAttribute("aria-label", "Déchirer le ticket du " + dateTexte(jour));
    else b.setAttribute("aria-label", "Ticket du " + dateTexte(jour) + ", pas encore disponible");
  }

  function dessinerTas() {
    var ordre = ORDRE.filter(function (j) { return j !== vedette && film(j); });
    var spans = largeurs(ordre.length, !!vedette);
    var liste = vedette ? [vedette].concat(ordre) : ordre;
    tas.innerHTML = "";
    liste.forEach(function (jour, i) {
      var c = couleur(jour);
      var b = document.createElement("button");
      b.type = "button";
      b.className = "t" + (jour === vedette ? " vedette" : "");
      b.dataset.jour = jour;
      var span = jour === vedette ? 3 : spans[vedette ? i - 1 : i] || 2;
      b.style.cssText = "--c:" + c[0] + ";--e:" + c[1] + ";--rot:" + (jour === vedette ? -1.5 : rotation(jour)) + "deg;--span:" + span +
        (jour === vedette ? ";--rspan:2" : "") + ";--dechire:" + DECHIRE;
      majTicket(b);
      b.addEventListener("click", function () { clicTicket(b, jour); });
      tas.appendChild(b);
    });
  }
  dessinerTas();
  function ticketDe(jour) { return tas.querySelector('.t[data-jour="' + jour + '"]'); }

  var mouvementReduit = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function arracherTalon(b) {
    var talon = b.querySelector(".talon");
    if (!talon || mouvementReduit) return;
    var r = talon.getBoundingClientRect();
    var vole = document.createElement("span");
    vole.className = "talon-vole";
    var cs = getComputedStyle(b.querySelector(".ticket"));
    vole.style.cssText = "left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px;background:" +
      cs.backgroundColor + ";color:" + cs.color + ";display:grid;place-items:center;border-left:2px dashed currentColor;border-radius:0 4px 4px 0";
    vole.innerHTML = talon.innerHTML;
    vole.firstChild.style.cssText = "writing-mode:vertical-rl;rotate:180deg;font-weight:800;font-size:" + getComputedStyle(talon.firstChild).fontSize + ";letter-spacing:.14em;text-transform:uppercase;white-space:nowrap";
    document.body.appendChild(vole);
    setTimeout(function () { vole.remove(); }, 800);
  }

  function clicTicket(b, jour) {
    if (!estDebloquee(jour)) {
      b.classList.remove("secoue"); void b.offsetWidth; b.classList.add("secoue");
      toast("Ce ticket s'ouvre le " + jourSemaine(jour) + " " + dateTexte(jour) + ".");
      return;
    }
    if (ouvertes.indexOf(jour) === -1) {
      arracherTalon(b);
      ouvertes.push(jour);
      enregistrerOuverte(jour);
      majTicket(b);
      majCeSoir();
      setTimeout(function () { ouvrirFiche(jour); }, mouvementReduit ? 0 : 650);
    } else {
      ouvrirFiche(jour);
    }
  }

  // ---------- La fiche ----------
  var dialog = document.getElementById("fiche");
  var contenu = document.getElementById("fiche-contenu");

  function listeNoms(noms) {
    if (noms.length < 2) return noms.join("");
    return noms.slice(0, -1).join(", ") + " et " + noms[noms.length - 1];
  }
  function paragraphes(texte) {
    return texte.split(/\n+/).map(function (p) { return "<p>" + echapper(p) + "</p>"; }).join("");
  }

  function ouvrirFiche(jour) {
    var f = film(jour);
    if (!f || !estDebloquee(jour)) return;
    var c = couleur(jour);
    var recherche = encodeURIComponent(f.titreVF || f.titre);

    function ligneGenerique(role, noms, classe, suite) {
      var liste = noms.map(function (n, i) {
        return '<span class="nm">' + echapper(n) + (i < noms.length - 1 ? " ·" : "") + "</span>";
      }).join(" ");
      return '<p class="' + (classe || "") + '"><span class="role">' + role + '</span><span class="noms">' + liste + "</span>" + (suite || "") + "</p>";
    }
    var generique = "";
    if (f.realisation.length) generique += ligneGenerique("Réalisation", f.realisation);
    if (f.scenario.length) generique += ligneGenerique("Scénario", f.scenario, "",
      f.roman.length ? '<span class="roman">d\'après le roman de ' + echapper(listeNoms(f.roman)) + "</span>" : "");
    if (f.casting.length) generique += ligneGenerique("Avec", f.casting, "avec");

    function listePlateformes(liste) {
      return liste.map(function (p, i) {
        return '<span class="nom' + (p.length > 18 ? " long" : "") + '">' + echapper(p) +
          (i < liste.length - 1 ? '<span class="sep" aria-hidden="true"> /</span>' : "") + "</span>";
      }).join(" ");
    }
    var seances =
      '<div class="ligne"><dt>Avec abonnement</dt>' +
        (f.abonnement.length ? "<dd>" + listePlateformes(f.abonnement) + "</dd>"
          : '<dd class="rien">Pas disponible en abonnement en ce moment.</dd>') + "</div>" +
      (f.location.length ? '<div class="ligne secondaire"><dt>Location ou achat</dt><dd>' + listePlateformes(f.location) + "</dd></div>" : "");

    contenu.innerHTML =
      '<div class="fiche-bandeau" style="--c:' + c[0] + ";--e:" + c[1] + '">' +
        '<span class="num" aria-hidden="true">' + jour + "</span>" +
        '<span class="seance">Séance du ' + jourSemaine(jour) + " " + numHTML(jour) + " décembre</span>" +
      "</div>" +
      '<div class="fiche-corps">' +
        '<div class="fiche-haut">' +
          '<img class="fiche-affiche" src="' + src(f.affiche) + '" alt="Affiche du film ' + echapper(f.titre) + '" width="500" height="750">' +
          "<div>" +
            '<h2 class="fiche-titre" id="fiche-titre">' + echapper(f.titre) + "</h2>" +
            '<p class="fiche-vf">' + (f.titreVF ? "En VF : " + echapper(f.titreVF) + ", " : "") + f.annee + "</p>" +
          "</div>" +
          '<div class="generique">' + generique + "</div>" +
        "</div>" +
        '<section class="bloc"><h3>Le pitch</h3>' + paragraphes(f.pitch) + "</section>" +
        '<section class="bloc"><h3>' + echapper(f.raisonsTitre) + '</h3><ol class="raisons">' +
          f.raisons.map(function (r, n) {
            return '<li><span class="chiffre" aria-hidden="true">' + (n + 1) + "</span><div>" + paragraphes(r) + "</div></li>";
          }).join("") +
        "</ol></section>" +
        '<section class="bloc"><h3>Où le voir ?</h3>' +
          '<dl class="ou-regarder">' + seances + "</dl>" +
          '<p class="note">Disponibilités en France au ' + echapper(window.VERIF_PLATEFORMES || "") +
          '. Les catalogues changent souvent : <a href="https://www.justwatch.com/fr/recherche?q=' + recherche +
          '" target="_blank" rel="noopener">voir les offres à jour sur JustWatch</a>.</p>' +
        "</section>" +
      "</div>";

    contenu.scrollTop = 0;
    if (!dialog.open) dialog.showModal();
    history.replaceState(null, "", "#case-" + jour);
  }

  dialog.querySelector(".fermer").addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", function () { history.replaceState(null, "", location.pathname + location.search); });

  // ---------- Le ticket jaune de l'en-tête ----------
  var ceSoir = document.getElementById("ce-soir");
  function majCeSoir() {
    if (apercu) { ceSoir.innerHTML = ""; return; }
    if (avant) {
      ceSoir.innerHTML = "<b>Première séance le mardi 1<sup>er</sup> décembre</b>";
    } else if (pendant) {
      var j = auj.j;
      if (!estOuverte(j)) ceSoir.innerHTML = "<b>Ce soir, séance n°" + j + "</b>";
      else if (j < 24) ceSoir.innerHTML = "<b>Prochaine séance demain, le " + (j + 1) + " décembre</b>";
      else ceSoir.innerHTML = "<b>Joyeux Noël</b>";
    } else {
      ceSoir.innerHTML = "<b>Les 24 séances sont ouvertes</b>";
    }
  }
  majCeSoir();
  if (apercu) document.getElementById("apercu").hidden = false;

  // ---------- Petit message ----------
  var toastEl = document.getElementById("toast"), minuteur;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("visible");
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { toastEl.classList.remove("visible"); }, 2600);
  }

  // ---------- Lien direct vers une séance (#case-5) ----------
  var m = location.hash.match(/^#case-(\d{1,2})$/);
  if (m) {
    var jourLien = Number(m[1]);
    if (film(jourLien) && estDebloquee(jourLien)) {
      if (ouvertes.indexOf(jourLien) === -1) {
        ouvertes.push(jourLien);
        enregistrerOuverte(jourLien);
        majTicket(ticketDe(jourLien));
        majCeSoir();
      }
      ouvrirFiche(jourLien);
    }
  }
})();
