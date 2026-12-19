# Security Policy

## Supported versions

Security fixes are applied to the default branch (`main`) of this repository.
Older tags are not maintained unless a release note says otherwise.

## Reporting a vulnerability

Please **do not** open a public GitHub issue for a suspected vulnerability.

Email [security@gentic.in](mailto:security@gentic.in) with:

- A description of the issue
- Steps to reproduce
- Affected component (app, package, widget, or API)
- Potential impact
- Any suggested fix

You should receive an acknowledgement within 48 hours.

Askable widget and session details also live in
[apps/askable/SECURITY.md](./apps/askable/SECURITY.md). Production hosts
(`*.gentic.in`) are operated separately from a local clone of this repository.

## Scope

In scope:

- Source code in this repository
- Default configuration that ships with the apps
- Documented local development flows

Out of scope:

- Denial-of-service testing against production
- Social engineering or physical attacks
- Vulnerabilities that exist only in third-party services (report those to
  the vendor)
- Findings that require already-compromised credentials you do not own

## Safe harbor

We will not pursue legal action against researchers who:

- Act in good faith
- Avoid accessing, modifying, or destroying data that is not their own
- Do not degrade production services
- Report the issue privately and allow a reasonable time to remediate

## Secrets

Never include live API keys, database URLs, or customer data in issues,
pull requests, or logs. If you find a committed secret, report it via
[security@gentic.in](mailto:security@gentic.in) rather than quoting the
value in public.
