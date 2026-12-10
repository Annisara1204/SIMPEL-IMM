(() => {
  const props = [
    "display",
    "paddingTop",
    "paddingBottom",
    "paddingLeft",
    "paddingRight",
    "borderTopWidth",
    "borderTopColor",
    "borderRadius",
    "backgroundColor",
    "color",
    "fontSize",
    "fontWeight",
    "letterSpacing",
    "minHeight",
    "boxShadow",
    "cursor",
    "opacity",
    "whiteSpace",
    "textDecorationLine",
  ];
  const lum = (rgb) => {
    const m = rgb.match(/[\d.]+/g).map(Number);
    const f = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]);
  };
  const contrast = (a, b) => {
    const x = lum(a),
      y = lum(b);
    return (
      Math.round(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * 100) /
      100
    );
  };
  const pick = (el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const o = {
      text: (el.innerText || "").trim().slice(0, 60),
      cls: (el.className || "").toString(),
      ariaDisabled: el.getAttribute("aria-disabled"),
      disabledAttr: el.disabled === true,
      rect: {
        w: Math.round(r.width * 100) / 100,
        h: Math.round(r.height * 100) / 100,
      },
      styles: {},
    };
    for (const p of props) o.styles[p] = cs[p];
    if (cs.backgroundColor.startsWith("rgb") && cs.color.startsWith("rgb")) {
      o.contrastTextOnBg = contrast(cs.color, cs.backgroundColor);
    }
    return o;
  };
  const byText = (needle) =>
    Array.from(document.querySelectorAll("button")).find((b) =>
      (b.innerText || "").includes(needle),
    );
  const labels = {
    pdfKegiatan: "Unduh PDF laporan kegiatan",
    excelAkhir: "Unduh Excel evaluasi akhir",
    excelRekap: "Unduh Excel rekap peserta",
    simpanDraf: "Simpan draf evaluasi",
    finalisasi: "Finalisasi dan simpan snapshot",
    setujui: "Setujui, finalisasi",
    kirimObservasi: "Kirim penilaian",
    kirimPengajuan: "Kirim pengajuan",
    aktifkanVersi: "Aktifkan versi",
  };
  const out = {
    url: location.href,
    viewport: { w: innerWidth, h: innerHeight },
    elements: {},
  };
  for (const [name, needle] of Object.entries(labels)) {
    const el = byText(needle);
    out.elements[name] = el ? pick(el) : { count: 0 };
  }
  out.pdfRowButtons = Array.from(document.querySelectorAll("button"))
    .filter((b) => (b.innerText || "").trim() === "PDF")
    .slice(0, 4)
    .map(pick);
  out.doc = {
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollHeight: document.documentElement.scrollHeight,
  };
  out.noticeInfoPresent = Boolean(document.querySelector(".notice--info"));
  out.noticeInfoText = (
    document.querySelector(".notice--info")?.innerText || ""
  )
    .trim()
    .slice(0, 160);
  return JSON.stringify(out);
})();
