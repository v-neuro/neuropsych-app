// German translation of the supplied CDR™ Scoring Table (Washington University, 2001).
export const CDR_SEVERITY = {
  0: "Keine Beeinträchtigung",
  0.5: "Fragliche Beeinträchtigung",
  1: "Leichte Beeinträchtigung",
  2: "Mittelschwere Beeinträchtigung",
  3: "Schwere Beeinträchtigung",
};

export const CDR_CRITERIA = {
  memory: {
    0: "Kein Gedächtnisverlust oder nur gelegentliche leichte Vergesslichkeit.",
    0.5: "Anhaltende leichte Vergesslichkeit. Ereignisse werden teilweise erinnert („gutartige“ Vergesslichkeit).",
    1: "Mäßiger Gedächtnisverlust, besonders für kürzlich Erlebtes. Die Gedächtnisprobleme beeinträchtigen den Alltag.",
    2: "Schwerer Gedächtnisverlust. Nur fest eingeprägte Inhalte bleiben erhalten. Neues wird rasch vergessen.",
    3: "Schwerer Gedächtnisverlust. Nur einzelne Erinnerungsfragmente sind erhalten.",
  },
  orientation: {
    0: "Vollständig orientiert.",
    0.5: "Leichte Schwierigkeiten, Ereignisse zeitlich einzuordnen. Ansonsten vollständig orientiert.",
    1: "Mäßige Schwierigkeiten mit der zeitlichen Einordnung. Am Untersuchungsort örtlich orientiert, andernorts ist eine örtliche Desorientierung möglich.",
    2: "Erhebliche Schwierigkeiten mit der zeitlichen Einordnung. Meist zeitlich und häufig auch örtlich desorientiert.",
    3: "Nur zur eigenen Person orientiert.",
  },
  judgment: {
    0: "Löst Alltagsprobleme und regelt geschäftliche und finanzielle Angelegenheiten gut. Das Urteilsvermögen ist gemessen am früheren Leistungsniveau gut.",
    0.5: "Leichte Schwierigkeiten, Probleme zu lösen sowie Gemeinsamkeiten und Unterschiede zu erkennen.",
    1: "Mäßige Schwierigkeiten, Probleme zu lösen sowie Gemeinsamkeiten und Unterschiede zu erkennen. Das Urteilsvermögen in sozialen Situationen ist meist erhalten.",
    2: "Erhebliche Schwierigkeiten, Probleme zu lösen sowie Gemeinsamkeiten und Unterschiede zu erkennen. Das Urteilsvermögen in sozialen Situationen ist meist beeinträchtigt.",
    3: "Kann keine Urteile mehr fällen oder Probleme lösen.",
  },
  community: {
    0: "Bewältigt Beruf, Einkäufe, ehrenamtliche Tätigkeiten und Aktivitäten in sozialen Gruppen selbstständig auf dem gewohnten Niveau.",
    0.5: "Leichte Einschränkungen im Beruf, beim Einkaufen, im Ehrenamt oder bei Aktivitäten in sozialen Gruppen.",
    1: "Kann diese Aktivitäten nicht mehr selbstständig ausüben, beteiligt sich aber möglicherweise noch an einzelnen davon. Wirkt bei flüchtigem Kontakt unauffällig.",
    2: "Außer Haus ist keine selbstständige Tätigkeit mehr möglich. Wirkt noch in der Lage, in Begleitung an Veranstaltungen außer Haus teilzunehmen.",
    3: "Außer Haus ist keine selbstständige Tätigkeit mehr möglich. Wirkt zu krank, um selbst in Begleitung an Veranstaltungen außer Haus teilzunehmen.",
  },
  home: {
    0: "Der Alltag zu Hause, Hobbys und geistige Interessen sind gut erhalten.",
    0.5: "Der Alltag zu Hause, Hobbys und geistige Interessen sind leicht beeinträchtigt.",
    1: "Zu Hause bestehen leichte, aber eindeutige Einschränkungen. Anspruchsvollere Aufgaben, Hobbys und Interessen wurden aufgegeben.",
    2: "Nur einfache Aufgaben im Haushalt gelingen noch. Die Interessen sind stark eingeschränkt und werden kaum noch gepflegt.",
    3: "Zu Hause können keine nennenswerten Aufgaben mehr übernommen werden.",
  },
  personal_care: {
    0: "Bei der Selbstversorgung vollständig selbstständig.",
    1: "Benötigt Aufforderungen zur Selbstversorgung.",
    2: "Benötigt Hilfe beim Ankleiden, bei der Körperpflege und beim Ordnen persönlicher Gegenstände.",
    3: "Benötigt umfangreiche Hilfe bei der persönlichen Pflege. Häufig besteht Inkontinenz.",
  },
};
