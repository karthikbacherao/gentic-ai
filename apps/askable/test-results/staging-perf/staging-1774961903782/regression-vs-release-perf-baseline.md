# Staging regression vs release-perf-baseline

- Baseline: `/Users/karthikabacherao/work/gentic-app-base-2/rlse/v0.3.0/perf/production-baselines/release-perf-baseline.json`
- Current run: `/Users/karthikabacherao/work/gentic-app-base-2/apps/askable/test-results/staging-perf/staging-1774961903782`
- Threshold: p95 regression > 15%

## Result

- FAIL: 3 metric(s) regressed

## Regressions

| Metric | baseline p95 | current p95 | delta % |
|---|---:|---:|---:|
| upstream.model.response.ms | 7018.2 | 8118.5 | 15.7% |
| conversation.response.vad_complete_to_first_audio.ms | 7220.2 | 8325.9 | 15.3% |
| conversation.response.normal.ms | 7220.2 | 8325.9 | 15.3% |
