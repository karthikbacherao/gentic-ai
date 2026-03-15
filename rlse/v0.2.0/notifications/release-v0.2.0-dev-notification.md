# Release v0.2.0 — DEV notification (draft)

**Subject:** `[Release] v0.2.0 deployed to production`

**To:** DEV EMAIL group(s) (e.g. from `DEV_EMAIL_GROUP` or repo config)

---

**Version:** v0.2.0  
**Environment:** production  
**Date:** 2026-03-15

**Summary (customer-friendly):**  
Askable v0.2.0 is now live. This release brings handoff to your human agents with smarter routing and pre-call context, voice-powered lead and data collection, LeadsQual and PreSales flows, and voice forms you can embed on your site. E-commerce by voice (product discovery and cart) and conversation summaries sent only to the admins you choose are included. Website voice sessions are more reliable thanks to improved timeouts and session handling. Widget improvements include embeddable voice, basic analytics, and better compatibility with strict site security (CSP).

**Features and fixes (short):**
- Handoff to human agents with dynamic phone selection and pre-call summaries
- Leads and customer data collection (website and phone)
- LeadsQual and PreSales agent flows
- Voice forms (embed and submit by voice)
- Basic e-commerce by voice (discover products, add to cart)
- Conversation summary emails only to configured admins
- Website voice reliability fix (session timeouts, no more hanging)
- Embeddable voice widget, widget analytics, CSP-hardened audio

**Links:**
- Internal release notes: `rlse/v0.2.0/release-notes-internal.md`
- Public release notes: `rlse/release-notes.md`
- Master release doc: `rlse/v0.2.0/rlse-doc.md`
- Test results: `apps/askable/test-results/v0.2.0/` (test-run.log, Playwright report)

**Rollback:** Revert to previous deployment; point widget to `public/versions/v0.2.0/` or earlier if needed. No new DB migrations in this deploy.

---

**To send via API (when app is running):**

```bash
curl -X POST "https://localhost:3000/api/release-notification/production" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" \
  -d '{
    "version": "v0.2.0",
    "environment": "production",
    "summary": "Askable v0.2.0 is now live. This release brings handoff to your human agents with smarter routing and pre-call context, voice-powered lead and data collection, LeadsQual and PreSales flows, and voice forms you can embed on your site. E-commerce by voice and conversation summaries for configured admins are included. Website voice sessions are more reliable; widget improvements include embeddable voice, basic analytics, and CSP-friendly audio.",
    "featuresAndFixes": [
      "Handoff to human agents with dynamic phone selection and pre-call summaries",
      "Leads and customer data collection (website and phone)",
      "LeadsQual and PreSales agent flows",
      "Voice forms (embed and submit by voice)",
      "Basic e-commerce by voice (discover products, add to cart)",
      "Conversation summary emails only to configured admins",
      "Website voice reliability fix (session timeouts)",
      "Embeddable voice widget, widget analytics, CSP-hardened audio"
    ],
    "links": [
      {"label": "Internal release notes", "url": "rlse/v0.2.0/release-notes-internal.md"},
      {"label": "Public release notes", "url": "rlse/release-notes.md"},
      {"label": "Health", "url": "https://your-app-url/api/health"}
    ],
    "rollbackReminder": "Revert to previous deployment; point widget to public/versions/v0.2.0/ or earlier if needed. No new DB migrations."
  }'
```

Replace `https://your-app-url` with your production health URL if needed.
