export interface Ticket {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory: string;
  priority: "CRITICAL" | "HIGH" | "NORMAL" | "LOW";
  status: "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "PENDING" | "RESOLVED" | "CLOSED" | "REOPENED";
  requester: string;
  department: string;
  assignee?: string;
  created_at: string;
  updated_at: string;
  sla_response: string;
  sla_resolution: string;
}

export const mockTickets: Ticket[] = [
  {
    id: "TK-001",
    title: "Imprimante réseau hors service - Bâtiment A",
    description: "L'imprimante partagée du 2ème étage ne répond plus depuis ce matin.",
    category: "Matériel",
    subcategory: "Imprimante",
    priority: "HIGH",
    status: "IN_PROGRESS",
    requester: "Amadou Diallo",
    department: "Comptabilité",
    assignee: "Moussa Ndiaye",
    created_at: "2026-04-13T08:30:00",
    updated_at: "2026-04-13T09:15:00",
    sla_response: "1h",
    sla_resolution: "24h",
  },
  {
    id: "TK-002",
    title: "Accès VPN impossible depuis domicile",
    description: "Impossible de se connecter au VPN avec mes identifiants habituels.",
    category: "Réseau",
    subcategory: "VPN",
    priority: "CRITICAL",
    status: "OPEN",
    requester: "Fatou Sow",
    department: "Direction",
    created_at: "2026-04-13T07:45:00",
    updated_at: "2026-04-13T07:45:00",
    sla_response: "15min",
    sla_resolution: "2h",
  },
  {
    id: "TK-003",
    title: "Demande installation logiciel comptable",
    description: "Besoin d'installer la nouvelle version du logiciel SAGE sur mon poste.",
    category: "Logiciel",
    subcategory: "Installation",
    priority: "NORMAL",
    status: "ASSIGNED",
    requester: "Ibrahim Keita",
    department: "Finance",
    assignee: "Awa Diop",
    created_at: "2026-04-12T14:00:00",
    updated_at: "2026-04-12T16:30:00",
    sla_response: "24h",
    sla_resolution: "48h",
  },
  {
    id: "TK-004",
    title: "Écran bleu récurrent sur poste RH",
    description: "Mon ordinateur affiche un écran bleu au moins 3 fois par jour.",
    category: "Matériel",
    subcategory: "PC",
    priority: "HIGH",
    status: "RESOLVED",
    requester: "Mariama Ba",
    department: "Ressources Humaines",
    assignee: "Moussa Ndiaye",
    created_at: "2026-04-11T10:00:00",
    updated_at: "2026-04-12T11:00:00",
    sla_response: "1h",
    sla_resolution: "24h",
  },
  {
    id: "TK-005",
    title: "Création compte email nouveau collaborateur",
    description: "Préparer le compte email et les accès pour M. Ousmane Fall qui rejoint l'équipe lundi.",
    category: "Compte",
    subcategory: "Création",
    priority: "LOW",
    status: "PENDING",
    requester: "Aissatou Diagne",
    department: "RH",
    assignee: "Awa Diop",
    created_at: "2026-04-10T09:00:00",
    updated_at: "2026-04-11T08:00:00",
    sla_response: "48h",
    sla_resolution: "planifié",
  },
  {
    id: "TK-006",
    title: "Serveur de fichiers lent",
    description: "Le serveur de fichiers met plus de 30 secondes pour ouvrir un document.",
    category: "Réseau",
    subcategory: "Serveur",
    priority: "CRITICAL",
    status: "IN_PROGRESS",
    requester: "Cheikh Mbaye",
    department: "Production",
    assignee: "Moussa Ndiaye",
    created_at: "2026-04-13T06:00:00",
    updated_at: "2026-04-13T06:30:00",
    sla_response: "15min",
    sla_resolution: "2h",
  },
];

export const kpiData = {
  totalTickets: 847,
  openTickets: 23,
  resolvedToday: 12,
  avgResponseTime: "42 min",
  avgResolutionTime: "4.2h",
  slaCompliance: 94.2,
  satisfaction: 4.3,
  backlog: 18,
};

export const weeklyData = [
  { day: "Lun", created: 18, resolved: 15 },
  { day: "Mar", created: 22, resolved: 20 },
  { day: "Mer", created: 15, resolved: 17 },
  { day: "Jeu", created: 25, resolved: 22 },
  { day: "Ven", created: 20, resolved: 19 },
  { day: "Sam", created: 5, resolved: 8 },
  { day: "Dim", created: 2, resolved: 3 },
];

export const categoryData = [
  { name: "Matériel", value: 35, fill: "hsl(210, 100%, 50%)" },
  { name: "Logiciel", value: 28, fill: "hsl(210, 100%, 65%)" },
  { name: "Réseau", value: 20, fill: "hsl(210, 60%, 75%)" },
  { name: "Compte", value: 12, fill: "hsl(210, 40%, 85%)" },
  { name: "Autre", value: 5, fill: "hsl(210, 30%, 90%)" },
];
