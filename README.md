# A Tiny World For You 💌

A small 3D story game: a storm scattered eight love letters across a sky of floating
islands, and she has to help the animals who live there to get them back. When all eight
are found, the gift on the home island opens… and asks the question.

Built with React + TypeScript, three.js / react-three-fiber (WebGL), drei, postprocessing,
Motion, and plain HTML canvas.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
```

## Make it yours

Everything she reads lives in **`src/config.ts`**:

| What | Where in `config.ts` |
| --- | --- |
| Her name and how you sign off | `herName`, `yourName` |
| Opening storybook pages | `intro.pages` |
| What every animal says | `dialogue` (`{her}` and `{me}` are filled in for you) |
| Mitthu's quiz (put the real answers in `answer`) | `quiz.questions` |
| Hoot's lantern riddle and its colour order | `dialogue.hoot.riddle`, `lanternOrder` |
| The eight letters (optional photo per letter) | `letters` |
| The big question and the runaway "No" lines | `question` |
| The final message | `yes` |
| Background music | `music` → put an mp3 in `public/` and use `"/song.mp3"` |

Photos go in `public/photos/` and are referenced as `"/photos/name.jpg"`.

> If you change `lanternOrder`, keep the riddle text in `dialogue.hoot.riddle`
> describing the same order.

## The islands

| Island | Friend | What she does |
| --- | --- | --- |
| Home | Pip the fox postman, Mitthu the parrot | Story starts here; Mitthu's love quiz; the gift |
| Blossom Grove | Mochi the bunny | Rustle bushes to find 3 hiding babies (ears peek out) |
| Moon Lake | Captain Quack | Canvas fishing mini-game (also gives her a fish) |
| Sleepy Meadow | Biscuit the cat | Bring the fish to wake her up |
| Lantern Garden | Professor Hoot | Light the lanterns in the riddle's order |
| Star Lookout | Nova the raccoon | Connect the stars into a heart |
| Melody Cove | Bao the frog | Repeat the tune on singing lily pads (real sound) |
| Cookie Cliff | Mrs. Waddles | Cookie memory match |

Controls: WASD / arrows to walk, **E** to talk or interact, **J** for Pip's notebook.
On a phone, tap where to walk and tap the button that appears.
The heart in the corner beats faster the closer she is to her next goal.

## Testing tip

In dev mode the browser console has `__game`, e.g.
`__game.setState({ collected: [0,1,2,3,4,5,6,7] })` to jump to the ending, or
`__game.teleport.to = { x: 0, z: -21 }` to hop to an island.
