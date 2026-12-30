{
  const S = window.SITE, $ = (s, r = document) => r.querySelector(s);
  const demo = !S.api;

  // Petit constructeur d'éléments : les textes ne sont jamais interprétés comme du HTML.
  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids.filter(k => k != null));
    return e;
  };
  const lien = (href, texte) => el("a", { href, textContent: texte });
  const https = u => /^https:\/\//.test(u || "");

  // Rubriques selon l'étape du site
  document.querySelectorAll("[data-etapes]").forEach(e => {
    if (!e.dataset.etapes.split(" ").includes(String(S.etape))) e.hidden = true;
  });
  $("#demo").hidden = !demo;
  if (S.etape === 3 && https(S.photos)) Object.assign($("#lien-photos"), { href: S.photos, hidden: false });

  // Programme du foyer
  const etape = p => el("li", {}, el("time", { textContent: p.heure }), el("div", {}, el("b", { textContent: p.titre }), p.texte));
  const programme = (eglise, etapes, adresse) => {
    $("#samedi").replaceChildren(...[
      { heure: eglise.heure || "À venir", titre: "Cérémonie religieuse", texte: eglise.nom || "Lieu et horaire communiqués prochainement." },
      ...etapes].map(etape));
    $("#agenda").href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
      action: "TEMPLATE", text: "Mariage de Marion & Maxime", dates: "20270911/20270912", location: adresse });
  };

  const lieu = (id, l, attente) => {
    const a = $(id);
    a.replaceChildren($("h3", a), el("p", { className: "lieu", textContent: l.nom || attente }), el("p", { textContent: l.adresse || "Le lieu et l'horaire seront communiqués prochainement." }));
    if (l.details) a.append(el("p", { textContent: l.details }));
    if (l.adresse) a.append(el("a", { className: "bouton", textContent: "Voir l'itinéraire", target: "_blank", rel: "noopener",
      href: "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(l.nom + ", " + l.adresse) }));
  };

  // Contacts, histoire, cadeaux
  $("#temoins").textContent = S.temoins ? `Parlez-en à nos témoins\u00a0: ${S.temoins}.` : "Parlez-en à nos témoins. Leurs coordonnées arrivent bientôt.";
  $("#contact").append(...(S.email ? ["Écrivez-nous\u00a0: ", lien("mailto:" + S.email, S.email), "."] : ["Écrivez-nous. Notre adresse arrive bientôt."]));
  if (S.histoire.length) $("#recit").append(...S.histoire.map(h => el("div", {},
    h.photo ? el("img", { src: h.photo, alt: h.titre, loading: "lazy" }) : null, el("h3", { textContent: h.titre }), el("p", { textContent: h.texte }))));
  else $("#recit").replaceWith(el("p", { className: "chapo", textContent: "La rencontre, la vie à deux, la demande\u00a0: nous vous raconterons tout ici très bientôt." }));
  $("#cagnotte").append(...(https(S.cagnotte)
    ? ["Si vous souhaitez nous gâter, ", lien(S.cagnotte, "une cagnotte est ouverte ici"), ", et une urne vous attendra sur place."]
    : ["Si vous souhaitez nous gâter, une urne vous attendra sur place. Une cagnotte en ligne ouvrira aussi très bientôt."]));

  // ---- Réponses ----
  const appel = async corps => {
    if (demo) {
      if (!window.DEMO) await new Promise((ok, non) => document.head.append(el("script", { src: "demo.js", onload: ok, onerror: non })));
      const f = window.DEMO[corps.code];
      if (!f) return { erreur: "code" };
      if (corps.action === "repondre") f.reponse = corps.reponse;
      return { ok: true, ...f };
    }
    // text/plain évite une vérification préalable que Google n'accepte pas
    const r = await fetch(S.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(corps) });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  };
  const ERREURS = {
    code: "Ce code n'est pas reconnu. Vérifiez les lettres sur votre faire-part.",
    ferme: "Le formulaire est fermé. Pour tout changement, écrivez-nous.",
    attente: "Trop d'essais pour le moment. Réessayez dans quelques minutes.",
    reseau: "La connexion n'a pas abouti. Votre réponse n'est pas enregistrée, merci de réessayer."
  };
  const fCode = $("#f-code"), fR = $("#f-rsvp"), merci = $("#merci"), errCode = $("#err-code"), errR = $("#err-rsvp");
  let code = "", foyer = null;

  const envoyer = async (form, err, corps, suite) => {
    const b = $("button.bouton", form);
    err.textContent = ""; b.disabled = true;
    try {
      const r = await appel(corps);
      if (r.ok) suite(r); else err.textContent = ERREURS[r.erreur] || ERREURS.reseau;
    } catch { err.textContent = ERREURS.reseau; }
    b.disabled = false;
  };

  const ouiNon = (nom, titre, valeur, requis = true) => el("fieldset", { className: "choix" }, el("legend", { textContent: titre }),
    ...["Oui", "Non"].map(v => el("label", {}, el("input", { type: "radio", name: nom, id: `${nom}-${v}`, value: v, required: requis, checked: valeur === v }), el("span", { textContent: v }))));
  const champ = (nom, titre, ctrl) => el("div", { className: "champ" }, el("label", { htmlFor: nom, textContent: titre }), Object.assign(ctrl, { id: nom, name: nom }));
  const texte = (v, plus = {}) => el("input", { type: "text", maxLength: 300, value: v || "", ...plus });

  const dessiner = () => {
    const r = foyer.reponse || {}, P = r.personnes || {};
    const blocs = foyer.membres.map(m => {
      const p = P[m.id] || {}, sel = el("select", {}, ...["Aucun", "Végétarien", "Autre"].map(v => el("option", { textContent: v, selected: p.regime === v })));
      const repas = el("div", { className: "paire" }, champ("regime-" + m.id, "Régime alimentaire", sel), champ("allergies-" + m.id, "Allergies ou précisions", texte(p.allergies)));
      const bloc = el("fieldset", { className: "personne" }, el("legend", { className: "nom", textContent: m.prenom }),
        ouiNon("samedi-" + m.id, "Samedi", p.samedi),
        foyer.brunch && m.brunch !== false ? ouiNon("brunch-" + m.id, "Brunch du dimanche", p.brunch) : null, repas);
      const maj = () => { repas.hidden = !bloc.querySelector('input[value="Oui"]:checked'); };
      bloc.addEventListener("change", maj); maj();
      return bloc;
    });
    fR.replaceChildren(...blocs,
      el("div", { className: "personne" },
        ouiNon("navette", "Une navette vous intéresserait\u00a0?", r.navette, false),
        champ("contact-foyer", "E-mail ou téléphone", texte(r.contact, { required: true, autocomplete: "email" })),
        el("details", { open: !!(r.chanson || r.message) }, el("summary", { textContent: "Ajouter une chanson ou un petit mot" }),
          champ("chanson", "La chanson qui vous fera danser", texte(r.chanson)),
          champ("message", "Un mot pour les mariés", el("textarea", { rows: 2, maxLength: 1000, value: r.message || "" })))),
      el("button", { className: "bouton", textContent: "Envoyer notre réponse" }),
      el("p", { className: "petit", textContent: "Vos réponses servent uniquement à organiser le mariage et seront supprimées ensuite." }));
    fR.lastChild.style.marginTop = "12px";
  };
  const montrer = e => { [fR, merci].forEach(x => { x.hidden = x !== e; }); };

  const ouvrir = f => {
    foyer = f; errR.textContent = "";
    const d = $("#dimanche");
    d.hidden = !f.brunch;
    if (f.brunch) $("ol", d).replaceChildren(etape(f.brunch));
    programme(f.eglise, f.programme, f.fete.nom + ", " + f.fete.adresse);
    lieu("#eglise", f.eglise, "Église à confirmer"); lieu("#fete", f.fete);
    $("#acces").replaceChildren(...f.acces.map(([t, x]) => el("p", {}, el("b", { textContent: t }), x)));
    document.querySelectorAll("[data-prive]").forEach(e => { e.hidden = false; });
    // Où dormir
    $("#loge").hidden = !f.loge; $("#loge").textContent = f.loge;
    $("#adresses .chapo").textContent = f.introAdresses; $("#adresses").hidden = !f.hebergements.length;
    $("#hotels").replaceChildren(...f.hebergements.map(([nom, ou, prix, tel]) => el("li", {},
      el("b", { textContent: nom }), el("span", { textContent: prix }), el("span", { textContent: ou }),
      el("span", {}, /^0[\d ]+$/.test(tel) ? lien("tel:+33" + tel.replace(/ /g, "").slice(1), tel) : tel))));
    $("#dormir").hidden = $("#nav-dormir").hidden = !(f.loge || f.hebergements.length) || S.etape === 3;
    $("#bienvenue p").textContent = "Bienvenue, " + f.foyer;
    fCode.hidden = true; $("#bienvenue").hidden = false;
    if (f.reponse) remercier();
    else if (f.ferme) { montrer(null); errR.textContent = ERREURS.ferme; }
    else { dessiner(); montrer(fR); }
  };
  const remercier = () => {
    const P = foyer.reponse.personnes, vient = Object.values(P).some(p => p.samedi === "Oui" || p.brunch === "Oui");
    const b = el("button", { type: "button", className: "bouton", textContent: "Modifier notre réponse" });
    b.onclick = () => { dessiner(); montrer(fR); };
    merci.replaceChildren(
      el("h3", { textContent: vient ? "C'est noté, et nous sommes ravis\u00a0!" : "Merci de nous avoir prévenus." }),
      el("p", { textContent: vient ? "Vous pouvez modifier votre réponse jusqu'au 28 février." : "Vous allez nous manquer, et nous trinquerons à votre santé." }),
      el("ul", {}, ...foyer.membres.map(m => { const p = P[m.id] || {};
        return el("li", {}, el("b", { textContent: m.prenom }), `\u00a0: samedi ${(p.samedi || "sans réponse").toLowerCase()}` + (foyer.brunch && m.brunch !== false ? `, brunch ${(p.brunch || "sans réponse").toLowerCase()}` : "")); })), ...(foyer.ferme ? [] : [b]));
    montrer(merci);
  };

  fCode.addEventListener("submit", e => {
    e.preventDefault();
    code = $("#code").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    envoyer(fCode, errCode, { action: "ouvrir", code }, f => { memoire(code); ouvrir(f); });
  });

  // Le code est retenu sur l'appareil, pour ne pas le ressaisir à chaque visite
  const memoire = v => {
    try { return v === undefined ? localStorage.getItem("code") : v ? localStorage.setItem("code", v) : localStorage.removeItem("code"); }
    catch { return null; }
  };
  $("#changer").addEventListener("click", () => { memoire(""); scrollTo(0, 0); location.reload(); });
  if (memoire()) { $("#code").value = memoire(); fCode.requestSubmit(); }
  fR.addEventListener("submit", e => {
    e.preventDefault();
    const d = new FormData(fR), v = n => (d.get(n) || "").toString().trim(), personnes = {};
    foyer.membres.forEach(m => {
      const p = { samedi: v("samedi-" + m.id), brunch: foyer.brunch && m.brunch !== false ? v("brunch-" + m.id) : "" };
      const vient = p.samedi === "Oui" || p.brunch === "Oui";
      personnes[m.id] = { ...p, regime: vient ? v("regime-" + m.id) : "", allergies: vient ? v("allergies-" + m.id) : "" };
    });
    const reponse = { personnes, contact: v("contact-foyer"), navette: v("navette"), chanson: v("chanson"), message: v("message") };
    envoyer(fR, errR, { action: "repondre", code, reponse }, () => { foyer.reponse = reponse; remercier(); merci.focus(); });
  });

}
