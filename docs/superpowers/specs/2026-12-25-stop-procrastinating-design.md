# Stop Procrastinating: design

Date: 2026-12-25. Status: waiting for approval. Final submission: before 12 AM IST, Dec 30.

## Why

People delay bills, notices and applications because reading them, working out what to do and writing the reply all take effort. The agent does that work and leaves one small step for the person.

Dhaksin also wants the project to be distinctive and to show AI engineering skill on a resume.

## Goals

- Finish three tasks well: a bill, a notice that needs a reply, and an application letter.
- Show where on the page every important value came from.
- Publish measured accuracy, including failures.
- Work by voice in Tamil, Hindi and English first. Add languages only after testing them.

## Not included

- Paying bills, sending messages, or submitting forms.
- User accounts, or stored documents.
- Legal, medical or financial advice.
- A general to-do list.

It fails if it states a wrong amount or date with confidence, even if everything else works.

## What the user does

1. Adds a photo or PDF, picks a sample, or speaks a request (up to 30 seconds).
2. Sees and hears a short explanation in their language.
3. Taps a value, such as the amount or due date, to see it highlighted on the document.
4. Corrects anything marked "please check".
5. Approves the action, then downloads the calendar file, or copies or opens the drafted letter or email.

    +----------------------+---------------------------+
    |  [document photo]    | Electricity bill          |
    |                      | Amount   Rs 840     proof |
    |   +----------+       | Due      3 Jan      proof |
    |   | Rs 840   | <---- | [ Play in Tamil ]         |
    |   +----------+       |                           |
    |                      | Ready for you:            |
    |                      | [ Add reminder ]          |
    +----------------------+---------------------------+

## How it works

| Step | Sarvam product | Notes |
|---|---|---|
| Read the document | Document AI Extract | One schema covers type, sender, amount, due date, reference and requested action. Returns confidence and `bbox_norm` per value |
| Listen | Saaras (`saaras:v4`) | REST, clips up to 30 seconds |
| Decide and draft | Sarvam 105B (`sarvam-105b`) | Tool calling on `/v2/chat/completions` |
| Translate | Mayura / Sarvam Translate | Explanation and drafts |
| Speak | Bulbul (`bulbul:v4-flash`) | Up to 2,500 characters |

Agent tools: `create_reminder` (.ics file), `draft_reply`, `write_application`, `ask_user`.

### Safety rules, enforced in code

- A missing or low-confidence amount or date is never presented as fact. The user must confirm it before it can be used.
- Tool inputs that hold an amount, date or reference must match an extracted or user-confirmed value. Otherwise the call is rejected.
- Text inside a document is data. It can't instruct the agent.
- Every action needs approval. No tool pays or sends.

### Errors

- Unreadable document: say so and ask for a clearer photo.
- `429`: wait and retry. `402` (no credits): show that live processing is unavailable and offer samples.
- Extract runs as a job, so the browser polls every 5 seconds and shows progress.

### Key, privacy and public demo

- The API key stays on the server in `SARVAM_API_KEY`, never in the browser or the repo.
- The app doesn't store uploads. Documents are sent to Sarvam for processing, and the page says so.
- The live link has saved sample results, plus a limit on live uploads so visitors can't use up the credits.

## Accuracy test

About 30 made-up documents with known answers: bills, notices and letters in Tamil, Hindi and English, some blurred or tilted. No real personal documents go in the public repo. A script reports field accuracy, wrong values shown without a warning, and whether the right tool was chosen. The README states that the documents are synthetic.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. Next.js with TypeScript (recommended)** | Node is already installed; one codebase and one deploy; good phone interface | Python is more common in AI engineering jobs |
| B. Python FastAPI plus a web page | Strong resume signal | Python isn't installed; two parts to build and deploy |
| C. Python Streamlit | Fastest to start | Weak control over highlighting, voice and phone layout |

A is recommended because of the deadline. The agent, safety checks and accuracy test carry the AI engineering value in any language.

## Plan by day

| Day | Result |
|---|---|
| Dec 25 | App skeleton and first real Extract call |
| Dec 26 | Bill flow end to end, with proof highlighting and reminder |
| Dec 27 | Notices, letters, voice, live link |
| Dec 28 | Accuracy test, fixes, phone polish |
| Dec 29 | README, demo video, submission |

If time runs short, cut spoken requests first, then the third language. Keep proof highlighting and the accuracy test.

## To confirm while building

- Photo formats and size limits accepted by Extract.
- The confidence level that should trigger "please check", set from test results.
- Translation quality in Tamil, checked by a fluent speaker.
