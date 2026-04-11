# Amazon Ads Report Analyzer

A premium SaaS-style web app that transforms Amazon Ads bulk sheets (.xlsx) into a professional analytics dashboard.

## Features

- **Drag & Drop Upload** — Upload any Amazon Ads `.xlsx` bulk sheet
- **Auto Validation** — Checks for required sheets automatically
- **Full Analytics Report** — SP + SB match type breakdown, MoM comparison, insights, action plan & targets
- **Zero Backend** — 100% frontend, runs entirely in the browser

## Required Sheets in Bulk File

The app expects these 3 tabs in the uploaded `.xlsx`:
- `Sponsored Products Campaigns`
- `Sponsored Brands Campaigns`
- `Sponsored Display Campaigns`

## Tech Stack

- React 18 + Vite
- SheetJS (xlsx) for Excel parsing
- Pure CSS-in-JS styling (no Tailwind dependency)
- Google Fonts: Syne + DM Sans

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## Deploy to Vercel

1. Push this repo to GitHub
2. Import on [vercel.com](https://vercel.com)
3. Click Deploy — no configuration needed

## Build for Production

```bash
npm run build
npm run preview
```
