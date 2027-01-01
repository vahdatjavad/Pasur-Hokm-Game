<div align="center">

# Pasur & Hokm

### پاسور و حکم

Persian card games for the browser: Pasur, Hokm and 7 Khabis, and the party game Spy. Made for phones, works on computers too.

## [▶ Play now against the computer](https://vahdatjavad.github.io/Pasur-Hokm-Game/)

Free. No sign-in. Nothing to install.

<img src="docs/images/first-page.png" width="230" alt="First page: choose a game"> <img src="docs/images/pasur-choose.png" width="230" alt="A Pasur table. An ace can take several groups of cards that make 11"> <img src="docs/images/hokm-play.png" width="230" alt="A Hokm table. The player must follow del (hearts)">

</div>

## Contents

- [Start in one minute](#start-in-one-minute)
- [The cards and their Persian names](#the-cards-and-their-persian-names)
- [How to play Pasur](#how-to-play-pasur)
- [How to play Hokm](#how-to-play-hokm)
- [How to play 7 Khabis](#how-to-play-7-khabis)
- [How to play Spy](#how-to-play-spy)
- [Play with friends](#play-with-friends)
- [For developers](#for-developers)

## Start in one minute

1. Open the [game](https://vahdatjavad.github.io/Pasur-Hokm-Game/) and choose **Pasur**, **Hokm** or **7 Khabis**.
2. Write your name, press **Play**, and then **Start playing**.
3. Tap a card to select it. Then tap the yellow button to play it.

You play in a team of two. Your partner sits opposite you, and the computer plays the other three seats. For Pasur you can also choose **2 players**: then you play one against one.

**New to both games?** Start with Pasur. You only need to make 11.

**No internet?** Download [`docs/index.html`](docs/index.html) (use the download button on that page) and open it in a browser. The whole game is in that one file.

## The cards and their Persian names

The games use a normal pack of 52 cards without jokers (7 Khabis uses 2 or 3 packs when many people play). The game shows Persian names. You can change them to Persian script or English in the settings.

| Suit | Persian name | In Persian | | Card | Persian name | In Persian |
|:---:|---|:---:|---|:---:|---|:---:|
| ♠ Spades | Pik | پیک | | A | Âs, or Tak | آس / تک |
| ♥ Hearts | Del | دل | | K | Shâh | شاه |
| ♦ Diamonds | Khesht | خشت | | Q | Bibi | بی‌بی |
| ♣ Clubs | Geshniz, or Khâj | گشنیز / خاج | | J | Sarbâz | سرباز |

So the king of hearts is *shâh-e del*, and the 10 of diamonds is *10 khesht*.

---

## How to play Pasur

Pasur is a fishing game. You use one card from your hand to take cards from the table. It is also known as *Haft Khâj* ("seven clubs") and *Chahâr Barg* ("four cards").

**Goal:** take the cards that give points. The most important are the clubs (geshniz).

### The deal

- Four cards are placed face up on the table. There is never a sarbâz (J) among them.
- Each player gets 4 cards. When everyone has played them, each player gets 4 more, and then 4 more. That is three **sets**, and the pack is finished. The table shows which set you are in and how many are left. (With 2 players there are six sets. See [Pasur for 2 players](#pasur-for-2-players).)

### Your turn

Play one card. What it takes depends on the card:

| You play | It takes |
|---|---|
| **A number card** (âs = 1, and 2 to 10) | Number cards that make **11** together with your card |
| **Shâh** (K) | One shâh |
| **Bibi** (Q) | One bibi |
| **Sarbâz** (J) | **All** number cards and all sarbâz cards. It leaves shâh and bibi on the table |

If your card takes nothing, it stays on the table. If it can take something, it must take. When there is more than one way to do that, you choose.

**Examples for making 11**

| Your card | On the table | You can take |
|:---:|---|---|
| 4 | 7, 9, K | 7, because 4 + 7 = 11 |
| 5 | 2, 4, 10 | 2 and 4, because 5 + 2 + 4 = 11 |
| A | 10, 6, 4 | either 10, or 6 and 4. Not both |
| 8 | 5, 6, Q | nothing, so the 8 stays on the table |

Your card and the cards it takes go to your team's pile. After the last card of the hand, the team that took cards most recently also gets everything left on the table.

### Sur

If you take **every** card on the table, that is a **Sur**. It is worth 5 points. There are four special rules:

- A sarbâz never makes a Sur.
- If the other team already has a Sur, yours cancels one of theirs and you do not get a new one.
- There is no Sur in the third (last) set.
- **Sur cut-off:** in a game to 62, a team that already has 50 points or more cannot make a Sur. It still plays and takes cards. You can change the limit before the game: 40, 45, 50, 55 or no limit. Only the points of finished hands count for this limit.

### Points

| What your team took | Points |
|---|:---:|
| 7 or more geshniz (♣) | 7 |
| 10 khesht (10♦) | 3 |
| 2 geshniz (2♣) | 2 |
| Each âs (A) | 1 |
| Each sarbâz (J) | 1 |
| Each Sur | 5 |

There are 20 points in each hand, plus the Surs.

<img src="docs/images/pasur-points.png" width="230" align="right" alt="The points table after a hand of Pasur">

**Example.** In the picture, one team took 8 geshniz (7 points), 2 âs (2 points), 1 sarbâz (1 point) and the 2 geshniz (2 points). That makes 12. The other team has 8.

### Who wins?

- **One hand:** the team with more points wins.
- **First to 62:** you play more hands and add the points. When a team has 62 or more, the team with the higher score wins.

If the scores are equal, you play one more hand.

### Pasur for 2 players

Choose **2 players** before the game. There are no teams: you play one against one. The rules are the same, with two differences:

- Each player gets 4 cards **six** times, because only two people share the pack.
- There is no Sur in the **sixth** (last) set. In the first five sets you can make a Sur.

Rules checked with [Pagat](https://www.pagat.com/fishing/pasur.html) and [Ali Jahanshiri's page](https://www.jahanshiri.ir/cardgames/en/pasur).

### Tips for beginners

- Take geshniz (♣) whenever you can. The seventh one gives all 7 points.
- Do not leave a total of 10 or less on the table without thinking. One card can take it all and make a Sur.
- Keep a sarbâz until the table is full of good cards.
- Remember which cards have been played. **Last cards** shows only the last four.

<br clear="right">

---

## How to play Hokm

Hokm is a game of tricks with a trump suit. In each trick (*dast*), everyone plays one card and the best card wins. *Hokm* means "command": the hokm suit beats all the others.

**Goal:** your team must be the first to win **7 tricks**.

### The start

1. One player is the **hâkem** (the ruler). The first hâkem is chosen at random.
2. Everyone gets 5 cards. The hâkem looks at their own 5 cards and chooses the **hokm**, the strongest suit for this hand.
3. The rest of the cards are dealt. Now everyone has 13.

**House rule: redeal (پخش مجدد).** You can turn this on before the game. If the hâkem's 5 cards are all 10 or lower (no âs, shâh, bibi or sarbâz), the hâkem can ask for new cards for everyone. This is possible 2 times in a hand. After that, the hâkem must choose.

<img src="docs/images/hokm-choose.png" width="230" alt="The hâkem chooses the hokm after seeing five cards"> <img src="docs/images/hokm-result.png" width="230" alt="The result: 7 tricks to 4">

Your cards are in order: the hokm first (top left), then black and red suits in turn, so they are easy to see.

### Playing a trick

- The hâkem plays the first card of the hand. It can be any card.
- The others must play the **same suit** if they have it.
- If you do not have that suit, you can play any card. You can use a hokm card to win the trick, or throw away a card you do not need.
- The winner of the trick starts the next one.

**Which card wins?** If there are hokm cards in the trick, the highest hokm wins. If not, the highest card of the suit that was played first wins. The order is A (highest), K, Q, J, 10, 9, down to 2.

**Example.** The hokm is ♠ pik.

| | First card | Second | Third | Fourth | Winner |
|---|:---:|:---:|:---:|:---:|---|
| Trick 1 | 9♥ | K♥ | 3♥ | A♥ | **A♥**, the highest del |
| Trick 2 | A♦ | 5♦ | 2♠ | 10♦ | **2♠**, because even a small hokm beats an âs |
| Trick 3 | 7♣ | A♥ | Q♣ | 4♣ | **Q♣**. The A♥ is not geshniz and not hokm |

### Points

| Result | Points |
|---|:---:|
| Your team wins 7 tricks | 1 |
| **Kot:** the hâkem's team wins 7 to 0 | 2 |
| **Kot against the hâkem:** the other team wins 7 to 0 | 3 |

If the hâkem's team wins the hand, the same player is hâkem again. If not, the player to the right becomes hâkem.

You can play **one hand**, or be the **first to 3** or **first to 7** points.

### Tips for beginners

- As hâkem, choose a suit in which you have many cards. High cards help too.
- If your partner is already winning the trick, do not waste a high card.
- If you have only one card of a suit, play it early. Later you can use a hokm when that suit is played.
- Count the hokm cards. There are 13.

---

## How to play 7 Khabis

*Haft khabis* (هفت خبیث) is a game like Crazy Eights. 2 to 16 people play at one table, everyone for themselves. **The first player without cards wins, and the game ends.**

- Everyone gets 7 cards. One card is open on the table.
- Play a card with the same suit or the same number as the open card.
- If no card fits, take one card. If the new card fits, you can play it.
- When you sit together in one room, the host or an admin can put the names in the same order as your seats (online game, before the start).

| Card | What it does |
|:---:|---|
| 7 | The next player takes 2 cards and loses the turn, or plays another 7. Then the penalty grows: 4, 6, 8 |
| 8 | A bonus: you play one more card. An 8 can also be your last card |
| 10 | The direction changes |
| Âs (A) | The next player loses the turn |
| 2 | You choose a player, and that player gets one card. The host chooses before the game if the card comes from your hand (at random) or from the pack |
| Sarbâz (J) | Goes on every card, but not on a 7. You choose the new suit |

**Tak kart (تک کارت).** Press this button when you have one card left. If you forget, the admin can give you a penalty card. Without an admin, any player can catch you after 3 seconds.

**Packs.** 2 to 5 players use one pack, 6 to 10 use two, and 11 to 16 use three.

**Admin.** In a game with friends, a person who writes `admin` as the name does not play. That person sees how many cards everyone has, and can give penalty cards. A person with a name such as `Sara admin` plays and can give penalties too, with the button **Give a penalty**. This also works when you play alone against the computer.

---

## How to play Spy

*Jâsus* (جاسوس) is a party game for 3 to 16 people, each with a phone. It is only in the online version, because people talk with their own voice. **Everybody sees the same secret word, in English and Persian. Only the spy does not.**

- Ask each other questions about the word, and find the person who does not know it. A question that is too clear helps the spy.
- Tap the name of the person you think is the spy. Only you see your guess. The vote starts when more than half of the players are ready, or when the time ends.
- A caught spy has one chance to guess the word. If it is right, the spy still wins.
- Every player gets 1 point when the spy is caught. The spy gets 2 points for a win. The host chooses the number of rounds, and the most points win the game.
- **Word giver:** the word comes from the site (300 words in 10 groups), or one of you writes it. The word giver sees who the spy is and does not play in that round.

---

## Play with friends

There is also an **online version** for groups of 1 to 16 people. The person who organises the game shares the link.

- One person chooses a game, presses **Open a new game** and gets a code with 5 letters and 1 number, such as `KTRMB7`. Friends join with the code, the link, or the **QR code**: press **Show QR code**, and they scan it with the camera of the phone, or with **Scan QR code** inside **Join with a code**. On the first page, the small share icon next to “Made by Javad” shows a QR code for the whole site.
- **Pause:** any player can press **Pause** for a short break. The clock of that room stops, and nobody can play. Any player of the room, or the host, presses **Continue**.
- The next hand starts when everybody in the room presses **Next hand**, and the next match starts when the winners are ready. The host can press **Start now** and not wait. A player without internet does not stop the others.
- In Pasur and Hokm, players sit in rooms of four, in teams of two. Teams are mixed at random or chosen by hand. For Pasur, the host can choose 2 players in a room, one against one.
- The winning teams of the rooms meet until one team is left.
- A friend who comes late can still join with the code. If a computer player has a seat, the friend can take it and continue with its cards and score. If not, the friend watches, sees the live scores, and plays in the next game.
- The computer fills empty seats. It can also play for someone who loses their connection, if another player agrees.
- Everyone can see the results of all rooms live.
- You can **add the game to your phone** like an app: press **Add to your phone** on the first page. It gets its own icon and opens in full screen, and **Play alone** works without internet.
- Players can send **stickers** in the game. Everyone at the table sees them. You can turn them off in the menu.
- The host chooses how fast the computer plays: slow, normal or fast.
- The person who runs the website has an admin page: the games that run now, the history of finished games, and buttons to end games or to close the game for a while.

The public page on GitHub has only the one-player version, because GitHub Pages cannot run a game server.

---

## For developers

Plain JavaScript, HTML and CSS. The online version runs on Cloudflare Workers with Durable Objects. You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/vahdatjavad/Pasur-Hokm-Game.git
cd Pasur-Hokm-Game/pasur-online
npm install
npm run dev              # online version at http://localhost:8787
npm test                 # plays hundreds of games to find errors
npm run build:offline    # makes docs/index.html again
```

To put your own online version on the internet, run `bash publish.sh` in the main folder. The [code README](pasur-online/README.md) explains the steps and how the server works.

| Folder or file | What is in it |
|---|---|
| [`pasur-online/`](pasur-online) | The full game: rules, computer players, page and server |
| [`docs/`](docs) | The offline one-player version (GitHub Pages) and the pictures |
| [`planning/`](planning) | The first idea and the decisions |
| [`demo/`](demo) | The first demo, kept for history |
| [`publish.sh`](publish.sh) | Publishes the online version to Cloudflare |

The offline page is built from the same files as the online game, so both always have the same rules.

Fonts: [Lalezar](pasur-online/public/fonts/LICENSE-Lalezar.txt) and [Vazirmatn](pasur-online/public/fonts/LICENSE-Vazirmatn.txt), SIL Open Font License 1.1.
