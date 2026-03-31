# Staging regression vs release-perf-baseline

- Baseline: `/Users/karthikabacherao/work/gentic-app-base-2/rlse/v0.3.0/perf/production-baselines/release-perf-baseline.json`
- Current run: `/Users/karthikabacherao/work/gentic-app-base-2/apps/askable/test-results/staging-perf/staging-1774962677934`
- Threshold: p95 regression > 25%

## Result

- FAIL: 4 metric(s) regressed

## Regressions

| Metric | baseline p95 | current p95 | delta % |
|---|---:|---:|---:|
| l1.api.entry_to_session_ready.ms | 4413.5 | 6483.7 | 46.9% |
| upstream.model.response.ms | 7018.2 | 11221.4 | 59.9% |
| conversation.response.vad_complete_to_first_audio.ms | 7220.2 | 11390.1 | 57.8% |
| conversation.response.normal.ms | 7220.2 | 11390.1 | 57.8% |
