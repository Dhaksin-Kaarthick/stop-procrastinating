# Stop Procrastinating

An AI agent for the paperwork you keep putting off. Take a photo of a bill or notice, hear it explained in your own language, and get the reply, letter or reminder prepared for you.

Being built for the Sarvam Year-End Hackathon (Dec 25 to 30, 2026), Stop Procrastinating track.

## What it does

1. **Reads the page** and lists the amount, due date, reference number and what is being asked.
2. **Shows its proof.** Tap a value to see it highlighted on the page.
3. **Asks when unsure.** You must confirm a doubtful amount, date or reference before it can be used.
4. **Prepares the next step:** a calendar reminder, a reply or an application letter.
5. **Explains it aloud** in English, Tamil or Hindi.

It never pays or sends anything.

## Sarvam products

| Product | Used for |
|---|---|
| Document AI (Extract) | Reading values, with confidence and position |
| Sarvam 105B | Agent with tool calling |
| Mayura | Translating the explanation |
| Bulbul v4 Flash | Reading the explanation aloud |
| Saaras v4 | Spoken requests |

## How it avoids wrong numbers

- Unconfirmed values are hidden from the model.
- Every number and named date the agent writes must match a checked value, your own request or today's date. Otherwise it is rejected and rewritten.
- A translation that changes a number is dropped, and the English is shown.

These checks cover digits and dates. They don't catch wrong wording, or numbers written as words, so read each draft before you use it.

## Run it

You need Node.js 20.9 or later and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```
npm install
cp .env.example .env.local
npm run dev
```

Put your key in `.env.local`, then open http://localhost:3000. To try the screen without a key, set `SARVAM_MOCK=1`. The results are then made up, and the page says so.

Run the tests with `npm test`.

## Status

The app and its automated tests work with test data. Still to come: testing with live Sarvam results, a measured accuracy report, PDF support and a public link.

The sample documents are made up.
