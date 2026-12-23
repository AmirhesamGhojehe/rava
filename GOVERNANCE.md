# How Rava makes decisions

Rava is an open, founder-led project. The owner of the official repository is the founder and sole lead maintainer.

Anyone may propose a design, fork the code, submit a patch, try a change in a classroom, or review somebody else’s work. A useful contribution can be a three-line example that made an explanation hard to understand.

| Decision | Who contributes | Who decides |
| --- | --- | --- |
| Bug report or example | Anyone can reproduce it or write a test | The lead maintainer accepts or closes the change |
| New syntax, a breaking change or an interpretation rule | Anyone can submit examples, alternatives and objections | The lead maintainer records the decision and rationale |
| Official main branch | Contributors submit pull requests and review patches | The lead maintainer merges accepted work |
| Release, roadmap, commit rights and project rules | The community can propose changes | The founder makes the final decision |

## Review process

1. Start a discussion in an issue for changes that affect existing programs. A small bug fix may start as a pull request.
2. Share a runnable example, the expected outcome and a compatibility note. Discuss alternatives in public. Write in Persian or English.
3. Keep the patch focused and provide tests. Reviewers can ask for changes or recommend acceptance.
4. The lead maintainer decides to accept, revise, defer or decline, giving the reason. Record decisions about semantics in [the log](docs/DECISIONS.md). A popular proposal or a passing test run alone does not merge code.
5. The lead maintainer publishes release notes and an official version after reviewing the changes.

People can build and distribute forks under the project license. A fork has its own direction. Only changes accepted by the founder are part of official Rava.

## Repository access

Contributors work through forks. The founder initially retains write and release access. When configuring the official repository, add the founder’s verified GitHub username to .github/CODEOWNERS to request reviews. Access control is configured separately on GitHub. If additional people receive write access later, the owner should first verify main-branch rules and code-owner approval requirements. Any delegation must be recorded here along with its scope.

Automated tools can prepare patches and test reports. A human maintainer is responsible for review, merge and release decisions.
