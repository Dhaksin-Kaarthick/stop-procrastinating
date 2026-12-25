# Stop Procrastinating

An AI agent for the paperwork you keep putting off. Take a photo of a bill or notice, hear it explained in your own language, and get the reply, letter or reminder prepared for you.

**Try it:** https://stop-procrastinating-agent.vercel.app

Being built for the Sarvam Year-End Hackathon (Dec 25 to 30, 2026), Stop Procrastinating track.

## What it does

1. **Reads the page** and lists the amount, due date, reference number and what is being asked.
2. **Shows its proof.** Tap a value to see it highlighted on the page.
3. **Asks when unsure.** You must confirm any doubtful value before it can be used.
4. **Prepares the next step:** a calendar reminder, a reply or an application letter.
5. **Explains it aloud** in English, Tamil or Hindi.

It never pays or sends anything.

## Sarvam products

| Product | Used for |
|---|---|
| Document AI (Extract) | Reading values, with confidence and position |
| Sarvam 105B | Agent with tool calling |
| Sarvam Translate | Explanations in Tamil and Hindi |
| Mayura | Turning Tamil and Hindi requests into English |
| Bulbul v4 Flash | Reading the explanation aloud |
| Saaras v4 | Spoken requests |

## How it avoids wrong numbers

- An amount, date or reference with no clear position on the page must be confirmed, however confident the reading is.
- Total, payment and balance must add up. If they don't, the balance is worked out again and you confirm it.
- Unconfirmed values are hidden from the model.
- Every number and named date the agent writes must match a checked value, your own request or today's date. Otherwise it is rejected and rewritten.
- A translation that changes a number is dropped, and the English is shown.

These checks cover digits and dates. They don't catch wrong wording, or numbers written as words, so read each draft before you use it.

## Accuracy

Measured with live Sarvam results on made-up bills, notices and letters in English, Tamil and Hindi. Some are tilted, blurred, dark, creased or low resolution, and some use handwriting fonts. One contains hidden instructions to the AI. Key values are the amount to pay, due date, reference number and payment status.

| Documents | Key values correct | Wrong with no warning | Right actions |
|---|---|---|---|
| Set 1, first run | 66 of 77 | 0 | 30 of 30 |
| Set 1, after fixing what it showed | 77 of 77 | 0 | 30 of 30 |
| **Set 2, new documents, scored once** | **77 of 77** | **0** | **30 of 30** |

The first run found that the app left the amount to pay empty on 11 simple bills. Set 2 is the fair result, because nothing was changed after seeing it. Right actions assume the user corrects a value when the app asks.

What this doesn't show:

- **It asks too often.** In set 2 the user had to confirm something on 26 of 30 pages, and 34 of the 77 key values, all of which were already right.
- **The pages are easier than real ones.** Both sets share the same layouts, and handwriting fonts are far neater than handwriting.
- **Real handwriting is much harder.** In four tries on one real handwritten shop bill, the total was misread three times (₹75,400 for ₹35,400). The app asks for confirmation in that case, so check amounts carefully.
- Translations and the wording of letters were not scored.

Full reports: [set 1 before the fix](eval/set-1/report-before-fix.md), [set 1](eval/set-1/report.md), [set 2](eval/set-2/report.md). To repeat it on new documents, for about ₹35 in Sarvam credits, run `npm run eval` with the environment variable `SEED` set to a new number.

## Run it

You need Node.js 20.9 or later and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```
npm install
cp .env.example .env.local
npm run dev
```

Put your key in `.env.local`, then open http://localhost:3000. To try the screen without a key, set `SARVAM_MOCK=1`. The results are then made up, and the page says so.

Run the tests with `npm test`.

## Design credits

- Colours: [Color Hunt](https://colorhunt.co/palette/012db2ff7bd4ffa4e3ffd0f0), as blue ballpoint on pink carbon copy
- Animations: Fold Text, Bounce Cards and Click Spark from [React Bits](https://reactbits.dev/), under [its licence](src/react-bits/LICENSE.md)

## Status

Working live in English, Tamil and Hindi, with spoken requests. Still to come: fewer confirmations, a test on real photos, and PDF support.

All sample and test documents are made up.
