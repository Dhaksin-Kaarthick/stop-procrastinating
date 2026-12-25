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

Working with live Sarvam results on the two sample documents (a bill and a notice), with explanations in English, Tamil and Hindi, and spoken requests. Two clean samples are not an accuracy measurement.

Handwriting is harder. In four tries on one handwritten shop bill, the total was misread three times (₹75,400 for ₹35,400). The app asks for confirmation in that case, so check amounts on handwritten pages carefully.

Still to come: a measured accuracy report, tests on real phone photos, and PDF support.

The sample documents are made up.
