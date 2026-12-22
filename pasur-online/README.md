# Pasur & Hokm online: the code

This page is for people who want to run or change the game. To learn the rules or to play, see the [main README](../README.md).

Two Persian card games to play with friends on the phone. The first page has three choices:

- **Join a game**: write your name and the game code from a friend.
- **Open a new game**: the website makes a code for your friends. A code has 5 letters and 1 number, like `KTRMB7`. Friends can also open the link.
- **Play alone**: play against the computer. No code is needed.

## Put it online

You need [Node.js](https://nodejs.org) 22 or newer and a free Cloudflare account. Open Terminal, go to the folder that holds `publish.sh`, and run:

```
bash publish.sh
```

The script copies the code to `~/pasur-online` (so a cloud folder such as OneDrive does not have to copy the thousands of small files that the tools make), installs the tools, opens the browser so you can sign in to Cloudflare, and publishes the game. At the end it shows the web address for your friends.

The address is `https://NAME.YOUR-ACCOUNT.workers.dev`. `NAME` is the `name` in `wrangler.jsonc`, so you can change it there.

To change the game later, edit the files in this folder and run the same command again. People who are playing at that moment connect again by themselves.

Without the script: in this folder, run `npm install`, `npx wrangler login` and `npx wrangler deploy`.

## The admin page

Open `/admin` at the end of your game address. You can see the games that run now and the history, end one game or all games, and close the game for a while. The history starts when this version goes online. "Play alone" games are not in it.

The email and the passcode are not in the code, because the code is public. They are secrets in Cloudflare. Set them one time, or again to change them:

```
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASS
```

Without the script you can also do this on the Cloudflare website: Workers & Pages, your game, Settings, Variables and Secrets. After 5 wrong tries, a person must wait 10 minutes.

## Try it on your own computer first

```
npm install
npm run dev
```

For the admin page, make a file `.dev.vars` in this folder with two lines: `ADMIN_EMAIL=you@example.com` and `ADMIN_PASS=test`. This file is never sent to GitHub.

Open http://localhost:8787. To be two players on one computer, use one normal window and one private window.

## The offline version

`docs/index.html` in the main folder is the one-player version on GitHub Pages. It is one file with everything inside. It is made from the same code as the online game. After you change the game, make it again:

```
npm run build:offline
```

Then commit and push. GitHub Pages updates by itself.

## Files

| File | What it does |
|---|---|
| `public/engine.js` | Card rules and computer players |
| `public/core.js` | Players, host, rooms, rounds, time limit, lost connections |
| `public/app.js` | What the player sees and taps |
| `public/index.html` | Page and style |
| `public/admin.html` | The admin page |
| `public/manifest.webmanifest`, `public/icons/` | The name and icon of the game when it is added to a phone |
| `public/sw.js` | Keeps a copy on the phone, so "Play alone" works without internet. New files for the game must also be in its `FILES` list |
| `public/stickers/` | The sticker pictures. Their names are in `STICKERS` in `core.js` and `STKN` in `app.js` |
| `src/server.js` | The server: one game per code, live connections, saving |
| `src/hub.js` | One object for the whole site: running games, history, open or closed, admin sign-in |
| `wrangler.jsonc` | Cloudflare settings. `name` is the first part of the address |
| `tools/build-offline.mjs` | Makes the offline version |
| `test/sim.mjs` | Plays hundreds of games to find errors: `npm test` |

## How it works

- Codes never use the letters I, L and O, because they look like 1 and 0. Every game code is a separate game, so groups never mix.
- Each game code has its own small server object (a Cloudflare Durable Object). It deals the cards and saves the game after every move.
- A player receives only their own cards. The server checks every move.
- A phone keeps a secret key, so a player can come back to the same seat with the same link.
- Games that nobody uses for one day are deleted. The names and results of games with friends stay in the history on the admin page.

Fonts: Lalezar and Vazirmatn, SIL Open Font License.
