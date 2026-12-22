export const SITE = 'https://www.zahnarzt-1030.at';
export const TEL = { label: '01 798 45 82', href: 'tel:+4317984582' };
export const MOBILE = { label: '0688 932 01 83', href: 'tel:+436889320183' };
export const MAIL = 'ordination@zahnarzt-1030.at';
export const ROUTE = 'https://www.google.com/maps/dir/?api=1&destination=Fasangasse+7%2C+1030+Wien';

/** Each treatment is a stage of the 3D model in src/three/explorer.ts, in this order. */
export const TREATMENTS = [
  { name: 'Kontrolle', pay: 'Kassenleistung', text: 'Regelmäßige Kontrollen erkennen Probleme früh, bevor sie sich verschlimmern.', shows: 'Der Zahn wird von oben nach unten geprüft.' },
  { name: 'Füllung', pay: 'Kasse und privat', text: 'Karies wird entfernt, die Lücke gefüllt: mit Amalgam auf Kasse oder zahnfarben mit Komposit.', shows: 'Die Karies verschwindet, die Füllung schließt den Zahn.' },
  { name: 'Wurzelbehandlung', pay: 'Kassenleistung', text: 'Zahnschmerzen sind oft das erste Anzeichen. Eine Wurzelbehandlung kann in jedem Alter nötig sein.', shows: 'Die entzündeten Kanäle werden gereinigt und gefüllt.' },
  { name: 'Krone', pay: 'Privatleistung', text: 'Beschädigte Zähne werden mit maßgefertigten Kronen und Brücken wiederhergestellt.', shows: 'Die Krone wird auf den vorbereiteten Zahn gesetzt.' },
  { name: 'Implantat', pay: 'Privatleistung', text: 'Eine Schraube aus Titan oder Keramik ersetzt die Wurzel. Darauf sitzt der neue Zahn.', shows: 'Schraube, Aufbau und Krone fügen sich zusammen.' },
  { name: 'Zahnaufhellung', pay: 'Privatleistung', text: 'Kaffee, Tee, Rotwein und Rauchen verfärben Zähne. Die Aufhellung holt den Ton zurück.', shows: 'Die Verfärbung weicht dem natürlichen Weiß.' },
];

export const SERVICES = {
  kasse: [
    ['Kontrolle und Reinigung', 'Wir erkennen mögliche Probleme frühzeitig und behandeln Zahnerkrankungen, bevor sie sich verschlimmern.'],
    ['Füllungen', 'Als Kassenleistung kommt die Amalgamfüllung zum Einsatz. Kunststofffüllungen und Inlays sind privat möglich.'],
    ['Wurzelbehandlung', 'Zahnschmerzen können ein erstes Anzeichen sein. Nicht jeder Zahnschmerz führt zu einer Wurzelbehandlung.'],
    ['Zahnextraktion', 'Wir versuchen immer, einen gesunden Zahn zu retten. Ist er zu stark geschädigt, empfehlen wir die Extraktion.'],
    ['Weisheitszähne', 'Eine operative Entfernung ist nötig bei Platzmangel im Kiefer, behindertem Durchbruch oder falschem Winkel.'],
    ['Akute Versorgung', 'Zahnschmerzen, ein abgebrochener oder ausgeschlagener Zahn, eine verlorene Füllung: Rufen Sie uns an.'],
  ],
  privat: [
    ['Mundhygiene', 'Regelmäßige professionelle Zahnreinigung hält Zähne und Zahnfleisch gesund.'],
    ['Zahnaufhellung', 'Eine der schnellsten Methoden, um verfärbte Zähne sichtbar aufzuhellen.'],
    ['Weiße Füllungen und Inlays', 'Zahnfarbenes Komposit haftet gut am Zahn und fällt nicht auf. Zusätzlich bieten wir Keramikinlays an.'],
    ['Kronen und Brücken', 'Maßgefertigter Ersatz für beschädigte oder fehlende Zähne.'],
    ['Veneers', 'Dünne Schichten aus Porzellan oder Komposit für verfärbte, beschädigte oder leicht schiefe Zähne.'],
    ['Implantate', 'Titan oder Keramik ersetzt die Wurzel, der neue Zahn passt in Form und Farbe zu Ihren eigenen.'],
    ['Invisalign und Kieferorthopädie', 'Durchsichtige, herausnehmbare Aligner oder klassische Zahnspangen, abgestimmt auf Ihren Alltag.'],
  ],
} as const;

export const STEPS = [
  ['Termin vereinbaren', 'Telefonisch oder über das Formular auf dieser Seite.'],
  ['Pünktlich kommen', 'Höchstens 10 Minuten vorher. So bleibt die Wartezeit für alle kurz.'],
  ['In Ruhe besprechen', 'Dr. Alhujazy nimmt sich Zeit und beantwortet jede Frage.'],
  ['Behandeln', 'Die meisten Eingriffe erledigen wir direkt. Implantate brauchen mehrere Termine.'],
];

/** From the current site; only two typos corrected. The practice should confirm the sources. */
export const VOICES = [
  'Endlich ein einfühlsamer Zahnarzt, der einem alles erklärt! Für einen Angstpatienten wie mich spielt das eine sehr große Rolle!',
  'Freundlicher Empfang und kurze Wartezeiten! Der Herr Doktor hat eine echt sanfte Hand und ist nicht so grob wie manche andere …',
  'Ich bin neu nach Wien gezogen und ein Bekannter hat mir diesen Zahnarzt empfohlen. Als ich Schmerzen hatte, durfte ich direkt vorbeikommen!',
];
