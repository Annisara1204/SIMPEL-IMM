(() => {
  const pick = (el) => {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      text: (el.innerText || el.getAttribute("aria-label") || "")
        .trim()
        .slice(0, 60),
      cls: (el.className || "").toString(),
      ariaDisabled: el.getAttribute("aria-disabled"),
      disabled: el.disabled === true,
      rect: {
        w: Math.round(r.width * 100) / 100,
        h: Math.round(r.height * 100) / 100,
      },
      bg: cs.backgroundColor,
      color: cs.color,
      cursor: cs.cursor,
      borderTop: cs.borderTopWidth + " " + cs.borderTopColor,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      borderRadius: cs.borderRadius,
      padding:
        cs.paddingTop +
        " " +
        cs.paddingRight +
        " " +
        cs.paddingBottom +
        " " +
        cs.paddingLeft,
      minHeight: cs.minHeight,
    };
  };
  const byText = (needle) =>
    Array.from(document.querySelectorAll("button")).find((b) =>
      (b.innerText || "").includes(needle),
    );
  const allText = (needle) =>
    Array.from(document.querySelectorAll("button"))
      .filter((b) => (b.innerText || "").includes(needle))
      .map(pick);
  const byClass = (sel) => Array.from(document.querySelectorAll(sel)).map(pick);
  return JSON.stringify({
    url: location.href,
    arsipBadge: byClass(".badge")
      .filter((b) => b.text === "Arsip")
      .slice(0, 2),
    kirimPengajuan: pick(byText("Kirim pengajuan")),
    aktifkanVersi: pick(byText("Aktifkan versi")),
    hubungkanAkun: pick(byText("Hubungkan akun")),
    pdfButtons: allText("PDF").slice(0, 4),
    rubricSelectedDesc: byClass(".rubric-selected-description").slice(0, 2),
    applicationRowButton: pick(
      document.querySelector(".application-event-row button"),
    ),
    applicationFileButton: pick(
      document.querySelector(".application-file-form button"),
    ),
    observerDecisionButton: pick(byText("Simpan keputusan")),
    badgeWarningTexts: byClass(".badge--warning")
      .slice(0, 3)
      .map((b) => b.text),
    signout: pick(document.querySelector(".topbar .btn")),
  });
})();
