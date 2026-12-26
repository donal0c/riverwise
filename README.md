# Riverwise

**A six-handed No-Limit Texas Hold’em practice table with a coach you can question.**

You’ve got pocket sixes. Two players check to you on an ace-high flop. The coach suggests checking too. Tap **Why not bet?** to find out which hands might call, then ask what would change the recommendation. The table waits for your decision.

![Riverwise on desktop with pocket sixes, an €18 practice pot and a live explanation of why to check](docs/images/flop.png)

## Play a hand

The first deal deliberately gives you 6♥ 6♠. Later hands are shuffled. Five simulated opponents take their seats with €200 in practice chips each. Blinds are €1 and €2.

- **Choose your move.** Use the slider or betting presets, take the suggestion or try another line.
- **Ask a follow-up.** The coach sees your cards, public action and recent conversation. Opponents’ hidden cards stay out of the request.
- **Replay the deal.** Try a different choice after the hand ends. Opponents can respond differently. Replay replaces that result in your history.
- **Learn at your own pace.** Mute coaching, change its frequency or try the short lessons on position, pocket pairs, pot odds and reading a raise.

| A hand on mobile | Challenging a check | A pot odds exercise |
|:---:|:---:|:---:|
| <img src="docs/images/phone.png" width="255" alt="Mobile poker table with the action on you"> | <img src="docs/images/coach.png" width="255" alt="Android coach explaining why a bet differs from a raise"> | <img src="docs/images/lesson.png" width="255" alt="Optional multiple choice pot odds lesson"> |

## Run locally

Use Node.js 22 or later and npm. From the project directory, run

```sh
npm ci
npm test
npm start
```

Open [the table](http://127.0.0.1:34951/). No model key is needed to play. The game keeps the current hand, up to 100 results and lesson progress in local browser storage.

For live advice, supply `OPENROUTER_API_KEY` to the server through your environment or secret manager before starting it. The default model is `openai/gpt-6-luna`. You can override it with `RIVERWISE_MODEL`. Choose a model that supports structured JSON responses. Live requests use your OpenRouter allowance.

| Coach label | What it means |
|---|---|
| Local tip | A rule or estimate computed on the device. Post-flop estimates sample random hands. |
| Live AI | The model returned a recommendation for the current decision. The app checks the action and bet limits. |
| Saved AI | The app restored a prior recommendation for the same decision. |

Model advice can be wrong, especially about position and close decisions. Riverwise does not compute an optimal strategy. It is designed for simulated practice with no real-money play.

## Take it to a phone

See [home setup](HOME.md) for the Android build, pairing and a separate guest game in Safari. The Mac must be awake on the home network for live phone coaching. Guest and host play independent hands.

## Development

The game uses [poker-ts](https://github.com/claudijo/poker-ts) for dealing and betting, and [phe](https://github.com/thlorenz/phe) to evaluate hands. Riverwise settles side pots, returns unmatched bets and records the shuffle for replay.

`npm test` builds the client and checks the guided opening, chip conservation and replay across 300 simulated hands. It makes no coaching requests. See [AGENTS.md](AGENTS.md) for the delivery checklist.

### Credits

Avatars use [Personas by Draftbit](https://personas.draftbit.com/) via [DiceBear](https://www.dicebear.com/) with custom hair and backgrounds, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The interface uses Lucide icons, DM Sans and Fraunces.
