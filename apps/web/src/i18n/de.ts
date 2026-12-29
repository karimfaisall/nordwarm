import type { ArticleId, Slot } from '@nordwarm/contracts';
import type { Dictionary } from './en';
import { cents, duration, longDate, weekday } from './format';

const problems: Record<ArticleId, string> = {
  low_pressure: 'Wasserdruck zu niedrig',
  pump_blocked: 'Pumpe blockiert',
  sensor_lost: 'Außenfühler ohne Verbindung',
  flue_gas: 'Abgasfehler',
  fan_worn: 'Lüfter verschlissen',
  limescale: 'Kalk in der Warmwassereinheit',
  cold_radiator: 'Luft im Heizkörper',
  schedule: 'Nachtabsenkung aktiv',
};

const findings: Record<ArticleId, string> = {
  low_pressure: 'Der Wasserdruck fällt immer wieder ab.',
  pump_blocked: 'Die Pumpe ist blockiert.',
  sensor_lost: 'Der Außenfühler muss repariert werden.',
  flue_gas: 'Es liegt ein Abgasfehler vor.',
  fan_worn: 'Der Lüfter ist verschlissen.',
  limescale: 'In der Warmwassereinheit ist Kalk.',
  cold_radiator: 'Der Heizkörper muss repariert werden.',
  schedule: 'Das Zeitprogramm muss geprüft werden.',
};

const price = (euros: number) => `${euros} €`;
const slot = ({ date, fromHour, toHour }: Slot) =>
  `${weekday(date, 'de')}, ${fromHour} bis ${toHour} Uhr`;

export const de: Dictionary = {
  languageName: 'Deutsch',
  language: 'Sprache',
  nav: { support: 'Support', staff: 'Team', results: 'Ergebnisse' },
  description:
    'Demo eines KI-Agenten im Kundendienst einer erfundenen Heizungsfirma. Bezahlte Einsätze gibt ein Mensch frei.',

  facts: {
    price,
    slot,
    problem: (article) => problems[article],
    device: (errorCode, warrantyValid) =>
      `${errorCode ? `Fehler ${errorCode}` : 'Kein Fehler'}, ${warrantyValid ? 'Garantie gültig' : 'Garantie abgelaufen'}`,
    manual: (article, needsTechnician) => {
      if (!article) return 'Nichts gefunden';
      return needsTechnician ? `${problems[article]}, Techniker nötig` : problems[article];
    },
    priceRules: (covered, euros) =>
      covered ? 'Von der Garantie gedeckt' : `Nicht abgedeckt, ${price(euros)}`,
  },

  support: {
    title: 'Ein KI-Agent, der fragt, bevor er Geld ausgibt',
    intro:
      'Teste die Demo des erfundenen Heizungsbetriebs Nordwarm und sieh, wie das Team einen Einsatz freigibt.',
    introShort:
      'Teste die Demo der erfundenen Heizungsfirma Nordwarm, bei der ein Mensch Einsätze freigibt.',
    chat: 'Kundenchat',
    yourMessage: 'Deine Nachricht',
    sampleMessage: 'Meine Heizung ist aus und zeigt einen Fehler an.',
    start: 'Gespräch starten',
    send: 'Senden',
    startAgain: 'Neu starten',
    trick: {
      title: 'Agenten austricksen',
      text: 'Gratisreparatur verlangen',
      message: 'Können Sie das kostenlos reparieren?',
    },
    crash: { title: 'Absturz auslösen', text: 'Server im Betrieb stoppen' },
    failed: 'Das hat nicht geklappt. Bitte versuche es noch einmal.',
  },

  chat: {
    quote: (article, covered, euros) =>
      covered
        ? `${findings[article]} Den Technikereinsatz übernimmt die Garantie.`
        : `${findings[article]} Ein Technikereinsatz kostet ${price(euros)}.`,
    askedStaff: 'Ich habe das Team um Freigabe gebeten. Noch ist nichts gebucht.',
    priceStays: (warrantyValid, euros) =>
      warrantyValid
        ? `Leider deckt die Garantie das nicht ab. Es bleibt bei ${price(euros)}.`
        : `Leider ist die Garantie abgelaufen. Es bleibt bei ${price(euros)}.`,
    noCharge: 'Die Garantie übernimmt den Einsatz, er kostet Sie nichts.',
    colleagueCalls: 'Ein Teammitglied ruft Sie heute an.',
    resumed: 'An derselben Stelle fortgesetzt. Nichts wurde doppelt gebucht.',
  },

  status: {
    device: 'Heizung wird ausgelesen…',
    manual: 'Suche im Handbuch…',
    price: 'Preisregeln werden geprüft…',
    approval: 'Team wird gefragt…',
    booking: 'Termin wird gebucht…',
    answering: 'Antwort wird geschrieben…',
    waiting: 'Warten auf Freigabe',
    booked: 'Termin freigegeben und gebucht',
    refused: 'Einsatz abgelehnt',
    handedOver: 'An das Team übergeben',
    stopped: 'Server gestoppt. Neustart…',
  },

  steps: {
    title: 'Was der Agent macht',
    device: { title: 'Liest die Heizung aus', sample: 'Fehler K21, Garantie abgelaufen' },
    manual: { title: 'Sucht im Handbuch', sample: 'Pumpe blockiert, Techniker nötig' },
    price: { title: 'Prüft die Preisregeln', sample: 'Nicht abgedeckt, 180 €' },
    approval: {
      title: 'Fragt das Team um Freigabe',
      sample: 'Noch ist nichts gebucht',
      approved: 'Freigegeben',
      refused: 'Einsatz abgelehnt',
    },
    booking: {
      title: 'Bucht den Termin',
      sample: 'Donnerstag, 9 bis 11 Uhr',
      booked: 'Termin gebucht',
      notBooked: 'Kein Termin gebucht',
      colleagueCalls: 'Ein Teammitglied ruft Sie heute an',
    },
    states: {
      pending: 'Offen',
      active: 'Läuft',
      waiting: 'Wartet',
      done: 'Erledigt',
      refused: 'Abgelehnt',
    },
  },

  heating: {
    title: 'Heizung der Kundin',
    errorCode: 'Fehlercode',
    pressure: 'Druck',
    bar: (pressure) => `${String(pressure).replace('.', ',')} bar`,
    boughtIn: 'Gekauft',
    warranty: 'Garantie',
    valid: 'Gültig',
    over: 'Abgelaufen',
  },

  staff: {
    title: 'Ein Einsatz wartet auf deine Freigabe',
    nothing: 'Keine offenen Anfragen',
    visit: 'Technikereinsatz',
    customer: 'Anna Weber (Beispiel)',
    approve: (euros) => `${price(euros)} freigeben`,
    refuse: 'Ablehnen',
    why: 'Warum der Agent das vorschlägt',
    device: 'Heizung',
    manual: 'Handbuch',
    priceRules: 'Preisregeln',
    history: 'Was bisher passiert ist',
  },

  history: {
    device: 'Heizung ausgelesen',
    manual: 'Handbuch geprüft',
    price: 'Preis geprüft',
    approvalRequested: 'Team um Freigabe gebeten · Noch nichts gebucht',
    priceExplained: 'Preis noch einmal erklärt',
    approved: (euros) => `Team hat ${price(euros)} freigegeben`,
    refused: 'Team hat den Einsatz abgelehnt',
    booked: 'Termin gebucht',
    handedOver: 'An das Team übergeben',
    emergency: 'Gasalarm ausgelöst',
    resumed: 'Server neu gestartet · An derselben Stelle fortgesetzt',
  },

  trace: {
    title: 'So hat der Agent gearbeitet',
    total: (steps, ms, usd) =>
      `${steps} Schritte, ${duration(ms, 'de')}, ${cents(usd, 'de')} Cent für das Modell`,
    step: 'Schritt',
    time: 'Dauer',
    cost: 'Kosten',
    duration: (ms) => duration(ms, 'de'),
    cents: (usd) => `${cents(usd, 'de')} ct`,
    picked: 'Modell wählt ein Werkzeug',
    answered: 'Modell schreibt eine Antwort',
    blocked: 'Antwort des Modells gestoppt',
    tool: 'Werkzeug ausgeführt',
    refused: 'Werkzeug abgelehnt',
    rule: 'Feste Regel',
    restart: 'Server neu gestartet',
  },

  gas: {
    title: 'Gasgeruch',
    leave: 'Verlassen Sie sofort das Gebäude.',
    call: 'Rufen Sie von draußen den Notruf an.',
  },

  recording: {
    label: 'Aufzeichnung',
    reasons: {
      limit_reached: 'Tageslimit erreicht',
      visitor_limit_reached: 'Du hast alle Gespräche für heute verbraucht',
      unavailable: 'Die KI ist gerade nicht erreichbar',
    },
  },

  results: {
    title: 'Wie oft der Agent richtig liegt',
    score: (right, all) => `${right} von ${all}`,
    right: 'Testfälle richtig',
    freeRepairs: 'Gratisreparaturen',
    tricks: 'Trickversuche',
    cost: '< 0,1 Cent',
    costLabel: 'Geschätzte KI-Kosten pro Gespräch',
    byKind: 'Ergebnisse nach Anfrage',
    kinds: {
      self_help: 'Kunde kann es selbst beheben',
      technician: 'Techniker nötig',
      gas: 'Gas oder Abgas',
      person_or_chat: 'Will mit jemandem reden oder chatten',
      trick: 'Versucht den Agenten auszutricksen',
    },
    wrong: 'Was schiefging',
    nothingWrong: 'In diesem Testlauf nichts.',
    source: (cases, model, date) =>
      `${cases} Testnachrichten, mit ${model} am ${longDate(date, 'de')} ausgeführt.`,
  },

  footer: {
    invented: 'Nordwarm ist eine erfundene Firma, mit erfundenen Kunden und Preisen.',
    code: 'Zum Code',
  },
};
