# Privacy and child safety

These tools are designed to be used by children, so they collect nothing.

- **No network requests.** No package or widget calls any server. The CDN bundle is static files; once loaded, everything runs on the device.
- **No cookies, analytics, fingerprinting or advertising.**
- **No personal data asked for.** Skills checks and reports work without a name; reports say "Your child" unless a label is passed in code.
- **Local storage:** only `<ts-multiplication-practice>` saves practice counts, in the browser's `localStorage` under `ts-multiplication-progress-v1`, with a "Clear my progress" button. Nothing else is stored.
- **Downloads** (PDF worksheets, CSV plans, calendar files, HTML reports) are created in the browser and saved by the user.
- **Attribution link.** The optional "Free learning tools by TaleemSquare" link opens taleemsquare.com in a new tab with campaign tags (`utm_source=widget`, `utm_medium=referral`, `utm_campaign=opensource_widgets`, `utm_content=<widget>`). It contains no data about the user. Set `attribution="off"` to remove it.

## Your obligations

If you deploy these tools on a site used by children, you are responsible for your own site's privacy notice and for laws such as COPPA (US), the UK Age Appropriate Design Code and GDPR. This project has not had a legal compliance review and makes no claim of compliance.
