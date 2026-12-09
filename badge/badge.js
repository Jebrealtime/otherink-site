/* Otherink Human Community badge. https://otherink.com/badge/
   The badge only appears on a site that holds an active entry in
   https://otherink.com/verify/registry.json. If the entry is missing,
   lapsed, revoked or expired, or the snippet is copied to another site,
   the badge hides itself. */
(function () {
  "use strict";
  var REG = "https://otherink.com/verify/registry.json";
  var VERIFY = "https://otherink.com/verify/?site=";

  function norm(d) {
    return String(d || "").trim().toLowerCase()
      .replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/:\d+$/, "").replace(/^www\./, "");
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function hostMatches(host, domain) {
    return host === domain || host.slice(-(domain.length + 1)) === "." + domain;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var CSS =
    ":host{all:initial;display:inline-block}" +
    "a{display:inline-flex;align-items:center;gap:10px;padding:8px 14px 8px 10px;border-radius:12px;text-decoration:none;" +
    "font:500 13px/1.2 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,Helvetica,Arial,sans-serif;" +
    "background:#11161c;border:1px solid #2a3542;color:#eef1f4;transition:border-color .15s}" +
    "a:hover{border-color:#c8442e}" +
    "a:focus-visible{outline:2px solid #e05a43;outline-offset:2px}" +
    ".mk{flex:none;width:28px;height:28px}" +
    ".t{display:flex;flex-direction:column;gap:2px}" +
    ".t b{font-weight:700;font-size:14px;letter-spacing:-.01em}" +
    ".t span{font-size:11.5px;color:#a7b2be}" +
    ".t span i{font-style:normal;color:#e05a43}" +
    ":host([data-theme=light]) a{background:#ffffff;border-color:#d9dee4;color:#11161c}" +
    ":host([data-theme=light]) .t span{color:#55606c}" +
    ":host([data-theme=light]) .t span i{color:#c8442e}";

  var MARK =
    '<svg class="mk" viewBox="0 0 28 28" aria-hidden="true">' +
    '<circle cx="14" cy="14" r="13" fill="rgba(200,68,46,.18)"/>' +
    '<circle cx="14" cy="14" r="9" fill="#c8442e"/>' +
    '<path d="M9.6 14.3l3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";

  function render(el, entry) {
    var host = document.createElement("span");
    if (el.getAttribute("data-theme")) host.setAttribute("data-theme", el.getAttribute("data-theme"));
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    var label = "Human community, monitored by Otherink. Verify " + entry.domain;
    root.innerHTML = "<style>" + CSS + "</style>" +
      '<a href="' + VERIFY + encodeURIComponent(entry.domain) + '" target="_blank" rel="noopener" title="' + esc(label) + '" aria-label="' + esc(label) + '">' +
      MARK + '<span class="t"><b>Human community</b><span>Monitored by Otherink \u00b7 <i>verify</i></span></span></a>';
    el.parentNode.replaceChild(host, el);
  }

  function hide(el) { el.style.display = "none"; el.setAttribute("aria-hidden", "true"); }

  var regPromise = null;
  function registry() {
    if (!regPromise) regPromise = fetch(REG, { cache: "no-cache" }).then(function (r) { return r.json(); });
    return regPromise;
  }

  function process(els) {
    if (!els.length) return;
    var host = norm(location.hostname);
    registry().then(function (reg) {
      var sites = (reg && reg.sites) || [];
      Array.prototype.forEach.call(els, function (el) {
        if (!el.parentNode) return;
        var want = norm(el.getAttribute("data-site"));
        var entry = null;
        for (var i = 0; i < sites.length; i++) {
          var s = sites[i], d = norm(s.domain);
          if (d === want && s.status === "active" && (!s.valid_until || s.valid_until >= today())) entry = s;
        }
        if (entry && hostMatches(host, norm(entry.domain))) render(el, entry);
        else hide(el);
      });
    }).catch(function () {
      /* Registry unreachable: leave the plain text link, which still points to the verify page. */
      regPromise = null;
    });
  }

  function scan() {
    var found = document.querySelectorAll("a.otherink-badge:not([data-oi]), .otherink-badge[data-site]:not([data-oi])");
    Array.prototype.forEach.call(found, function (el) { el.setAttribute("data-oi", "1"); });
    process(found);
  }

  function start() {
    scan();
    /* Forums like Discourse redraw parts of the page without reloading it: pick up badges added later. */
    if (window.MutationObserver) {
      var queued = false;
      new MutationObserver(function () {
        if (queued) return;
        queued = true;
        setTimeout(function () { queued = false; scan(); }, 250);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
