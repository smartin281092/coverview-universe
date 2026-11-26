export const healthTermination = {
  title: "Lettre de résiliation d’assurance maladie de base | CoverView",
  description:
    "Préparez votre lettre de résiliation LAMal, relisez-la, signez à l’écran et téléchargez le PDF. Sans compte.",
  eyebrow: "Assurance maladie · Votre lettre",
  heading: "Votre lettre de résiliation.\nPrête en quelques gestes.",
  introduction:
    "Renseignez vos informations, signez à l’écran et téléchargez votre lettre. Vous pourrez ensuite l’envoyer à votre assurance.",
  scope:
    "Pour votre propre assurance de base, si vous êtes majeur. Une lettre par personne. Vos assurances complémentaires restent inchangées.",
  start: "Commencer",
  next: "Continuer",
  back: "Retour",
  edit: "Modifier mes informations",
  privacy:
    "Vos informations et votre signature restent dans ce navigateur. Aucun compte nécessaire, aucun envoi automatique.",
  progress: "Étape {step} sur 5",
  enter: "ou appuyez sur Entrée",
  steps: [
    {
      title: "Quel est votre nom complet ?",
      help: "Comme il apparaît sur votre police d’assurance.",
    },
    {
      title: "Quelles sont vos coordonnées ?",
      help: "Elles figureront en haut de votre lettre, pour que votre assureur puisse vous répondre.",
    },
    {
      title: "À quelle assurance l’envoyer ?",
      help: "Saisissez le nom de votre caisse : son adresse sera préremplie. Ajoutez ensuite votre numéro d’assuré, indiqué sur votre police.",
    },
    {
      title: "Pour quelle échéance ?",
      help: "Choisissez la date de fin de votre assurance actuelle. Le lieu sera imprimé à côté de la date du jour.",
    },
  ],
  fields: {
    fullName: {
      label: "Nom et prénom",
      placeholder: "Votre nom complet",
      invalid: "Indiquez votre nom et prénom (120 caractères au maximum).",
    },
    street: {
      label: "Rue et numéro",
      placeholder: "Votre adresse",
      invalid: "Indiquez votre rue et numéro (100 caractères au maximum).",
    },
    postalCode: {
      label: "NPA",
      placeholder: "1200",
      invalid: "Indiquez un NPA suisse à 4 chiffres.",
    },
    city: {
      label: "Localité",
      placeholder: "Genève",
      invalid: "Indiquez votre localité (60 caractères au maximum).",
    },
    email: {
      label: "Email de contact · facultatif",
      placeholder: "vous@exemple.ch",
      invalid: "Vérifiez votre adresse email, ou laissez ce champ vide.",
    },
    insurer: {
      label: "Nom exact de l’assureur",
      placeholder: "Selon votre police d’assurance",
      invalid: "Indiquez le nom de votre assureur (100 caractères au maximum).",
    },
    insurerStreet: {
      label: "Adresse du service de résiliation",
      placeholder: "Rue et numéro ou case postale",
      invalid: "Indiquez l’adresse de votre assureur (100 caractères au maximum).",
    },
    insurerPostalCode: {
      label: "NPA de l’assureur",
      placeholder: "",
      invalid: "Indiquez le NPA de l’assureur à 4 chiffres.",
    },
    insurerCity: {
      label: "Localité de l’assureur",
      placeholder: "",
      invalid: "Indiquez la localité de l’assureur (60 caractères au maximum).",
    },
    policyNumber: {
      label: "Numéro d’assuré ou de police",
      placeholder: "Sur votre carte ou votre police",
      invalid: "Indiquez votre numéro d’assuré ou de police (60 caractères au maximum).",
    },
    place: {
      label: "Lieu de signature",
      placeholder: "Genève",
      invalid: "Indiquez le lieu de signature (60 caractères au maximum).",
    },
  },
  period: "Échéance de résiliation",
  annual: "Au 31 décembre",
  midyear: "Au 30 juin",
  year: "Année",
  juneConfirmation:
    "Je suis assuré au modèle standard avec libre choix du médecin et franchise ordinaire de CHF 300.",
  juneError:
    "L’échéance de juin nécessite le modèle standard et la franchise ordinaire. Confirmez ces conditions ou choisissez décembre.",
  pastError: "Choisissez une échéance future.",
  annualDeadline:
    "Votre assureur doit recevoir la résiliation au plus tard le dernier jour ouvrable de novembre, pendant ses heures d’ouverture. Prévoyez une marge pour l’envoi.",
  juneDeadline:
    "Pour cette échéance, la résiliation doit parvenir à l’assureur au plus tard le dernier jour ouvrable de mars, pendant ses heures d’ouverture.",
  deadlinePassed:
    "Le délai ordinaire de réception est déjà passé pour cette échéance. Choisissez une échéance ultérieure ou vérifiez votre situation auprès de l’assureur avant d’envoyer.",
  reviewHeading: "Relisez. Signez. Téléchargez.",
  reviewHelp:
    "Vérifiez le destinataire, le numéro d’assuré et l’échéance. La signature sera placée au bas de cette lettre.",
  previewLabel: "Aperçu de votre lettre",
  sign: "Votre signature",
  signHelp: "Avec le doigt, la souris ou le clavier.",
  consent: "J’ai relu la lettre et je confirme les informations renseignées.",
  generate: "Préparer ma lettre signée",
  generating: "Préparation de votre PDF…",
  signatureError: "Dessinez votre signature puis confirmez la relecture de votre lettre.",
  stepError:
    "Cette étape n’a pas pu être chargée. Vérifiez votre connexion puis réessayez ; vos informations restent sur cet écran.",
  dateRefreshed: "La date de la lettre a été mise à jour. Relisez-la puis signez à nouveau.",
  generationError:
    "Le PDF n’a pas pu être préparé. Vos informations sont conservées sur cet écran ; réessayez.",
  characterError:
    "Un caractère n’est pas pris en charge dans le PDF. Revenez aux informations et utilisez son équivalent en lettres latines.",
  successHeading: "Votre lettre est prête.",
  successText:
    "Téléchargez votre PDF signé, puis transmettez-le à votre assureur. Le téléchargement ne vaut pas envoi de la résiliation.",
  download: "Télécharger ma lettre",
  downloadAgain: "Télécharger à nouveau",
  downloaded: "Téléchargement demandé",
  deliveryHeading: "La dernière étape : l’envoyer.",
  delivery: [
    "Par email si votre assureur accepte un PDF signé : joignez le fichier et demandez une confirmation écrite de réception. Sinon, envoyez-le par courrier, idéalement recommandé ou A Plus.",
    "Respectez le délai de réception et conservez une preuve d’envoi. Vérifiez aussi votre affiliation auprès du nouvel assureur et les éventuels arriérés de primes ou de participations.",
  ],
  officialModel: "Modèles officiels Priminfo",
  officialUrl: "https://www.priminfo.admin.ch/fr/downloads/musterbriefe",
  rules: "Changement d’assureur : les démarches",
  rulesUrl: "https://www.priminfo.admin.ch/fr/zahlen-und-fakten/wechsel",
  noscript: "Activez JavaScript pour remplir et signer la lettre, ou utilisez le modèle officiel.",
  document: {
    subject: "Résiliation de l’assurance obligatoire des soins (LAMal)",
    reference: "Numéro d’assuré / de police : {number}",
    placeDate: "{place}, le {date}",
    salutation: "Madame, Monsieur,",
    termination:
      "Par la présente, je résilie mon assurance obligatoire des soins (assurance maladie de base) auprès de votre caisse pour le {date}.",
    supplements:
      "Cette résiliation concerne uniquement mon assurance de base. Mes éventuelles assurances complémentaires restent inchangées.",
    confirmation:
      "Je vous remercie de me confirmer par écrit la réception de cette lettre ainsi que la date de fin de mon assurance de base.",
    closing: "Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.",
    signature: "Signature",
    pdfTitle: "Lettre de résiliation de l’assurance maladie de base",
  },
  pad: {
    drawHelp: "Dessinez votre signature dans le cadre.",
    keyboardHelp:
      "Au clavier : flèches pour déplacer le stylo, Espace pour tracer ou lever le stylo.",
    drawLabel: "Zone de signature",
    penDown: "Stylo posé",
    penUp: "Stylo levé",
    clear: "Effacer",
  },
} as const;
