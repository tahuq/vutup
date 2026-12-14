# vutup

vutup exists because exdate apply on calendar files kept going wrong in our scripts.

Exdate apply checks for calendar files (typescript, single file, no dependencies)

## Documentation

- [Usage](./USAGE.md)
- [Design](./DESIGN.md)
- [Releases](https://github.com/tahuq/vutup/releases)
- [Wiki](https://github.com/tahuq/vutup/wiki)

## The problem

Edge cases drive this project. Example one: all-day events use DATE values, not midnight date-times. Example two: exceptions to a recurrence are stored as separate RECURRENCE-ID events.

## Quick start

```sh
npx vutup sample.ical
```

From code:

```ts
import { run } from "./index";

process.exitCode = run(["--json", "sample.ical"]);
```

Returns 0 if nothing was found, 1 if any check failed, 2 if the input could not be read.

## Checks

- VTIMEZONE blocks can disagree with the current IANA rules.
- UID collisions make clients merge unrelated events.
- Lines longer than 75 octets must be folded.

## Setup

```sh
npm install github:tahuq/vutup
```

Zero dependencies; requires Node 20 or newer.

## Command-line options

| Option | Effect |
|---|---|
| `--stop` | halt after the first failing check |
| `--json` | emit a JSON array of findings |
| `--first N` | check only the first N events |
| `--from-stdin` | take input on standard input |
| `--apply` | write fixes to a new file |

## Not supported

Regional variants are recognised but not normalised.

## Reporting issues

Please paste the exact input; most bugs are edge cases.

## Reference

All-day events use DATE values, not midnight date-times. Exceptions to a recurrence are stored as separate RECURRENCE-ID events. VTIMEZONE blocks can disagree with the current IANA rules. UID collisions make clients merge unrelated events. Lines longer than 75 octets must be folded. Recurrence rules with time zones expand differently across DST changes.

## Example run

```
[OK] vutup event=1 all-day events use DATE values, not midnight date-times
[FIXABLE] vutup event=2 exceptions to a recurrence are stored as separate RECURRENCE
[WARN] vutup event=3 VTIMEZONE blocks can disagree with the current IANA rules
[FIXABLE] vutup event=4 UID collisions make clients merge unrelated events
```

## How it is tested

Tests run every check against small inputs and compare the result with a golden file. Regressions get a new golden file.

## Principles

Results on stdout, errors on stderr. Unclear input is flagged rather than interpreted. Fails closed; options open it up.

## Releases

- 0.1.0 published as a GitHub release.
