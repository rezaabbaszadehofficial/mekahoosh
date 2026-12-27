import csv from "../motors.csv?raw";
export const GET = () =>
  new Response(csv, { headers: { "Content-Type": "text/csv" } });
