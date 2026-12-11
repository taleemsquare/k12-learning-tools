# Teacher review

Automated tests prove answers are mathematically correct. They cannot judge whether a passage suits a Grade 3 reader,
whether a word problem is clear, or whether a topic belongs in Year 5 in England. Teachers do.

## What needs review

- New or changed reading passages and questions
- Word lists, grammar items and spelling lists
- Curriculum placements and prerequisites
- Wording of worked solutions for a new topic

## How it works

1. A pull request that changes content gets the `needs-teacher-review` label (CI adds it when files under `packages/english-tools/src`, `packages/curriculum/src` or `packages/math-engine/src/questions/topics` change).
2. A reviewer opens the [teacher review form](https://github.com/taleemsquare/k12-learning-tools/issues/new?template=teacher-review.yml), names the item and grade, and checks: accuracy, clarity, age-appropriateness, cultural neutrality, and the curriculum fit for their country.
3. Comments go on the pull request. Content is merged after at least one teacher approval.
4. Reviewers are credited by GitHub handle in the release notes if they wish.

## Becoming a reviewer

Comment on any open `teacher-review` issue with the grades and countries you teach. No coding needed.
