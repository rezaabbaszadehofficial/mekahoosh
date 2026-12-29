type Track = { id: "ai" | "motor"; lessons: [string, string, string][] };
type Data = { ai: string[]; motor: string[]; pins: string[] };
const desk = document.querySelector<HTMLElement>("#desk");
if (desk) {
  const el = (id: string) => document.getElementById(id)!;
  const fa = (n: number) => n.toLocaleString("fa");
  const tracks: Track[] = JSON.parse(desk.dataset.tracks!);
  const entries = new Map<string, string>(JSON.parse(desk.dataset.entries!));
  const available = {
    ai: tracks[0].lessons.map((a) => a[0]),
    motor: tracks[1].lessons.map((a) => a[0]),
    pins: [...entries.keys()],
  };
  const note = el("state-note");
  const pinKey = "meka:pins:v1",
    motorKey = "mekahoosh:motor:v1",
    quiz = (id: string) => "meka:quiz:" + id;
  const readList = (key: string, choices: string[]) => {
    const raw = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(raw)) throw Error();
    return [...new Set<string>(raw.filter((id) => choices.includes(id)))];
  };
  function read(): Data {
    return {
      ai: available.ai.filter(
        (id) => localStorage.getItem(quiz(id)) === "done",
      ),
      motor: readList(motorKey, available.motor),
      pins: readList(pinKey, available.pins),
    };
  }
  const href = (r: string) => desk!.dataset.base + r + "/";
  function render() {
    let data: Data;
    try {
      data = read();
    } catch {
      data = { ai: [], motor: [], pins: [] };
      note.textContent =
        "خواندن پیشرفت ممکن نیست. دسترسی به حافظهٔ مرورگر را بررسی کن.";
    }
    for (const { id, lessons } of tracks) {
      const lane = desk!.querySelector<HTMLElement>(
        '[data-lane="' + id + '"]',
      )!;
      const n = data[id].length,
        total = lessons.length,
        percent = total ? Math.round((100 * n) / total) : 0;
      lane
        .querySelector<HTMLElement>(".dial")!
        .style.setProperty("--percent", percent + "%");
      lane.querySelector(".dial b")!.textContent = fa(percent) + "٪";
      lane.querySelector(".amount")!.textContent = fa(n) + " از " + fa(total);
      const next = lessons.find(([key]) => !data[id].includes(key));
      lane.querySelector(".step small")!.textContent = next
        ? "گام بعدی"
        : "مرور";
      lane.querySelector(".step strong")!.textContent =
        next?.[2] || "گزارش نهایی را در کارگاه بساز";
      lane.querySelector("a")!.href = href(next?.[1] || "workshop");
      lane.querySelector("a span")!.textContent = !next
        ? "کارگاه پایتون"
        : n
          ? "ادامهٔ یادگیری"
          : "شروع مسیر";
    }
    const list = el("pin-list");
    list.replaceChildren();
    el("no-pins").hidden = !!data.pins.length;
    for (const key of data.pins) {
      const row = document.createElement("div"),
        link = document.createElement("a"),
        drop = document.createElement("button");
      link.textContent = entries.get(key)!;
      link.href = href(key);
      drop.textContent = "حذف";
      drop.setAttribute("aria-label", "حذف نشانک " + link.textContent);
      drop.onclick = () => {
        try {
          localStorage.setItem(
            pinKey,
            JSON.stringify(read().pins.filter((x) => x !== key)),
          );
          render();
          note.textContent = "نشانک حذف شد.";
        } catch {
          note.textContent = "حذف ممکن نشد.";
        }
      };
      row.append(link, drop);
      list.append(row);
    }
  }
  render();
  window.addEventListener("pageshow", render);
  window.addEventListener("storage", render);
  el("backup").onclick = () => {
    try {
      const a = document.createElement("a");
      a.download = "mekahoosh-progress.json";
      a.href = URL.createObjectURL(
        new Blob(
          [JSON.stringify({ format: "mekahoosh/v1", ...read() }, null, 2)],
          { type: "application/json" },
        ),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      note.textContent = "پشتیبان دفتر آماده شد.";
    } catch {
      note.textContent = "تهیهٔ پشتیبان ممکن نشد.";
    }
  };
  const input = el("restore") as HTMLInputElement;
  let pending: Data | undefined;
  function clear() {
    pending = undefined;
    input.value = "";
    el("import-options").hidden = true;
  }
  el("select-state").onclick = () => {
    clear();
    note.textContent = "";
    input.click();
  };
  input.onchange = async () => {
    const f = input.files?.[0];
    if (!f) return;
    try {
      if (f.size > 65536) throw Error();
      const raw = JSON.parse(await f.text());
      if (f !== input.files?.[0]) return;
      if (raw?.format !== "mekahoosh/v1") throw Error();
      const valid = (key: keyof Data): string[] => {
        const list = raw[key];
        if (
          !Array.isArray(list) ||
          list.some(
            (id) => typeof id !== "string" || !available[key].includes(id),
          )
        )
          throw Error();
        return [...new Set<string>(list)];
      };
      pending = { ai: valid("ai"), motor: valid("motor"), pins: valid("pins") };
      note.textContent =
        "داخل این فایل " +
        fa(pending.ai.length) +
        " خودآزمایی، " +
        fa(pending.motor.length) +
        " مرحله و " +
        fa(pending.pins.length) +
        " نشانک وجود دارد. موارد تکراری یک‌بار ثبت می‌شوند.";
      el("import-options").hidden = false;
    } catch {
      clear();
      note.textContent =
        "این فایل با نسخهٔ فعلی دفتر سازگار نیست. تغییری انجام نشد.";
    }
  };
  el("cancel-import").onclick = () => {
    clear();
    note.textContent = "انتقال لغو شد.";
  };
  el("commit-import").onclick = () => {
    if (!pending) return;
    try {
      const current = read();
      const union = (a: string[], b: string[]) =>
        JSON.stringify([...new Set([...a, ...b])]);
      const changes: [string, string][] = [
        [motorKey, union(current.motor, pending.motor)],
        [pinKey, union(current.pins, pending.pins)],
      ];
      for (const id of pending.ai) changes.push([quiz(id), "done"]);
      const original = changes.map(([key]) => localStorage.getItem(key));
      let written = 0;
      try {
        for (const [key, value] of changes) {
          localStorage.setItem(key, value);
          written++;
        }
      } catch (err) {
        for (let i = written - 1; i >= 0; i--) {
          const key = changes[i][0];
          const old = original[i];
          if (old === null) localStorage.removeItem(key);
          else localStorage.setItem(key, old);
        }
        throw err;
      }
      clear();
      render();
      note.textContent = "پیشرفت و نشانک‌ها به دفتر اضافه شدند.";
    } catch {
      note.textContent = "ثبت اطلاعات ممکن نشد. حافظهٔ مرورگر را بررسی کن.";
    }
  };
}
