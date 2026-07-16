

// État global de la partie : c'est la "mémoire" du jeu
const state = {
    joueur: null,             // Le pion de l'utilisateur : "X" ou "O"
    ordinateur: null,         // Le pion de l'ordinateur : toujours l'opposé de "joueur"
    plateau: {},                // Contenu de chaque case, ex: { "1-1": "X", "1-2": "", ... }
    partieEnCours: false,      // true tant qu'une manche est en cours
    tourJoueur: false,         // true = c'est au joueur de jouer, false = plateau bloqué (tour de l'ordi ou partie finie)
    scoreJoueur: 0,             // Nombre de victoires du joueur
    timeoutOrdinateur: null    // Référence au setTimeout() du coup de l'ordinateur, pour pouvoir l'annuler
};

//Toutes les combinaisons de 3 cases qui font gagner une partie (lignes, colonnes, diagonales)
const COMBINAISONS_GAGNANTES = [
    ["1-1", "1-2", "1-3"],
    ["2-1", "2-2", "2-3"],
    ["3-1", "3-2", "3-3"],
    ["1-1", "2-1", "3-1"],
    ["1-2", "2-2", "3-2"],
    ["1-3", "2-3", "3-3"],
    ["1-1", "2-2", "3-3"],
    ["1-3", "2-2", "3-1"]
];

// Point d'entrée : prépare tous les événements et l'affichage initial
function init() {
    // Clic sur les boutons de choix du pion
    document.getElementById("X").addEventListener("click", () => choisirPion("X"));
    document.getElementById("O").addEventListener("click", () => choisirPion("O"));
    //Initialisation des boutons
    // Cases du tableau
    document.querySelectorAll("table button").forEach(btn => {
        btn.addEventListener("click", () => jouerCase(btn.id));
    });

    // Bouton rejouer
    document.getElementById("rejouer").addEventListener("click", rejouer);

    // Bouton reset
    document.getElementById("reset").addEventListener("click", reset);

    // Au premier chargement, le plateau est vide et bloqué
    state.tourJoueur = false;
    activerPlateau(false);
    viderPlateau();
    
}

// Enregistre le pion choisi par le joueur et lance la première manche
function choisirPion(symbole) {
    state.joueur = symbole;
    // If/else raccourcie : condition ? siVrai : siFaux
    state.ordinateur = symbole === "X" ? "O" : "X";

    // Le pion ne se choisit qu'une seule fois : on cache la zone de choix
    document.getElementById("ChoixPion").style.display = "none";
    mettreAJourCompteur();
    demarrerManche();
}

// Démarre (ou redémarre) une manche avec le pion déjà choisi
function demarrerManche() {
    // Sécurité : on annule un éventuel coup de l'ordinateur resté en attente d'une manche précédente
    clearTimeout(state.timeoutOrdinateur);

    state.partieEnCours = true;

    viderPlateau();
    document.getElementById("resultat").textContent = "";

    if (state.ordinateur === "X") {
        // L'ordinateur commence : le plateau reste bloqué jusqu'à ce qu'il ait joué
        state.tourJoueur = false;
        activerPlateau(false);
        tourOrdinateur();
    } else {
        // C'est au joueur de commencer
        state.tourJoueur = true;
        activerPlateau(true);
    }
}

// Gère le clic du joueur sur une case du plateau
function jouerCase(id) {
    // Double sécurité : partie en cours ET c'est bien le tour du joueur
    if (!state.partieEnCours || !state.tourJoueur) return;
    if (state.plateau[id] !== "") return; // case déjà occupée

    poserSymbole(id, state.joueur);

    // On bloque IMMÉDIATEMENT le plateau après le coup du joueur,
    // avant même de savoir si la partie continue ou non
    state.tourJoueur = false;
    activerPlateau(false);

    if (verifierFinDePartie(state.joueur)) return;

    tourOrdinateur();
}

// Fait jouer l'ordinateur : choisit une case vide au hasard, avec un petit délai
function tourOrdinateur() {
    if (!state.partieEnCours) return;

     const id = caseAleatoireVide();
    state.timeoutOrdinateur = setTimeout(() => {
        poserSymbole(id, state.ordinateur);

        // Si la partie continue après le coup de l'ordinateur, on redonne la main au joueur
        if (!verifierFinDePartie(state.ordinateur)) {
            state.tourJoueur = true;
            activerPlateau(true);
        }
    }, 400);
}

// Choisit une case vide au hasard
function caseAleatoireVide() {
    // permet d'avoir que les cases vides
    const casesVides = Object.keys(state.plateau).filter(id => state.plateau[id] === ""); 
    console.log(casesVides);
    if (casesVides.length === 0) return null;

    const index = Math.floor(Math.random() * casesVides.length);
    console.log(casesVides[index]);
    return casesVides[index] // retourne par exemple la clé : 2-3
;
}

// Place un symbole sur une case (données + affichage)
function poserSymbole(id, symbole) {
    state.plateau[id] = symbole;

    const bouton = document.getElementById(id);
    bouton.textContent = symbole;
    bouton.disabled = true;
}

// Vérifie si le dernier coup, termine la partie, met à jour score et message
function verifierFinDePartie(symbole) {
    if (verifierVictoire(symbole)) {
        state.partieEnCours = false;
        state.tourJoueur = false;
        activerPlateau(false);

        if (symbole === state.joueur) {
            state.scoreJoueur++;
            afficherResultat("Vous avez gagné !");
        } else {
            afficherResultat("Vous avez perdu !");
        }

        mettreAJourCompteur();
        return true;
    }

    if (verifierEgalite()) {
        state.partieEnCours = false;
        state.tourJoueur = false;
        activerPlateau(false);
        afficherResultat("Égalité !");
        mettreAJourCompteur();
        return true;
    }

    return false;
}

// Vérifie si le symbole donné occupe une combinaison gagnante
function verifierVictoire(symbole) {
    // On parcourt chaque combinaison gagnante
    for (let i = 0; i < COMBINAISONS_GAGNANTES.length; i++) {

        let combinaison = COMBINAISONS_GAGNANTES[i];

        // On vérifie les 3 cases de cette combinaison
        if (
            state.plateau[combinaison[0]] === symbole &&
            state.plateau[combinaison[1]] === symbole &&
            state.plateau[combinaison[2]] === symbole
        ) {
            return true;
        }
    }

    return false;
}

// Vérifie si toutes les cases du plateau sont remplies
function verifierEgalite() {
     // Parcourt toutes les cases du plateau
     for (let id in state.plateau) {

        // Si une case est vide, la partie peut encore continuer
        if (state.plateau[id] === "") {
            return false;
        }
    }
    // Toutes les cases contiennent X ou O
    return true;
}

// Affiche un message de résultat
function afficherResultat(message) {
    document.getElementById("resultat").textContent = message;
}

// Met à jour le texte du compteur de victoires
function mettreAJourCompteur() {
    document.querySelector("header h2").textContent =
        `Compteur de victoire :  ${state.scoreJoueur}`;
}

// Active ou désactive toutes les cases du plateau
function activerPlateau(actif) {
    document.querySelectorAll("table button").forEach(btn => {
        btn.disabled = !actif; //Actif renvoie true or false du coup le "!" fait l'inverse 
    });
}

// Réinitialise le plateau (données + affichage)
function viderPlateau() {
    document.querySelectorAll("table button").forEach(btn => {
        state.plateau[btn.id] = "";
        btn.textContent = "";
        btn.disabled = true;
    });
}

// Relance une nouvelle manche avec le même pion (le score n'est pas réinitialisé)
function rejouer() {
    if (!state.joueur) return; // sécurité si aucun pion n'a encore été choisi

    demarrerManche();
}

// Remise à zéro complète : score, plateau, et redemande le choix du pion
function reset() {
    // On annule un éventuel coup de l'ordinateur resté en attente
    clearTimeout(state.timeoutOrdinateur);

    // Remise à zéro de tout l'état
    state.joueur = null;
    state.ordinateur = null;
    state.partieEnCours = false;
    state.tourJoueur = false;
    state.scoreJoueur = 0;
    state.scoreOrdinateur = 0;
    state.scoreEgalite = 0;

    viderPlateau();
    activerPlateau(false);
    afficherResultat("");
    // on n'affiche plus le score
    document.querySelector("header h2").textContent = "";
    // On réaffiche le choix du pion
    document.getElementById("ChoixPion").style.display = "";
}
// Lancement du script une fois le HTML entièrement chargé
document.addEventListener("DOMContentLoaded", init);