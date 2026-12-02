// The site's shared menus, with highlights on the left and a filterable list on
// the right). Every link is a page of its own: no anchor.
import { hyperionCopy } from "./hyperion";
export type NavigationIcon =
  | "heart-pulse"
  | "chart"
  | "scale"
  | "compare"
  | "book"
  | "calculator"
  | "sliders"
  | "search-check"
  | "file"
  | "shield"
  | "folder"
  | "briefcase"
  | "route"
  | "signature"
  | "trending";
export type NavigationLink = { href: string; icon: NavigationIcon; label: string };
type NavigationHighlight = NavigationLink & { description: string };
export type NavigationMenu = {
  id: "comparateur" | "audit" | "demarches" | "guides";
  label: string;
  highlightsTitle: string;
  listTitle: string;
  highlights: NavigationHighlight[];
  links: NavigationLink[];
};

export const navigation = {
  label: "Navigation principale",
  home: "Accueil CoverView",
  open: "Ouvrir le menu",
  close: "Fermer le menu",
  menuTitle: "Menu",
  filter: "Filtrer…",
  filterLabel: "Filtrer les liens de ce menu",
  empty: "Aucun lien ne correspond.",
  cart: "Mon panier",
  signIn: "Se connecter",
  createAccount: "Créer un compte",
  menus: [
    {
      id: "comparateur",
      label: "Comparateur",
      highlightsTitle: "À la une",
      listTitle: "Comparer",
      highlights: [
        {
          href: "/hyperion-3e-pilier",
          icon: "trending",
          label: hyperionCopy.navLabel,
          description: hyperionCopy.navDescription,
        },
        {
          href: "/comparateur-assurance-maladie-2027",
          icon: "heart-pulse",
          label: "Assurance maladie 2027",
          description:
            "Les primes officielles de toutes les caisses, par commune, modèle et franchise.",
        },
        {
          href: "/benchmark",
          icon: "chart",
          label: "Comparer un 3e pilier",
          description: "Frais, risques, protections et flexibilité dans un cadre commun.",
        },
        {
          href: "/etudes-de-cas/comparaison",
          icon: "scale",
          label: "Deux 3es piliers face à face",
          description: "Un cas fictif pour examiner une nouvelle proposition avant de choisir.",
        },
      ],
      links: [
        { href: "/hyperion-3e-pilier", icon: "trending", label: hyperionCopy.navLabel },
        {
          href: "/comparateur-assurance-maladie-2027",
          icon: "heart-pulse",
          label: "Assurance maladie",
        },
        {
          href: "/resiliation-assurance-maladie",
          icon: "signature",
          label: "Lettre de résiliation LAMal",
        },
        {
          href: "/comparateur-complementaires-2027",
          icon: "shield",
          label: "Complémentaires santé",
        },
        { href: "/comparer", icon: "compare", label: "Comparer mes options" },
        { href: "/benchmark", icon: "chart", label: "Critères du benchmark" },
        { href: "/articles/lire-un-benchmark", icon: "book", label: "Lire un benchmark" },
        { href: "/calculer-retraite", icon: "calculator", label: "Calculer ma retraite" },
        { href: "/outils", icon: "sliders", label: "Simulateurs" },
      ],
    },
    {
      id: "audit",
      label: "Audit",
      highlightsTitle: "À la une",
      listTitle: "Analyser",
      highlights: [
        {
          href: "/audit-3e-pilier",
          icon: "search-check",
          label: "Auditer mon 3e pilier",
          description:
            "Capital espéré, capital nécessaire et années de cotisation : votre audit en 3 minutes.",
        },
        {
          href: "/rapports/exemple",
          icon: "file",
          label: "Votre rapport de prévoyance",
          description: "Les dix volets d’un rapport, à travers un exemple fictif.",
        },
        {
          href: "/etudes-de-cas/maintien",
          icon: "shield",
          label: "Conserver son 3e pilier",
          description: "Quand l’analyse confirme que le contrat actuel répond à vos besoins.",
        },
      ],
      links: [
        { href: "/audit-3e-pilier", icon: "search-check", label: "Auditer mon 3e pilier" },
        { href: "/analyser-3p", icon: "search-check", label: "Analyser mon 3e pilier" },
        { href: "/recuperer-contrats", icon: "folder", label: "Récupérer mes contrats" },
        { href: "/retrouver-lpp", icon: "briefcase", label: "Retrouver mes avoirs LPP" },
        { href: "/rapports", icon: "file", label: "Rapport de prévoyance" },
        { href: "/methode", icon: "route", label: "Notre méthode" },
        { href: "/signature", icon: "signature", label: "Procurations et signature" },
        { href: "/articles/pourquoi-conserver", icon: "book", label: "Changer de 3e pilier ?" },
      ],
    },
    {
      id: "demarches",
      label: "Démarches",
      highlightsTitle: "En quelques étapes",
      listTitle: "Formulaires et documents",
      highlights: [
        {
          href: "/lsa-45",
          icon: "signature",
          label: "Compléter le LSA 45",
          description: "Lire et signer le document directement en ligne, sans créer de compte.",
        },
        {
          href: "/resiliation-assurance-maladie",
          icon: "file",
          label: "Résilier mon assurance de base",
          description: "Préparer, signer et télécharger votre lettre de résiliation LAMal.",
        },
        {
          href: "/faire-signer",
          icon: "signature",
          label: "Faire signer un PDF",
          description:
            "Espace du responsable : préparer un document et partager son lien de signature.",
        },
      ],
      links: [
        { href: "/lsa-45", icon: "signature", label: "Compléter le LSA 45" },
        {
          href: "/resiliation-assurance-maladie",
          icon: "file",
          label: "Lettre de résiliation LAMal",
        },
        { href: "/faire-signer", icon: "signature", label: "Faire signer un PDF" },
        { href: "/audit-3e-pilier", icon: "search-check", label: "Questionnaire 3e pilier" },
        { href: "/retrouver-lpp", icon: "briefcase", label: "Retrouver mes avoirs LPP" },
        { href: "/recuperer-contrats", icon: "folder", label: "Récupérer mes contrats" },
        { href: "/contact", icon: "book", label: "Nous contacter" },
      ],
    },
    {
      id: "guides",
      label: "Guides",
      highlightsTitle: "Fiscalité 2027",
      listTitle: "Comprendre",
      highlights: [
        {
          href: "/articles/deductions-3b-geneve-2027",
          icon: "book",
          label: "3B à Genève · déductions 2027",
          description: "Plafonds ICC, situation familiale et conditions de déduction.",
        },
        {
          href: "/articles/deductions-3a-2027",
          icon: "book",
          label: "3A · déductions 2027",
          description: "Les montants avec ou sans LPP et les repères pour les rachats.",
        },
      ],
      links: [
        { href: "/articles", icon: "book", label: "Tous les guides et articles" },
        {
          href: "/articles/deductions-3b-geneve-2027",
          icon: "file",
          label: "Fiscalité 3B à Genève",
        },
        { href: "/articles/deductions-3a-2027", icon: "file", label: "Fiscalité 3A en Suisse" },
        { href: "/glossaire", icon: "book", label: "Le glossaire de la prévoyance" },
      ],
    },
  ] satisfies NavigationMenu[],
};
