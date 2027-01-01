# Pasur and Hokm: plan and decisions

Last updated: 31 December 2026

## Decided by Javad
- Two games: Pasur and Hokm.
- Tournament: rooms of 4 (two teams of 2). Room winners meet until there is a final winner.
- Teams are mixed randomly or chosen by hand. The computer fills empty seats.
- Phones first. Most people will play on a small screen.
- Persian card names: pik, del, khesht, geshniz (or khâj); âs (tak), shâh, bibi, sarbâz.
- Final version: Javad sends a web address. Friends open it, write their name and play.
- Players can see the results of all rooms live, at the same time.
- The players choose the game length themselves. There is no fixed rule for rooms or the final.
- Time limit to play a card, chosen in the settings: 15, 20, 30, 45 seconds or 1 minute.
- If a player loses internet, a popup asks the other players. The computer takes the seat only if another player presses Yes.
- The host can turn "Computer plays for slow players" on or off.
- One player is the host. The host starts the group game and others join. The host role can move to another player if something happens.
- The first page has three choices: "Join a game" (with a code), "Open a new game" (makes a code) and "Play alone" (no code).
- A game code has 5 letters and one number from 1 to 9, for example KTRMB7. The letters I, L and O are not used. Friends can also use the link.
- Any group in the world can open its own game. No playing with strangers ("Play with anyone") for now.
- Players can look at the last cards that were collected.
- Much later: sign in with a Gmail account.

## Online version (built 17 December 2026, not yet on the internet)
- Decided by Javad: run it on the free Cloudflare plan.
- The code is in the folder `pasur-online`. Its README has the setup steps.
- The web address is chosen, but it is not written here because it may change.
- To put it online or update it: run `publish.sh` in the main folder.
- Tested on Cloudflare's local system with up to 5 browsers. Not yet tested on the real internet or on real phones.
- Up to 16 players in one game. A game that nobody uses for one day is deleted.
- If a player loses internet and nobody else in the room is connected, the computer plays for them after the time limit, so the other rooms do not wait forever.
- A host who is away for 30 seconds in a game, or 3 minutes in the lobby, loses the role to another player. The first host gets it back after returning.

## Demo
- The first demo is in the folder `demo`.
- One person plays; the computer plays everyone else. It is not online yet.

## Rules used in the demo (not yet confirmed by Javad)
- Pasur: one hand, or first to 62. No Sur in the last deal or with 50 points or more. A Sur cancels a Sur of the other team.
- Hokm: one hand, or first to 3 or 7 points. The hâkem sees 5 cards and chooses the hokm. 7 tricks win a hand (1 point). Kot (7 to 0) is 2 points, or 3 points against the hâkem's team. The first hâkem is random.

## Pasur for 2 players (added 17 December 2026)
- The host chooses "4 players" or "2 players" for Pasur. The first setting is 4 players. Hokm always has 4 players.
- 2 players: one against one, no teams, and no extra computer players. 6 deals of 4 cards. No Sur in the sixth deal. All other rules are the same as with 4 players. Checked on pagat.com and jahanshiri.ir.
- More than 2 people: they play in pairs, and the winners meet until one person is left. If the number of people is odd, one person plays against the computer.
- "Play alone" with 2 players: you against one computer player.

## Easier to read, and the Sur cut-off (18 December 2026)
- Hokm: the cards are in order. The hokm is first (top left), then black and red suits in turn. When a suit is finished, two suits of the same colour can be next to each other.
- Hokm: the tricks are shown as "Us" and "Them" with 7 small dots each. In a one-hand game, the top of the page also shows the tricks.
- Hokm: the exact number of cards of each player is shown with card backs and a number. On very short screens only the number is shown.
- Pasur: the host chooses the Sur cut-off for a game to 62: no limit, 40, 45, 50 or 55. The first setting is 50. The points of the finished hands count. A team over the limit still takes cards, but its Sur gives no points and does not cancel a Sur of the other team.
- Pasur: the table shows the set ("Set 2 of 6, 4 left") and "Last set: no Sur".

## Coming late (added 17 December 2026)
- A person who enters the code after the start can take the seat of a computer player and continue with its cards and score. A popup shows the free seats, with the partner, the opponents and the score.
- If no computer player has a seat, the person watches: the table and the live scores of all rooms, but no hidden cards. They get a seat in the next game.
- Only people who have not played yet in this game can take a seat. The seat of a person who lost internet or left is kept for that person.

## House rule: redeal on a weak hand (Hokm, added 17 December 2026)
- The host can turn it on before the game. It is off at first. All players see the setting.
- If the hâkem's first 5 cards have no âs, shâh, bibi or sarbâz, only the hâkem sees a "Request redeal" (پخش مجدد) button next to the 4 suits. The server checks everything.
- All 4 players get 5 new cards. The hâkem stays the same. At most 2 times in a hand; then the hâkem must choose. The count goes back to 0 after the hokm is chosen.
- Everyone in the room sees a message. If the hâkem is too slow or loses internet, the computer chooses the hokm, as before.
- Computer players never ask for a redeal. The time limit starts again after a redeal.

## How rooms and rounds work in the demo (not yet confirmed by Javad)
- Every room plays at its own speed. A team that finishes early waits and watches the live scores.
- The next round starts when all rooms are finished.
- 2 rooms: the two winning teams play the final.
- 3 rooms: the winning team with the best score goes straight to the final. The other two play a semi-final.
- 4 rooms: best score against lowest score, and the two middle teams against each other. Then the final.
- The score starts again from 0 in each round.

## Time limit details in the demo (not yet confirmed by Javad)
- The first setting is 30 seconds.
- If a connected player is too slow, the computer plays one card for them. If they already selected a card, that card is played. They keep their seat.

- With "Computer plays for slow players" off, the game waits for the slow player.

## Host details (proposed, not yet confirmed by Javad)
- The host chooses the game, length, time limit and teams, and starts the game. Each player chooses their own card names.
- The host can give the role to another player at any time.
- If the host loses internet, another connected player becomes host automatically.
- The game is kept on the server, not on the host's phone, so it continues without the host.

## Last cards in the demo (not yet confirmed by Javad)
- Hokm: the last trick only. Pasur: the last 4 cards played and what each one took.
- Older cards are not shown, because remembering cards is part of the game.

## Lost internet in the online version
- The server keeps the game, so nothing is lost. The player's seat and cards are kept.
- When it is that player's turn, the popup opens for the other players in the room: "Yes, let the computer play" or "No, wait". One Yes is enough (not yet confirmed by Javad).
- After "No, wait", the room waits for the chosen time limit, and then the popup asks again.
- The player can come back at any time and take the seat again, also in a later round.
- The player's phone keeps a secret key, so another person cannot take the seat by typing the same name.

## Stickers, computer speed and admin page (22 December 2026)
- No log in for players and no gender question. Everybody sees all stickers.
- "Stickers" button in the game. First two stickers: "با احترام", one woman and one man. The sticker stands next to the player for 3 seconds, for everybody at the same table. 4 seconds between two stickers. Stickers can be turned off in the menu.
- Computer speed: slow (2.5 s), normal (1.5 s, the first setting) or fast. The host chooses it in the lobby or in the menu during the game. "Play alone" also has very fast.
- Admin page at `/admin`, with email and passcode (both are secrets in Cloudflare, not in the code): games now, history, end one game or all games, close and open the game. When the game is closed, nobody can open or start a new game, but "Play alone" works.
- "Play alone" games are not in the history (not yet confirmed by Javad).

## "Made by Javad" and web app (22 December 2026)
- "Made by Javad" at the bottom of the first page opens a small window with a short text and a link to his GitHub.
- The online game can be added to a phone like an app: own icon, full screen, "Add to your phone" with steps for iPhone and Android. "Play alone" then works without internet. With internet, the newest version is always used.
- "Go back to game" on the first page: a player who closed the app can return to the same game (up to 3 hours).
- Google Play and the App Store: maybe later.

## Game list, QR code, 7 Khabis and admins (31 December 2026)
- Asked by Javad: the first page shows the list of the games, because more games will come. After choosing a game: name, "Open a new game", "Play alone" and "How to play". "Join with a code" and a small share icon next to "Made by Javad" (QR code of the site) are on the first page.
- Asked by Javad: "Show QR code" in the room and in the menu during the game. The phone draws the code itself.
- Asked by Javad: a general icon with playing cards and dice. The general name is "Javad Games" (بازی‌های جواد).
- The host can press "Change game" in the room. The code and the people stay.
- 7 Khabis: everybody at one table, 2 to 16 players. The rules and the decisions are in `7 khabis rules.md`.
- Admins in a room are chosen by the name: "admin" does not play and sees the penalty screen, "Sara admin" plays and has the button "Give a penalty". With "Play alone", both play and have the button. This is not the admin page of the site.

## Pause, and no automatic next hand (31 December 2026)
- Decided by Javad: any player can pause for a short break, in all games and in "Play alone". Any player of that room, or the host, can continue. No time limit. Only that room stops.
- Decided by Javad: in Hokm and Pasur, the next hand starts when everybody in the room presses "Next hand". The next match waits for the winners.
- The host has "Start now, do not wait". A player without internet does not stop the others.
- After a pause, the player has the same time left as before (at least 5 seconds). During a pause there is no "lost connection" popup, and the host stays the host.
- If nobody in a room is connected, the next hand starts after 20 seconds and the next match after 30 seconds.

## Scan QR code (31 December 2026)
- Decided by Javad: a live scanner inside "Join with a code". The camera starts only after a press on "Scan QR code" and stops after the scan. The pictures are read on the phone and are not sent.
- Only QR codes of rooms on this site are accepted. If the camera is not allowed or does not start, the person types the code.
- With a name already written, the scan joins the room at once. Without a name, the page asks for it.

## Order of the players in 7 Khabis (2 January 2027)
- Asked by Javad: when friends sit together, the order in the game must be the same as the real seats.
- Before the start, the host or an admin of the room presses "Change the order": tap the names one after the other, or move one name with the arrows, or mix randomly again.
- The order stays for the next game. New people go to the end. Everybody sees the order in the room.

## Spy (2 January 2027)
- Asked by Javad: a new game, Spy, where each person plays on their own phone. All decisions are in `spy plan.md`.

## Still open
- Is the final winner a team of 2, or one person?
