# ForkBrief (team CodeWarrior)

**Live website:** https://forkbrief.vercel.app
**Source code:** https://github.com/trisha-m-06/forkbrief
Turns a vague website request into an editable brief with Confirmed / Unclear / Missing points, client questions and version choices.

## Run
Deploy on Vercel and set the environment variable GEMINI_API_KEY (optional: GEMINI_MODEL). Without a key, or if AI fails, keyword analysis is used.

## Features
Original request shown, quoted evidence, vague-word flags, prioritised questions, 2-3 version cards, editable brief and checklist, copy buttons, client answers that update the brief, agreement progress and highlighted original request.

## How it works
HTML, CSS, JavaScript and a Node serverless function (api/ai.js) calling the Gemini API. Emails and phone numbers are masked, and AI quotes not found in the request are rejected. Versions come from templates.

## Changes from the Round 1 plan
Node on Vercel instead of Python/Flask on Render; no SQLite, so nothing is stored.

## Known limits
English, websites only. AI and keyword rules can miss or misread phrasing, so review every label. Nothing is saved after refresh.

## Round 3 improvements
1. Kannada and Hindi requests.
2. Detect contradicting requirements.
3. Compare later client messages with the agreed brief to flag new work.

## Disclosure
Code and plan were drafted with an AI assistant (Claude).
