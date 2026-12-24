// JSONL object filter.
//
// Reads the single .in file handed to the program, keeps every line that
// is exactly one JSON object (RFC 8259), and writes those lines back
// byte for byte, each followed by one LF.
//
// A line ends at an LF byte and nowhere else, so the scan below works on
// raw bytes: a CR stays part of its line, spaces and tabs around an
// object stay in the output, and a final line with no LF still counts.
// JSON.parse decides whether a whole line is one JSON value; this file
// only adds the question of whether that value is an object.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LF: number = 0x0a;
const NEWLINE: Buffer = Buffer.from([LF]);

// A parsed value passes only when it is an object in the JSON sense:
// typeof says "object" for arrays and null as well, so both are
// excluded explicitly. Properties of the value are never inspected, so
// keys such as "__proto__" or "constructor" cannot change the answer.
function isJsonObject(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const SPACE: number = 0x20;
const TAB: number = 0x09;
const CR: number = 0x0d;
const OPEN_BRACE: number = 0x7b;

// True when the bytes of one line (without its LF) form a single JSON
// object. Malformed lines, blank lines, and every other JSON value
// return false instead of raising.
function lineIsObject(line: Buffer): boolean {
  // Cheap gate before decoding: after JSON white space (space, tab, CR;
  // an LF cannot occur inside a line) an object must open with a brace.
  // Arrays, strings, numbers, words, blank lines and lines led by some
  // other character that merely looks like white space all fail here
  // without being decoded or parsed. A line that passes the gate is
  // still judged in full by JSON.parse below.
  let i: number = 0;
  while (i < line.length) {
    const byte: number = line[i];
    if (byte !== SPACE && byte !== TAB && byte !== CR) {
      break;
    }
    i++;
  }
  if (i >= line.length || line[i] !== OPEN_BRACE) {
    return false;
  }

  let value: unknown;
  try {
    value = JSON.parse(line.toString("utf8"));
  } catch {
    return false;
  }
  return isJsonObject(value);
}

// Filter one input buffer down to the bytes of its passing lines, each
// followed by one LF. Passing lines are copied from the original bytes,
// never re-serialised, so white space, number forms, escapes, repeated
// keys and key order all survive unchanged.
function filterJsonl(data: Buffer): Buffer {
  const kept: Buffer[] = [];
  let keptBytes: number = 0;
  let start: number = 0;

  // Buffer.indexOf finds each LF natively instead of scanning every
  // byte in JavaScript, which matters at the 20,000,000-byte bound.
  for (;;) {
    const end: number = data.indexOf(LF, start);
    if (end === -1) {
      break;
    }
    const line: Buffer = data.subarray(start, end);
    if (lineIsObject(line)) {
      kept.push(line, NEWLINE);
      keptBytes += line.length + 1;
    }
    start = end + 1;
  }

  // A trailing chunk after the last LF is a line of its own. When the
  // file ends with an LF (or is empty) there is no such chunk, and no
  // extra empty line is invented.
  if (start < data.length) {
    const line: Buffer = data.subarray(start);
    if (lineIsObject(line)) {
      kept.push(line, NEWLINE);
      keptBytes += line.length + 1;
    }
  }

  return Buffer.concat(kept, keptBytes);
}

function main(): void {
  const inputDir: string = process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

  mkdirSync(outputDir, { recursive: true });

  const names: string[] = readdirSync(inputDir)
    .filter((name: string): boolean => name.endsWith(".in"))
    .sort();

  for (const name of names) {
    const data: Buffer = readFileSync(join(inputDir, name));
    const answer: Buffer = filterJsonl(data);
    // The answer file is written even when it is empty: no passing
    // line, and a 0-byte input, both mean an empty .out file.
    writeFileSync(join(outputDir, name.slice(0, -".in".length) + ".out"), answer);
  }
}

main();
