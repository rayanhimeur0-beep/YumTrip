# YumTrip Web

Localized Next.js App Router application for exploring Nice:

- `/fr` and `/en` show the homepage in French and English.
- `/[locale]/circuits/[slug]` serves the five illustrated neighbourhood routes in French and English.
- Route content is held separately from the page components in `src/data/routes.ts`.
- Route cards link to their detail pages; each detail page links to the other routes and preserves its slug when changing language.
- The login and profile links point to an explanation that these features are not available yet.
- No authentication, booking, backend or database is implemented.

The logo, panoramic photo and route illustrations are served from `public/images/`. They are byte-for-byte copies of the existing graphics; the original assets remain untouched.

## Development

```bash
npm run dev
```

The root URL redirects to `/fr`.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## AWS Amplify Gen 3

`amplify.jsonc` configures the Next.js adapter and writes deployment artifacts to
`.amplify/`. It defines no Amplify backend, database, or authentication resources.
