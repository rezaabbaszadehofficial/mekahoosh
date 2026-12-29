const bench = document.getElementById("workshop");
if (bench) {
  const el = (id: string) => document.getElementById(id)!;
  type Sample = { id: number; votes: number; vibration: number; truth: number };
  const rows: Sample[] = JSON.parse(bench.dataset.cases!);
  const input = el("penalty") as HTMLInputElement;
  const fa = (n: number) => n.toLocaleString("fa");
  const names = ["قانون لرزش", "مدل با آستانهٔ ۵۰٪", "مدل با آستانهٔ ۴۰٪"];
  // The same pure function is serialized into the offline n8n Code node.
  function compare(data: Sample[], penalty: number) {
    return ["vibration", "knn50", "knn40"].map((method, index) => {
      const missed: number[] = [],
        extra: number[] = [];
      for (const row of data) {
        const flag =
          index === 0 ? row.vibration >= 3 : row.votes >= (index === 1 ? 3 : 2);
        if (row.truth && !flag) missed.push(row.id);
        if (!row.truth && flag) extra.push(row.id);
      }
      return {
        method,
        missed,
        extra,
        penalty,
        cost: penalty * missed.length + extra.length,
      };
    });
  }
  const describe = (r: ReturnType<typeof compare>[number]) =>
    fa(r.missed.length) + " پنهان · " + fa(r.extra.length) + " هشدار اشتباه";
  function render() {
    const p = input.valueAsNumber,
      reports = compare(rows, p);
    const costs = reports.map((r) => r.cost),
      best = Math.min(...costs);
    const selected = names.filter((_, i) => costs[i] === best);
    el("penalty-label").textContent = fa(p) + " واحد";
    input.setAttribute("aria-valuetext", fa(p) + " واحد");
    document
      .querySelectorAll<HTMLElement>("#workshop .option")
      .forEach((item, i) => {
        item.classList.toggle("best", costs[i] === best);
        item.querySelector(".cost")!.textContent = fa(costs[i]) + " واحد";
        item.querySelector(".errors")!.textContent = describe(reports[i]);
        item.querySelector<HTMLElement>(".gauge div")!.style.width =
          (100 * costs[i]) / Math.max(...costs, 1) + "%";
      });
    el("decision-note").textContent =
      "کمترین هزینه با این فرض‌ها — " +
      selected.join(" و ") +
      "، " +
      fa(best) +
      " واحد." +
      (selected.length > 1 ? " تعداد خطاهای هر نوع را هم مقایسه کن." : "");
  }
  input.oninput = render;
  render();
  function save(name: string, text: string, type: string) {
    const a = document.createElement("a");
    a.download = name;
    a.href = URL.createObjectURL(
      new Blob([text], { type: type + ";charset=utf-8" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  el("get-python").onclick = () =>
    save(
      "motor_study.py",
      bench.dataset
        .script!.replace("PENALTY = 5", "PENALTY = " + input.value)
        .replace("__TRAINING_CSV__", bench.dataset.csv!.trim()),
      "text/plain",
    );
  el("get-flow").onclick = () => {
    const code = (id: string, name: string, x: number, jsCode: string) => ({
      id,
      name,
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [x, 0],
      parameters: { jsCode },
    });
    const edges = (node: string) => ({
      main: [[{ node, type: "main", index: 0 }]],
    });
    const flow = {
      name: "MekaHoosh - Compare motor alerts",
      active: false,
      nodes: [
        {
          id: "1",
          name: "Start",
          type: "n8n-nodes-base.manualTrigger",
          typeVersion: 1,
          position: [0, 0],
          parameters: {},
        },
        code(
          "2",
          "Samples",
          240,
          "return " + JSON.stringify(rows) + ".map(json=>({json}));",
        ),
        code(
          "3",
          "Compare",
          480,
          "const results=(" +
            compare.toString() +
            ")($input.all().map(item=>item.json)," +
            input.value +
            ");\nreturn results.map(json=>({json}));",
        ),
      ],
      connections: { Start: edges("Samples"), Samples: edges("Compare") },
      settings: { executionOrder: "v1" },
    };
    save(
      "motor-study-n8n.json",
      JSON.stringify(flow, null, 2),
      "application/json",
    );
  };
  el("get-study").onclick = () => {
    const p = input.valueAsNumber,
      note = (el("conclusion") as HTMLTextAreaElement).value.trim();
    save(
      "motor-study.txt",
      [
        "\uFEFFمکاهوش | مقایسهٔ روش‌های هشدار موتور",
        "دادهٔ تمرینی motors.csv · ۱۲ نمونهٔ آموزشی و ۱۰ نمونهٔ اعتبارسنجی",
        "قانون لرزش از ۳ میلی‌متر بر ثانیه به بالا. مدل KNN با ۵ همسایه و رأی بیشتر یا مساوی آستانه.",
        "هزینهٔ هر مشکل پنهان " + fa(p) + " واحد و هر هشدار اشتباه یک واحد است.",
        ...compare(rows, p).map(
          (r, i) =>
            names[i] + " — " + describe(r) + "، هزینه " + fa(r.cost) + " واحد",
        ),
        el("decision-note").textContent,
        "محدودیت — دادهٔ شبیه‌سازی‌شده و انتخاب روش روی همان نمونه‌های اعتبارسنجی. نتیجهٔ صنعتی محسوب نمی‌شود.",
        note ? "یادداشت من\n" + note : "",
      ].join("\n\n"),
      "text/plain",
    );
  };
}
