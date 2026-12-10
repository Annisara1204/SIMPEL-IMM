(() => {
  const labels = {
    body: "body",
    h1: "h1",
    h2first: "h2",
    eyebrowLogin: ".login-eyebrow",
    eyebrow: ".eyebrow",
    navLinkActive: ".nav-link.active",
    navLink: ".nav-link",
    periodButton: ".period-button",
    signout: ".signout-button",
    sidebar: ".sidebar",
    brandMark: ".brand-mark",
    skipLink: ".skip-link",
    emailInput: 'input[type="email"], input:not([type])',
    passwordInput: 'input[type="password"]',
    passwordToggle: ".password-toggle",
    submitButton: "form button:not(.password-toggle)",
    btnPrimary: ".btn--primary",
    btnOutline: ".btn--outline",
    btnQuiet: ".btn--quiet",
    btnSm: ".btn--sm",
    btnLg: ".btn--lg",
    panel: ".panel",
    panelHeadingH2: ".panel-heading h2",
    badge: ".badge",
    badgeSuccess: ".badge--success",
    badgeWarning: ".badge--warning",
    badgeNeutral: ".badge--neutral",
    tag: ".tag",
    monitoringPills: ".monitoring-pills",
    dateChip: ".date-chip",
    safePill: ".safe-pill",
    tableWrap: ".table-wrap",
    table: ".table",
    tableTh: ".table th",
    summaryFirst: "summary",
    metricArticle: ".users-metrics-grid > article",
    eventManageCard: ".event-manage-card",
    selectFirst: "select",
    textareaFirst: "textarea",
    breadcrumb: ".breadcrumb",
    topbar: ".topbar",
    content: ".content",
    welcomeH1: ".welcome-row h1",
  };
  const props = [
    "display",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
    "marginTop",
    "marginRight",
    "marginBottom",
    "marginLeft",
    "borderRadius",
    "borderTopWidth",
    "borderTopColor",
    "backgroundColor",
    "color",
    "fontSize",
    "fontWeight",
    "fontFamily",
    "letterSpacing",
    "lineHeight",
    "minHeight",
    "minWidth",
    "width",
    "height",
    "boxShadow",
    "cursor",
    "whiteSpace",
    "textDecorationLine",
    "outlineWidth",
    "outlineStyle",
    "outlineColor",
    "visibility",
    "transform",
  ];
  const pick = (el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const o = {
      tag: el.tagName,
      cls:
        (el.className && el.className.baseVal !== undefined
          ? el.className.baseVal
          : el.className) || "",
      rect: {
        w: Math.round(r.width * 100) / 100,
        h: Math.round(r.height * 100) / 100,
      },
      styles: {},
    };
    for (const p of props) o.styles[p] = cs[p];
    return o;
  };
  const out = {
    url: location.href,
    viewport: { w: innerWidth, h: innerHeight },
    elements: {},
  };
  for (const [name, sel] of Object.entries(labels)) {
    const els = document.querySelectorAll(sel);
    out.elements[name] = els.length
      ? { count: els.length, first: pick(els[0]) }
      : { count: 0 };
  }
  out.deadClassCounts = {};
  for (const sel of [
    ".btn--block",
    ".safe-pill",
    ".report-row",
    ".report-icon",
    ".monitor-row",
    ".notice-actions",
    ".link",
  ]) {
    out.deadClassCounts[sel] = document.querySelectorAll(sel).length;
  }
  const btns = Array.from(document.querySelectorAll("button"));
  out.buttons = {
    total: btns.length,
    withBtn: btns.filter((b) =>
      (b.className || "").toString().split(/\s+/).includes("btn"),
    ).length,
    noClass: btns.filter((b) => !b.className).length,
    sample: btns.slice(0, 8).map((b) => ({
      text: (b.innerText || "").trim().slice(0, 40),
      cls: (b.className || "").toString(),
    })),
  };
  const root = getComputedStyle(document.documentElement);
  out.rootTokens = {};
  for (const t of [
    "--color-primary",
    "--color-primary-dark",
    "--canvas",
    "--radius-md",
    "--radius-xl",
  ]) {
    out.rootTokens[t] = root.getPropertyValue(t).trim();
  }
  out.doc = {
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollHeight: document.documentElement.scrollHeight,
  };
  out.state = {
    activeTag: document.activeElement
      ? document.activeElement.tagName +
        "." +
        (document.activeElement.className || "")
      : null,
  };
  return JSON.stringify(out);
})();
