# Spy (جاسوس): decisions

## Asked by Javad (2 January 2027)
- A game with the name "Spy". Each person plays on their own phone.
- The words have the Persian meaning too.
- An option: one player writes the word by hand. That person is then a kind of admin.
- The players choose who they think is the spy. Each person taps a name during the talk and can change it. The vote starts with that name.
- The number of rounds is chosen at the beginning (1 to 20). After the last round, the most points win the game.

## Chosen by Claude. Javad has seen them and can change them later
- 3 to 16 players. No "Play alone", because the computer cannot talk.
- 1 spy for up to 6 players, 2 spies for 7 or more. The host can change it. With 2 or 3 spies, the players must catch all of them, one vote after the other. The spies do not know each other.
- The spy sees the group of the word as a hint. The host can turn it off.
- A caught spy has one guess (1 minute). If it is right, the spy wins. The host can turn it off.
- Points: 1 for every player when the spy is caught, 2 for the spy when the spy wins.
- The same number of votes: vote one more time. The same again: the spy wins.
- The word giver does not play in that round, sees who the spy is, can end the talk, and says if the guess of the spy is right. In the next round, the next person gives the word. An admin who does not play can give the word in every round.
- A phone that is away for 20 seconds does not stop the others. If the spy leaves the game, nobody gets points for that round.

## How it works
- `public/words.js` has the words, `public/spy.js` has the rules, `public/spyui.js` and `public/spy.css` are the screens.
- The server sends the word and the name of the spy only to the phones that may know them. They are not in the admin page while a round runs.
