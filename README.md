# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/zetsuryu/iban-bulk-validator-dec17/rank.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/zetsuryu/iban-bulk-validator-dec17/reward.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun bounty
[Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9).

`main.ts` (Node.js 22, standard library only) reads the single input file
from `MAKEFUN_INPUT_DIR` (fallback `/input`) and writes one answer line per
input line to `MAKEFUN_OUTPUT_DIR` (fallback `/output`), with the `.in`
extension replaced by `.out`. Each line is validated as an IBAN: spaces are
removed, the rest upper-cased, and the line is valid when it starts with two
ASCII letters, is 15–34 characters, matches `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`,
and the rearranged number (first four characters moved to the end, letters
as 10–35) is 1 mod 97.

## Approach

One pass over the input bytes into a preallocated output buffer — no
per-line strings, regex, or BigInt. A 256-entry table packs each byte's
checksum step (multiplier and value); letters multiply by 3 instead of 100
because 100 ≡ 3 (mod 97), so the accumulator grows slowly and the mod-97
reduction can be deferred until it passes 10^14. The head (country code and
check digits) is folded in algebraically at the end of the line: the
rearranged number is `body * 10^6 + head`, and 10^6 mod 97 = 27. Lines that
are decided early (fewer than two leading letters, a bad character, or a
35th character) skip straight to the next line end.
