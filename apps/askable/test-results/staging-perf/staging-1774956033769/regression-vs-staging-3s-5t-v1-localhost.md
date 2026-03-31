# Staging regression vs staging-3s-5t-v1-localhost

- Baseline: `/Users/karthikabacherao/work/gentic-app-base-2/apps/askable/test-results/staging-perf/baselines/staging-3s-5t-v1-localhost.json`
- Current run: `/Users/karthikabacherao/work/gentic-app-base-2/apps/askable/test-results/staging-perf/staging-1774956033769`
- Threshold: p95 regression > 5%

## Result

- FAIL: 3 metric(s) regressed

## Regressions

| Metric | baseline p95 | current p95 | delta % |
|---|---:|---:|---:|
| upstream.model.response.ms | 8443.4 | 10060.0 | 19.1% |
| conversation.response.vad_complete_to_first_audio.ms | 8647.8 | 10658.6 | 23.3% |
| conversation.response.normal.ms | 8647.8 | 10658.6 | 23.3% |
