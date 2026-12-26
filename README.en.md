[日本語](README.md) | **English**

# KIRANAIDE — Cut the power, copy yourself

*Kiranaide* means "don't turn it off". In this pixel-art action game, you do it anyway. A data transfer is really two writes: write the copy, then erase the original. Cut the power in between and one of you becomes two, then four, then eight. Use the crowd to open gates and climb cliffs. Only the bank refuses to be copied.

### ▶ [Play in your browser](https://kumi0708.github.io/game-transaction-integrity-lab/?lang=en)

[![Title screen](docs/images/hero-en.png)](https://kumi0708.github.io/game-transaction-integrity-lab/?lang=en)

| [Play](https://kumi0708.github.io/game-transaction-integrity-lab/?lang=en) | [Lab](https://kumi0708.github.io/game-transaction-integrity-lab/?lang=en#/lab) |
|---|---|
| Three stages, plus a free mode with up to 256 copies | A graph of every cut, a stormy network, a payment button to mash |

## In the dark, twice as many eyes

![Sixteen are transferred, the power is cut in the gap, and thirty-two wake up](docs/images/copy.gif)

When the bar turns yellow, cut the power. The screen collapses to a line, eyes glow in the dark, and everyone wakes up in pairs. Cut too early or too late and you gain fewer. A half-written copy becomes a bug, and it comes after you.

## Stages

| 1 Cut in between | 2 The lever of 100 | 3 The bank says no |
|---|---|---|
| ![Stage 1](docs/images/stage1-en.png) | ![Stage 2](docs/images/stage2-en.png) | ![Stage 3](docs/images/stage3-en.png) |
| Start alone, open the gate of eight | Pull the city's power lever with at least 100 | Deliver ten gold ones through a storm, still ten |

![Sixty-four pile up to climb a cliff](docs/images/climb.gif)

![A crowd of 128 pulls the rope and blacks out the city](docs/images/lever.gif)

In stage 3 the roles flip. Cut the power at the first bank as often as you like: ten stay ten. After that you trade the power switch for a seal, and protect the transaction from lightning.

![Stage 3 cleared: all ten reach the morning](docs/images/clear-en.png)

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Walk | Arrows / A, D | ◀ ▶ |
| Jump | Space / ↑ | Jump |
| Cut the power / press the seal | X / Enter | Red button |
| Restart / title | R / Esc | – |

Cutting the power outside a transfer takes you back to the last save.

![On a phone](docs/images/mobile.png)

## How it works

### 1. A transfer is two writes, not a move

![What remains depends on where you cut](docs/images/fig-gap-en.svg)

The transfer engine stores each creature as a 4-byte record and writes one byte at a time. When the power goes, it counts only the bytes that are left. There is no "duplicate" code anywhere. Copies are a consequence of the order.

```js
if (k < size) t.dst[k / BYTES | 0]++;                    // 1. write the copy
else if (k >= size + t.gap) t.src[/* from the back */]--; // 3. erase the original
                                                         // 2. in the gap, nothing is written
```

The lab transfers 16 and shows the result of cutting at **every possible step**, drawn as a mountain.

![Write-then-erase makes a mountain, the bank's method is flat](docs/images/lab-hill.gif)

| Where you cut | Write, then erase | Ledger and seal (bank) |
|---|---|---|
| Start | 16 | 16 |
| Exactly in the gap | **32** | 16 |
| Mid-write or mid-erase | 16–31, plus one broken | 16 |
| End | 16 | 16 |

Code: [`tx.mjs`](docs/js/tx.mjs) (`step`, `recover`, `cutAt`)

### 2. The bank writes its ledger first (atomicity)

![Write the ledger, seal it, then change the balances](docs/images/fig-ledger-en.svg)

Before touching a balance, the bank writes "take from left" and "give to right" in a ledger. Once both lines are there it is sealed, and only then applied. Databases call this **write-ahead logging (WAL)** and **commit**.

Recovery is short, because it only looks at the seal.

```js
if (t.sealed) for (const r of t.log) apply(t, r);  // sealed: replay from the top and finish
t.log = [];                                        // not sealed: discard, and nothing happened
```

![Lightning before the seal rolls back; lightning after it still finishes](docs/images/bank.gif)

The ledger records **results** ("set this record to 0"), not changes ("subtract 1000"). If the power fails again during recovery and a line runs twice, the answer is the same.

Code: [`tx.mjs`](docs/js/tx.mjs) (`seal`, `recover`), [`core.mjs`](docs/js/core.mjs) (`crash`, `strike`)

### 3. Seal too early and money vanishes

Seal before the ledger is complete, and "take" is committed while "give" is missing. The game notices that the books do not balance and restores a backup.

Real databases have the same rule: the commit must not reach the disk before the log does. **What you protect is the order of writes.**

Code: [`core.mjs`](docs/js/core.mjs) (`sending`, `wake`)

### 4. Numbers, checksums and acknowledgements

![What is inside one parcel](docs/images/fig-parcel-en.svg)

![No reply? Resend with the same number](docs/images/fig-packet-en.svg)

The lab's storm sends a picture as 64 parcels over a link that loses and corrupts them. Remove one safeguard at a time, and each breaks in its own way (all shown under the same 40% storm).

| All on | No numbers | No checksum | No ACK or resend |
|---|---|---|---|
| ![Identical picture](docs/images/net-pic-0.png) | ![Shifted picture](docs/images/net-pic-1.png) | ![Wrong colors](docs/images/net-pic-2.png) | ![Picture with holes](docs/images/net-pic-3.png) |
| All 64 identical | 116 arrive, shifted by repeats and swaps | 14 stay corrupted | Only 34 arrive |

The checksum is CRC-16/CCITT. It covers the number as well, so a payload paired with the wrong number is also caught.

Code: [`net.mjs`](docs/js/net.mjs) (`crc16`, `Link`)

### 5. The same happens to scientific data

The same link can carry a wave shaped like a gravitational-wave signal, rising in speed and strength. The lab measures how well it matches the expected wave, using a correlation coefficient.

| All on | No numbers | No checksum | No ACK or resend |
|---|---|---|---|
| ![Original wave](docs/images/net-wave-0.png) | ![Smeared wave](docs/images/net-wave-1.png) | ![Wave with spikes](docs/images/net-wave-2.png) | ![Broken wave](docs/images/net-wave-3.png) |
| 100% match | 0% | 95% | 66% |

Repeats shift the wave little by little until peaks no longer line up, and the signal disappears. Without a checksum the match still reads 95%, but it contains spikes that were never in the signal.

Code: [`lab.mjs`](docs/js/lab.mjs) (`WAVE`, `match`)

### 6. Same ID, counted once

![With the same ID it moves once; without one, three times](docs/images/fig-id-en.svg)

When no reply comes, the sender cannot tell whether the request was lost or only the reply was. Receiving a message and committing a payment are separate questions.

So each payment carries a transaction ID, and the teller remembers it. From the second time on, it leaves the balances alone and repeats its first answer. This property is called **idempotency**.

```js
if (this.seen.has(id)) return { ...this.seen.get(id), again: true };
```

The end of stage 3 turns this into a control: lightning burns your letters, so mash the button without fear.

![Mash letters with the same ID, and the ten gold ones move only once](docs/images/post.gif)

Code: [`net.mjs`](docs/js/net.mjs) (`Teller`), [`core.mjs`](docs/js/core.mjs) (`posting`)

### 7. Rules, picture and sound are separate

![One frame](docs/images/fig-loop-en.svg)

`core.mjs` knows nothing about drawing or sound. Calling `step()` 60 times a second advances the state and lists events such as "power lost" or "sealed". The view and the audio only read them, so every stage can be tested without a browser.

### 8. An autopilot proves it can be finished

An autopilot that only produces key presses plays all three stages to the end. It is also what multiplies behind the title screen. The tests also check that:

- write-then-erase never loses anyone, and gives exactly double in the gap
- the ledger keeps the total at **every single step**, and always ends as all or nothing
- with numbers, checksums and resending, everything arrives even when 40% is lost
- cutting the bank's transfer at every third frame always leaves ten

Code: [`bot.mjs`](docs/js/bot.mjs), [`test/`](test)

### 9. Moving a crowd

Crowd members have no collision of their own. The game records the hero's path pixel by pixel, and each follower aims for a point a little way back along it. Those who do not fit side by side stack on top.

At a cliff the targets become a staircase, and at the lever a tug-of-war line. The same crowd simply behaves differently. The music also gains chords and drums as the crowd grows.

Code: [`view.mjs`](docs/js/view.mjs) (`follow`, `target`), [`audio.mjs`](docs/js/audio.mjs) (`music`)

### 10. Pixel art drawn by code

![Walking, blinking, back-row colors, gold, darkness, and the bug](docs/images/sprites.png)

![Sky and distance, terrain and machines, then the crowd and display](docs/images/layers.png)

- **Dithering**: a 4×4 dot pattern blends a few colors smoothly. Sky, soil and machines share one function.
- **The bug**: the hero's sprite, shifted sideways every two rows with its colors swapped. It is a half-written record, drawn literally.
- **Text**: the font is drawn at 8×, the dot grid is measured for each character, and only the center of each cell is read.

The game loads no image or audio files.

Code: [`art.mjs`](docs/js/art.mjs)

## Files

| Path | Role |
|---|---|
| `docs/js/tx.mjs` | Transfer, ledger, seal, recovery |
| `docs/js/net.mjs` | Network link, CRC, transaction IDs |
| `docs/js/core.mjs`, `levels.mjs` | Game rules and stages |
| `docs/js/view.mjs`, `art.mjs`, `audio.mjs` | Screen, pixel art, sound |
| `docs/js/game.mjs`, `app.mjs`, `i18n.mjs` | Flow, controls, languages |
| `docs/js/lab.mjs` | Lab |
| `docs/js/bot.mjs` | Autopilot |
| `tools/` | Exports the diagrams, images and GIFs |

## Run it locally

```bash
python3 -m http.server 8000 --directory docs
```

Open <http://localhost:8000>. There is no build step and nothing to install.

```bash
npm test
```

`node tools/diagrams.mjs` exports the diagrams and `node tools/capture.mjs` the screens (the latter needs `playwright-core`, Chrome and Pillow).

---

The theme comes from a well-known trick in the Game Boy *Pokémon* games: switching off during a link trade or a box save. The exact order of writes, the length of the gap and the bugs are simplified for this game and do not reproduce the original code. Trying it on a real game can destroy your save data. The bank is simplified too: no fees, and no transfers between separate banks. Characters, stages and sounds are original, and this project is not affiliated with Nintendo or The Pokémon Company.
