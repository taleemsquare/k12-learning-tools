# Security policy

## Supported versions

The latest minor release of each package receives security fixes.

## Reporting a vulnerability

Please **do not** open a public issue for security problems. Use GitHub's private
[security advisory form](https://github.com/taleemsquare/k12-learning-tools/security/advisories/new) instead.

Include what is affected, how to reproduce it and the impact you expect. We aim to acknowledge a report within
5 working days and to agree a fix and disclosure date with you.

## Scope

In scope: the packages in this repository, the CDN bundle and the demo site. For example, script injection through
widget attributes, unsafe HTML in rendered worksheets or reports, or any way to make a widget send data off the device.

Out of scope: third-party sites that embed the widgets, and taleemsquare.com itself (report those to the site owner).

## Our practices

- Every widget escapes text before it reaches the page and accepts only `https:` links where links are configurable.
- No package makes network requests.
- Dependencies are kept to a minimum and checked weekly by Dependabot and on every pull request by `pnpm audit`.
- From v0.1.1, GitHub Actions stages each release on npm through trusted publishing (no stored tokens), and a maintainer approves it with two-factor authentication before it goes live, with provenance. The first release (v0.1.0) was published once by a maintainer, with two-factor authentication, to create the packages.
