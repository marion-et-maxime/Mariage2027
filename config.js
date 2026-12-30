// Informations visibles par tout le monde. Rien de privé ici : ni lieu, ni nom d'invité, ni code.
window.SITE = {
  // 1 = réponses des invités, 2 = déroulé définitif, 3 = remerciements et photos
  etape: 1,

  // Adresse de l'application Google (voir LISEZMOI.md). Vide = démonstration, rien n'est envoyé.
  api: "https://script.google.com/macros/s/AKfycbyVz8QGiasow-sEFDi9f-BYZINdzs_vqLTsQYrmyzOvuOQGvvAz9kWsTI0WBtqNftP7Yg/exec",

  // Laisser vide tant que l'information n'est pas connue.
  email: "",
  temoins: "",
  cagnotte: "",
  photos: "",

  // Notre histoire : { titre, texte, photo } (photo facultative)
  histoire: []
};
