# Feature AS-AVATAR-1: Askable Avatars (Protoface)

**Version:** v0.future (backlog candidate)  
**Status:** <span style="color:#e67700">**Phase 1 in progress / largely complete**</span> — Phases 2–3 not started  
**Last updated:** 2026-07-29  
**Design doc:** [design-docs/feature-as-avatar-protoface-design.md](./design-docs/feature-as-avatar-protoface-design.md)  
**External docs:** [Protoface API](https://docs.protoface.com) · [More integrations](https://docs.protoface.com/guides/more-integrations)

## Summary

Ship **Askable Avatars**: real-time talking avatars for Askable voice agents via **Protoface**. Askable remains the voice AI (mic → Gemini Live → agent PCM). Protoface renders a customer or stock avatar from that audio (lipsync + video). Voice-only agents stay the default; avatar is an explicit agent/config choice once Phase 2 lands.

## Implementation status

| Phase | Scope | Status |
|-------|--------|--------|
| 1 | Dev preview at `/dev/avatar/[agentId]`; Pipecat WebSocket relay; `askable-ws` audio hooks; shared default avatar | **Done** (dev demo) |
| 2 | Product feature: photo → avatar, link agent ↔ avatar id, dashboard + DB/config, scripts & docs for voice-only vs avatar | Not started |
| 3 | Official Protoface “Askable” integration listing (starter / guide for their site) | Not started |

## Acceptance criteria (high level)

1. Dev preview: talk to an Askable agent with a Protoface avatar on `/dev/avatar/[agentId]` without breaking voice-only widgets. — **Met (Phase 1)**
2. Operators can create an avatar from a photo, attach it to an agent, and enable/disable avatar in dashboard/config. — Phase 2
3. Scripts and docs clearly distinguish voice-only vs avatar agent setup. — Phase 2
4. Askable appears on Protoface’s integrations list with a maintained quickstart. — Phase 3

## Environment (Phase 1)

| Variable | Purpose |
|----------|---------|
| `PROTOFACE_API_KEY` | Server-side Protoface API auth |
| `PROTOFACE_DEFAULT_AVATAR_ID` | Shared `av_…` id for all Phase 1 demos |
| `ENABLE_PROTOFACE_DEV_DEMO` | Optional; allow demo API in production-like envs |

## Quick start (Phase 1)

```bash
cd apps/askable

# Optional: create a custom avatar from a portrait
npm run avatar:create -- --image /path/to/portrait.jpg --name "Sales Avatar"
# → set PROTOFACE_DEFAULT_AVATAR_ID=av_… in .env.development

npm run dev
# Open http://localhost:3000/dev/avatar/askable-sales  (or your agent id)
```
