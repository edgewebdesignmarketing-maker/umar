# zahnarzt-1030

Redesign concept for the dental practice of Dr. Umar Alhujazy, Fasangasse 7/22, 1030 Wien (current site: https://www.zahnarzt-1030.at).

```bash
npm install
npm run dev           # local preview
npm run build         # dist/, prerendered, ready for any static host
npm run build:single  # dist-single/index.html, one file that opens offline
npm run models        # rebuild the 3D tooth parts (src/three/teeth.json)
npm run theme         # rebuild the Astryx theme after editing src/theme.ts
```

Content lives in `src/content.ts`, opening hours in `src/hours.ts`.

## Before going live

- Opening hours: the current site prints two different sets. This build uses the contact page's. Confirm with the practice.
- Patient quotes come from the current site without names. Confirm the source, or remove them.
- The photo of the hand mirror is a stock picture licensed by the previous agency. Replace it with a portrait taken in the practice.
- The form opens the visitor's e-mail program. Connect a form endpoint if requests should be sent directly.
- Impressum and Datenschutz link to the current site. Move both texts over and update them.
- Remove the `noindex` line in `index.html`.
