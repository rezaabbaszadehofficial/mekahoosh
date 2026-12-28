import csv from "./motors.csv?raw";
const rows = csv
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((row) => {
    const [part, t, v, y] = row.split(",");
    return { part, t: +t, v: +v, y: +y };
  });
export const train = rows.filter((x) => x.part === "train");
export const check = rows.filter((x) => x.part === "validation");
export function votesFor(p: { t: number; v: number }, n: number) {
  const distance = (a: typeof p) =>
    Math.hypot((a.t - p.t) / 50, (a.v - p.v) / 5);
  return train
    .slice()
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, n)
    .reduce((sum, x) => sum + x.y, 0);
}
