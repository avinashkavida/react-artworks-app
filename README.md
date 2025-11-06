# react-artworks-app

Vite + React + TypeScript skeleton with PrimeReact DataTable and server-side pagination for the Art Institute of Chicago API.

## Setup

1. Install dependencies:
```
npm install
```

2. Run dev server:
```
npm run dev
```

3. Open http://localhost:5173

Notes:
- TypeScript is used.
- This project demonstrates server-side pagination and a persistent-selection strategy without prefetching other pages.
- The component hits `https://api.artic.edu/api/v1/artworks?page=1` (and other pages) as the paginator is used.

