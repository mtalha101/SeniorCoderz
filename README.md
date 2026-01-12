<p align="center">
  <img src="/assets/logo-cr.svg" alt="SeniorCoderz Logo" width="120" height="120"/>
</p>

<h1 align="center">SeniorCoderz School</h1>

<p align="center">
  <strong>AI-Powered Interactive Programming Learning Platform</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18.3-61DAFB?logo=react" alt="React Version"/>
  <img src="https://img.shields.io/badge/TypeScript-5.5+-3178C6?logo=typescript" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Platform-Web-lightgrey" alt="Platform"/>
  <img src="https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite" alt="Vite"/>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/AI_Code_Analysis-Powered-green" alt="AI Powered"/>
  <img src="https://img.shields.io/badge/Monaco_Editor-Integrated-blue" alt="Monaco Editor"/>
  <img src="https://img.shields.io/badge/Certificates-Verified-purple" alt="Certificates"/>
</p>

---

## 📖 Overview

**SeniorCoderz School** is a comprehensive, AI-powered web application designed to teach programming through interactive, hands-on learning experiences. The platform combines structured project-based curriculum with AI-powered code analysis and real-time feedback, enabling students to learn programming languages effectively from basics to advanced concepts.

### 🎯 The Problem

Aspiring developers face significant challenges when learning to code:

- Generic tutorials that don't adapt to individual learning pace
- Lack of real-time feedback on code quality and correctness
- No hands-on practice with meaningful projects
- Difficulty understanding where code went wrong
- Absence of verifiable credentials upon completion
- Limited access to personalized guidance and mentorship

### 💡 The Solution

SeniorCoderz provides:

- **AI-Powered Code Analysis**: Instant, intelligent feedback on code submissions with strengths, weaknesses, and recommendations
- **Project-Based Learning**: Structured curriculum with real-world projects and modular lessons
- **Interactive Code Editor**: Monaco editor with syntax highlighting and real-time code execution
- **AI Chatbot Assistant**: On-demand help and explanations while coding
- **Verified Certificates**: Downloadable PDF/PNG certificates with unique verification URLs
- **Progress Tracking**: Comprehensive tracking of lesson completion and learning journey

---

## 👨‍💻 My Role & Contributions

As the **Lead Frontend Developer**, I was responsible for:

### Core Development

- 🏗️ **Architected** the entire React application using feature-based modular architecture
- 📱 **Built** 17+ page components and 25+ reusable UI components
- 🤖 **Implemented** AI chatbot interface with streaming responses for real-time assistance
- 🎨 **Developed** Monaco code editor integration with multiple theme support
- 📜 **Created** certificate generation system with verification URLs

### Technical Challenges Solved

- ⚡ **Performance**: Implemented lazy loading and code splitting for optimized bundle sizes
- 🔐 **Authentication**: Built multi-stage auth flow (email verification, onboarding, subscription)
- 💳 **Payments**: Integrated Stripe for subscription management with webhook handling
- 🔄 **Real-time**: Built streaming AI responses for chatbot and code analysis feedback

### Backend & Infrastructure

- ☁️ **Firebase**: Designed Firestore data models for users, progress, certificates, and exercises
- 🔐 **Authentication**: Integrated Email/Password and Google Sign-In with email verification
- ⚙️ **Cloud Functions**: Built serverless functions for AI analysis and certificate generation
- 📊 **Analytics**: Set up Meta Pixel tracking for conversion optimization

---

## 📊 Impact & Results

<p align="center">
  <table>
    <tr>
      <td align="center">
        <h3>17+</h3>
        <p>Page Components</p>
      </td>
      <td align="center">
        <h3>AI-Powered</h3>
        <p>Code Analysis</p>
      </td>
      <td align="center">
        <h3>Verified</h3>
        <p>Certificates</p>
      </td>
      <td align="center">
        <h3>Monaco</h3>
        <p>Code Editor</p>
      </td>
    </tr>
  </table>
</p>

### Key Achievements

- 📈 **60%** reduction in initial load time through code splitting
- ⚡ **Real-time** AI feedback with streaming responses
- 🎨 **Seamless** dark/light theme with editor theme synchronization
- 📜 **Instant** certificate generation with PDF/PNG downloads

---

## ✨ Key Features

### 📱 For Students

| Feature                 | Description                                                      |
| ----------------------- | ---------------------------------------------------------------- |
| **Interactive Lessons** | Step-by-step lessons with hands-on coding exercises              |
| **AI Code Analysis**    | Instant feedback with strengths, weaknesses, and recommendations |
| **AI Chatbot**          | On-demand assistance while coding with context-aware responses   |
| **Monaco Code Editor**  | Professional-grade editor with syntax highlighting and themes    |
| **Practice Exercises**  | Additional exercises by topic and difficulty level               |
| **Progress Tracking**   | Track completion across projects, modules, and lessons           |

### 🎓 Certification System

| Feature                        | Description                                           |
| ------------------------------ | ----------------------------------------------------- |
| **Course Certificates**        | Earn certificates upon project completion             |
| **PDF & PNG Downloads**        | Download certificates in multiple formats             |
| **Verification URLs**          | Unique URLs for certificate authenticity verification |
| **Student Name Customization** | Personalized certificates with student names          |

### 💎 Premium Features

| Feature                   | Description                                   |
| ------------------------- | --------------------------------------------- |
| **Unlimited Lessons**     | Access to all courses and learning materials  |
| **AI Code Analysis**      | Unlimited AI-powered code feedback            |
| **AI Chatbot**            | Unlimited chatbot assistance                  |
| **Certificate Downloads** | Generate and download completion certificates |

---

## 🏗️ Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                    SENIORCODERZ ARCHITECTURE                        │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐       │
│  │                    React Web App                         │       │
│  │          (Vite + TypeScript + Tailwind CSS)              │       │
│  └──────────────────────────┬───────────────────────────────┘       │
│                             │                                       │
│              ┌──────────────┼──────────────┐                        │
│              │              │              │                        │
│  ┌───────────▼───────────┐  │  ┌───────────▼───────────┐            │
│  │   React Context API   │  │  │    React Router       │            │
│  │   (State Management)  │  │  │    (Navigation)       │            │
│  └───────────┬───────────┘  │  └───────────────────────┘            │
│              │              │                                       │
│    ┌─────────┼────────-─┬───┴───-─────┐                             │
│    │         │          │             │                             │
│  ┌─▼──────┐ ┌▼──────-┐ ┌▼─────────┐ ┌─▼────────┐                    │
│  │Firebase│ │Stripe  │ │  Cloud   │ │Meta Pixel│                    │
│  │Backend │ │Payments│ │Functions │ │ Tracking │                    │
│  └─┬──────┘ └───────-┘ └──────────┘ └──────────┘                    │
│    │                                                                │
│  ┌─┴────────────────────────────────────────┐                       │
│  │ • Firestore (Database)                   │                       │
│  │ • Firebase Auth (Email, Google)          │                       │
│  │ • Cloud Functions (AI Analysis, Certs)   │                       │
│  │ • Firebase Storage (Certificates)        │                       │
│  └──────────────────────────────────────────┘                       │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Project Structure

```
src/
├── components/               # Reusable UI components
│   ├── auth/                # Authentication components
│   │   ├── AuthRedirect.tsx # Redirect logic for auth
│   │   ├── ProtectedRoute.tsx
│   │   └── ...
│   │
│   ├── common/              # Shared UI components (19 components)
│   │   ├── LoadingSpinner.tsx
│   │   ├── ThemeProviderWrapper.tsx
│   │   ├── EditorThemeProviderWrapper.tsx
│   │   └── ...
│   │
│   ├── courses/             # Course-related components
│   │   └── CourseCard.tsx
│   │
│   ├── dashboard/           # Dashboard components
│   │   └── DashboardStats.tsx
│   │
│   ├── layout/              # Layout components
│   │   ├── DashboardNavbar.tsx
│   │   ├── GlobalLayout.tsx
│   │   └── ...
│   │
│   └── sessions/            # Session management
│       └── SessionCard.tsx
│
├── config/                  # Configuration files
│   ├── cloudFunctions.ts    # Cloud function endpoints
│   ├── firebase.ts          # Firebase configuration
│   ├── pixelTracking.ts     # Meta Pixel setup
│   └── stripe.ts            # Stripe configuration
│
├── contexts/                # React Context providers
│   ├── AuthContext.tsx      # Authentication state
│   ├── SubscriptionContext.tsx # Subscription state
│   ├── ThemeContext.tsx     # Theme management
│   ├── EditorThemeContext.tsx # Editor theme management
│   ├── ToastContext.tsx     # Toast notifications
│   ├── LocalThemeContext.tsx # Local theme state
│   └── ReportIssueContext.tsx # Issue reporting
│
├── hooks/                   # Custom React hooks
│   ├── useFacebookPixel.ts  # Meta Pixel tracking
│   ├── useFirestoreData.ts  # Firestore data fetching
│   ├── useOptimizedFirestoreData.ts # Optimized queries
│   ├── useSubscription.ts   # Subscription status
│   └── useLocalTheme.ts     # Theme preference
│
├── pages/                   # Page components (17+ pages)
│   ├── LoginPage.tsx        # 🔐 User login
│   ├── RegisterPage.tsx     # 📝 User registration
│   ├── EmailVerificationPage.tsx # ✉️ Email verification
│   ├── OnboardingPage.tsx   # 👋 New user onboarding
│   ├── SubscriptionPage.tsx # 💳 Subscription plans
│   ├── ProjectsPage.tsx     # 📚 Projects listing
│   ├── LessonPage.tsx       # 📖 Lesson content + editor
│   ├── PracticePage.tsx     # 💪 Practice exercises
│   ├── ExercisePage.tsx     # ✏️ Exercise interface
│   ├── JobPrepPage.tsx      # 💼 Job preparation
│   ├── SettingsPage.tsx     # ⚙️ User settings
│   ├── CertificateVerificationPage.tsx # 📜 Certificate verification
│   └── ...
│
├── services/                # API and service layer
│   ├── chatbotService.ts    # AI chatbot API
│   ├── chatbotStreamService.ts # Streaming chatbot
│   ├── codeAnalysisService.ts # AI code analysis
│   ├── certificateService.ts # Certificate generation
│   ├── firestoreService.ts  # Firestore operations
│   ├── firestoreCache.ts    # Data caching
│   ├── pricingService.ts    # Pricing management
│   ├── pythonApiService.ts  # Python code execution
│   └── performanceMonitor.ts # Performance tracking
│
├── types/                   # TypeScript type definitions
│   ├── firestore.ts         # Firestore schemas
│   └── index.ts             # Shared types
│
├── utils/                   # Utility functions
│   └── ...
│
└── main.tsx                 # App entry point
```

### Route Protection Pattern

The app uses a multi-layer route protection system:

```
┌──────────────────────────────────────────────────────────────┐
│                        Route Flow                            │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Unauthenticated ──► AuthRedirect ──► Login/Register         │
│                                                              │
│  Authenticated (Unverified) ──► Email Verification           │
│                                                              │
│  Authenticated (Not Onboarded) ──► Onboarding                │
│                                                              │
│  Authenticated (No Subscription) ──► Subscription            │
│                                                              │
│  Authenticated (Full) ──► ProtectedRoute ──► Dashboard       │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 🧩 Technical Challenges & Solutions

### 1. AI-Powered Code Analysis

**Challenge**: Provide intelligent, contextual feedback on student code submissions.

**Solution**: Implemented multi-layered AI analysis system:

```typescript
interface AIAnalysis {
  passed: boolean;
  feedback: string;
  strengths: string[];
  weaknesses: string[];
  recommendation: string;
  hints: string[];
}
```

- Cloud Functions handle AI processing asynchronously
- Structured feedback with actionable recommendations
- Separate analysis endpoints for lessons and exercises

**Result**: Students receive comprehensive, actionable feedback on every submission.

### 2. Real-Time AI Chatbot with Streaming

**Challenge**: Provide responsive AI assistance without long wait times.

**Solution**:

- Implemented streaming responses for natural, real-time feel
- Context-aware chatbot with lesson and code context
- Fallback to non-streaming for reliability

**Result**: Instant AI assistance that feels natural and responsive.

### 3. Certificate Generation & Verification

**Challenge**: Generate professional certificates with unique verification.

**Solution**:

```typescript
interface CertificateResponse {
  certificateId: string;
  pdfDownloadUrl: string;
  pngDownloadUrl: string;
  verificationUrl: string;
}
```

- Cloud Functions generate PDF and PNG certificates
- Unique verification URLs for authenticity
- Firestore stores certificate metadata

**Result**: Professional, verifiable certificates students can showcase.

### 4. Monaco Editor Integration

**Challenge**: Provide professional-grade code editing experience with theme synchronization.

**Solution**:

- Monaco editor with language-specific syntax highlighting
- Synchronized dark/light themes with app theme
- Separate editor theme context for granular control
- Real-time code execution and output display

**Result**: IDE-quality coding experience in the browser.

---

## 🛠️ Tech Stack

### Frontend

| Technology      | Purpose                               |
| --------------- | ------------------------------------- |
| React 18.3      | UI framework with concurrent features |
| TypeScript 5.5+ | Type-safe development                 |
| Vite 5.4        | Build tool and dev server             |
| Tailwind CSS    | Utility-first styling                 |
| React Router 7  | Client-side routing                   |
| Lucide React    | Icon library                          |

### Code Editor & Syntax

| Technology               | Purpose                          |
| ------------------------ | -------------------------------- |
| Monaco Editor            | Professional code editor         |
| React Syntax Highlighter | Code syntax highlighting         |
| React Markdown           | Markdown content rendering       |
| Remark GFM               | GitHub Flavored Markdown support |

### Backend & Database

| Technology         | Purpose                          |
| ------------------ | -------------------------------- |
| Firebase Firestore | Real-time NoSQL database         |
| Firebase Auth      | Authentication (Email, Google)   |
| Cloud Functions    | Serverless AI & certificate APIs |
| Firebase Storage   | Certificate file storage         |

### Payments

| Technology | Purpose                 |
| ---------- | ----------------------- |
| Stripe     | Subscription management |

### Analytics & Monitoring

| Technology | Purpose             |
| ---------- | ------------------- |
| Meta Pixel | Conversion tracking |

### Development Tools

| Technology | Purpose                |
| ---------- | ---------------------- |
| ESLint     | Code linting           |
| PostCSS    | CSS processing         |
| env-cmd    | Environment management |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Firebase project
- Stripe account (for subscriptions)

### Installation

```bash
# 1. Clone the repository
git clone <repository-url>
cd seniorcoderz

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env.development
cp .env.example .env.production
# Edit .env files with your Firebase and Stripe keys

# 4. Run development server
npm run dev
```

### Environment Variables

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Stripe
VITE_STRIPE_PUBLISHABLE_KEY=your_stripe_key

# Cloud Functions
VITE_CLOUD_FUNCTIONS_BASE_URL=your_functions_url

# Meta Pixel
VITE_META_PIXEL_ID=your_pixel_id
```

### Build Commands

```bash
# Development
npm run dev

# Development Build
npm run build:dev

# Production Build
npm run build:prod

# Preview Build
npm run preview

# Linting
npm run lint
```

---

## 🔐 Security & Best Practices

- ✅ **Environment Variables**: Sensitive keys managed via `.env` files with env-cmd
- ✅ **Firebase Security Rules**: Granular access control on Firestore
- ✅ **Input Validation**: Form validation on all user inputs
- ✅ **Route Protection**: Multi-layer authentication guards
- ✅ **Secure Payments**: Stripe handles all payment processing (PCI compliant)

---

## 🌙 Theme Support

| Theme        | Description                            |
| ------------ | -------------------------------------- |
| Light Mode   | Clean, bright interface for daytime    |
| Dark Mode    | Eye-friendly dark interface for coding |
| Editor Theme | Independent editor theme customization |

Theme preferences are persisted per user in Firestore.

---

## 📱 Responsive Design

- **Desktop**: Full sidebar navigation, optimal code editor experience
- **Tablet**: Collapsible navigation, responsive layouts
- **Mobile**: Mobile-optimized navigation and content

---

## 🔮 Future Roadmap

- [ ] Job Prep with DSA practice
- [ ] Live coding sessions
- [ ] Peer code reviews
- [ ] Leaderboards and achievements
- [ ] Additional programming languages
- [ ] Mobile app (React Native)
- [ ] Team/classroom features

---

## 📬 Contact

**Muhammad Talha**

- 📧 Email: m.talhaarshad98@gmail.com
- 💼 LinkedIn: [linkedin.com/in/tvlhv](https://linkedin.com/in/tvlhv)
- 🐙 GitHub: [github.com/mtalha101](https://github.com/mtalha101)

---

<p align="center">
  <sub>Built with ❤️ using React + TypeScript</sub>
</p>
