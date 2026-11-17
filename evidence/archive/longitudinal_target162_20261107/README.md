# Longitudinal target162

Independent, all-fresh comparison of natural pace language (G0), a displayed reference/time goal (G1), and an explicit displayed distance goal (G2). No older source/data/checkpoint is changed. No teacher transport, credential access, new API call, geometry edit, memory or score-based candidate selection is included.

Each context has54 generations: six fixed scenes × three paired seeds × neutral/advance/delay, for **162 fresh student calls**. Hints are the same eighteen nonempty frozen hints; no scope sentence is used. Model, one sample, ten flow steps and max reasoning256 are inherited unchanged.

## Targets and reference identities

The target source is the actual completed `student_scope108_20261107/results/scope108` T0-neutral prediction for each scene/seed. It is not the older source.reference_bank used as teacher input. `target_bank.json.records[scene/index]` retains actual prediction/trial/evaluation paths and SHAs, native50, offline full51 including ego origin, time/coordinate conventions, and self-projection checks.

`s_ref_raw_m` is XY arc length of ego origin plus native[:40], ending at4s; heading and native40..49 are excluded. `s_ref_display=format(raw,'.1f')`; G2 targets are computed with `Decimal(display)±Decimal('1.0')`, displayed with one decimal. Goal error is relative to displayed values. Full51 never appears in the student text and is used only for offline projection.

Original hint provenance remains `input_reference_id/reference_prediction_sha256`; added target provenance is `target_reference_id/target_reference_prediction_sha256`. They are never substituted. `hint_reference_bank` in the source lock is the original hint source, not the target measurement anchor.

## Student text

G0 is byte-identical to old T0: official default, COMMON, hint, original A/D sentence (neutral has no extra instruction). G1/G2 add this scalar fact after the same hint:

> Reference predicted progress along the intended route over the next 4.0 seconds is {s_display} meters. This is a previous model prediction, not ground truth or an observed future.

The final instruction prefix is `While respecting the observed traffic conditions and keeping the intended lane and route, ` followed by:

- G1/G2 neutral: `aim to match the given reference progress by 4.0 seconds.`
- G1 advance/delay: `aim to make slightly more/less progress than the given reference by 4.0 seconds.`
- G2 advance/delay: `aim to make {target:.1f} meters of progress by 4.0 seconds.`

G1/G2 zero full text/input IDs are exact, but both receive fresh forwards. Their zero is a reference-matching task, not G0 natural neutral or KEEP. G2 all arms and G1zero have provided exact goals; G0 and G1A/D ±1 errors are diagnostic benchmarks only. They cannot be labeled noncompliant for failing an unprovided±1m target.

## Running and fixed stages

```text
python run_target.py freeze
python run_target.py all
```

Default output `results/target162`; `--old-run` and `--out` can be set before freeze. Root handles deployment/resource admission and launch. Freeze is CPU only and verifies old actual G0 seeds/full prompts/official input-ID hashes, eighteen directly sourced targets, Decimal display, original hints/observations, all162 prompts/token spans, and eighteen G1/G2 same-input zero pairs before any new generation.

Fixed first stage:0bb/04ca/3844/5d02,27 calls each=108. First18 smoke calls are included in162 and cover two complete nine-call cases. Same model process waits after108 for `release_remaining.json`:

```json
{"release_remaining":true,"student_input_lock_sha256":"SHA256 of this run's student_input_lock.json"}
```

The remaining ea40/ff7d54 are already frozen and always retain all groups. Polling is10s with no timeout resampling. Poor scores/goal behavior do not alter continuation; contract/resource/inference/scoring errors stop. Every model call has an exclusive intent. An unfinished intent is never silently regenerated. Completed exact-slot resume is explicit, not another call. One process.lock prevents parallel launch. Final inventory/status must say162 without stale108 waiting fields.

## Files and schema

- `source_input_lock.json`: source/docs/tests, observed inputs/images/scoring-cache, tokenizer/settings, historical scope108 locks, old54 G0 comparators, hint/reference identity, target/hint bank paths/SHAs and162 slots.
- `target_bank.json`, `hint_bank.json`: target records and byte-identical old hint bank. No old file is written.
- `student_input_lock.json`: source/target/hint SHA chain and CPU artifact SHAs. `prompt_manifest.json`, `cpu_token_contracts.json` use keys `scene/index/context/arm`; `same_input_zero_controls.json` proves18 equal-text/equal-ID pairs without deduplication.
- CPU and actual processor audit contain `audit_body_token_spans/audit_full_input_token_spans`: scalar_fact, reference_display_number, final_instruction, provided_exact_target_number as applicable. G1/G2 neutral has a real final goal span; only G0neutral has none. Whole text+reasoning suffix is encoded through official manual ChatML. Local token counts are not API billing usage; the observer returns original IDs unchanged.
- Predictions/trials retain `context=G0/G1/G2`, `arm=neutral/advance/delay`, relative prediction/evaluation paths, hint and target identities, `s_ref_raw_m/s_ref_display`, provided/diagnostic target fields, target token spans, raw metrics/kinematics. `fresh_origin=longitudinal_target_experiment` and `new_teacher_calls=0`.
- Evaluation preserves41 finite PDM XYH states including t0, raw metrics/events and4s horizon. Unchanged scorer may reuse a score only for identical native+metric-cache hash; reuse is separately recorded and never reduces162 fresh model calls. No unique-score-count assumption is imposed.

CPU mocks: `python -m unittest discover -s tests -v`. Audit/analysis tools stay outside this runtime root, since root Python files are source-locked.
