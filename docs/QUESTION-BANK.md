# Procedure checkpoint question bank

The existing midpoint checkpoint now draws **one of 11 questions** per attempt:
the original final-traffic-call question plus ten new questions. Selection occurs
once when a run starts, using `Math.random()`. Retry/reset chooses uniformly from
the other ten items, preventing an immediate repeat within the session. A full
page reload starts a new session and can happen to choose the same question.
Questions do not reshuffle during flight, feedback, or rendering.

Each item has four answers, one correct index, and feedback for every choice.
The dialog uses the selected title, prompt, choices, note, answer key, and
explanations. Incorrect feedback names the correct letter dynamically. Correct
answers are spread across A, B, C, and D. Trigger distance, physics pause, input
blocking, one response per attempt, Continue, and landing evaluation are retained.
Only one question appears per run; this is not a multi-question exam.

## Content and sources

| ID | Topic | Basis |
| --- | --- | --- |
| final-traffic-call | Original final self-announcement | FAA AIM 4-1-9 |
| published-ctaf | Airport-specific advisory frequency | FAA AIM 4-1-9 |
| quiet-frequency | Radio silence does not prove clear traffic | FAA AIM 4-1-9; radio calls complement visual awareness |
| occupied-runway | Unsafe landing with occupied runway | FAA Fly Safe go-around guidance |
| unstable-approach | Timely go-around decision | FAA Fly Safe go-around guidance |
| stall-angle-of-attack | Reduce excessive AOA | FAA Airplane Flying Handbook, Chapter 5 |
| sim-flap-guard | Extension blocked above 85 KIAS | `AircraftStore.flaps`; simulator guard only |
| sim-checklist-credit | Physical use plus manual confirmation | `AircraftStore.recordPhysicalInteraction` and `verify` |
| sim-fuel-off | OFF removes selected fuel availability/power | `FlightPhysics.stepFlight` |
| sim-carb-heat | Small modeled power penalty, no ice model | `FlightPhysics.stepFlight` |
| sim-rollout | Touchdown plus controlled rollout | `LandingEvaluation` |

References checked on 2026-11-30:

- [FAA AIM, Chapter 4 Section 1, paragraph 4-1-9](https://www.faa.gov/air_traffic/publications/aim_html/chap4_section_1.html).
- [FAA Fly Safe: Prevent Loss of Control Accidents](https://www.faa.gov/newsroom/fly-safe-prevent-loss-control-accidents-35).
- [FAA Airplane Flying Handbook, Chapter 5](https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/airplane_handbook/06_afh_ch5.pdf).

The new wording is original educational paraphrase. Conceptual go-around items
do not add an automated go-around procedure, scoring mode, or traffic collision
model. Simulator-specific thresholds/behaviors are labeled accordingly and do
not replace a real aircraft's POH or instructor guidance. No radio tuning system,
network calls, question service, dependency, or analytics was added.

## Validation

`npm test` covers all 11 items and all 44 answer paths, invalid/repeated answers,
selection stability, every allowed next-question selection, reset during both
question and feedback, and the retained pause/Continue behavior. The development
fixture `tests/question-bank.html` exercises the actual dialog without waiting
for a complete flight. It is not a production application entry point.
