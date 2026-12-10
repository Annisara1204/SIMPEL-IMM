(() => {
  const labels = {
    h1: "h1",
    eyebrow: ".eyebrow",
    loginEyebrow: ".login-eyebrow",
    periodButton: ".period-button",
    signoutButton: ".signout-button",
    navLinkActive: ".nav-link.active",
    loginSubmit:
      ".login-form form button:not(.password-toggle), .login-form > button",
    loginInput: ".login-form input:not([type=checkbox])",
    passwordToggle: ".password-toggle",
    roleEditButton: ".role-edit-form button",
    roleEditSelect: ".role-edit-form select",
    commissionAddButton: ".commission-add-form button",
    eventEditButton: ".event-edit-form button",
    participantAddButton: ".participant-add-form button",
    participantEditButton: ".participant-edit-form button",
    archiveButton: ".event-archive-form button",
    importSetupButton: ".import-setup-form button",
    observerDecisionButton: ".observer-decision-form button",
    rubricAddButton: ".rubric-add-form button",
    rubricCopyButton: ".rubric-copy-form button",
    materialLinkButton: ".assessment-material-link-form button",
    applicationRowButton: ".application-event-row button",
    applicationFileButton: ".application-file-form button",
    removeButton: ".remove-button",
    temporaryPill: ".temporary-pill",
    badgeWarning: ".badge--warning",
    badge: ".badge",
    tagEl: ".tag",
    eventCard: ".event-manage-card",
    panelFirst: ".panel",
    metricArticle: ".users-metrics-grid > article",
    metricPrimary: ".metric-card--primary",
    h2Title: ".event-manage-title h2",
    h2Import: ".import-review h2",
    h2RubricCard: ".competency-rubric-card h2",
    h2Panel: ".panel-heading h2",
    profilSelect: ".participant-profile-form select",
    profilLabel: ".participant-profile-form label",
    profilForm: ".participant-profile-form",
    btnLgPrimary: ".btn--lg.btn--primary",
    btnPrimary: ".btn--primary",
    btnOutline: ".btn--outline",
    summaryFirst: "summary",
    tableWrap: ".table-wrap",
    inputFirst:
      "input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden])",
    selectFirst: "select",
    textareaFirst: "textarea",
    brandSmall: ".brand small",
    eyebrowSpan: ".eyebrow span",
    sidebarEl: ".sidebar",
    topbarEl: ".topbar",
    rubricSelectedDesc: ".rubric-selected-description",
    importColumns: ".import-columns",
    navLink: ".nav-link",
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
    "flexDirection",
    "alignItems",
    "gap",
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
      text: (el.innerText || "").trim().slice(0, 50),
      rect: {
        w: Math.round(r.width * 100) / 100,
        h: Math.round(r.height * 100) / 100,
        x: Math.round(r.x),
        y: Math.round(r.y),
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
  const btns = Array.from(document.querySelectorAll("button"));
  out.buttons = {
    total: btns.length,
    withBtn: btns.filter((b) =>
      (b.className || "").toString().split(/\s+/).includes("btn"),
    ).length,
    noClass: btns.filter((b) => !b.className).length,
  };
  out.doc = {
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollHeight: document.documentElement.scrollHeight,
  };
  out.h2All = Array.from(document.querySelectorAll("h2"))
    .slice(0, 6)
    .map((el) => ({
      text: (el.innerText || "").trim().slice(0, 40),
      fontSize: getComputedStyle(el).fontSize,
    }));
  return JSON.stringify(out);
})();
