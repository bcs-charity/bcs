# Wizard translation comparison — execution protocol

Prompt with all draft strings: docs/wizard-translation-review-prompt.md (pushed 0cab02b).

## 1 Grok Expert (phone or PC browser, Grok has GitHub+Drive)
Ask Grok Expert to read bcs-charity/bcs docs/wizard-translation-review-prompt.md via GitHub connector, review, save full output Drive Friggle > Testing > External LLM returns / Grok_BCS_wizard_translation_review_2026-12-25.md, summarise counts in chat.

## 2 GPT Thinking (phone browser, plus > Extended/Thinking if offered)
Paste prompt file contents (or GitHub link if @github available), same rules, save/return corrections table only.

## 3 Google Translate comparator (not authority)
Paste numbered English block below into translate.google.com for ro/gu/pa/ta/ur/pl/ar, record output per key, compare against draft. Reject added claims, gendered/informal forms, reversed privacy/safeguarding meaning (known Tamil risk).

## Acceptance rule
Apply correction only if Grok+GPT agree, or one flags high-severity safety/meaning error confirmed against English source, or Google output exposes clear draft error. Keep portal-established terminology (callback form, drop-in groups, no translators, support in English). Draft-labelled, native-speaker-not-checked remains.

## English numbered block for Google Translate

1. [back] Back
2. [call] Call us
3. [checkGroup] Call to check the next group
4. [choices] Your choices — only on this page
5. [draft] Draft translation — please tell us if anything is unclear.
6. [endChild] Help for a child or young person
7. [endChildBody] Tell us the child’s age and school area in the callback form, and we will explain what is possible for the child, parents and schools.
8. [endGroup] Drop-in groups
9. [endGroupBody] Groups are free and you can just turn up — no booking. Dates can change, so please call to check the next group near you.
10. [endHuman] Talk to a person
11. [endHumanBody] You do not need the right words. Call us during office hours, or ask for a callback below and we will listen first.
12. [endPractical] Practical first steps
13. [endPracticalBody] You do not have to do everything at once. The practical steps on this page may help, and you can also ask us for a callback.
14. [endRefer] Referring someone else
15. [endReferBody] Please ask the person first and get their consent, unless there is a safeguarding concern. Then call or email us and tell us whether it is urgent.
16. [endTalk] Talk to someone
17. [endTalkBody] You can call us, or ask for a callback using the form below. We will listen first and explain the options. Support is in English and we do not have translators.
18. [goForm] Go to the callback form
19. [human] Talk to a person instead
20. [intro] Answer two short questions. Your answers stay on this page — they are not stored or sent. This only signposts options; it does not decide eligibility or urgency.
21. [none] None of these / not sure
22. [of] of
23. [q1] Who is this help for?
24. [q2] What would help most now?
25. [restart] Start again
26. [start] Start
27. [step] Step
28. [title] Get help finding support
29. [urgent] I need urgent help now
