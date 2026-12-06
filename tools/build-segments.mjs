// Builds public/film/segments.json from the edit list below.
// `dur: "probe"` reads the frame count of the file with ffprobe. `from` is computed (relative to the film body,
// i.e. after the intro). Run: node tools/build-segments.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const PUB = new URL("../public/", import.meta.url).pathname;
const probe = (src) => {
  const out = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", PUB + src]).toString().trim();
  return parseInt(out, 10);
};

const INTRO = { src: "film/intro.mp4", dur: "probe" };
// [id, src, startFrom, dur, kind]
const LIST = [
  ["trailer", "film/trailer.mp4", 0, 954, "trailer"],
  ["b03", "film/b03.mp4", 0, "probe", "talk"],
  ["vo06", "film/vo06.mp4", 0, 324, "talk"],
  ["b07a", "film/b07.mp4", 0, 642, "talk"], // pause after "…a p-median problem"
  ["insPM", "film/ins_pmedian.mp4", 0, "probe", "insert"],
  ["b07b", "film/b07.mp4", 642, 1155 - 642, "talk"], // b07.mp4 is 1155 frames
  ["b08", "film/b08.mp4", 0, 863, "talk"],
  ["b10", "film/b10.mp4", 0, 884, "talk"],
  ["vo12", "film/vo12.mp4", 0, 401, "talk"],
  ["vo13a", "film/vo13.mp4", 0, 346, "talk"], // pause after "…from a full spot to an empty spot."
  ["insMCF", "film/ins_mcf.mp4", 0, "probe", "insert"],
  ["vo13b", "film/vo13.mp4", 346, 683 - 346, "talk"],
  ["b14a", "film/b14a.mp4", 0, 497, "talk"], // b14 v2: 36-frame pause after "…based on real data." for the slower QR scan
  ["vo16", "film/vo16.mp4", 0, 470, "talk"],
  ["b14b", "film/b14b.mp4", 497, 700 - 497, "talk"], // b14.mp4 is 700 frames
  ["vo18", "film/vo18.mp4", 0, 561, "closing"],
  ["team", "film/team.mp4", 0, "probe", "talk"],
];

let from = 0;
const segments = LIST.map(([id, src, startFrom, dur, kind]) => {
  const d = dur === "probe" ? probe(src) - startFrom : dur;
  const s = { id, src, startFrom, from, dur: d, kind };
  from += d;
  return s;
});
const intro = { src: INTRO.src, dur: INTRO.dur === "probe" ? probe(INTRO.src) : INTRO.dur };
writeFileSync(PUB + "film/segments.json", JSON.stringify({ intro, segments, total: from }, null, 1));
console.log(`intro ${intro.dur} + body ${from} = ${intro.dur + from} frames (${((intro.dur + from) / 30).toFixed(1)} s)`);
for (const s of segments) console.log(s.id.padEnd(8), String(s.from).padStart(5), String(s.dur).padStart(5), s.kind);
