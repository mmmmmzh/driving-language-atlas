# Reference fact108

Independent frozen-weight experiment: original T0 (`B`) versus only the old G1 scalar reference fact (`F`). Both retain the exact original faster/slower action sentences. Both neutral inputs have no added pace, match, or KEEP instruction. F's four seconds describe its historical reference horizon, not an action deadline or exact target.

The 108 fresh student generations use the fixed six scenes and three inherited seeds, old scope108 T0-neutral reference predictions, original 18 nonempty shared hints, same observed images and student parameters. New teacher/API calls and geometry edits are zero.

Root-controlled deployment commands in the existing student environment:

```text
python run_fact.py freeze --old-run archive/student_scope108_20261107/results/scope108
python run_fact.py all
```

Default output: `results/fact108`. Freeze performs CPU official processor/tokenizer checks only. `all` verifies the freeze before loading one model. First smoke6 is included in108. After the four fixed focus scenes72, the same model process waits for root's `release_remaining.json` with `release_remaining: true` and the exact `student_input_lock_sha256`; then it runs the fixed remaining36. No quality-based selection or redraw occurs.

Local mock checks: `python -m unittest discover -s tests -v`. No weights, API, simulator, scorer subprocess or remote access are invoked by the mocks.

Source identity includes root Python, README, PROTOCOL, inherited manifest, tests and inherited RSI Python files. Analysis/audits belong outside this runtime. Never add or edit source after freeze/launch.
