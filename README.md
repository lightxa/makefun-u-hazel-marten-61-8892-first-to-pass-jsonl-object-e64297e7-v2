# JSONL object filter, byte for byte

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7.svg)](https://make.fun/)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/lightxa/makefun-u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7-v2/rank.svg)](https://make.fun/)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/lightxa/makefun-u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7-v2/reward.svg)](https://make.fun/)

A Node 22 program that filters a JSON Lines file down to the lines that
are JSON objects, unchanged and in order. Arrays, strings, numbers,
booleans, null, malformed JSON and blank lines are dropped.

## How it works

`main.ts` reads the `.in` file from the input directory
(`MAKEFUN_INPUT_DIR`, falling back to `/input`) as raw bytes and writes
the matching `.out` file to the output directory
(`MAKEFUN_OUTPUT_DIR`, falling back to `/output`). The answer file is
always written, even when it is empty.

- Lines end at an LF byte and nowhere else. The scan works on bytes, so
  a CR stays part of its line, spaces and tabs around an object are
  preserved, and a final line with no LF still counts.
- A line whose first character after JSON white space (space, tab, CR)
  is not `{` cannot be an object and is dropped without being decoded.
- Every remaining line is judged in full by `JSON.parse`, which takes
  exactly what the RFC 8259 grammar takes: duplicate keys, empty keys,
  `__proto__`, `1e400` and lone surrogate escapes pass; raw control
  characters in strings, bad escapes, trailing commas and anything
  after the object do not.
- Passing lines are copied from the original bytes, never
  re-serialised, each followed by one LF. White space, number forms,
  escapes, repeated keys and key order all survive unchanged.

## Running it

```sh
node main.ts
```

with the input and output directories set as above. No dependencies;
Node.js built-in modules only.

## Tests

Checked byte for byte against the kit's four public examples
(`ex1-brief`, `ex2-brief`, `ex3-corners`, `p1-practice`), plus
hand-written edge cases: an empty file, blank-only input, CRLF and
lone CRs, 1,000-deep nesting (sound, missing a brace, one brace too
many), a 1,000,000-byte line, non-JSON white space beside an object,
U+2028 inside a string, raw tabs in strings, and large number forms.
A synthetic 20,000,000-byte, 100,000-line file runs in well under a
second locally.

## Licence

MIT. See [LICENSE](LICENSE).
