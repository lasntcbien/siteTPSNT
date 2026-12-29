(() => {
  const URL_FIREBASE = new Array(
    "https://lasntcbien-default-rtdb",
    "europe-west1",
    "firebasedatabase",
    "app"
  ).join(".");
  const CLE_SESSION = "cookie_clicker_compte_connecte_v1";
  const CLE_PSEUDO = "cookie_clicker_pseudo_v1";

  const boutonOuvrir = document.getElementById("btn-ouvrir-connexion");
  const modale = document.getElementById("modale-connexion");
  const boutonFermer = document.getElementById("btn-fermer-modale");
  const inputNom = document.getElementById("auth-nom");
  const inputMdp = document.getElementById("auth-mdp");
  const boutonConnecter = document.getElementById("btn-connecter");
  const boutonInscrire = document.getElementById("btn-inscrire");
  const boutonDeconnecter = document.getElementById("btn-deconnecter");
  const messageAuth = document.getElementById("auth-message");
  const champPseudoJeu = document.getElementById("input-pseudo");

  if (!boutonOuvrir || !modale || !boutonConnecter) return;

  function enHexa(octets) {
    return Array.from(octets, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  function genererSel() {
    const octets = new Uint8Array(16);
    crypto.getRandomValues(octets);
    return enHexa(octets);
  }

  async function hacherMotDePasse(mdp, sel) {
    const donnees = new TextEncoder().encode(sel + ":" + mdp);
    const empreinte = await crypto.subtle.digest("SHA-256", donnees);
    return enHexa(new Uint8Array(empreinte));
  }

  function lireSession() {
    try {
      return localStorage.getItem(CLE_SESSION) || "";
    } catch (e) {
      return "";
    }
  }

  function appliquerSession(pseudo) {
    try {
      if (pseudo) {
        localStorage.setItem(CLE_SESSION, pseudo);
        localStorage.setItem(CLE_PSEUDO, pseudo);
      } else {
        localStorage.removeItem(CLE_SESSION);
      }
    } catch (e) {}

    window.utilisateurConnecte = pseudo || null;
    boutonOuvrir.textContent = pseudo ? "Compte : " + pseudo : "Connexion";
    if (boutonDeconnecter) boutonDeconnecter.hidden = !pseudo;

    if (champPseudoJeu) {
      if (pseudo) {
        champPseudoJeu.value = pseudo;
        champPseudoJeu.readOnly = true;
      } else {
        champPseudoJeu.readOnly = false;
      }
    }
  }

  function validerChamps() {
    const nom = inputNom.value.trim();
    const mdp = inputMdp.value;
    if (!/^[a-zA-Z0-9_-]{3,16}$/.test(nom)) {
      messageAuth.textContent = "Nom : 3 à 16 caractères (lettres, chiffres, _ ou -).";
      return null;
    }
    if (mdp.length < 4) {
      messageAuth.textContent = "Mot de passe : 4 caractères minimum.";
      return null;
    }
    return { nom, cle: nom.toLowerCase(), mdp };
  }

  async function connecterCompte() {
    const saisie = validerChamps();
    if (!saisie) return;
    messageAuth.textContent = "Connexion en cours...";
    try {
      const rep = await fetch(URL_FIREBASE + "/comptes/" + saisie.cle + ".json", { cache: "no-store" });
      if (!rep.ok) throw new Error("HTTP " + rep.status);
      const compte = await rep.json();
      if (!compte) {
        messageAuth.textContent = "Compte introuvable. Clique sur Créer un compte.";
        return;
      }
      const hashTest = await hacherMotDePasse(saisie.mdp, compte.sel);
      if (hashTest !== compte.hash) {
        messageAuth.textContent = "Mot de passe incorrect.";
        return;
      }
      appliquerSession(compte.pseudo);
      inputMdp.value = "";
      messageAuth.textContent = "Connecté en tant que " + compte.pseudo + ".";
      modale.hidden = true;
    } catch (err) {
      messageAuth.textContent = "Erreur réseau (" + err.message + ")";
    }
  }

  boutonOuvrir.addEventListener("click", () => {
    messageAuth.textContent = "";
    modale.hidden = false;
    inputNom.focus();
  });

  boutonFermer.addEventListener("click", () => {
    modale.hidden = true;
  });

  modale.addEventListener("click", (e) => {
    if (e.target === modale) modale.hidden = true;
  });

  boutonConnecter.addEventListener("click", connecterCompte);

  const surEntree = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      connecterCompte();
    }
  };
  inputNom.addEventListener("keydown", surEntree);
  inputMdp.addEventListener("keydown", surEntree);

  boutonInscrire.addEventListener("click", async () => {
    const saisie = validerChamps();
    if (!saisie) return;
    messageAuth.textContent = "Création du compte...";
    try {
      const verif = await fetch(URL_FIREBASE + "/comptes/" + saisie.cle + ".json", { cache: "no-store" });
      if (!verif.ok) throw new Error("HTTP " + verif.status);
      if (await verif.json()) {
        messageAuth.textContent = "Ce nom est déjà pris.";
        return;
      }
      const sel = genererSel();
      const hash = await hacherMotDePasse(saisie.mdp, sel);
      const creation = await fetch(URL_FIREBASE + "/comptes/" + saisie.cle + ".json", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pseudo: saisie.nom, sel, hash })
      });
      if (!creation.ok) throw new Error("HTTP " + creation.status);
      appliquerSession(saisie.nom);
      inputMdp.value = "";
      messageAuth.textContent = "Compte " + saisie.nom + " créé !";
      modale.hidden = true;
    } catch (err) {
      messageAuth.textContent = "Erreur création (" + err.message + ")";
    }
  });

  if (boutonDeconnecter) {
    boutonDeconnecter.addEventListener("click", () => {
      appliquerSession("");
      messageAuth.textContent = "Déconnecté.";
    });
  }

  appliquerSession(lireSession());
})();
