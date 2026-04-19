# 🛡️ SENSTOCK ITSM

**Plateforme de gestion des services IT de nouvelle génération**

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite)](https://vitejs.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0+-4479A1?logo=mysql)](https://www.mysql.com/)

---

## 📋 Table des matières

- [À propos](#-à-propos)
- [Fonctionnalités](#-fonctionnalités)
- [Architecture](#-architecture)
- [Prérequis](#-prérequis)
- [Installation](#-installation)
- [Base de données MySQL](#-base-de-données-mysql)
- [Configuration email](#-configuration-email)
- [Rôles utilisateurs](#-rôles-utilisateurs)
- [Notifications](#-notifications)
- [SLA et horodatages](#-sla-et-horodatages)
- [Déploiement](#-déploiement)
- [Structure du projet](#-structure-du-projet)

---

## 🎯 À propos

SENSTOCK ITSM est une plateforme ITSM (IT Service Management) complète développée pour **SENSTOCK** (domaine `securitenumerique-sn.com`). Elle gère le cycle de vie complet des incidents IT : de la création du ticket jusqu'à sa clôture, avec suivi T0-T6, SLA automatisés, notifications email multidestinataires, base de connaissances, gestion des actifs et intelligence artificielle intégrée.

---

## ✨ Fonctionnalités

### 🎫 Gestion des tickets
- Création, assignation, suivi et clôture de tickets IT
- Horodatage complet **T0 → T6** (création, assignation, prise en charge, démarrage, résolution, validation, clôture)
- Vues Kanban et liste avec filtres avancés
- Sous-tâches, solutions, commentaires internes/publics, documents joints
- Satisfaction client (rating 1-5 étoiles)

### ⏱️ SLA automatiques
| Priorité | Réponse | Résolution |
|----------|---------|------------|
| 🔴 Critique | 15 min | 2 h |
| 🟠 Haute | 1 h | 24 h |
| 🟡 Normale | 24 h | 48 h |
| 🟢 Basse | 48 h | 7 jours |

### 📧 Notifications & Emails
- **In-app** : cloche de notifications temps réel avec badge non-lu
- **Email automatique** à chaque action clé :
  - Nouveau ticket → admins & managers IT
  - Assignation → technicien + demandeur
  - Changement de statut → toutes les parties
  - SLA dépassé → technicien assigné + managers
  - Nouveau commentaire → demandeur & technicien
  - Ticket résolu → demandeur (avec demande de satisfaction)
- Templates d'emails HTML professionnels
- Gestion des bounces, désabonnements et suppressions

### 🤖 Intelligence Artificielle
- Classification automatique de la priorité et catégorie à la création
- Chatbot de support IA intégré (24/7)
- Panneau de priorisation IA pour les managers

### 🖥️ Tableaux de bord
- **Dashboard principal** : KPIs, graphiques, tickets urgents
- **NOC Dashboard** : vue opérationnelle temps réel
- **Commander Mode** : vue stratégique pour les admins
- **Leaderboard** : classement des techniciens

### 🗃️ Gestion des actifs
- Inventaire matériel et logiciel
- Scan QR code pour identifier les actifs
- Vue Datacenter 3D interactive
- Graphe de dépendances des systèmes
- Machine temporelle (historique des états)

### 📚 Base de connaissances
- Articles avec recherche plein texte
- Liaison articles ↔ solutions de tickets
- Tags et catégories

### 🔐 Authentification immersive
- Page de connexion avec fond animé (image + overlay réseau)
- Indicateur de force de mot de passe en temps réel
- Compteurs animés des statistiques de la plateforme
- Texte dynamique avec effet de frappe (typewriter)
- Badges de sécurité (TLS 1.3, AES-256)
- Toggle visibilité du mot de passe
- Statuts système en temps réel (uptime, tickets actifs)

---

## 🏗️ Architecture

```
SENSTOCK ITSM
├── Frontend (React + TypeScript + Tailwind CSS)
│   ├── src/pages/          — Pages principales
│   ├── src/components/     — Composants réutilisables
│   ├── src/hooks/          — Hooks React (auth, notifications...)
│   └── src/integrations/   — Client Supabase/API
│
├── Backend (Supabase ou PHP + MySQL)
│   ├── Auth               — JWT, sessions sécurisées
│   ├── API REST           — CRUD tickets, actifs, utilisateurs
│   ├── Realtime           — WebSocket pour notifications live
│   └── Edge Functions     — Emails, IA, classification
│
└── Base de données (MySQL 8.0+ / phpMyAdmin)
    ├── 14 Tables          — users, tickets, assets, notifications...
    ├── 5 Triggers         — SLA auto, T0-T6, notifications auto
    └── 2 Vues             — v_tickets_full, v_tech_stats
```

---

## 📦 Prérequis

- **Node.js** ≥ 18.x
- **npm** ≥ 9.x ou **bun** ≥ 1.x
- **MySQL** 8.0+ ou **MariaDB** 10.6+ (via phpMyAdmin ou CLI)
- Compte **Supabase** (backend par défaut) ou backend PHP custom
- Serveur SMTP / compte **Resend** (pour les emails)

---

## 🚀 Installation

### 1. Cloner et installer les dépendances

```bash
git clone https://github.com/senstock/senstock-itsm.git
cd senstock-itsm
npm install
```

### 2. Configurer les variables d'environnement

```bash
cp .env.example .env
```

Éditez `.env` :

```env
# Supabase
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=votre_cle_publique_supabase
```

### 3. Lancer en développement

```bash
npm run dev
# Application disponible sur http://localhost:8080
```

### 4. Builder pour la production

```bash
npm run build
npm run preview
```

---

## 🗄️ Base de données MySQL

### Import via phpMyAdmin (recommandé)

1. Ouvrez **phpMyAdmin** dans votre navigateur
2. Créez une nouvelle base de données :
   - Nom : `senstock_itsm`
   - Interclassement : `utf8mb4_unicode_ci`
3. Sélectionnez la base créée dans le panneau gauche
4. Cliquez sur l'onglet **Importer**
5. Choisissez le fichier : `database/senstock_mysql.sql`
6. Cliquez sur **Exécuter**
7. Vérifiez la création : `SHOW TABLES;`

### Import en ligne de commande

```bash
mysql -u root -p < database/senstock_mysql.sql
```

### Tables créées

| Table | Description |
|-------|-------------|
| `users` | Comptes utilisateurs (email, hash bcrypt) |
| `profiles` | Profils (nom, département, téléphone, avatar) |
| `user_roles` | Rôles ITSM assignés par l'admin |
| `tickets` | Tickets IT avec T0-T6 et SLA |
| `ticket_comments` | Commentaires publics et notes internes |
| `ticket_tasks` | Sous-tâches des tickets |
| `ticket_solutions` | Solutions (workaround, définitive, escalade) |
| `assets` | Parc informatique |
| `knowledge_articles` | Base de connaissances (fulltext search) |
| `notifications` | Notifications in-app par utilisateur |
| `email_send_log` | Journal des envois d'emails |
| `email_suppressions` | Liste noire (bounces, désabonnements) |
| `audit_logs` | Journal d'audit immuable |
| `response_templates` | Modèles de réponses rapides |

### Triggers inclus

| Trigger | Événement | Fonction |
|---------|-----------|----------|
| `trg_ticket_sla_before_insert` | BEFORE INSERT tickets | Calcule deadlines SLA automatiquement |
| `trg_ticket_timestamps` | BEFORE UPDATE tickets | Horodatage T1-T6 selon le statut |
| `trg_notify_new_ticket` | AFTER INSERT tickets | Notifie admins + managers |
| `trg_notify_ticket_update` | AFTER UPDATE tickets | Notifie assignation, statut, SLA |
| `trg_notify_new_comment` | AFTER INSERT comments | Notifie demandeur + technicien |

### Compte admin par défaut

```
Email    : admin@senstock.sn
Rôle     : admin
```

> ⚠️ **IMPORTANT** : Mettez à jour le hash bcrypt dans la table `users` avant la mise en production !

```php
// Générer un hash en PHP
echo password_hash('VotreMotDePasse!', PASSWORD_BCRYPT, ['cost' => 12]);
```

```sql
-- Puis mettre à jour :
UPDATE users SET password_hash = 'VOTRE_HASH' WHERE email = 'admin@senstock.sn';
```

---

## 📬 Configuration email

Configurez les secrets Supabase pour l'envoi d'emails :

```bash
supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxx
supabase secrets set EMAIL_FROM=no-reply@securitenumerique-sn.com
supabase secrets set APP_URL=https://votre-domaine.com
```

### Déployer les Edge Functions

```bash
supabase functions deploy send-transactional-email
supabase functions deploy process-email-queue
supabase functions deploy handle-email-suppression
supabase functions deploy handle-email-unsubscribe
```

### Événements email automatiques

| Événement | Destinataires |
|-----------|---------------|
| Nouveau ticket créé | Tous les admins + managers IT |
| Ticket assigné | Technicien assigné + Demandeur |
| Changement de statut | Demandeur + Technicien |
| SLA dépassé | Technicien + Managers |
| Ticket résolu | Demandeur (avec lien satisfaction) |
| Nouveau commentaire | Demandeur + Technicien |

---

## 👥 Rôles utilisateurs

| Rôle | Description | Permissions |
|------|-------------|-------------|
| `admin` | Administrateur système | Accès total, gestion des rôles, audit logs |
| `manager_it` | Responsable IT | Tous les tickets, affectation, rapports |
| `technicien` | Technicien support | Tickets assignés + tous, solutions |
| `utilisateur` | Utilisateur standard | Ses propres tickets uniquement |

L'administrateur assigne les rôles depuis la page **Utilisateurs**.
Tout nouveau compte reçoit le rôle `utilisateur` par défaut.

---

## 🔔 Notifications

### In-app (temps réel)
La cloche 🔔 en haut de l'interface affiche les notifications non lues avec un badge rouge. Chaque notification est cliquable et redirige vers le ticket concerné.

### Flux de notification
```
Action utilisateur / Trigger MySQL
         ↓
INSERT dans `notifications` (visible immédiatement)
         ↓ (en parallèle)
Enqueue message email
         ↓
Edge Function process-email-queue
         ↓
Envoi via Resend API (SMTP)
         ↓
Log dans email_send_log + gestion bounce
```

---

## ⏱️ SLA et horodatages T0-T6

```
T0 ── Ticket créé (automatique)
T1 ── Premier assignement technicien (auto trigger)
T2 ── Statut → assigned : prise en compte (auto trigger)
T3 ── Statut → in_progress : traitement commencé (auto trigger)
T4 ── Statut → resolved : résolu (auto trigger)
T5 ── Statut → closed : validé (auto trigger)
T6 ── Clôture définitive J+30 (auto trigger)
```

Tous les horodatages T1-T6 sont définis **automatiquement** par les triggers MySQL en fonction des transitions de statut.

---

## 🌐 Déploiement

### Vercel / Netlify (recommandé)

```bash
npm run build
# Déployez le dossier dist/ sur Vercel ou Netlify
# Configurez les redirects SPA : toutes routes → index.html
```

### Nginx (VPS)

```nginx
server {
    listen 80;
    server_name itsm.senstock.sn;
    root /var/www/senstock-itsm/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### Docker

```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
```

---

## 📁 Structure du projet

```
senstock-itsm/
├── database/
│   └── senstock_mysql.sql          # Script MySQL complet (phpMyAdmin)
├── public/
│   └── favicon.ico                 # Favicon SENSTOCK
├── src/
│   ├── assets/                     # Images et ressources statiques
│   │   ├── dashboard/              # Illustrations dashboard
│   │   └── nav/                    # Icônes navigation
│   ├── components/
│   │   ├── ui/                     # Composants shadcn/ui
│   │   ├── AIChatbot.tsx           # Chatbot IA
│   │   ├── AIPriorityPanel.tsx     # Panel priorisation IA
│   │   ├── AppLayout.tsx           # Layout principal
│   │   ├── AppSidebar.tsx          # Barre latérale navigation
│   │   ├── CommandPalette.tsx      # Palette de commandes (Ctrl+K)
│   │   ├── GlobalSearch.tsx        # Recherche globale
│   │   ├── NotificationBell.tsx    # Cloche notifications
│   │   ├── ResponseTemplates.tsx   # Modèles de réponses
│   │   └── ticket-tabs/            # Onglets détail ticket
│   ├── hooks/
│   │   ├── useAuth.tsx             # Authentification
│   │   ├── useRealtimeTickets.tsx  # Tickets temps réel
│   │   └── useTicketPresence.tsx   # Présence utilisateurs
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts           # Client Supabase
│   │       └── types.ts            # Types générés
│   ├── pages/
│   │   ├── Auth.tsx                # Connexion (immersive)
│   │   ├── Dashboard.tsx           # Tableau de bord
│   │   ├── TicketList.tsx          # Liste tickets
│   │   ├── TicketDetail.tsx        # Détail ticket (7 onglets)
│   │   ├── NewTicket.tsx           # Création ticket
│   │   ├── Assets.tsx              # Gestion actifs
│   │   ├── AssetScan.tsx           # Scan QR actifs
│   │   ├── UsersPage.tsx           # Gestion utilisateurs
│   │   ├── Reports.tsx             # Rapports et analytics
│   │   ├── KnowledgeBase.tsx       # Base de connaissances
│   │   ├── AISupport.tsx           # Support IA
│   │   ├── NocDashboard.tsx        # NOC Dashboard
│   │   ├── CommanderMode.tsx       # Mode Commandant
│   │   ├── Leaderboard.tsx         # Classement techniciens
│   │   ├── Datacenter3D.tsx        # Vue Datacenter 3D
│   │   ├── DependencyGraph.tsx     # Graphe dépendances
│   │   ├── TimeMachine.tsx         # Machine temporelle
│   │   ├── Profile.tsx             # Profil utilisateur
│   │   └── SettingsPage.tsx        # Paramètres
│   └── lib/
│       └── utils.ts                # Utilitaires
├── supabase/
│   ├── functions/                  # Edge Functions Deno
│   │   ├── ai-support/             # IA support
│   │   ├── chat-assistant/         # Assistant chat IA
│   │   ├── classify-ticket/        # Classification IA
│   │   ├── prioritize-tickets/     # Priorisation IA
│   │   ├── send-transactional-email/
│   │   ├── process-email-queue/
│   │   ├── handle-email-suppression/
│   │   └── handle-email-unsubscribe/
│   └── migrations/                 # Migrations PostgreSQL (Supabase)
├── .env                            # Variables d'environnement
├── package.json
├── tailwind.config.ts
├── vite.config.ts
└── README.md
```

---

## 🛠️ Scripts disponibles

```bash
npm run dev        # Serveur de développement (port 8080)
npm run build      # Build de production
npm run preview    # Prévisualiser le build local
npm run lint       # Analyse ESLint
npm run test       # Tests unitaires (vitest)
npm run test:watch # Tests en mode watch
```

---

## 🔧 Technologies utilisées

| Technologie | Usage |
|-------------|-------|
| React 18 | Framework UI |
| TypeScript 5 | Typage statique |
| Tailwind CSS | Styles utilitaires |
| shadcn/ui | Composants UI accessibles |
| Vite 5 | Build tool ultra-rapide |
| Supabase | Backend, Auth, Realtime, Edge Functions |
| MySQL 8+ | Base de données (phpMyAdmin) |
| TanStack Query | Cache et synchronisation données |
| React Router 6 | Navigation SPA |
| Lucide React | Icônes |
| Recharts | Graphiques et analytics |
| Sonner | Notifications toast |
| Resend | Service d'envoi d'emails |

---

## 🔒 Sécurité

- 🔐 Authentification JWT avec refresh token automatique
- 🛡️ TLS 1.3 en transit (HTTPS obligatoire en production)
- 🔑 Mots de passe hashés bcrypt (cost 12)
- 📋 Audit log immuable de toutes les actions sensibles
- 🚫 Row Level Security (RLS) : chaque utilisateur ne voit que ses données
- ✉️ Gestion des bounces et listes de suppression email (RGPD)
- 🔒 Secrets via variables d'environnement (jamais en dur dans le code)

---

## 📞 Support

Pour toute question ou assistance technique :

- 📧 **Email** : support@securitenumerique-sn.com
- 🌐 **Domaine** : securitenumerique-sn.com

---

## 📄 Licence

© 2026 **SENSTOCK** — Tous droits réservés.

Ce logiciel est la propriété exclusive de SENSTOCK.
Toute reproduction, distribution ou modification sans autorisation écrite est interdite.
