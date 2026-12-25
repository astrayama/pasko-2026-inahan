# Pasko 2026

A one-page Christmas greeting. Snow falls, piles up on the card, and can be brushed into snowballs with a finger or the cursor. A song plays from YouTube, with a spinning record to pause and play.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Change things

| What | Where |
| --- | --- |
| The song | `SONG_ID` in `components/Greeting.tsx` (the part after `youtu.be/`) |
| Card wording and sign-off | `components/MerryCard.tsx` |
| Envelope wording | `components/Envelope.tsx` |
| The two photos | `public/subjects.webp` (cutout, flush to the left and bottom edges) and `public/market.webp` |
| How the snow behaves | `lib/snow.ts` |
| Colors and layout | `app/globals.css` |

## Notes

- Phones only allow sound after a tap, so the envelope tap is what starts the song.
- The song streams through YouTube's own embedded player. Nothing is downloaded or re-hosted.
- The page asks search engines not to index it (`robots` in `app/layout.tsx`).
- Fonts are Great Vibes and Fraunces, both under the SIL Open Font License.
