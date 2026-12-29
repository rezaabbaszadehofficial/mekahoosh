const root = document.querySelector<HTMLElement>("#mission");
if (root) {
  const el = (id: string) => document.getElementById(id)!;
  const samples: { score: number; y: number; n: number }[] = JSON.parse(
    root.dataset.samples!,
  );
  const ideal = Number(root.dataset.ideal);
  const fa = (n: number) => n.toLocaleString("fa-IR");
  const steps = Array.from(root.querySelectorAll<HTMLElement>("[data-step]"));
  const cut = el("cutoff") as HTMLInputElement;
  const submit = el("submit-cut") as HTMLButtonElement;
  const verdict = el("verdict");
  const advance = el("advance");
  const answers = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-answer]"),
  );
  const stats = (t: number) => {
    const misses = samples.filter((p) => p.y && p.score < t).length;
    const falseAlarms = samples.filter((p) => !p.y && p.score >= t).length;
    return { misses, falseAlarms, cost: 5 * misses + falseAlarms };
  };
  const counts = (t: number) => {
    const s = stats(t);
    return (
      fa(s.misses) + " مشکل پنهان و " + fa(s.falseAlarms) + " هشدار اشتباه"
    );
  };
  const before = stats(50),
    after = stats(ideal);
  const summary =
    "با کاهش آستانه از ۵۰٪ به " +
    fa(ideal) +
    "٪، تعداد مشکل‌های پنهان از " +
    fa(before.misses) +
    " به " +
    fa(after.misses) +
    " و هشدارهای اشتباه از " +
    fa(before.falseAlarms) +
    " به " +
    fa(after.falseAlarms) +
    " رسید.";
  let current = 0;
  let points = 0;
  function showResult(right: boolean, reason: string) {
    if (right) points++;
    verdict.classList.toggle("good", right);
    verdict.textContent =
      (right ? "درست گفتی. " : "پاسخ نیاز به اصلاح داشت. ") + reason;
    advance.hidden = false;
    advance.textContent =
      current === 2 ? "دیدن نتیجه و دریافت استوری ←" : "مرحلهٔ بعد ←";
    advance.focus({ preventScroll: true });
    advance.scrollIntoView({ block: "nearest" });
  }
  function update() {
    const t = cut.valueAsNumber;
    el("readout").textContent = fa(t) + "٪";
    cut.setAttribute("aria-valuetext", fa(t) + " درصد");
    el("limit").style.bottom = t + "%";
    el("live-count").textContent = counts(t);
  }
  function render(index: number) {
    current = index;
    steps.forEach((s, i) => (s.hidden = i !== index));
    root!
      .querySelectorAll("i")
      .forEach((item, i) => item.classList.toggle("lit", i <= index));
    el("phase").textContent =
      index === 3 ? "نتیجهٔ چالش" : "مرحله " + fa(index + 1) + " از ۳";
    advance.hidden = true;
    verdict.textContent = "";
    if (index === 3) {
      el("summary").textContent = summary;
      el("score").textContent =
        "امتیاز تو  " +
        fa(points) +
        " از ۳  ·  هزینهٔ فرضی از " +
        fa(before.cost) +
        " به " +
        fa(after.cost) +
        " واحد رسید. هر مشکل پنهان ۵ و هر هشدار اشتباه ۱ واحد هزینه دارد.";
    }
    const title = steps[index].querySelector("h2")!;
    title.focus({ preventScroll: true });
    root!.scrollIntoView({ block: "start" });
  }
  answers.forEach(
    (b) =>
      (b.onclick = () => {
        if (!advance.hidden) return;
        b.classList.add("chosen");
        steps[current].querySelectorAll("button").forEach((option) => {
          option.disabled = true;
          option.classList.toggle("correct", option.dataset.answer === "true");
        });
        showResult(
          b.dataset.answer === "true",
          current === 0
            ? "دو رأی از پنج یعنی ۴۰٪. مدل هشدار نداد، اما بازرسی مشکل را تأیید کرد. به این خطا «منفی کاذب» می‌گویند."
            : "در این ده نمونه " +
                counts(ideal) +
                " داشتیم. برای تعمیم نتیجه به دادهٔ مستقل نیاز داریم.",
        );
      }),
  );
  cut.oninput = update;
  submit.onclick = () => {
    if (!advance.hidden) return;
    const t = cut.valueAsNumber;
    cut.disabled = submit.disabled = true;
    showResult(
      t === ideal,
      "انتخاب تو " +
        fa(t) +
        "٪ بود. کمترین سهم رأی در میان نمونه‌های مشکل‌دار " +
        fa(ideal) +
        "٪ است. پس همین آستانه بیشترین مقدار ممکن است. با آن " +
        counts(ideal) +
        " داریم.",
    );
  };
  advance.onclick = () => {
    if (current === 1) {
      cut.value = String(ideal);
      update();
    }
    render(current + 1);
  };
  el("again").onclick = () => {
    points = 0;
    answers.forEach((b) => {
      b.classList.remove("correct", "chosen");
      b.disabled = false;
    });
    cut.value = "50";
    cut.disabled = submit.disabled = false;
    update();
    render(0);
  };
  function download(blob: Blob, name: string) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "MekaHoosh-" + name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  el("report").onclick = () => {
    const report = [
      "مکاهوش | چالش تشخیص خطای مدل",
      "امتیاز " + fa(points) + " از ۳",
      summary,
      "روش KNN با ۵ همسایه و ۱۲ نمونهٔ آموزشی. هشدار در صورت رسیدن سهم رأی به آستانه یا بالاتر.",
      ...[50, ideal].map(
        (t) =>
          fa(t) + "٪ — " + counts(t) + "؛ هزینه " + fa(stats(t).cost) + " واحد",
      ),
      "فرض تمرین — هر مشکل پنهان ۵ و هر هشدار اشتباه ۱ واحد.",
      "منبع — motors.csv، ده ردیف اعتبارسنجی به ترتیب فایل.",
      ...samples.map(
        (p) =>
          "نمونهٔ " +
          fa(p.n) +
          " — " +
          (p.y ? "مشکل" : "عادی") +
          "، سهم رأی " +
          fa(p.score) +
          "٪",
      ),
      "داده‌ها شبیه‌سازی شده‌اند. این مقایسه برای تصمیم‌گیری صنعتی کافی نیست.",
    ];
    download(
      new Blob(["\uFEFF" + report.join("\n")], {
        type: "text/plain;charset=utf-8",
      }),
      "report.txt",
    );
  };
  el("story").onclick = async () => {
    try {
      await document.fonts.ready;
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const c = canvas.getContext("2d")!;
      const white = "#f6f8fc",
        mint = "#74efdb",
        orange = "#ff883b",
        gray = "#b0bdca";
      const bg = c.createRadialGradient(280, 860, 10, 480, 800, 1020);
      bg.addColorStop(0, "#153339");
      bg.addColorStop(1, "#090b0f");
      c.fillStyle = bg;
      c.fillRect(0, 0, 1080, 1920);
      function write(
        text: string,
        y: number,
        size: number,
        color = white,
        x = 540,
      ) {
        c.fillStyle = color;
        c.direction = text.startsWith("@") ? "ltr" : "rtl";
        c.textAlign = "center";
        c.font = "800 " + size + 'px "Vazirmatn Variable",Tahoma,sans-serif';
        c.fillText(text, x, y, 920);
      }
      const logo = el("story-logo") as HTMLImageElement;
      if (logo.naturalWidth) c.drawImage(logo, 468, 144, 144, 144);
      write("مکاهوش    /    چالش هوش مصنوعی", 358, 40, orange);
      write("کدام هشدار جا افتاد؟", 516, 86);
      write("امتیاز من   " + fa(points) + "  از  ۳", 628, 58, mint);
      write("سهم رأی به مشکل در ۱۰ نمونهٔ تمرینی", 762, 40, gray);
      for (const [i, p] of samples.entries()) {
        const x = 150 + i * 86;
        c.fillStyle = p.y ? mint : "#8392ae";
        c.beginPath();
        c.roundRect(
          x - 22,
          1110 - p.score * 3.2,
          44,
          Math.max(4, p.score * 3.2),
          7,
        );
        c.fill();
        write(fa(p.n), 1164, 34, white, x);
      }
      c.strokeStyle = orange;
      c.lineWidth = 5;
      c.setLineDash([14, 10]);
      c.beginPath();
      c.moveTo(98, 1110 - ideal * 3.2);
      c.lineTo(980, 1110 - ideal * 3.2);
      c.stroke();
      write("فیروزه‌ای  •  نمونه‌های مشکل‌دار", 1240, 34, mint);
      write("آستانهٔ " + fa(ideal) + "٪", 1380, 62, orange);
      write(counts(ideal), 1480, 50);
      write("این نتیجه فقط برای داده‌های شبیه‌سازی‌شده است.", 1570, 32, gray);
      write("تو هم چالش مکا را امتحان کن", 1710, 48);
      write("@RezaMechLab", 1796, 38, orange);
      canvas.toBlob((blob) => {
        if (blob) download(blob, "story.png");
        else fail();
      }, "image/png");
    } catch {
      fail();
    }
    function fail() {
      verdict.classList.remove("good");
      verdict.textContent = "تصویر ساخته نشد. گزارش متنی را دریافت کن.";
    }
  };
  update();
}
