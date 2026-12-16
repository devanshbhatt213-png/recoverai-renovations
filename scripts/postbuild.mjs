// GitHub Pages serves the repository through Jekyll unless .nojekyll exists.
// The file must be inside the published folder (docs/), after Vite empties it.
import { writeFileSync } from 'node:fs'

writeFileSync(new URL('../docs/.nojekyll', import.meta.url), '')
console.log('GitHub Pages build ready in docs/')
