# SyncSpace — Firebase Auth Fix Guide
## Senior MERN Dev Handoff

---

## 🔴 Root Cause of `auth/api-key-not-valid` Error

Firebase was not integrated into your project at all. The error occurs because:

1. `firebase` package was missing from `frontend/package.json`
2. `firebase.js` config file did not exist
3. `frontend/.env` had zero Firebase keys
4. `AuthContext.jsx` was calling your Express backend directly (not Firebase)
5. Backend had no Firebase Admin SDK to verify tokens

All of these are now fixed.

---

## 📁 Files Changed / Created

### Frontend
| File | Status | What Changed |
|------|--------|-------------|
| `frontend/src/config/firebase.js` | ✅ **CREATED** | Firebase app initialization |
| `frontend/.env` | ✅ **UPDATED** | Added all 6 `VITE_FIREBASE_*` keys |
| `frontend/package.json` | ✅ **UPDATED** | Added `firebase: ^10.12.2` |
| `frontend/src/context/AuthContext.jsx` | ✅ **REWRITTEN** | Firebase auth (login/register/logout) |
| `frontend/src/context/SocketContext.jsx` | ✅ **UPDATED** | Uses Firebase ID token for socket auth |
| `frontend/src/services/api.js` | ✅ **UPDATED** | Axios interceptor fetches fresh Firebase token |
| `frontend/src/features/auth/pages/LoginPage.jsx` | ✅ **UPDATED** | Firebase error translation |
| `frontend/src/features/auth/pages/RegisterPage.jsx` | ✅ **UPDATED** | Confirm password + Firebase errors |

### Backend
| File | Status | What Changed |
|------|--------|-------------|
| `backend/src/config/firebaseAdmin.js` | ✅ **CREATED** | Admin SDK for token verification |
| `backend/src/middlewares/authMiddleware.js` | ✅ **REWRITTEN** | Verifies Firebase ID tokens |
| `backend/src/models/User.js` | ✅ **UPDATED** | Added `firebaseUid` field |
| `backend/.env` | ✅ **UPDATED** | Added `FIREBASE_SERVICE_ACCOUNT_KEY` slot |
| `backend/package.json` | ✅ **UPDATED** | Added `firebase-admin: ^12.1.0` |

---

## 🚀 Setup Steps (Do These In Order)

### Step 1 — Get Firebase Web Config (Frontend)

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project → ⚙️ **Project Settings** → **Your apps** → Web App
3. Copy the `firebaseConfig` object values
4. Open `frontend/.env` and replace every `your_..._here` with real values:

```env
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdefabcdef
```

### Step 2 — Enable Email/Password Auth (Firebase Console)

1. Firebase Console → **Authentication** → **Sign-in method**
2. Click **Email/Password** → Toggle **Enable** → **Save**

Without this, you'll get `auth/operation-not-allowed` even with valid keys.

### Step 3 — Get Firebase Service Account (Backend)

1. Firebase Console → ⚙️ **Project Settings** → **Service Accounts**
2. Click **Generate new private key** → Download JSON
3. Minify the JSON to one line: https://jsonformatter.org/json-minify
4. Paste into `backend/.env`:

```env
FIREBASE_SERVICE_ACCOUNT_KEY={"type":"service_account","project_id":"..."}
```

### Step 4 — Install Dependencies

```bash
# Frontend
cd frontend
npm install
# Installs: firebase ^10.12.2 (and all existing deps)

# Backend
cd ../backend
npm install
# Installs: firebase-admin ^12.1.0 (and all existing deps)
```

### Step 5 — Restart Vite

⚠️ **Vite bakes env vars at startup.** Always restart after `.env` changes:

```bash
cd frontend
npm run dev
```

### Step 6 — Start Backend

```bash
cd backend
npm run dev
```

---

## 🧪 Verify the Fix

Open browser console on the login page. You should see NO Firebase errors.

If you see `auth/api-key-not-valid`:
- Your `.env` values are still placeholder text — paste real Firebase values
- You forgot to restart Vite after editing `.env`

If you see `auth/operation-not-allowed`:
- Email/Password is not enabled in Firebase Console (Step 2 above)

If you see a backend 401:
- `FIREBASE_SERVICE_ACCOUNT_KEY` in `backend/.env` is wrong or missing

---

## 🏗️ Architecture

```
Browser
  └── LoginPage / RegisterPage
        └── AuthContext (firebase.js)
              ├── signInWithEmailAndPassword()   ← Firebase Auth
              ├── createUserWithEmailAndPassword() ← Firebase Auth
              └── getIdToken()                   ← Firebase ID Token
                    └── Sent as: Authorization: Bearer <token>
                          └── Express Backend
                                └── authMiddleware.js
                                      └── admin.auth().verifyIdToken()  ← Firebase Admin
                                            └── User.findOne({ firebaseUid })  ← MongoDB
```
