# Staging regression vs release-perf-baseline

- Baseline: `/Users/karthikabacherao/work/gentic-app-base-2/rlse/v0.3.0/perf/production-baselines/release-perf-baseline.json`
- Current run: `/Users/karthikabacherao/work/gentic-app-base-2/apps/askable/test-results/staging-perf/staging-1775372590805`
- Threshold: p95 regression > 25%

## Result

- FAIL: 4 metric(s) regressed

## Regressions

| Metric | baseline p95 | current p95 | delta % |
|---|---:|---:|---:|
| upstream.model.connect.ms | 64.3 | 925.0 | 1338.6% |
| upstream.model.response.ms | 7018.2 | 8914.4 | 27.0% |
| conversation.response.vad_complete_to_first_audio.ms | 7220.2 | 9188.1 | 27.3% |
| conversation.response.normal.ms | 7220.2 | 9188.1 | 27.3% |
