# Kesava Sravan - Premium AI-Powered Portfolio

A highly polished, professional portfolio web application built with React, Vite, and Framer Motion. This project features a clean glassmorphism aesthetic, advanced micro-interactions, an OLED-optimized dark theme, and a fully integrated AI chatbot assistant.

## ✨ Key Features
- **Premium UI/UX Design**: Uses modern `backdrop-filter` glassmorphism and a "Bento Box" grid layout to present information beautifully.
- **Interactive Navigation**: A floating, vertically draggable navigation bar with elastic bounce physics and screen boundary constraints, improving mobile and desktop navigation.
- **Multi-Page Routing**: Implements React Router for seamless navigation to a dedicated `/projects` page and anchors without full page reloads.
- **Fluid Animations**: Scroll-linked fade and stagger animations powered by `framer-motion` ensure elements organically cascade into view.
- **AI Chatbot Assistant**: Embedded conversational AI powered by Groq (`openai/gpt-oss-120b`) acts as a personal agent, immediately answering recruiter questions about experience and skills.
- **Interactive Quick-Reply Chips**: Suggested query chips enable users to quickly ask about Sravan's stack, roles, or background with a single click.
- **Quick 1-Click Resume Access**: Integrated Hero CTAs, floating navbar actions, and chatbot quick-replies for instantaneous resume download and in-browser preview.
- **Protected Admin Dashboard (`/admin`)**: Authenticated via Supabase Auth + Row Level Security (RLS) to update your profile, summary, resume PDF, experience, skills, projects, and education live—automatically syncing with the AI chatbot without code changes or redeploys.
- **Dynamic Theming**: An intuitive structural toggle between deep OLED Dark mode and translucent Light mode.

## 🛠 Tech Stack
- **Frontend Core**: React 19, React Router v7, Vite
- **Animations & UX**: Framer Motion
- **Styling**: Vanilla CSS (Global Variables, Glassmorphism utilities, CSS Grid/Flexbox)
- **Icons**: Lucide React
- **AI Integration**: Groq API
- **Backend / CMS**: Supabase (Auth, Postgres JSONB, Storage, Row Level Security)

## 🚀 Local Setup

1. **Clone the repository**
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Set up Environment Variables**:
   Copy `.env.example` to `.env` in the root directory and fill in your keys:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   GROQ_API_KEY=your-groq-api-key
   ```
   *Note: Get your Groq API key at [console.groq.com](https://console.groq.com) and your Supabase keys from **Project Settings → API**.*

4. **Set up Supabase (for `/admin` Live Editing)**:
   - Run `supabase/schema.sql` in your **Supabase SQL Editor** to create the `portfolio_content` table, `portfolio-assets` storage bucket, and RLS policies.
   - In **Authentication → Users**, click **Add user → Create new user** for your admin email (with **Auto Confirm User** checked), and disable public sign-ups under **Authentication → Sign In / Providers**.
   - Visit `/admin` locally, sign in, and click **Save Changes** once to seed your portfolio data.

5. **Run the development server**:
   ```bash
   npm run dev
   ```
6. **Build for production**:
   ```bash
   npm run build
   ```

## 🌐 Deployment (Vercel)

This application is configured with a `vercel.json` file for single-page application (SPA) routing, automatically rewriting all requests to `/index.html`.

1. Install the Vercel CLI:
   ```bash
   npm i -g vercel
   ```
2. Run the deployment command from your project root:
   ```bash
   vercel
   ```
3. During setup, Vercel will prompt you to link your Environment Variables. Be sure to provide `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `GROQ_API_KEY` (kept server-side by `/api/chat`)!
4. **Production Deploy**:
   ```bash
   vercel --prod
   ```

---
*Built by Kesava Sravan.*
