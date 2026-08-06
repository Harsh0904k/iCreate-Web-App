# 🚀 iCreate InnoQuest & Web Portal

> **The flagship web portal & interactive engineering puzzle platform for the iCreate Club at VIT Bhopal University.**

---

## 📌 Overview

**iCreate InnoQuest** is an end-to-end event management, core team coordination, and interactive engineering competition portal. Built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Firebase**, it combines a multi-role user platform with a high-stakes, real-time engineering puzzle quest powered by **Google Gemini 3 Flash AI**.

### Key Highlights
- **Multi-Role Portal**: Tailored dashboards for **Students**, **Core Team Members**, and **Admins / Faculty Coordinators**.
- **Real-Time Engineering Quest**: 12+ interactive simulation levels spanning C++ coding, digital logic gates, breadboard circuits, PID controllers, LIDAR point clouds, phased array beamforming, inverse kinematics, and power grid load balancing.
- **AI Hardware Identification**: Live camera integration with **Gemini 3 Flash Vision** to classify hardware components (microcontrollers, sensors, ICs) and deliver context-aware engineering hints.
- **Automated Team Scheduling**: Smart matrix calculator that analyzes student & core member weekly class schedules to compute optimal meeting windows and duty rotas.
- **Dynamic Certificate Engine**: High-resolution canvas renderer, batch certificate generator, customizable templates, and public QR code verification gateway.
- **Live Event Synchronization**: Controlled round start/stop timers, auto-calculated precision completion scoring (in milliseconds), and live leaderboards.

---

## 🏗️ System Architecture

```mermaid
graph TD
    subgraph Client Layer (React 19 + TypeScript + Vite)
        UI[App View Router]
        Welcome[Welcome & Public Portal]
        StudentDash[Student Dashboard & Schedule]
        CoreDash[Core Team Dashboard & Matrix]
        AdminDash[Admin Command Center & Cert Engine]
        QuestEngine[InnoQuest Interactive Simulation Engine]
    end

    subgraph Service & Utility Layer
        GeminiService[Gemini 3 Flash AI Service]
        AuthHandler[Firebase Auth Handler]
        DbHandler[Firestore Realtime Listener]
        CertGenerator[Canvas / SVG Cert Renderer]
    end

    subgraph External Backend & Cloud Services
        FirebaseAuth["Firebase Authentication (Google & Password)"]
        FirestoreDB["Firestore Cloud Database (Users, Leaderboard, Certs)"]
        GeminiAPI["Google Gemini 3 Flash API (Vision & Hints)"]
    end

    UI --> Welcome
    UI --> StudentDash
    UI --> CoreDash
    UI --> AdminDash
    UI --> QuestEngine

    QuestEngine --> GeminiService
    StudentDash --> DbHandler
    CoreDash --> DbHandler
    AdminDash --> DbHandler
    Welcome --> AuthHandler

    AuthHandler --> FirebaseAuth
    DbHandler --> FirestoreDB
    GeminiService --> GeminiAPI
```

---

## 👥 Roles & Capabilities

```mermaid
flowchart LR
    User([User Entry]) --> AuthCheck{Authentication}
    AuthCheck -->|Student / Participant| StudentRole[Student Dashboard]
    AuthCheck -->|Core Team Member| CoreRole[Core Team Dashboard]
    AuthCheck -->|Admin / Faculty| AdminRole[Admin Command Center]

    StudentRole --> S1[Play InnoQuest Rounds]
    StudentRole --> S2[Upload Weekly Timetable]
    StudentRole --> S3[Track Live Leaderboard]
    StudentRole --> S4[Download Official Certificates]

    CoreRole --> C1[Manage Departmental Rota]
    CoreRole --> C2[View Team Availability Matrix]
    CoreRole --> C3[Verify Issued Certificates]

    AdminRole --> A1[Event Timers & Round Controls]
    AdminRole --> A2[Custom Certificate Designer]
    AdminRole --> A3[Batch Import/Export Roster]
    AdminRole --> A4[Branding & College Logo Config]
```

### 1. 🎓 Student / Participant Dashboard
- **Profile & Registration**: Manage registration numbers, batches, contact information, and academic timetables.
- **InnoQuest Entry**: Participate in active event rounds with real-time timers and level tracking.
- **Timetable Planner**: Interactive weekly class slot grid (8:30 AM – 6:30 PM) to map free vs. busy hours.
- **Certificates**: Access and download verified certificates for past events.

### 2. ⚡ Core Team Member Portal
- **Departmental Hierarchy**: Track roles (Leads, Co-Leads, Core Members, Recruitment, Finance).
- **Availability Matrix**: Automated cross-referencing of all team members' class schedules to find free common slots for event execution.
- **Certificate Verification**: Scan QR codes or enter hash keys to validate student certificates against Firestore records.

### 3. 🛡️ Admin & Faculty Coordinator Command Center
- **Round Control**: Initialize, pause, or reset competition rounds with global start/stop timestamps.
- **Certificate Studio**: Configure custom layouts, signatures, logos (base64/URL), title prefixes, and issue credentials individually or in bulk.
- **Roster & Grouping**: Create event groups, assign students, and export leaderboard analytics to CSV.
- **Club Analytics & Branding**: Update official stats (projects completed, active creators, events hosted) and logos.

---

## 🎮 InnoQuest Engineering Quest Levels

The quest engine features specialized visual simulation puzzles designed to test practical engineering principles:

| Level | Component / Puzzle | Challenge Domain | Technical Features |
| :--- | :--- | :--- | :--- |
| **0** | `CipherPuzzle.tsx` | Decryptography | Binary / Hexadecimal ciphertext decoding |
| **1** | `CppPuzzle.tsx` | Software Engineering | Memory pointer math & execution output prediction |
| **2** | `CppPuzzleAdvanced.tsx` | Advanced C++ | Object references, bitwise masks, memory allocation |
| **3** | `IotPuzzle.tsx` | IoT & Protocols | ESP32, MQTT topic mapping, sensor pin configuration |
| **4** | `HardwarePuzzle.tsx` | AI Vision Hardware Check | Camera capture analyzed by **Gemini 3 Flash Vision** |
| **5** | `CircuitPuzzle.tsx` | Analog Electronics | Interactive series & parallel breadboard circuit builder |
| **6** | `LogicGatePuzzle.tsx` | Digital Electronics | NAND/NOR gate node synthesis & truth table verification |
| **7** | `GridOperatorPuzzle.tsx` | Power Systems | Real-time AC load balancing & grid frequency tuning |
| **8** | `BeamformingPuzzle.tsx` | Telecommunications | Phased array antenna phase shift beam steering |
| **9** | `EdgeAnalyticsPuzzle.tsx` | Edge Computing | Sensor data filtering & throughput bottleneck resolution |
| **10** | `LidarPuzzle.tsx` | Autonomous Vehicles | 3D LIDAR point cloud noise filtering & obstacle mapping |
| **11** | `PidPuzzle.tsx` | Control Systems | Closed-loop PID controller overshoot & settling time tuning |
| **12** | `RoboticArmPuzzle.tsx` | Mechatronics | 3-DOF inverse kinematics joint angle solver |
| **13** | `SatLinkPuzzle.tsx` | Aerospace | Satellite orbital Doppler shift & link budget alignment |
| **14** | `SystemArchitectPuzzle.tsx` | Cloud & Distributed Systems | Topology network latency & load balancing optimization |

---

## 📁 Repository Structure

```
icreate-innoquest/
├── index.html                    # Single-page application entry point
├── index.tsx                     # React 19 root mounting file
├── App.tsx                       # Main application router & global state manager
├── types.ts                      # Shared TypeScript definitions & Enums
├── metadata.json                 # Web application metadata & permissions
├── vite.config.ts                # Vite build & server configuration
├── tsconfig.json                 # TypeScript compiler configuration
├── package.json                  # Dependencies & script definitions
├── robots.txt                    # Search engine crawling rules
├── sitemap.xml                   # SEO sitemap
├── .gitignore                    # Secrets & build artifact exclusions
│
├── services/
│   └── gemini.ts                 # Google GenAI SDK client setup (Gemini 3 Flash)
│
└── components/
    ├── Header.tsx                # Dynamic navigation bar & user status
    ├── WelcomeScreen.├── WelcomeScreen.tsx             # Public landing page, club stats, & about section
    ├── LoginSelection.tsx        # Multi-role authentication selection modal
    ├── StudentDashboard.tsx      # Student profile, quest launcher, & timetable
    ├── CoreTeamDashboard.tsx     # Team hierarchy, availability grid, & verification
    ├── AdminDashboard.tsx        # Control panel, certificate studio, & event manager
    ├── Certificate.tsx           # Canvas/SVG certificate generator
    ├── VerifyCertificate.tsx     # Public QR certificate verification portal
    ├── TimetableGrid.tsx         # Weekly class schedule input grid
    ├── TeamAvailabilityGrid.tsx  # Multi-user timetable overlay matrix
    ├── Leaderboard.tsx           # Real-time leaderboard table
    │
    └── [Interactive Puzzles]
        ├── CipherPuzzle.tsx
        ├── CppPuzzle.tsx
        ├── CppPuzzleAdvanced.tsx
        ├── CppBinaryFusion.tsx
        ├── IotPuzzle.tsx
        ├── HardwarePuzzle.tsx
        ├── CircuitPuzzle.tsx
        ├── LogicGatePuzzle.tsx
        ├── GridOperatorPuzzle.tsx
        ├── BeamformingPuzzle.tsx
        ├── EdgeAnalyticsPuzzle.tsx
        ├── LidarPuzzle.tsx
        ├── PidPuzzle.tsx
        ├── RoboticArmPuzzle.tsx
        ├── SatLinkPuzzle.tsx
        └── SystemArchitectPuzzle.tsx
```

---

## 🔑 Environment Setup & Secrets

> [!IMPORTANT]
> Sensitive configuration files (including `firebase.ts` and `.env.local`) are excluded from repository commits via `.gitignore` to prevent API key leaks.

### 1. Prerequisites
- **Node.js**: v18.x or higher
- **npm**: v9.x or higher

### 2. Installation
Clone the repository and install dependencies:
```bash
git clone https://github.com/Harsh0904k/iCreate-Web-App.git
cd iCreate-Web-App
npm install
```

### 3. Environment Variables Setup
Create a `.env.local` file in the project root:
```env
GEMINI_API_KEY=your_google_gemini_api_key_here
```

### 4. Firebase Configuration Setup
Create a `firebase.ts` file in the root directory:
```typescript
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
```

---

## 💻 Development & Build Scripts

- **Run Locally (Development Server)**:
  ```bash
  npm run dev
  ```
  App will start on `http://localhost:5173`.

- **Production Build**:
  ```bash
  npm run build
  ```
  Generates optimized static assets in the `dist` folder.

- **Preview Build**:
  ```bash
  npm run preview
  ```

---

## 📜 License & Credits

Developed with ❤️ by the **iCreate Team** at **VIT Bhopal University**.
For inquiries or support, reach out to the core team or submit an issue in the repository.
