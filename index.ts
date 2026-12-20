// Exdate apply checks for calendar files (typescript, single file, no dependencies)
import { readFileSync } from "node:fs";

export interface Finding {
  line: number;
  uid: string;
  message: string;
}

interface Prop {
  name: string;
  params: string;
  value: string;
  line: number;
}

/** Undo RFC 5545 folding: a physical line starting with space or tab continues the previous one. */
function unfold(text: string): Prop[] {
  const logical: { text: string; line: number }[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    if (/^[ \t]/.test(raw) && logical.length > 0) logical[logical.length - 1].text += raw.slice(1);
    else logical.push({ text: raw, line: i + 1 });
  });
  const props: Prop[] = [];
  for (const l of logical) {
    let inQuote = false;
    let colon = -1;
    for (let i = 0; i < l.text.length; i++) {
      const ch = l.text[i];
      if (ch === '"') inQuote = !inQuote;
      else if (ch === ":" && !inQuote) {
        colon = i;
        break;
      }
    }
    if (colon < 0) continue;
    const head = l.text.slice(0, colon);
    const semi = head.indexOf(";");
    props.push({
      name: (semi < 0 ? head : head.slice(0, semi)).toUpperCase(),
      params: semi < 0 ? "" : head.slice(semi + 1).toUpperCase(),
      value: l.text.slice(colon + 1),
      line: l.line,
    });
  }
  return props;
}

function isDateOnly(p: Prop): boolean {
  return p.params.includes("VALUE=DATE") && !p.params.includes("VALUE=DATE-TIME")
    ? true
    : /^\d{8}(,\d{8})*$/.test(p.value);
}

export function check(text: string, stopAtFirst = false): Finding[] {
  const findings: Finding[] = [];
  let depth = 0;
  let event: Prop[] | undefined;
  for (const p of unfold(text)) {
    if (p.name === "BEGIN") {
      if (p.value.toUpperCase() === "VEVENT") event = [];
      else if (event) depth++;
    } else if (p.name === "END") {
      if (p.value.toUpperCase() === "VEVENT" && event) {
        const uid = event.find((e) => e.name === "UID")?.value ?? "(no UID)";
        const dtstart = event.find((e) => e.name === "DTSTART");
        const hasRule = event.some((e) => e.name === "RRULE");
        for (const ex of event.filter((e) => e.name === "EXDATE")) {
          if (!hasRule) {
            findings.push({ line: ex.line, uid, message: "EXDATE in an event with no RRULE excludes nothing" });
          } else if (dtstart && isDateOnly(dtstart) !== isDateOnly(ex)) {
            const want = isDateOnly(dtstart) ? "DATE" : "DATE-TIME";
            findings.push({ line: ex.line, uid, message: `EXDATE value type does not match DTSTART (${want})` });
          }
        }
        event = undefined;
        depth = 0;
      } else if (event) depth--;
    } else if (event && depth === 0) {
      event.push(p);
    }
    if (stopAtFirst && findings.length > 0) break;
  }
  return findings;
}

export function run(args: string[]): number {
  let source: string | undefined;
  let stop = false;
  for (const a of args) {
    if (a === "--from-stdin") source = "-";
    else if (a === "--stop") stop = true;
    else if (a === "-" || !a.startsWith("--")) source = a;
  }
  if (source === undefined) {
    console.error("vutup: no input file given");
    return 2;
  }
  let text: string;
  try {
    text = readFileSync(source === "-" ? 0 : source, "utf8");
  } catch {
    console.error(`vutup: cannot read ${source}`);
    return 2;
  }
  const findings = check(text, stop);
  for (const f of findings) console.log(`${source}:${f.line}: ${f.message} [${f.uid}]`);
  return findings.length > 0 ? 1 : 0;
}
