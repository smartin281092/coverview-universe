import type { WalletPolicy } from "./wallet-nitro.js";

// Un libellé de catalogue ne porte ni statut, ni montant, ni référence à une police.
function benefit(risk: string, description: string, ...aliases: string[]) {
  return { risk, description, aliases };
}
export type WalletCoverageBenefit = ReturnType<typeof benefit>;

const fire = benefit(
  "Incendie",
  "Dommages causés par le feu, la fumée, la foudre ou une explosion. Les simples traces de chaleur peuvent relever d’une autre garantie.",
  "Feuer",
  "Incendio",
  "Feu",
  "Incendie et foudre",
);
const natural = benefit(
  "Éléments naturels",
  "Crues, inondations, tempêtes, grêle ou avalanches. L’origine du dommage compte. Une fuite de conduite relève plutôt des dégâts d’eau.",
  "Événements naturels",
  "Elementarschäden",
  "Risques naturels",
  "Dommages naturels",
  "Crues et inondations",
  "Inondation",
  "Inondations",
  "Grêle",
  "Dommages dus aux éléments naturels",
  "Dommages dus à des événements naturels",
  "Catastrophes naturelles",
);
const water = benefit(
  "Dégâts d’eau",
  "Dommages dus par exemple à une fuite de conduite ou au débordement d’un appareil. Vérifiez les infiltrations, le refoulement des égouts et les frais de recherche de fuite.",
  "Wasserschäden",
  "Dégât d’eau",
  "Dommages d’eau",
  "Eau",
  "Fuite d’eau",
);
const theft = benefit(
  "Vol",
  "Indemnisation du bien volé. Les circonstances du vol, les mesures antivol exigées et le lieu peuvent modifier la prise en charge.",
);
const glass = benefit(
  "Bris de glace",
  "Remplacement des vitrages brisés. Le verre du mobilier, les vitres du bâtiment et les installations sanitaires peuvent relever de garanties différentes.",
  "Glasbruch",
  "Bris de glaces",
  "Bris de verre",
  "Glaces",
  "Vitrages",
  "Bris de glaces du mobilier",
  "Bris de glaces du bâtiment",
  "Vitrages du mobilier",
  "Vitrages du bâtiment",
);
const property = [fire, natural, water, theft, glass];
const earthquake = benefit(
  "Tremblement de terre",
  "Dommages dus aux secousses sismiques. Vérifiez notamment le seuil de déclenchement, la franchise et le plafond.",
  "Séisme",
  "Séismes",
);
const liability = benefit(
  "Responsabilité civile",
  "Dommages corporels et matériels causés à des tiers avec le véhicule et défense contre les prétentions injustifiées.",
  "RC",
  "RC auto",
  "RC véhicules",
  "RC véhicule",
  "RC voiture",
  "Responsabilité civile (RC)",
  "RC automobile",
  "RC véhicules à moteur",
  "RC moto",
  "Haftpflicht",
  "Motorfahrzeughaftpflicht",
  "Responsabilità civile",
  "Third party liability",
  "Responsabilité civile automobile",
  "Responsabilité civile véhicule",
);
const grossNegligence = benefit(
  "Faute grave",
  "Limite, dans les cas prévus, la réduction des prestations ou le recours de l’assureur après une faute grave. Des exceptions subsistent.",
  "Négligence grave",
  "Protection faute grave",
  "Protection en cas de faute grave",
  "Renonciation au recours en cas de faute grave",
  "Renonciation au droit de recours",
  "Renonciation au droit de recours en cas de faute grave",
);
const breakdown = benefit(
  "Assistance et dépannage",
  "Organisation du dépannage, du remorquage ou de la poursuite du trajet après une panne ou un accident. Vérifiez le territoire et les frais acceptés.",
  "Assistance",
  "Pannenhilfe",
  "Assistance routière",
  "Dépannage",
  "Dépannage et remorquage",
  "Assistance mobilité",
  "Assistance véhicule",
  "Mobilité",
);
const accidentDamage = benefit(
  "Dommages accidentels",
  "Dommages imprévus à vos propres biens, par exemple lors d’une chute ou d’un choc. Les objets concernés et les causes admises dépendent de la formule.",
  "Casse accidentelle",
  "Casco",
  "Tous risques",
  "Casco ménage",
  "Casco vélo",
);
const legalRoad = benefit(
  "Protection juridique circulation",
  "Conseil et frais de défense lors d’un litige lié à la circulation, par exemple après un accident ou un désaccord avec un garage.",
  "Protection juridique en matière de circulation",
  "Protection juridique automobile",
  "Protection juridique de la circulation routière",
  "Protection juridique routière",
  "Protection juridique de la circulation",
  "Protection juridique en matière de circulation routière",
  "Protection juridique",
  "PJ circulation",
  "PJ auto",
  "Circulation",
);
const battery = benefit(
  "Batterie",
  "Réparation ou remplacement de la batterie de traction après un dommage assuré. Vérifiez la distinction entre panne soudaine et usure progressive.",
  "Batterie de traction",
  "Batterie électrique",
  "Batterie haute tension",
  "Accumulateur",
);
const vehicle = [
  liability,
  benefit(
    "Casco partielle",
    "Dommages à votre véhicule indépendants d’une collision de votre fait, par exemple vol, incendie, grêle ou bris de vitre. Vérifiez les risques énumérés dans votre police.",
    "Teilkasko",
    "Casco parziale",
    "Partial casco",
    "Casco partiel",
    "Casco sans collision",
  ),
  benefit(
    "Casco collision",
    "Réparation de votre véhicule à la suite d’un choc ou d’une sortie de route, y compris si vous en êtes responsable.",
    "Kollisionskasko",
    "Collision",
    "Dommages collision",
    "Collision avec un véhicule",
  ),
  benefit(
    "Dommages de parking",
    "Dégâts causés à votre véhicule stationné par un tiers inconnu. Vérifiez le nombre de cas par année, le plafond par sinistre et la franchise.",
    "Parkschaden",
    "Parkschäden",
    "Danni da parcheggio",
    "Parking",
    "Dégâts de parc",
    "Dommages de parc",
    "Dommages de stationnement",
    "Dégâts de parking",
    "Dommages au véhicule parqué",
    "Dommages aux véhicules parqués",
    "Dommages au véhicule stationné",
    "Dommages au véhicule en stationnement",
    "Dommages au parking",
    "Véhicule parqué",
    "Véhicule stationné",
    "Dommages de parking PLUS",
  ),
  benefit(
    "Accidents des occupants",
    "Prestations pour le conducteur ou les passagers blessés, par exemple frais de guérison, indemnité journalière ou capital en cas de décès ou d’invalidité.",
    "Insassenunfall",
    "Infortuni degli occupanti",
    "Accident occupant",
    "Accident occupants",
    "Accidents occupants",
    "Accident des occupants",
    "Occupants",
    "Accidents des passagers",
    "Accident passagers",
    "Accidents des occupants du véhicule",
    "Assurance occupants et conducteur",
    "Conducteur et passagers",
  ),
  legalRoad,
  benefit(
    "Effets personnels",
    "Objets emportés dans le véhicule, comme un sac ou un ordinateur, volés ou endommagés lors d’un événement assuré. Vérifiez les limites par objet.",
    "Mitgeführte Sachen",
    "Cose trasportate",
    "Objets emportés",
    "Objets personnels",
    "Choses transportées",
    "Choses emportées",
    "Objets emportés dans le véhicule",
    "Objets personnels transportés",
    "Effets personnels emportés",
    "Objets transportés",
    "Biens transportés",
    "Bagages",
  ),
  breakdown,
  benefit(
    "Véhicule de remplacement",
    "Mise à disposition d’un véhicule ou remboursement de la location pendant l’immobilisation. Vérifiez le nombre de jours et le montant journalier.",
    "Voiture de remplacement",
    "Véhicule de substitution",
    "Véhicule de prêt",
    "Location de véhicule",
    "Véhicule de remplacement et frais de déplacement",
  ),
  benefit(
    "Protection du bonus",
    "Peut éviter une hausse de votre degré de prime après un sinistre. Le nombre de cas et les branches protégées, RC ou casco, sont à vérifier.",
    "Bonus protégé",
    "Bonus protection",
    "Protection du bonus PLUS",
    "Protection bonus RC",
    "Protection bonus casco",
    "Protection du bonus RC et casco",
  ),
  grossNegligence,
  benefit(
    "Bris de glace",
    "Réparation ou remplacement des vitres du véhicule, dont le pare-brise. Les phares, rétroviseurs et toits vitrés peuvent nécessiter une extension.",
    "Bris de glaces",
    "Bris de verre",
    "Vitrages",
    "Glaces",
    "Pare-brise",
  ),
  benefit(
    "Phares et rétroviseurs",
    "Extension du bris de glace à certains éléments comme les optiques, feux ou rétroviseurs. Vérifiez si les pièces en plastique et les capteurs sont concernés.",
    "Bris de glace étendu",
    "Bris de glaces étendu",
    "Glaces plus",
    "Bris de glace plus",
    "Bris de glaces PLUS",
    "Bris de glace élargi",
    "Phares et feux",
  ),
  theft,
  fire,
  natural,
  benefit(
    "Collision avec un animal",
    "Dommages résultant d’un choc avec un animal. Les dégâts causés en l’évitant peuvent relever de la casco collision.",
    "Collision avec des animaux",
    "Collision avec du gibier",
    "Heurt d’animaux",
  ),
  benefit(
    "Dégâts de fouine",
    "Réparation des câbles et tuyaux rongés par des animaux. Vérifiez aussi les dommages consécutifs au moteur.",
    "Fouine",
    "Morsures de fouines",
    "Dommages causés par des fouines",
    "Dégâts de martres",
    "Dommages de fouine",
  ),
  benefit(
    "Vandalisme",
    "Actes de malveillance sur le véhicule. Les rayures ou bosses ne sont pas toujours traitées comme un rétroviseur arraché.",
    "Malveillance",
    "Actes de malveillance",
  ),
  benefit(
    "Valeur vénale majorée",
    "Indemnisation supérieure à la valeur du véhicule au jour du sinistre en cas de perte totale. Le barème évolue avec l’âge du véhicule.",
    "Valeur actuelle majorée",
    "Valeur vénale plus",
    "Valeur de remplacement majorée",
  ),
  benefit(
    "Protection du prix d’achat",
    "En cas de dommage total, compensation par rapport au prix d’achat pendant la période convenue. Vérifiez la durée et les justificatifs requis.",
    "Valeur à neuf",
    "Garantie du prix d’achat",
    "Valeur d’achat",
  ),
  benefit(
    "Écart de leasing",
    "Différence éventuelle entre le solde de résiliation du leasing et l’indemnité versée en cas de vol ou de dommage total.",
    "GAP",
    "Leasing GAP",
    "Différence de leasing",
  ),
  benefit(
    "Perte des clés",
    "Frais de remplacement des clés et, selon le cas, de reprogrammation du système de verrouillage.",
    "Clés",
    "Perte de clés",
    "Perte de la clé du véhicule",
    "Clés du véhicule",
  ),
  benefit(
    "Pneus et jantes",
    "Réparation ou remplacement après un dommage soudain, par exemple une crevaison. Vérifiez les limites d’âge et d’usure.",
    "Pneumatiques",
    "Pneus",
    "Roues",
  ),
  benefit(
    "Accessoires et équipements spéciaux",
    "Accessoires et transformations ajoutés au véhicule. Vérifiez leur déclaration et le montant compris dans la valeur assurée.",
    "Accessoires",
    "Équipements supplémentaires",
    "Équipements spéciaux",
  ),
  battery,
  benefit(
    "Borne et câble de recharge",
    "Dommages à la borne privée, à son câble ou à ses accessoires de recharge. À comparer avec les garanties du bâtiment et du ménage.",
    "Wallbox",
    "Borne de recharge",
    "Équipement de recharge",
  ),
  benefit(
    "Dommage total",
    "Indemnité lorsque la réparation n’est plus économiquement justifiée. Certaines formules limitent la garantie collision aux seuls dommages totaux.",
    "Perte totale",
    "Casco dommage total",
  ),
  benefit(
    "Libération des primes",
    "Maintien des garanties du véhicule pendant une incapacité de gain, avec dispense de payer les primes selon la durée et les conditions prévues.",
    "Libération du paiement des primes",
    "Exonération des primes",
  ),
  benefit(
    "Suivi psychologique",
    "Aide spécialisée après un événement traumatisant lié à la conduite, par exemple un accident grave. Vérifiez le nombre de consultations admises.",
    "Soutien psychologique",
  ),
  benefit(
    "Garantie de mise à jour",
    "Application de certaines améliorations des conditions d’assurance à un contrat existant. Vérifiez la version des conditions applicable au sinistre.",
    "Garantie de mise à niveau",
  ),
];
const motorbike = [
  ...vehicle,
  benefit(
    "Équipement de protection",
    "Casque, vêtements et protections de moto abîmés lors d’une chute ou dérobés dans les circonstances prévues.",
    "Vêtements de moto",
    "Équipement du motard",
    "Casque et vêtements",
  ),
];

const waiver = benefit(
  "Libération des primes",
  "Si vous ne pouvez plus travailler à la suite d’une maladie ou d’un accident, l’assureur peut prendre le relais pour vos primes. Vérifiez le degré d’incapacité requis, le délai d’attente et la durée.",
  "Prämienbefreiung",
  "Esonero dal pagamento dei premi",
  "Waiver of premium",
  "Libération du paiement des primes",
  "Exonération du paiement des primes",
  "Libération du paiement des primes en cas d’incapacité de gain",
  "Libération du paiement des primes en cas d’invalidité",
  "Exonération des primes en cas d’incapacité de gain",
  "Libération du paiement de la prime",
  "Exonération des primes",
  "Prise en charge des primes",
  "Dispense de paiement des primes",
  "Libération des primes en cas d’incapacité de gain",
  "Libération du service des primes",
  "Libération des primes en cas d’invalidité",
);
const disability = benefit(
  "Rente d’invalidité",
  "Revenu périodique pour compenser une perte de capacité de gain. Vérifiez la cause couverte, le seuil, le délai avant le premier versement, le montant et l’âge de fin.",
  "Erwerbsunfähigkeitsrente",
  "Invalidenrente",
  "Rendita di invalidità",
  "Rente en cas d’incapacité de gain",
  "Rente pour incapacité de gain",
  "Rente d’incapacité de gain maladie et accident",
  "Rente en cas d’incapacité de gain par suite de maladie ou d’accident",
  "Rente d’incapacité de gain",
  "Rente en cas d’invalidité",
  "Rente invalidité maladie et accident",
  "Rente AI",
  "Rente d’invalidité en cas de maladie ou d’accident",
  "Invalidité",
);
const disabilityCapital = benefit(
  "Capital invalidité",
  "Somme versée en une fois en cas d’invalidité, par exemple pour adapter votre logement. Le degré d’invalidité peut influer sur le montant.",
  "Capital en cas d’invalidité",
  "Capital d’invalidité",
);
const death = benefit(
  "Capital décès",
  "Somme versée aux bénéficiaires en cas de décès pendant la durée du contrat. Vérifiez si le montant est fixe ou décroissant et comment il tient compte de l’épargne acquise.",
  "Décès",
  "Todesfallkapital",
  "Capitale in caso di decesso",
  "Death benefit",
  "Capital en cas de décès",
  "Prestation décès",
  "Capital au décès",
  "Capital décès garanti",
  "Somme en cas de décès",
  "Risque décès",
  "Capital décès constant",
  "Capital décès décroissant",
);
const accidentalDeath = benefit(
  "Décès accidentel",
  "Capital spécifique ou complémentaire si le décès résulte d’un accident. Vérifiez s’il s’ajoute au capital décès ordinaire.",
  "Capital décès accidentel",
  "Décès par accident",
  "Capital en cas de décès accidentel",
);
const survivor = benefit(
  "Rente de survivants",
  "Versements réguliers aux proches après le décès. Vérifiez les bénéficiaires, les conditions et la durée, notamment pour les partenaires non mariés.",
  "Rentes de survivants",
  "Rente de survivant",
  "Rente en cas de décès",
  "Rente décès",
  "Rente de conjoint survivant",
);
const orphan = benefit(
  "Rente d’orphelin",
  "Revenu destiné aux enfants après le décès d’un parent assuré. Vérifiez l’âge limite et la prolongation éventuelle pendant les études.",
  "Rente d’orphelins",
  "Rentes d’orphelins",
);
const pension = benefit(
  "Rente de vieillesse",
  "Versements réguliers à partir de la retraite. La date de début, le calcul de la rente et les prestations aux proches sont à vérifier.",
  "Rente de retraite",
  "Rente viagère",
  "Rente vieillesse",
  "Rente de vieillesse viagère",
);
const retirementCapital = benefit(
  "Capital de vieillesse",
  "Versement en capital de tout ou partie de l’épargne à la retraite. Vérifiez les modalités, les choix possibles et les délais.",
  "Capital retraite",
  "Capital de retraite",
  "Capital vieillesse",
);
const disabledChild = benefit(
  "Rente pour enfant d’invalide",
  "Rente complémentaire pour un enfant à charge si le parent perçoit une rente d’invalidité. Vérifiez la limite d’âge.",
  "Rente d’enfant d’invalide",
  "Rente pour enfant en cas d’invalidité",
);
const care = benefit(
  "Rente de dépendance",
  "Versements liés au besoin durable d’aide pour les actes de la vie courante. Vérifiez les critères de perte d’autonomie et le délai d’attente.",
  "Rente de soins",
  "Perte d’autonomie",
);
const perDiem = benefit(
  "Indemnité journalière",
  "Versement pour chaque jour d’incapacité de travail reconnu. Vérifiez le montant ou la part de salaire, le délai d’attente et le nombre de jours indemnisés.",
  "Indemnités journalières",
  "Perte de gain",
  "IJ",
);
const rescue = benefit(
  "Transport et sauvetage",
  "Frais de transport médical et de secours, par exemple en ambulance ou en hélicoptère. Les plafonds et le territoire peuvent différer selon l’intervention.",
  "Transports et sauvetage",
  "Frais de transport et de sauvetage",
  "Sauvetage",
  "Transport médical",
);
const medicalAbroad = benefit(
  "Traitements à l’étranger",
  "Soins pendant un séjour hors de Suisse. Distinguez les urgences d’un traitement planifié et vérifiez la zone, le plafond et l’accord préalable.",
  "Soins à l’étranger",
  "Frais médicaux à l’étranger",
  "Urgences à l’étranger",
);
const outpatient = benefit(
  "Soins ambulatoires",
  "Consultations, examens et traitements sans nuit à l’hôpital. Vérifiez les prestataires reconnus et le parcours de soins applicable.",
  "Ambulatoire",
  "Traitements ambulatoires",
);
const hospital = benefit(
  "Hospitalisation",
  "Frais de traitement et de séjour à l’hôpital. Vérifiez la division, les établissements reconnus et le libre choix éventuel du médecin.",
  "Séjour hospitalier",
  "Soins hospitaliers",
);
const medication = benefit(
  "Médicaments",
  "Participation aux frais des médicaments prescrits. Vérifiez les préparations admises et les limites de remboursement.",
  "Frais pharmaceutiques",
);
const maternity = benefit(
  "Maternité",
  "Prestations liées à la grossesse, à l’accouchement et au suivi après la naissance, par exemple les consultations de sage-femme.",
  "Grossesse et maternité",
);
const prevention = benefit(
  "Prévention",
  "Participation à des examens préventifs, dépistages ou vaccinations selon les conditions applicables.",
  "Mesures préventives",
);
const repatriation = benefit(
  "Rapatriement",
  "Organisation et frais du retour médicalement nécessaire ou du transport en cas de décès. Vérifiez qui doit autoriser et organiser le trajet.",
  "Rapatriement sanitaire",
);
const accident = [
  benefit(
    "Frais de traitement",
    "Frais médicaux, hospitaliers et de réadaptation à la suite d’un accident reconnu.",
    "Frais de guérison",
    "Traitement médical",
  ),
  rescue,
  perDiem,
  disability,
  benefit(
    "Rentes de survivants",
    survivor.description,
    "Rente de survivants",
    "Rentes aux survivants",
  ),
  benefit(
    "Atteinte à l’intégrité",
    "Indemnité en capital liée à une atteinte importante et durable à l’intégrité physique ou psychique.",
    "Indemnité pour atteinte à l’intégrité",
  ),
  benefit(
    "Allocation pour impotent",
    "Aide lorsque les suites de l’accident imposent durablement l’assistance d’une autre personne dans la vie quotidienne.",
    "Allocation d’impotence",
  ),
  benefit(
    "Moyens auxiliaires",
    "Appareils ou prothèses nécessaires pour compenser la perte d’une fonction après un accident.",
  ),
];
const physical = benefit(
  "Dommages corporels",
  "Demandes d’indemnisation d’un tiers blessé, notamment pour ses soins et sa perte de revenu.",
  "Lésions corporelles",
);
const material = benefit(
  "Dommages matériels",
  "Frais liés à la détérioration ou à la destruction d’un bien. Vérifiez à qui le bien doit appartenir et comment sa valeur est calculée.",
  "Dégâts matériels",
);
const privateLiability = benefit(
  "Responsabilité civile privée",
  "Préjudices causés à autrui dans la vie privée et défense contre les demandes injustifiées. Vérifiez quelles personnes du ménage sont assurées.",
  "RC privée",
  "RCP",
  "Responsabilité civile",
  "RC",
);
const tenantDamage = benefit(
  "Dégâts locatifs",
  "Dommages causés au logement loué, comme un lavabo cassé. L’usure ordinaire se distingue d’un dégât accidentel.",
  "Dommages locatifs",
  "Responsabilité du locataire",
);
const assistance = benefit(
  "Assistance",
  "Aide pratique et organisation des interventions en cas d’urgence. Vérifiez le numéro à contacter avant d’engager des frais.",
);
const businessLoss = benefit(
  "Perte d’exploitation",
  "Perte de marge et charges qui continuent pendant une interruption après un événement assuré. Vérifiez le délai d’attente et la durée d’indemnisation.",
  "Interruption d’exploitation",
  "Interruption d’activité",
);
const cleanup = benefit(
  "Frais de déblaiement",
  "Enlèvement, évacuation et élimination des débris après un dommage assuré. Vérifiez les limites et les éventuels frais de dépollution.",
  "Déblaiement",
);
const data = benefit(
  "Restauration des données",
  "Intervention pour récupérer les données et remettre les systèmes en état après un incident informatique.",
  "Récupération des données",
);
const fraud = benefit(
  "Fraude en ligne",
  "Pertes financières liées à une escroquerie numérique, par exemple une commande payée mais jamais livrée. Vérifiez les moyens de paiement admis.",
  "Fraude sur Internet",
  "Escroquerie en ligne",
);

export const walletCoverageCatalogue: Record<
  WalletPolicy["theme"],
  readonly WalletCoverageBenefit[]
> = {
  auto: vehicle,
  moto: motorbike,
  scooter: motorbike,
  prevoyance: [
    benefit(
      disability.risk,
      disability.description,
      ...disability.aliases,
      "Incapacité de gain",
      "Perte de gain",
      "Rente pour perte de gain",
      "Incapacité de gain par suite de maladie ou d’accident",
    ),
    waiver,
    death,
    accidentalDeath,
    disabilityCapital,
    survivor,
    orphan,
    benefit(
      "Capital garanti à l’échéance",
      "Montant minimum prévu si vous êtes en vie au terme du contrat. À distinguer d’une projection fondée sur les rendements futurs des placements.",
      "Capital en cas de vie",
      "Capital vie",
      "Capital en cas de survie",
      "Capital à l’échéance",
      "Capital garanti en cas de vie",
    ),
    pension,
    care,
    benefit(
      "Restitution des primes au décès",
      "Remboursement aux bénéficiaires de tout ou partie des primes versées avant le décès. À comparer au capital décès prévu.",
      "Contre-assurance des primes",
      "Remboursement des primes au décès",
    ),
  ],
  deces: [death, accidentalDeath, survivor, orphan, waiver, disability],
  invalidite: [
    disability,
    disabilityCapital,
    benefit(
      "Incapacité de gain",
      "Protection du revenu si une atteinte à la santé réduit durablement votre capacité à gagner votre vie. Vérifiez la définition retenue et la coordination avec vos autres assurances.",
      "Perte de capacité de gain",
    ),
    waiver,
    disabledChild,
    care,
  ],
  lpp: [
    pension,
    retirementCapital,
    disability,
    disabledChild,
    benefit(
      "Rente de conjoint",
      "Rente versée au conjoint survivant selon les conditions de la caisse. Vérifiez les critères liés à l’âge, à la durée du mariage ou aux enfants.",
      "Rente de conjoint survivant",
      "Rente de veuve",
      "Rente de veuf",
    ),
    benefit(
      "Rente de partenaire",
      "Prestation en faveur du partenaire survivant. Vérifiez les conditions de vie commune et la nécessité d’une déclaration à la caisse.",
      "Rente de concubin",
    ),
    orphan,
    death,
    benefit(
      "Libération des cotisations",
      "Prise en charge des cotisations de prévoyance pendant une incapacité reconnue, après le délai prévu par le règlement.",
      "Exonération des cotisations",
      "Libération du paiement des cotisations",
      "Libération des primes",
    ),
    benefit(
      "Rente pour enfant de retraité",
      "Versement complémentaire pour les enfants d’une personne qui perçoit une rente de vieillesse, selon leur âge et leur formation.",
    ),
  ],
  menage: [
    benefit(
      "Mobilier de ménage",
      "Vos meubles, vêtements, appareils et autres effets personnels. La somme d’inventaire sert de base pour vérifier que la valeur de remplacement est suffisante.",
      "Inventaire du ménage",
      "Mobilier",
      "Inventaire ménage",
    ),
    ...property,
    benefit(
      "Vol par effraction",
      "Vol après une entrée forcée dans les locaux ou l’ouverture forcée d’un contenant. Vérifiez les preuves et les limites pour les objets de valeur.",
      "Cambriolage",
      "Effraction",
    ),
    benefit(
      "Détroussement",
      "Vol sous la menace ou avec usage de violence. À distinguer de la simple disparition d’un objet.",
      "Vol avec violence",
      "Brigandage",
    ),
    benefit(
      "Vol simple au domicile",
      "Vol chez vous sans trace d’effraction ni menace. Vérifiez aussi les dépendances, caves et garages.",
      "Vol simple à domicile",
    ),
    benefit(
      "Vol simple hors domicile",
      "Vol sans violence à l’extérieur du domicile, par exemple un sac dérobé dans un train. Vérifiez la limite par cas pour les vélos ou les appareils.",
      "Vol simple hors du domicile",
      "Vol à l’extérieur",
      "Vol hors domicile",
      "Vol simple à l’extérieur",
    ),
    accidentDamage,
    benefit(
      "Appareils électroniques",
      "Chute ou dommage liquide touchant par exemple un téléphone, un ordinateur ou une tablette. Vérifiez les appareils et l’usage admis.",
      "Casco électronique",
      "Casco appareils électroniques",
      "Multimédia",
      "Casco appareils électriques",
    ),
    benefit(
      "Vélos et équipements de sport",
      "Vol ou détérioration de votre matériel de sport. Vérifiez les plafonds pour les vélos électriques et l’utilisation hors du domicile.",
      "Casco sport",
      "Équipements sportifs",
      "Vélos",
    ),
    benefit(
      "Bijoux et objets de valeur",
      "Plafonds spécifiques ou protection étendue pour des biens précieux, parfois sur inventaire nominatif et sous conditions de rangement.",
      "Objets de valeur",
      "Bijoux",
    ),
    benefit(
      "Perte des clés et serrurerie",
      "Intervention d’un serrurier et remplacement de clés ou de cylindres. Vérifiez la distinction entre ses propres clés et celles confiées.",
      "Serrurerie",
      "Perte des clés",
    ),
    privateLiability,
    grossNegligence,
    benefit(
      "Frais de relogement",
      "Hébergement temporaire et dépenses supplémentaires si un dommage assuré rend votre logement inhabitable.",
      "Frais d’hébergement",
      "Logement provisoire",
    ),
    cleanup,
    earthquake,
    benefit(
      "Assistance à domicile",
      "Organisation d’un dépannage urgent, par exemple pour une fuite ou une panne électrique. Vérifiez la prise en charge de la main-d’œuvre et des pièces.",
      "Assistance ménage",
      "Home assistance",
    ),
  ],

  sante: [
    outpatient,
    hospital,
    benefit(
      "Accident",
      "Prise en charge des soins après un accident. Vérifiez si ce risque relève de votre assurance maladie ou de l’assurance accidents de votre employeur.",
      "Accidents",
      "Risque accident",
    ),
    medication,
    maternity,
    prevention,
    rescue,
    medicalAbroad,
    benefit(
      "Physiothérapie",
      "Séances pour retrouver la mobilité ou soulager une douleur. Vérifiez la prescription et le nombre de séances admises.",
    ),
    benefit(
      "Psychothérapie",
      "Traitement d’un trouble psychique par un professionnel reconnu. Vérifiez les exigences de prescription et de prolongation.",
      "Psychothérapie psychologique",
    ),
    benefit(
      "Soins à domicile",
      "Soins prescrits à domicile, par exemple des pansements. À distinguer du ménage et de l’aide aux tâches quotidiennes.",
      "Soins infirmiers",
    ),
    benefit(
      "Moyens et appareils",
      "Matériel médical destiné aux soins ou à la surveillance d’une maladie. Vérifiez les listes admises et les plafonds.",
      "Moyens auxiliaires",
    ),
    benefit(
      "Soins dentaires particuliers",
      "Vérifiez si les circonstances médicales de votre traitement dentaire entrent dans les cas prévus par l’assurance de base.",
      "Soins dentaires",
      "Traitements dentaires",
    ),
  ],
  complementaire: [
    hospital,
    outpatient,
    benefit(
      "Soins dentaires",
      "Participation aux contrôles, soins et prothèses dentaires. Vérifiez le taux remboursé, le plafond annuel et le délai d’attente.",
      "Dentaire",
      "Traitements dentaires",
    ),
    benefit(
      "Orthodontie",
      "Traitements des malpositions dentaires et appareils orthodontiques. Vérifiez notamment l’âge limite et le montant par traitement.",
      "Corrections dentaires",
    ),
    benefit(
      "Lunettes et lentilles",
      "Participation aux verres, montures et lentilles de contact, avec un plafond et une fréquence de renouvellement.",
      "Optique",
      "Aides visuelles",
    ),
    benefit(
      "Médecines complémentaires",
      "Participation à certaines thérapies, comme l’ostéopathie. Vérifiez la reconnaissance de la méthode et du thérapeute.",
      "Médecines alternatives",
      "Médecine douce",
    ),
    rescue,
    prevention,
    medicalAbroad,
    repatriation,
    perDiem,
    maternity,
    benefit(
      "Promotion de la santé",
      "Participation aux abonnements de sport et aux cours reconnus, dans la limite d’un budget annuel.",
      "Fitness",
      "Activités sportives",
    ),
    benefit(
      "Médicaments hors liste",
      "Participation à certains médicaments prescrits et non remboursés par l’assurance de base. Vérifiez les listes de l’assureur.",
      "Médicaments non obligatoires",
      "Médicaments",
    ),
    benefit(
      "Aide ménagère",
      "Aide aux tâches courantes si votre état de santé vous empêche de les accomplir, par exemple après une hospitalisation.",
      "Aide à domicile",
    ),
    benefit(
      "Cures et convalescence",
      "Séjour de récupération sur prescription dans un établissement reconnu. Vérifiez le montant journalier et la durée admise.",
      "Cures",
    ),
  ],
  laa: [
    benefit(
      "Accidents professionnels",
      "Accidents survenant dans le cadre du travail. Vérifiez auprès de quel assureur l’activité est couverte.",
      "AP",
      "Accident professionnel",
    ),
    benefit(
      "Accidents non professionnels",
      "Accidents des loisirs ou de la vie privée. L’étendue dépend notamment de votre activité et de votre temps de travail.",
      "ANP",
      "Accident non professionnel",
    ),
    benefit(
      "Maladies professionnelles",
      "Maladies reconnues comme liées au travail, par exemple à une exposition professionnelle à une substance.",
      "Maladie professionnelle",
    ),
    ...accident,
  ],
  laac: [
    ...accident,
    benefit(
      "Salaire excédentaire",
      "Prestations calculées sur la part de salaire qui dépasse le plafond de l’assurance accidents obligatoire.",
      "Salaire excédant le maximum LAA",
    ),
    benefit(
      "Hospitalisation en division privée",
      "Complément pour un séjour hospitalier en division privée après un accident.",
      "Division privée",
    ),
    benefit(
      "Complément d’indemnité journalière",
      "Complément au revenu versé par l’assurance obligatoire, notamment pour les premiers jours d’arrêt ou la part non indemnisée.",
      "Complément de salaire",
    ),
    disabilityCapital,
    death,
    grossNegligence,
  ],
  pgm: [
    perDiem,
    benefit(
      "Incapacité partielle de travail",
      "Indemnité pendant une reprise à temps partiel ou un arrêt partiel. Vérifiez le pourcentage minimum requis et le calcul au prorata.",
      "Incapacité de travail partielle",
    ),
    benefit(
      "Incapacité totale de travail",
      "Indemnisation d’un arrêt complet pour maladie. Vérifiez la base salariale et la durée maximale de versement.",
      "Incapacité de travail totale",
    ),
    benefit(
      "Rechute",
      "Nouvel arrêt dû à la même maladie. Le délai entre les arrêts peut modifier le délai d’attente et le nombre de jours restants.",
      "Rechutes",
    ),
    benefit(
      "Maintien après la sortie",
      "Possibilité de poursuivre la protection à titre individuel à la fin d’un contrat collectif. Vérifiez les conditions et le délai de demande.",
      "Libre passage",
      "Passage en assurance individuelle",
    ),
    maternity,
  ],
  voyages: [
    benefit(
      "Annulation",
      "Remboursement des frais non récupérables si un motif prévu vous empêche de partir, par exemple une maladie soudaine.",
      "Frais d’annulation",
      "Annulation de voyage",
    ),
    benefit(
      "Interruption de voyage",
      "Coûts d’un retour anticipé et des prestations de voyage inutilisées après un événement prévu.",
      "Retour anticipé",
    ),
    assistance,
    repatriation,
    benefit(
      "Frais médicaux à l’étranger",
      medicalAbroad.description,
      "Soins à l’étranger",
      "Traitements à l’étranger",
    ),
    benefit(
      "Bagages",
      "Vol, perte ou détérioration des bagages pendant le voyage. Vérifiez le plafond par personne et par objet.",
      "Bagages de voyage",
    ),
    benefit(
      "Retard de bagages",
      "Achats de première nécessité en attendant la livraison tardive des bagages. Vérifiez la durée minimale du retard.",
      "Livraison tardive des bagages",
    ),
    benefit(
      "Retard et correspondance manquée",
      "Frais supplémentaires de transport ou de logement après un retard reconnu ou une correspondance manquée.",
      "Retard de vol",
      "Correspondance manquée",
    ),
    benefit(
      "Franchise de location",
      "Remboursement de la franchise facturée pour un dommage au véhicule de location. Vérifiez les véhicules et pays admis.",
      "Franchise voiture de location",
    ),
    rescue,
    benefit(
      "Protection juridique voyage",
      "Conseil et défense en cas de litige lié au voyage, par exemple avec un organisateur ou un hôtel.",
      "Protection juridique à l’étranger",
    ),
  ],
  juridique: [
    benefit(
      "Vie privée",
      "Aide et défense pour des conflits de la vie quotidienne, par exemple une demande de réparation après un dommage.",
      "Protection juridique privée",
    ),
    benefit(
      "Circulation",
      legalRoad.description,
      "Protection juridique circulation",
      "Circulation routière",
    ),
    benefit(
      "Droit du travail",
      "Litiges avec un employeur, par exemple sur un salaire impayé, un licenciement ou un certificat de travail.",
      "Travail",
    ),
    benefit(
      "Logement",
      "Litiges de bail, de voisinage ou de propriété. Vérifiez si votre rôle de locataire, propriétaire ou bailleur est concerné.",
      "Droit du bail",
      "Immobilier",
    ),
    benefit(
      "Litiges contractuels",
      "Conflits liés à un achat, un abonnement ou une prestation de service, par exemple des travaux mal exécutés.",
      "Droit des contrats",
      "Consommation",
    ),
    benefit(
      "Droit des assurances",
      "Défense en cas de désaccord sur les prestations d’une assurance privée ou sociale.",
      "Assurances",
      "Assurances sociales",
    ),
    benefit(
      "Droit de la santé",
      "Conseil en cas de différend avec un professionnel ou un établissement de santé, notamment après une erreur médicale.",
      "Droit des patients",
    ),
    benefit(
      "Droit de la famille et successions",
      "Conseil ou médiation pour un différend familial ou successoral. Vérifiez si une procédure est aussi prise en charge.",
      "Droit de la famille",
      "Successions",
    ),
    benefit(
      "Droit fiscal",
      "Aide lors d’une contestation avec l’autorité fiscale. Vérifiez les démarches prises en charge et les plafonds.",
      "Fiscalité",
    ),
    benefit(
      "Frais de procédure",
      "Frais judiciaires, expertises ou indemnités à la partie adverse lors d’une procédure admise par l’assureur.",
      "Frais judiciaires",
    ),
    benefit(
      "Honoraires d’avocat",
      "Coût de la représentation juridique. Vérifiez les conditions de choix de l’avocat et l’accord préalable de l’assureur.",
      "Frais d’avocat",
    ),
  ],
  rcprivee: [
    physical,
    material,
    tenantDamage,
    benefit(
      "Conduite de véhicules de tiers",
      "Dommages à un véhicule emprunté occasionnellement, franchise ou perte de bonus de son propriétaire. Vérifiez les conditions d’utilisation.",
      "Conducteur occasionnel",
      "Véhicules de tiers",
    ),
    benefit(
      "Animaux domestiques",
      "Dommages causés à des tiers par vos animaux. Vérifiez les espèces admises et les situations de garde.",
      "Détenteur d’animaux",
      "Détention d’animaux",
    ),
    grossNegligence,
    benefit(
      "Objets confiés",
      "Dommages à des biens empruntés ou confiés, lorsqu’ils sont sous votre garde.",
      "Objets empruntés",
      "Choses confiées",
    ),
    benefit(
      "Activités accessoires",
      "Responsabilité liée à une petite activité exercée en parallèle de votre emploi. Vérifiez les activités et les plafonds de revenu admis.",
      "Activité indépendante accessoire",
    ),
    benefit(
      "Drones et modèles réduits",
      "Dégâts causés à un tiers lors d’un vol de loisir. Vérifiez la catégorie, le poids et le lieu d’utilisation.",
      "Drones",
    ),
    benefit(
      "Chevaux empruntés",
      "Dommages à un cheval que vous montez ou gardez sans en être propriétaire, selon l’usage convenu.",
      "Équitation",
      "Chevaux de tiers",
    ),
  ],

  batiment: [
    ...property,
    earthquake,
    benefit(
      "Installations techniques",
      "Dommages soudains aux équipements fixes comme la pompe à chaleur, l’ascenseur ou la chaudière.",
      "Technique du bâtiment",
    ),
    benefit(
      "Panneaux solaires",
      "Dommages aux installations photovoltaïques ou thermiques. Vérifiez séparément la perte de production.",
      "Photovoltaïque",
      "Installations solaires",
    ),
    benefit(
      "Aménagements extérieurs",
      "Jardin, clôtures, murs et autres aménagements endommagés autour du bâtiment.",
      "Jardin",
      "Alentours",
    ),
    benefit(
      "Responsabilité civile immeuble",
      "Dommages causés à un tiers du fait du bâtiment ou de son entretien, par exemple en cas de chute d’une tuile.",
      "RC immeuble",
      "RC propriétaire",
    ),
    benefit(
      "Perte de loyers",
      "Loyers perdus pendant les réparations si des locaux loués deviennent inutilisables après un sinistre assuré.",
      "Pertes locatives",
    ),
    cleanup,
    benefit(
      "Recherche de fuite",
      "Frais pour localiser une fuite, ouvrir la paroi et la refermer. La réparation de la conduite peut être traitée à part.",
      "Frais de recherche de fuite",
    ),
  ],
  loyer: [
    benefit(
      "Loyers impayés",
      "Loyers dus et restés impayés. Pour une caution, vérifiez aussi les montants que le locataire devrait rembourser au garant.",
      "Arriérés de loyer",
    ),
    benefit(
      "Charges impayées",
      "Charges locatives exigibles qui restent dues, selon le décompte et les limites de la garantie.",
      "Arriérés de charges",
    ),
    tenantDamage,
    benefit(
      "Frais de remise en état",
      "Frais justifiés à la sortie du logement, notamment après l’état des lieux, pour la part qui incombe au locataire.",
    ),
    benefit(
      "Frais de recouvrement",
      "Coûts des démarches pour récupérer les montants dus au titre du bail, selon les frais admis.",
      "Frais de poursuite",
    ),
  ],
  animaux: [
    benefit(
      "Accident",
      "Examens et traitements vétérinaires après une blessure accidentelle.",
      "Accidents",
    ),
    benefit(
      "Maladie",
      "Frais vétérinaires liés à une maladie. Vérifiez les délais d’attente, les maladies préexistantes et les limites d’âge.",
      "Maladies",
    ),
    benefit(
      "Chirurgie",
      "Opération vétérinaire, anesthésie et soins qui suivent l’intervention.",
      "Opérations",
    ),
    benefit("Hospitalisation", "Séjour et surveillance de l’animal en clinique vétérinaire."),
    benefit(
      "Médicaments",
      "Traitements prescrits par le vétérinaire pour une maladie ou une blessure assurée.",
    ),
    benefit(
      "Prévention",
      "Participation aux vaccins, bilans et soins préventifs de l’animal, dans la limite du forfait prévu.",
    ),
    benefit(
      "Soins dentaires",
      "Soins de la dentition de l’animal après un accident ou une maladie dentaire, selon la formule.",
    ),
    benefit(
      "Physiothérapie",
      "Séances de rééducation de l’animal, par exemple pour récupérer après une opération.",
    ),
  ],
  velo: [
    theft,
    accidentDamage,
    battery,
    benefit(
      "Accessoires",
      "Équipements fixés au vélo ou emportés à vélo, par exemple une sacoche ou un casque. Vérifiez les objets admis.",
    ),
    breakdown,
    liability,
    benefit(
      "Location d’un vélo",
      "Vélo de remplacement pendant la réparation ou après un vol, dans la limite des jours prévus.",
      "Vélo de remplacement",
    ),
  ],
  bateau: [
    benefit(
      "Responsabilité civile",
      "Dommages causés à une personne, un autre bateau ou un ponton lors de l’utilisation de l’embarcation.",
      "RC bateau",
      "RC",
    ),
    benefit(
      "Casco",
      "Dommages à votre bateau, par exemple après une tempête, un échouement ou une collision, selon la formule.",
      "Casco partielle",
      "Casco complète",
    ),
    theft,
    benefit(
      "Équipement",
      "Matériel de bord et accessoires de navigation assurés avec le bateau, dans les limites prévues.",
      "Équipement de bord",
    ),
    benefit(
      "Assistance et remorquage",
      "Aide en cas d’avarie et remorquage de l’embarcation jusqu’à un lieu sûr.",
      "Assistance",
      "Remorquage",
    ),
    benefit(
      "Frais de sauvetage",
      "Opérations pour récupérer un bateau en difficulté. Vérifiez les frais de renflouement et d’enlèvement de l’épave.",
      "Sauvetage",
      "Renflouement",
    ),
    benefit(
      "Transport et hivernage",
      "Dommages pendant les déplacements à terre ou le remisage hors saison. Vérifiez le lieu de stockage et la remorque.",
    ),
  ],
  valeurs: [
    theft,
    benefit(
      "Perte",
      "Disparition ou égarement d’un objet assuré, même en l’absence de preuve d’un vol.",
      "Égarement",
    ),
    benefit(
      "Détérioration",
      "Frais de réparation ou perte de valeur après une casse ou un dommage accidentel.",
      "Casse",
      "Dommages accidentels",
    ),
    benefit(
      "Transport",
      "Dommages pendant le déplacement ou l’envoi de l’objet. Vérifiez les exigences d’emballage et de surveillance.",
    ),
    benefit(
      "Couverture à l’étranger",
      "Extension géographique pour un séjour hors de Suisse. Vérifiez les pays, la durée et les exigences de conservation.",
      "Monde entier",
    ),
    benefit(
      "Restauration",
      "Frais d’intervention d’un spécialiste pour remettre en état une œuvre ou un objet après un sinistre.",
      "Frais de restauration",
    ),
  ],
  entreprise: [
    benefit(
      "Responsabilité civile d’entreprise",
      "Dommages causés à des tiers par l’activité, les locaux ou les produits de l’entreprise.",
      "RC entreprise",
      "RC exploitation",
    ),
    benefit(
      "Inventaire",
      "Mobilier, matériel, outillage et marchandises de l’entreprise sur les sites déclarés.",
      "Inventaire commercial",
    ),
    ...property,
    businessLoss,
    benefit(
      "Risques cyber",
      "Aide et prise en charge de certains coûts après une cyberattaque, une fuite de données ou un incident informatique.",
      "Cyber",
      "Cyberrisques",
    ),
    benefit(
      "Protection juridique",
      "Conseil et défense de l’entreprise dans les domaines prévus, par exemple les contrats ou les relations de travail.",
      "Protection juridique d’entreprise",
    ),
    benefit(
      "Bris de machines",
      "Réparation de machines à la suite d’un dommage technique soudain. Vérifiez les équipements désignés.",
      "Machines",
    ),
    benefit(
      "Transport de marchandises",
      "Perte ou détérioration des biens professionnels pendant le transport, le chargement ou le déchargement.",
      "Transport",
    ),
  ],
  rcpro: [
    physical,
    material,
    benefit(
      "Préjudices financiers",
      "Pertes économiques subies par un client, même sans dommage corporel ou matériel, si votre responsabilité professionnelle est engagée.",
      "Dommages financiers",
      "Dommages patrimoniaux",
    ),
    benefit(
      "Erreurs professionnelles",
      "Conséquences d’une faute, d’une omission ou d’un mauvais conseil dans l’activité déclarée.",
      "Faute professionnelle",
    ),
    benefit(
      "Frais de défense",
      "Examen des prétentions et frais nécessaires pour défendre votre responsabilité devant les tiers.",
      "Défense juridique",
    ),
    benefit(
      "Responsabilité du fait des produits",
      "Dommages causés à un tiers par un produit défectueux livré ou fabriqué par l’entreprise.",
      "RC produits",
    ),
    benefit(
      "Objets confiés",
      "Détérioration des objets ou documents d’un client que vous détenez dans le cadre d’une mission.",
      "Biens confiés",
    ),
    benefit(
      "Sous-traitants",
      "Responsabilité de votre entreprise pour des travaux qu’elle confie à des intervenants externes.",
    ),
  ],
  cyber: [
    data,
    benefit(
      "Assistance informatique",
      "Diagnostic de l’incident, aide technique et sécurisation des appareils ou des comptes touchés.",
      "Assistance informatique d’urgence",
    ),
    benefit(
      "Cyberextorsion",
      "Accompagnement et frais de gestion de crise en cas de chantage numérique, par exemple après le blocage de données.",
      "Cyber extorsion",
    ),
    fraud,
    benefit(
      "Responsabilité civile cyber",
      "Demandes de tiers lésés par un incident informatique dont vous êtes responsable.",
      "RC cyber",
    ),
    businessLoss,
    benefit(
      "Usurpation d’identité",
      "Aide pour reprendre le contrôle de vos comptes et contester des opérations effectuées sous votre identité.",
      "Vol d’identité",
    ),
    benefit(
      "Atteinte à la réputation",
      "Accompagnement après la diffusion de contenus nuisibles, par exemple pour en demander la suppression.",
      "E-réputation",
    ),
    benefit(
      "Violation de données",
      "Analyse de la fuite et frais liés à l’information des personnes concernées.",
      "Fuite de données",
    ),
  ],
  inventaire: [
    ...property,
    benefit(
      "Marchandises",
      "Stocks, matières premières et produits finis. Vérifiez les variations saisonnières et les lieux assurés.",
      "Stocks",
    ),
    benefit(
      "Machines",
      "Machines et installations de production endommagées. Les pannes internes peuvent nécessiter une extension.",
      "Parc de machines",
    ),
    benefit(
      "Matériel électronique",
      "Équipements informatiques et de communication, fixes ou mobiles, selon l’inventaire.",
      "Informatique",
    ),
    benefit(
      "Frais de remplacement",
      "Dépenses nécessaires au remplacement des biens, par exemple la livraison et le montage.",
    ),
    benefit(
      "Marchandises réfrigérées",
      "Perte des produits après une rupture de la chaîne du froid due à une panne assurée.",
      "Perte de marchandises réfrigérées",
    ),
    cleanup,
  ],
  exploitation: [
    benefit(
      "Perte de chiffre d’affaires",
      "Baisse des recettes après un dommage. Vérifiez la méthode de calcul de la perte effective et les coûts économisés.",
      "Perte de recettes",
    ),
    benefit(
      "Frais fixes",
      "Charges qui continuent malgré l’arrêt de l’activité, par exemple les loyers ou certains salaires.",
      "Charges fixes",
    ),
    benefit(
      "Frais supplémentaires",
      "Dépenses pour maintenir ou reprendre plus tôt l’activité, comme la location de locaux provisoires.",
      "Frais additionnels",
    ),
    benefit(
      "Carence de fournisseurs",
      "Conséquences sur votre activité d’un sinistre chez un fournisseur dont vous dépendez.",
      "Défaillance de fournisseurs",
    ),
    benefit(
      "Interruption d’activité",
      businessLoss.description,
      "Perte d’exploitation",
      "Interruption d’exploitation",
    ),
    benefit(
      "Défaillance de clients",
      "Perte de débouchés après un dommage chez un client important. Vérifiez la liste des entreprises concernées.",
      "Carence de clients",
    ),
  ],
  construction: [
    benefit(
      "Responsabilité civile du maître d’ouvrage",
      "Dommages causés aux voisins ou aux passants du fait du chantier, par exemple des fissures sur un immeuble voisin.",
      "RC maître d’ouvrage",
    ),
    benefit(
      "Dommages à l’ouvrage",
      "Dommages matériels imprévus en cours de construction ou de rénovation. Vérifiez les ouvrages et matériaux déclarés.",
      "Travaux de construction",
    ),
    benefit(
      "Bâtiments existants",
      "Dommages à la partie déjà construite lors de travaux d’agrandissement ou de transformation.",
      "Parties existantes",
    ),
    benefit(
      "Engins de chantier",
      "Dommages aux machines et installations utilisées sur le chantier. Vérifiez aussi le matériel loué.",
      "Machines de chantier",
    ),
    theft,
    fire,
    natural,
    benefit("Déblaiement", cleanup.description, "Frais de déblaiement"),
    benefit(
      "Frais de recherche de dommages",
      "Coûts pour localiser la cause d’un dommage et dégager les parties à réparer.",
    ),
  ],
  autre: [
    material,
    physical,
    benefit(
      "Dommages financiers",
      "Perte économique liée à un événement prévu. Vérifiez si elle doit résulter d’un dommage corporel ou matériel.",
      "Préjudices financiers",
    ),
    assistance,
    benefit(
      "Frais annexes",
      "Dépenses en plus du dommage principal, par exemple une expertise, une intervention urgente ou un transport.",
    ),
  ],
};
