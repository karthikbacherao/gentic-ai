# Staging regression vs release-perf-baseline

- Baseline: `/Users/karthikabacherao/work/gentic-app-base-2/rlse/v0.3.0/perf/production-baselines/release-perf-baseline.json`
- Current run: `/Users/karthikabacherao/work/gentic-app-base-2/apps/askable/test-results/staging-perf/staging-1775196142422`
- Threshold: p95 regression > 25%

## Result

- FAIL: 2 metric(s) regressed

## Regressions

| Metric | baseline p95 | current p95 | delta % |
|---|---:|---:|---:|
| l1.api.entry_to_session_ready.ms | 4413.5 | 9856.0 | 123.3% |
| api.entry_to_intro_audio_on_client.ms | 7721.6 | 13936.8 | 80.5% |
