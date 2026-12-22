# Yare Height Learning Hub

Live online classes for primary and secondary students in Nigeria. Teachers run small group lessons, students get homework and grades, and parents follow progress and pay fees from one place.

**Live site:** [yareheightlearninghub.com](https://www.yareheightlearninghub.com)

This repository is the web app. The API is in [yare-server](https://github.com/Ibeneme/yare-server).

## What each person can do

| Role | Main features |
|---|---|
| **Student** | Join classes, hand in assignments, see grades, awards and ranks |
| **Parent** | Add children, follow their progress, pay fees by Paystack or bank transfer |
| **Teacher** | Host live classes, set assignments, manage tasks |
| **Admin** | Manage people, subjects, classes, pricing, payments and reports |

## Highlights

- **Live classroom:** video, audio and chat in the browser, built on WebRTC and Socket.IO.
- **Coding sandbox:** write and run web pages, React Native previews, Python and Rust. Python runs in the browser through Pyodide; Rust runs through the API.
- **Permissions by role:** components ask `can("manage_users")` instead of checking role names. The rules live in [`roles.ts`](src/config/roles.ts).
- **Search metadata in one place:** titles, descriptions and structured data are defined in [`src/config`](src/config).

## Tech stack

React 18, TypeScript, Vite 6, Redux Toolkit, React Router, Tailwind CSS 4, Socket.IO and WebRTC.

## Run it locally

You need Node.js 20 or 22, and the [API](https://github.com/Ibeneme/yare-server) running.

```bash
npm install
npm run dev
```

Open [localhost:5173](http://localhost:5173). On localhost the app looks for the API at `http://localhost:5001`. To use a different address, set `VITE_API_URL` in a `.env.local` file.

| Setting | Purpose |
|---|---|
| `VITE_API_URL` | Optional API address, if not `http://localhost:5001` |
| `VITE_SITE_URL` | Optional public address, used for canonical links and share cards |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Check types and build for production |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Check code style |

## Project structure

```text
src/
  Landing/      Public pages: home, about, subjects, pricing, careers
  pages/app/    Signed-in screens
  components/   Shared interface parts, including the coding sandbox
  store/        Redux slices, one folder per feature
  config/       Roles, navigation and search metadata
  routes/       URLs and route guards
```
