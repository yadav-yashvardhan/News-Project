# Inshorts AI client

This frontend uses React with Vite and Tailwind CSS.

## Run locally

Start the API server from the project root:

```bash
npm run server
```

In a second terminal, start the React client:

```bash
cd client
npm run dev
```

Open `http://localhost:5173`. By default the client calls the API at `http://localhost:4000`. To use a hosted API, create `client/.env` with:

```bash
VITE_API_URL=https://your-api.example.com
```

Run `npm run build` in this directory to create the production build in `dist/`.
