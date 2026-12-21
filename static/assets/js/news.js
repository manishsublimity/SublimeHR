// Footer newsletter sign-up: sends the email to /api/leads as a "newsletter" entry.
document.querySelectorAll("form[data-news]").forEach((f) => {
  if (f.dataset.on) return; f.dataset.on = "1";
  const msg = f.querySelector(".fnews__msg"), btn = f.querySelector("button");
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = f.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = "Please enter a valid email."; f.email.focus(); return; }
    btn.disabled = true; msg.textContent = "Sending…";
    try {
      const r = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ intent: "newsletter", email, page: location.pathname }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) throw new Error((d.errors || [])[0] || "Could not sign you up. Please try again.");
      msg.textContent = msg.dataset.thanks || "Thank you."; f.reset();
    } catch (err) { msg.textContent = err.message; } finally { btn.disabled = false; }
  });
});
