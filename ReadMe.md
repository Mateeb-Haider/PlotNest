# 🏡 PlotNest — Property Listing Made Simple

**PlotNest** is a complete property listing web app built with the MERN stack (MongoDB, Express, React, Node.js).  
It’s made for anyone who wants an easier way to **list**, **search**, and **manage** properties — all in one place.

---

## 💡 The Problem I Wanted to Solve

People who post or find properties usually face problems like:
- Complicated upload forms  
- Messy layouts  
- Slow or confusing search options  

So I created **PlotNest**, a clean and easy platform where:
- 🏠 Sellers can upload their property listings with images  
- 🔍 Buyers can find properties fast with filters and search  
- 👨‍💼 Admins can control and manage listings safely  

---

## ⚙️ What PlotNest Can Do

✅ Create, update, and delete property listings  
🖼️ Upload multiple images (saved on Cloudinary)  
🔐 Log in and sign up securely using cookies (JWT)  
👤 User profile with all your listings  
🔎 Smart search with filters (offer, type, furnished, parking)  
📊 Sorting & pagination for better browsing  
🛠️ Admin panel to view all users and listings  
☁️ Fully deployed on **Vercel** (Frontend + Backend)

---

## 🧠 A Small Problem That Taught Me a Lot

When I deployed the app, everything worked locally —  
but after going live, users couldn’t log in or access protected pages.  
The issue was caused by **cookies and CORS (cross-origin rules)**.

### ✅ My Fixes
**Backend**
```js
res.cookie("token", token, {
  httpOnly: true,
  sameSite: "None",
  secure: process.env.NODE_ENV === "production",
});
```
- Added `httpOnly` for safety.  
- Used `sameSite: 'None'` and `secure: true` in production.  
- Made sure cookies are cleared using the same rules.

**Frontend**
```js
axios.defaults.withCredentials = true;
```
- Ensures every request sends login credentials properly.

**Middleware**
- Verified user login **before checking roles**.  
- Fixed ownership issues by converting ObjectIds to strings.

💡 **Lesson Learned:**  
Small cookie settings can silently break authentication after deployment.  
Fixing them early saves hours of debugging and keeps users happy.

---

## 🌍 Live Demo and Source Code

🔗 **Live App:** [https://plot-nest-estate.vercel.app](https://plot-nest-estate.vercel.app)  
💻 **GitHub Repo:** [https://github.com/Muteeb-Haider55/PlotNest](https://github.com/Muteeb-Haider55/PlotNest)

---

## 🤖 AI Features

PlotNest uses Claude (Anthropic) for:

- **Nesty, the AI assistant**: a chat bubble on every page that searches real listings and answers questions
- **AI search**: describe a home in plain English ("furnished 2 bed for rent in Lahore under $1500") and it becomes filters
- **AI listing writer**: owners get a title and description written from their details
- **AI price suggestion**: a price range based on similar listings on the site
- **Listing insights**: highlights, things to check, and a price verdict on every listing page

Without an API key, every feature falls back to built-in rules, so the app still works.
To turn on Claude, set `ANTHROPIC_API_KEY` in `api/.env` (or sign in with `ant auth login` and set `AI_ENABLED=true`).

---

## 🧪 Run Locally

1. **Database.** Use your MongoDB Atlas string, or run MongoDB in Docker:
   ```bash
   docker run -d --name plotnest-mongo -p 27018:27017 mongo
   ```
2. **Environment.** Copy `api/.env.example` to `api/.env` and `client/.env.example` to `client/.env`, then fill them in.
   For Docker, use `MONGO=mongodb://localhost:27018/plotnest`.
3. **Backend**
   ```bash
   cd api
   npm install
   npm run seed   # optional: demo users and listings
   npm run dev
   ```
4. **Frontend**
   ```bash
   cd client
   npm install
   npm run dev
   ```

Demo accounts created by `npm run seed` (local development only): `demo@plotnest.test` / `demo1234` and `sara@plotnest.test` / `demo1234`.

If API calls fail locally, check that:
- the backend port matches `VITE_API_BASE_URL` in `client/.env`
- `FRONTEND_URL` in `api/.env` has no trailing slash
- `GET /api/health` on the backend says the database is connected

---

## 📚 What I Learned

- Always test **authentication and cookies** after deployment.  
- Verify **ownership and admin roles** properly.  
- Clear cookies using the same attributes you set them with.  
- Small setup details can cause big issues in production.

---

## 💬 Final Note

If you’re building your own web app and face similar issues with login, cookies, or deployment —  
feel free to **check my repo** or **message me**.  
I also added a short checklist in the case study folder to help others avoid the same problem.

---

