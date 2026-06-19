# SyncSpace — AI-Powered Realtime Collaboration Platform

SyncSpace is a premium, state-of-the-art real-time collaboration and direct messaging hub. It features dynamic, secure communication pipelines, real-time online presence tracking, and a modern, high-performance UI tailored with a dark-cyberpunk aesthetic.

---

## 🚀 Core Features

- **Real-Time Direct Messaging**: Encrypted websocket communication utilizing Socket.IO for instant message routing.
- **Dynamic Presence Engine**: Live online/offline status updates across the user directory.
- **Smart Directory Filter**: The sidebar intelligently lists active conversations for users who are currently online, maintaining a clean workspace.
- **Global Search Overlay**: Seamless user search to start new secure chat threads instantly.
- **Hybrid Authentication Bypass**: Auto-detects Firebase configurations. Runs fully offline via **Local JWT mode** if Firebase credentials are omitted, or integrates securely with **Google Firebase Auth** if credentials are provided.
- **AI Assistant Ready**: Configured for generative AI workflows (Gemini SDK integration).

---

## 🛠️ Technology Stack

- **Frontend**: React.js (Vite), Axios, Framer Motion (Animations), Lucide React (Icons)
- **Backend**: Node.js, Express.js, Socket.IO, Mongoose (MongoDB)
- **State Management**: React Context API
- **Deployment Ready**: Standard support for Render, Heroku, or Docker containerization.

---

## 📁 Repository Structure

```
SyncSpace-Fixed/
├── frontend/             # React + Vite client application
│   ├── src/
│   │   ├── config/       # Firebase web initialization
│   │   ├── context/      # Hybrid Auth & Socket connection context
│   │   ├── features/     # Dashboard and Chat workspace pages
│   │   └── services/     # Axios client and interceptors
│   └── .env              # Frontend environmental variables
│
└── backend/              # Express + Socket.io server
    ├── src/
    │   ├── config/       # Database, socket, and Firebase Admin configs
    │   ├── controllers/  # User & Authentication routes logic
    │   ├── middlewares/  # Hybrid token verification (Firebase & JWT)
    │   └── sockets/      # Real-time message & presence handler routines
    └── .env              # Backend environmental variables
```

---

## ⚙️ Environment Variables Setup

### Frontend Environment (`frontend/.env`)
Create a `.env` file in the `frontend/` directory:
```env
# Backend Connection API
VITE_API_BASE_URL=http://localhost:5002/api
VITE_SOCKET_URL=http://localhost:5002

# Firebase Web Config (Optional - Omitting enables Local JWT Auth mode)
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Backend Environment (`backend/.env`)
Create a `.env` file in the `backend/` directory:
```env
PORT=5002
NODE_ENV=development

# Database Connection
MONGODB_URI=mongodb://localhost:27017/syncspace

# Local Session JWT signing secret
JWT_SECRET=super_secret_session_key
JWT_EXPIRES_IN=7d

# CORS Allowed Origin
CLIENT_URL=http://localhost:5173

# Gemini API Key (Optional)
GEMINI_API_KEY=your_gemini_key

# Firebase Service Account Key (Optional - minified JSON string)
FIREBASE_SERVICE_ACCOUNT_KEY={"type":"service_account","project_id":"..."}
```

---

## 🏃 Local Development Execution

### Prerequisites
Make sure **Node.js** and **MongoDB** are installed and running on your local machine.

### Step 1: Install Dependencies
```bash
# Install backend packages
cd backend
npm install

# Install frontend packages
cd ../frontend
npm install
```

### Step 2: Spin Up Servers
Open two terminal windows:

- **Terminal 1: Start Backend API**
  ```bash
  cd backend
  npm run dev
  ```
  *(Server starts on [http://localhost:5002](http://localhost:5002))*

- **Terminal 2: Start Frontend Client**
  ```bash
  cd frontend
  npm run dev
  ```
  *(Vite development client will open at [http://localhost:5173](http://localhost:5173))*

---

## ☁️ Deployment Guidelines (Render)

### Backend (Web Service)
- **Root Directory**: `SyncSpace-Fixed/backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Env Vars**: Set `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV=production`, and `CLIENT_URL` (points to your deployed frontend url).

### Frontend (Static Site)
- **Root Directory**: `SyncSpace-Fixed/frontend`
- **Build Command**: `npm run build`
- **Publish Directory**: `dist`
- **Env Vars**: Set `VITE_API_BASE_URL` (points to deployed backend + `/api`) and `VITE_SOCKET_URL` (points to deployed backend).
