/**
 * Financial education module — the "Éducation financière" lessons promised on
 * the landing page, delivered in-app one lesson per week.
 *
 * Pure content + pure helpers: the mobile app persists completion state
 * (AppData.education_progress) and rotates through lessons weekly.
 */

export interface LessonSection {
  heading: string;
  body: string;
}

export interface LessonQuiz {
  question: string;
  choices: string[];
  /** Index of the correct choice. */
  answer: number;
}

export interface Lesson {
  id: string;
  title: string;
  tagline: string;
  icon: string;
  minutes: number;
  sections: LessonSection[];
  takeaway: string;
  quiz?: LessonQuiz;
}

export const LESSONS: Lesson[] = [
  {
    id: "reste-a-depenser",
    title: "Le reste à dépenser",
    tagline: "Le seul chiffre qui compte vraiment.",
    icon: "🧭",
    minutes: 4,
    sections: [
      {
        heading: "Un chiffre, pas mille",
        body: "Un budget n'est pas une liste de cases à remplir : c'est un chiffre clair — ce qu'il vous reste à dépenser jusqu'à la fin du mois. Tout le reste est du bruit.",
      },
      {
        heading: "Pourquoi ça marche",
        body: "Quand vous connaissez votre reste à dépenser, chaque achat devient une décision simple : il rentre, ou il n'entre pas. Pas besoin de culpabiliser ni de recompter trois fois.",
      },
      {
        heading: "Le bon réflexe",
        body: "Ouvrez l'app le matin, une dizaine de secondes. Voyez le chiffre, vivez votre journée. La conscience fait le reste.",
      },
    ],
    takeaway:
      "Votre budget se résume à un chiffre : le reste à dépenser. Le consulter une fois par jour suffit à garder le cap.",
    quiz: {
      question: "À quoi sert le « reste à dépenser » ?",
      choices: [
        "À savoir combien vous pouvez encore dépenser sans dépasser",
        "À calculer vos impôts",
        "À comparer avec les autres familles",
      ],
      answer: 0,
    },
  },
  {
    id: "regle-50-30-20",
    title: "La règle 50 / 30 / 20",
    tagline: "Un point de repère simple pour construire un plan.",
    icon: "⚖️",
    minutes: 5,
    sections: [
      {
        heading: "La base",
        body: "Avec vos revenus du mois : 50 % pour l'essentiel (logement, courses, transport, santé), 30 % pour les envies (loisirs, restaurants, abonnements), 20 % pour l'avenir (épargne, projets).",
      },
      {
        heading: "Ce n'est pas une loi",
        body: "C'est une boussole, pas un jugement. Une famille dont le loyer dépasse 50 % n'a pas « échoué » : elle sait simplement où se trouve sa tension, et peut agir sur les deux autres enveloppes.",
      },
      {
        heading: "En pratique",
        body: "Le modèle « Équilibre 50 / 30 / 20 » du wizard de budget applique la règle à vos revenus réels — puis vous ajustez chaque ligne à votre vie.",
      },
    ],
    takeaway: "50 % d'essentiel, 30 % d'envies, 20 % d'avenir — une boussole, pas un règlement.",
    quiz: {
      question: "Dans la règle 50/30/20, que couvrent les 30 % ?",
      choices: ["L'essentiel", "Les envies", "L'épargne"],
      answer: 1,
    },
  },
  {
    id: "fixe-vs-variable",
    title: "Fixe vs variable",
    tagline: "La distinction qui change tout.",
    icon: "🔁",
    minutes: 4,
    sections: [
      {
        heading: "Deux natures",
        body: "Le loyer, les abonnements, les forfaits : des dépenses fixes, identiques chaque mois, négociables une fois par an. Les courses, l'essence, les sorties : des dépenses variables, que vous pilotez chaque semaine.",
      },
      {
        heading: "Pourquoi c'est précieux",
        body: "Quand le mois serre, on a le réflexe de se priver de tout. En réalité, ce sont les dépenses variables qui s'ajustent vite ; les fixes se renégocient, en douceur, à la date anniversaire.",
      },
      {
        heading: "Le bon réflexe",
        body: "Regardez votre bilan mensuel : si les fixes dépassent 60 % de vos dépenses, votre marge de manœuvre est courte. Ce n'est pas grave — mais c'est une info précieuse.",
      },
    ],
    takeaway: "Les variables s'ajustent chaque semaine ; les fixes se renégocient une fois par an.",
    quiz: {
      question: "Une dépense fixe, c'est…",
      choices: [
        "Une dépense qu'on ne peut jamais changer",
        "Une dépense identique chaque mois, renégociable occasionnellement",
        "Une dépense interdite",
      ],
      answer: 1,
    },
  },
  {
    id: "fonds-urgence",
    title: "Le fonds d'urgence",
    tagline: "La meilleure protection anti-stress.",
    icon: "🛟",
    minutes: 5,
    sections: [
      {
        heading: "À quoi ça sert",
        body: "Une panne de lave-linge, une dent à soigner, une voiture au garage : un fonds d'urgence transforme ces imprévus en contrariétés passagères au lieu de catastrophes à crédit.",
      },
      {
        heading: "Commencez petit",
        body: "L'objectif classique : 3 mois de dépenses essentielles. Mais commencez par 500 €, puis un mois d'essentiel. Un fonds modeste mais réel vaut mieux qu'un objectif parfait et inaccessible.",
      },
      {
        heading: "Où le mettre",
        body: "Sur un compte séparé, pas sur le compte courant. Séparé physiquement = épargné réellement. Dans PennyMoments, l'ajouter comme catégorie « Épargne de précaution » suffit à tenir le rythme.",
      },
    ],
    takeaway:
      "Objectif : 3 mois de dépenses essentielles. Commencez par 500 € — la régularité compte plus que le montant.",
    quiz: {
      question: "Quel est l'objectif classique d'un fonds d'urgence ?",
      choices: ["Un mois de loyer", "3 mois de dépenses essentielles", "6 mois de salaire total"],
      answer: 1,
    },
  },
  {
    id: "budget-a-deux",
    title: "Parler budget à deux",
    tagline: "15 minutes par semaine désamorcent 90 % des tensions.",
    icon: "💬",
    minutes: 4,
    sections: [
      {
        heading: "Le rendez-vous",
        body: "Un créneau fixe et court — le dimanche soir, 15 minutes, café ou thé. On regarde le mois ensemble : ce qui a dépassé, ce qui arrive, ce qu'on ajuste.",
      },
      {
        heading: "Les règles du jeu",
        body: "Chacune des lignes du budget peut être défendue par l'un ou l'autre. On ne juge pas les dépenses passées, on décide des suivantes. Le budget est un terrain d'accord, pas de procès.",
      },
      {
        heading: "Ce que ça change",
        body: "Les désaccords d'argent deviennent des décisions partagées plutôt que des reproches. C'est le meilleur investissement de temps d'un couple.",
      },
    ],
    takeaway:
      "Un rendez-vous budget hebdo de 15 minutes, en couple : un terrain d'accord, jamais un procès.",
  },
  {
    id: "petites-depenses",
    title: "Le piège des petites dépenses",
    tagline: "Ce ne sont pas les grands achats qui font dériver un budget.",
    icon: "☕",
    minutes: 4,
    sections: [
      {
        heading: "L'effet cumulé",
        body: "Un café à 2 €, un pain à 4 €, un livraison à 15 € : pris isolément, rien à signaler. Cumulés, ces micro-dépenses forment souvent le premier poste variable du mois.",
      },
      {
        heading: "La solution n'est pas l'interdiction",
        body: "Se priver de tout rend le budget insoutenable. La solution : les compter. Un poste « petits plaisirs » assumé dans le plan vaut mille restrictions subies.",
      },
      {
        heading: "Le test des 24 heures",
        body: "Pour un achat plaisir non prévu : attendez 24 h. La moitié du temps, l'envie est passée — et l'autre moitié, l'achat devient un vrai choix.",
      },
    ],
    takeaway:
      "Donnez aux petites dépenses une enveloppe assumée — « petits plaisirs » — plutôt que de les subir.",
    quiz: {
      question: "Quelle est la meilleure réponse aux micro-dépenses ?",
      choices: [
        "Les interdire toutes",
        "Leur donner une enveloppe prévue dans le budget",
        "Ne pas les noter pour ne pas se décourager",
      ],
      answer: 1,
    },
  },
  {
    id: "payer-soi-dabord",
    title: "Payez-vous d'abord",
    tagline: "L'épargne n'est pas ce qui reste — c'est ce qui part en premier.",
    icon: "🌅",
    minutes: 4,
    sections: [
      {
        heading: "Renverser l'ordre",
        body: "La plupart des gens épargnent ce qui reste en fin de mois… c'est-à-dire rien. En épargnant dès la réception du salaire, le reste à dépenser s'adapte naturellement.",
      },
      {
        heading: "En pratique",
        body: "Un virement automatique le jour de la paie, même petit : 50 € réguliers valent mieux que 200 € une fois par an. Dans le budget, la ligne « Épargne de précaution » joue ce rôle : c'est une dépense prévue, pas un bonus.",
      },
      {
        heading: "Le bon niveau",
        body: "Commencez à 5-10 % des revenus. Le montant compte moins que l'habitude : un budget sans épargne est un budget qui recule.",
      },
    ],
    takeaway: "L'épargne part le jour de la paie, pas en fin de mois — même 5 % change tout.",
    quiz: {
      question: "Quand faut-il épargner ?",
      choices: [
        "En fin de mois, avec ce qui reste",
        "Dès la réception du revenu, avant les dépenses",
        "Uniquement en cas d'augmentation",
      ],
      answer: 1,
    },
  },
  {
    id: "anticiper-lannee",
    title: "Anticiper l'année",
    tagline: "Noël, la rentrée, les vacances : rien ne surprend un budget qui regarde devant.",
    icon: "📅",
    minutes: 4,
    sections: [
      {
        heading: "Le budget n'est pas que mensuel",
        body: "Certains postes arrivent par vagues : cadeaux en décembre, fournitures en septembre, vacances en été. Un budget qui ne voit que le mois se fait surprendre à chaque fois.",
      },
      {
        heading: "Le calendrier familial",
        body: "Une fois par an, listez vos grosses dépenses saisonnières. Divisez chaque montant par le nombre de mois restants : c'est la provision mensuelle à prévoir.",
      },
      {
        heading: "Dans l'app",
        body: "L'onglet Calendrier permet de noter une dépense sur un mois à venir — elle apparaît comme planifiée, et le mois concerné est déjà prêt.",
      },
    ],
    takeaway:
      "Listez les dépenses saisonnières, divisez par les mois restants : la surprise devient une provision.",
  },
];

/** Deterministic week number (weeks since epoch, Monday-based). */
export function weekLessonIndex(now: Date = new Date()): number {
  const day = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - day);
  monday.setHours(0, 0, 0, 0);
  const weeks = Math.floor(monday.getTime() / (7 * 24 * 60 * 60 * 1000));
  return ((weeks % LESSONS.length) + LESSONS.length) % LESSONS.length;
}

/**
 * The lesson to highlight this week: the first not-yet-completed lesson in
 * order; once all are completed, it rotates by week.
 */
export function currentLessonIndex(completedIds: string[], now: Date = new Date()): number {
  const firstIncomplete = LESSONS.findIndex((l) => !completedIds.includes(l.id));
  if (firstIncomplete >= 0) return firstIncomplete;
  return weekLessonIndex(now);
}
