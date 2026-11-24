export const lsa45 = {
  title: "Signer le LSA 45 en ligne — CoverView",
  description:
    "Complétez vos coordonnées, consultez le document d’information LSA 45 de CoverView et signez directement depuis votre téléphone, sans compte.",
  eyebrow: "VOTRE DOCUMENT, SIMPLEMENT",
  heading: "Le LSA 45.\nQuelques gestes, et c’est fait.",
  intro:
    "Trois informations pour vous identifier, le document à lire, puis votre signature. Sans compte, sans impression.",
  steps: [
    {
      field: "lastName",
      label: "Quel est votre nom ?",
      hint: "Votre nom de famille, tel qu’il doit apparaître sur le document.",
      autocomplete: "family-name",
    },
    {
      field: "firstName",
      label: "Et votre prénom ?",
      hint: "Pour compléter votre identité sur le document.",
      autocomplete: "given-name",
    },
    {
      field: "email",
      label: "Quelle est votre adresse email ?",
      hint: "Elle sera transmise à CoverView avec votre document signé.",
      autocomplete: "email",
    },
  ] as const,
  next: "Continuer",
  noscript:
    "Activez JavaScript pour compléter et signer le document. Vous pouvez aussi nous contacter.",
  back: "Retour",
  enter: "ou appuyez sur Entrée",
  progress: "Étape {current} sur 4",
  invalid: "Vérifiez ce champ avant de continuer.",
  honeypot: "Site web",
  privacy:
    "Vos coordonnées et votre signature servent à compléter ce document et à le transmettre à CoverView. Aucune localisation n’est demandée.",
  readTitle: "Lisez, puis signez.",
  readHint:
    "Voici le document original, en deux pages. Votre nom et votre signature seront placés dans les espaces prévus.",
  document: "Document LSA 45",
  page: "Page {page} sur 2",
  enlarge: "Agrandir",
  close: "Fermer",
  original: "Ouvrir le PDF original",
  edit: "Modifier mes coordonnées",
  sign: "Votre signature",
  signHint: "Signez avec votre doigt, votre stylet ou votre souris.",
  pad: {
    drawHelp: "",
    keyboardHelp: "Clavier : Espace pour poser ou lever le stylo, flèches pour dessiner.",
    drawLabel: "Zone de signature",
    penDown: "Stylo posé",
    penUp: "Stylo levé",
    clear: "Effacer",
  },
  consent:
    "J’ai pris connaissance du document LSA 45 présenté ci-dessus et je confirme ma signature.",
  send: "Envoyer",
  sending: "Enregistrement…",
  processing: "Votre signature est reçue.",
  processingHint:
    "Nous préparons votre document signé. Vous pouvez patienter ici pour voir la confirmation.",
  completed: "C’est terminé.",
  completedHint:
    "Votre LSA 45 signé est enregistré et transmis à CoverView. Vous n’avez rien d’autre à faire.",
  failed:
    "La préparation du document prend plus de temps que prévu. Votre signature est conservée. Contactez-nous pour la suite.",
  retry: "Réessayer l’envoi",
  check: "Vérifier le statut",
  unavailable:
    "La signature en ligne est momentanément indisponible. Vos réponses restent sur cet écran. Vous pouvez réessayer ou nous contacter.",
  uncertain:
    "La confirmation n’a pas pu être reçue. Réessayez : votre envoi sera repris sans créer de doublon.",
  contact: "Contacter CoverView",
  home: "Revenir au site",
  another: "Compléter un autre LSA 45",
  place: "Genève, le {date}",
  dateHint: "La date définitive est celle de l’enregistrement, à l’heure suisse.",
  signatureInvalid: "Tracez votre signature avant d’envoyer.",
  reference: "Référence : {id}",
  checkFailed:
    "Impossible d’actualiser le statut pour le moment. Votre signature reste enregistrée.",
};
