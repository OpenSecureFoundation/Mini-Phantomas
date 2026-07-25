# Mini-Phantomas

![GitFlow](https://img.shields.io/badge/GitFlow-adopt%C3%A9-FF6F00?logo=git)
![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python)
![Angular](https://img.shields.io/badge/Angular-21.1-DD0031?logo=angular)
![Flask](https://img.shields.io/badge/Flask-2.0%2B-000000?logo=flask)
![SQLite](https://img.shields.io/badge/SQLite-WAL--mode-003B57?logo=sqlite)

Conception, développement et déploiement de **Mini Phantomas** un cheval de Troie éducatif avec keylogger, Backdoor et command and control pour la gestion de botnet

---

## ⚠️ Avertissement légal et éthique

> **USAGE ÉDUCATIF UNIQUEMENT**
> 
> Mini-Phantomas est un projet pédagogique développé dans le cadre du **Master Sécurité des Systèmes d’Information**.  
> Toute utilisation malveillante, non autorisée ou à des fins illégales est strictement interdite.  
> Les auteurs déclinent toute responsabilité en cas d’usage abusif de ce logiciel.  
> 
> Ce projet respecte les principes de :
> - **Défense en profondeur** : étude des mécanismes de persistance et de communication.
> - **Responsible Disclosure** : aucun exploit réel n’est diffusé.
> - **Environnement isolé** : tests exclusivement en laboratoire (VMs, réseaux privés).

---

## Architecture

```mermaid
graph LR
    A[Implant] -->|HTTP Beacon| B[C2 Server - Flask]
    B -->|SQLite| C[(supervision_runtime.db)]
    D[Phantom-UI - Angular] -->|REST API| B
    E[Operator] --> D
```

### Composants

| Composant | Rôle | Port/ Environnement |
| :--- | :--- | :--- |
| `c2_server/` | Serveur C2 Flask recevant les beacons et envoyant des commandes | `5000` |
| `phantomas-ui/` | Interface web de supervision et de contrôle | `4200` |
| `implant.py` | Code source de l'agent client (compilé via PyInstaller) | Machine virtuelle cible |
| `serveur.py` | Point d’entrée du serveur C2 | `5000` |

---

## Stack technique

| Couche | Technologie |
| :--- | :--- |
| Backend | Python 3.14, Flask |
| Base de données | SQLite (embarquée) |
| Frontend | Angular 21, TypeScript, RxJS |
| Compilation Implant | PyInstaller (dans une VM) |
| Tests | pytest (backend), Jasmine (frontend) |

---

## Prérequis

### Backend

* Python 3.11+
* pip
* virtualenv (optionnel mais recommandé)

### Frontend

* Node.js 18+
* npm 9+
* Angular CLI 21+ (`npm install -g @angular/cli`)

### Environnement de Build Implant

* Machine Virtuelle (Windows/Linux) isolée du réseau principal
* Python 3.11+ avec PyInstaller (`pip install pyinstaller`)

---

## Installation

### 1. Cloner le dépôt (branche develop)
```bash
git clone -b develop https://github.com/OpenSecureFoundation/Mini-Phantomas.git
cd mini-phantomas
```

### 2. Backend — Serveur C2(terminal 1)
```powershell
# Créer l'environnement virtuel 
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Installer les dépendances
pip install -r requirements.txt

# Lancer le serveur
python serveur.py
```

### 3. Frontend — Phantom-UI(terminal 2)
```bash
#Se postitionner au préalable dans le repertoire du projet cloné : cd /chemin/mini-phantomas
```
```bash
cd phantomas-ui
npm install
ng serve
```
L’interface est accessible sur `http://localhost:4200`.

### 4. Compilation de l'Implant (Machine Virtuelle)

```powershell
# Depuis la Machine Virtuelle de laboratoire
pip install pyinstaller -r requirements.txt

# Génération du binaire autonome (.exe)
pyinstaller --onefile --noconsole implant.py
```

*Le binaire autonome généré dans le dossier `dist/` est prêt à être déployé sur la machine de test.*

---

## Vérification de la santé des services

| Service | URL de vérification | Réponse attendue |
| :--- | :--- | :--- |
| C2 Server | `http://localhost:5000/api/v1/machines` | `{"machines":[]}` |
| Phantom-UI | `http://localhost:4200` | Interface Angular chargée |

---

## Sécurité

### Bonnes pratiques implémentées
* **Isolation réseau** : le serveur C2 ne doit écouter que sur des interfaces dédiées en production (jamais `0.0.0.0` en dur).
* **Base de données embarquée** : SQLite avec `busy_timeout` pour éviter la corruption en accès concurrents.
* **CORS restrictif** : seuls les origines autorisées peuvent interroger l’API.
