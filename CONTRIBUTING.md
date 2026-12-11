# Contributing

Thank you for helping. Teachers, parents, curriculum specialists and developers are all welcome.

## Ways to help

- **Report a wrong answer or unclear question.** Use the [content error form](https://github.com/taleemsquare/k12-learning-tools/issues/new?template=content-error.yml) and include the question ID (shown in the widget or under the worksheet title).
- **Review content as a teacher.** Pick an open [teacher review](https://github.com/taleemsquare/k12-learning-tools/issues?q=is%3Aissue+label%3Ateacher-review) issue. See [docs/teacher-review.md](docs/teacher-review.md).
- **Add a topic, passage or widget.** Open an issue first so we can agree on scope.
- **Improve accessibility, translations or docs.**

## Development setup

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm dev        # the demo site
```

Node.js 20.19 or later and pnpm 10 are required.

## Rules for code

- TypeScript, strict mode. No runtime dependencies unless there is a strong reason (only `pdf-lib` today).
- No network requests, cookies, analytics or tracking code in any package.
- Pure functions where possible. Generators must be deterministic for a given seed.
- Every new math topic needs: a generator for all three levels, worked solutions, and a passing run of the generator test (1,200 questions). Arithmetic prompts should be checkable by the independent evaluator.
- Every new widget needs labelled controls, keyboard support, visible focus, `prefers-reduced-motion` support and a test.
- Run `pnpm check` before opening a pull request.

## Rules for content

- **Original content only.** Do not paste text from textbooks, tests, websites or official curriculum documents. You may refer to standard codes (for example `5.NF`) and year levels.
- Passages and questions are licensed CC BY 4.0 when merged. By contributing, you confirm you wrote them or have the right to license them this way.
- No personal data, real children's names, or photographs of children.
- Keep language plain and inclusive, and avoid cultural or regional assumptions where possible.

## Pull requests

1. Fork the repository and create a branch.
2. Make your change with tests.
3. Run `pnpm check`.
4. Open a pull request using the template. A maintainer will review it; content changes also need a teacher review.

By contributing you agree that your code is licensed under the MIT licence and your educational content under CC BY 4.0.
