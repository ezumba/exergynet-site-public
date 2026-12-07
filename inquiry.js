/* ExergyNet Unified Public Inquiry & CICA Activation Layer */
(function () {
  "use strict";

  var ENDPOINT = "https://portal.exergynet.org/api/public/inquiry";
  var ALLOWED_RECIPIENTS = {
    "ai@exergynet.org": true,
    "operators@exergynet.org": true,
    "partnerships@exergynet.org": true,
    "intel@exergynet.org": true,
    "team@exergynet.org": true
  };

  function inferCategory(recipient, pathname) {
    var p = (pathname || "").toLowerCase();
    var r = (recipient || "").toLowerCase();
    if (p.indexOf("assurance") >= 0) return "CICA";
    if (p.indexOf("/neocloud") >= 0) return "NEOCLOUD";
    if (p.indexOf("/infrastructure") >= 0) return "INFRASTRUCTURE";
    if (p.indexOf("/solutions") >= 0) return "SOLUTIONS";
    if (p.indexOf("research") >= 0 || p.indexOf("epies") >= 0 || p.indexOf("benchmark") >= 0) return "RESEARCH";
    if (r === "operators@exergynet.org") return "COMPUTE_PARTNER";
    if (r === "partnerships@exergynet.org") return "DESIGN_PARTNER";
    if (r === "intel@exergynet.org") return "GHOST_WITNESS";
    if (r === "team@exergynet.org") return "TEAM";
    return "CICA";
  }

  function parseMailtoHref(href) {
    if (!href || href.toLowerCase().indexOf("mailto:") !== 0) return null;
    var raw = href.slice(7);
    var qIdx = raw.indexOf("?");
    var recipient = (qIdx >= 0 ? raw.slice(0, qIdx) : raw).trim().toLowerCase();
    if (!ALLOWED_RECIPIENTS[recipient]) return null;
    var subject = "";
    var body = "";
    if (qIdx >= 0) {
      var params = new URLSearchParams(raw.slice(qIdx + 1));
      subject = params.get("subject") || "";
      body = params.get("body") || "";
    }
    return { recipient: recipient, subject: subject, body: body, rawHref: href };
  }

  function injectStyles() {
    if (document.getElementById("exg-inquiry-styles")) return;
    var style = document.createElement("style");
    style.id = "exg-inquiry-styles";
    style.textContent = [
      ".exg-inq-backdrop{position:fixed;inset:0;z-index:9999;background:rgba(5,8,15,.78);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;}",
      ".exg-inq-backdrop[hidden]{display:none;}",
      ".exg-inq-modal{width:100%;max-width:560px;max-height:92vh;overflow-y:auto;background:var(--surface,#0f172a);color:var(--text,#f8fafc);border:1px solid var(--border,rgba(148,163,184,.28));border-radius:12px;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.45);font-family:inherit;}",
      ".exg-inq-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;}",
      ".exg-inq-title{margin:0;font-size:18px;font-weight:700;line-height:1.3;}",
      ".exg-inq-sub{margin:4px 0 0;font-size:13px;color:var(--muted,#94a3b8);}",
      ".exg-inq-close{background:transparent;border:1px solid var(--border,rgba(148,163,184,.3));color:inherit;border-radius:6px;width:32px;height:32px;cursor:pointer;font-size:16px;flex:0 0 auto;}",
      ".exg-inq-field{margin-bottom:12px;display:flex;flex-direction:column;gap:5px;}",
      ".exg-inq-field label{font-size:12.5px;font-weight:600;color:var(--muted,#cbd5e1);}",
      ".exg-inq-field input,.exg-inq-field textarea{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:7px;border:1px solid var(--border,rgba(148,163,184,.32));background:var(--bg,#080b12);color:var(--text,#f8fafc);font:inherit;font-size:14px;}",
      ".exg-inq-hp{position:absolute;left:-9999px;opacity:0;height:0;width:0;overflow:hidden;}",
      ".exg-inq-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px;}",
      ".exg-inq-btn{padding:10px 16px;border-radius:7px;border:none;font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;}",
      ".exg-inq-btn-primary{background:#059669;color:#fff;}",
      ".exg-inq-btn-primary[disabled]{opacity:.6;cursor:wait;}",
      ".exg-inq-btn-sec{background:transparent;border:1px solid var(--border,rgba(148,163,184,.35));color:inherit;}",
      ".exg-inq-status{margin-top:12px;padding:11px 12px;border-radius:8px;font-size:13px;line-height:1.45;border:1px solid transparent;}",
      ".exg-inq-status.ok{background:rgba(16,185,129,.12);border-color:rgba(16,185,129,.4);}",
      ".exg-inq-status.warn{background:rgba(245,158,11,.12);border-color:rgba(245,158,11,.45);}",
      ".exg-inq-status.err{background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.45);}",
      "@media (max-width:480px){.exg-inq-modal{padding:16px;}.exg-inq-btn{width:100%;}}"
    ].join("");
    document.head.appendChild(style);
  }

  function ensureModal() {
    var existing = document.getElementById("exg-inquiry-backdrop");
    if (existing) return existing;
    injectStyles();
    var wrap = document.createElement("div");
    wrap.id = "exg-inquiry-backdrop";
    wrap.className = "exg-inq-backdrop";
    wrap.hidden = true;
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "exg-inq-title");
    wrap.innerHTML = [
      '<div class="exg-inq-modal">',
      '  <div class="exg-inq-head">',
      '    <div>',
      '      <h3 class="exg-inq-title" id="exg-inq-title">Contact ExergyNet</h3>',
      '      <p class="exg-inq-sub" id="exg-inq-route-label">Routed directly to ExergyNet</p>',
      '    </div>',
      '    <button type="button" class="exg-inq-close" id="exg-inq-close" aria-label="Close inquiry dialog">&times;</button>',
      '  </div>',
      '  <form id="exg-inq-form" novalidate>',
      '    <div class="exg-inq-hp"><label>Website<input type="text" id="exg-inq-hp" name="website_url" tabindex="-1" autocomplete="off"></label></div>',
      '    <div class="exg-inq-field"><label for="exg-inq-name">Full Name *</label><input id="exg-inq-name" type="text" required minlength="2" maxlength="120" placeholder="Jane Doe"></div>',
      '    <div class="exg-inq-field"><label for="exg-inq-email">Work Email *</label><input id="exg-inq-email" type="email" required maxlength="180" placeholder="jane@company.com"></div>',
      '    <div class="exg-inq-field"><label for="exg-inq-org">Organization</label><input id="exg-inq-org" type="text" maxlength="140" placeholder="Company or Research Institution"></div>',
      '    <div class="exg-inq-field"><label for="exg-inq-subject">Subject *</label><input id="exg-inq-subject" type="text" required maxlength="180"></div>',
      '    <div class="exg-inq-field"><label for="exg-inq-message">Inquiry Details *</label><textarea id="exg-inq-message" rows="4" required minlength="10" maxlength="5000" placeholder="Describe your technical stack, evaluation scope, or partnership request..."></textarea></div>',
      '    <div class="exg-inq-actions">',
      '      <button type="submit" class="exg-inq-btn exg-inq-btn-primary" id="exg-inq-submit">Send Inquiry</button>',
      '      <a href="mailto:ai@exergynet.org" class="exg-inq-btn exg-inq-btn-sec" id="exg-inq-mailto-fallback">Open Email Client (mailto)</a>',
      '    </div>',
      '    <div class="exg-inq-status" id="exg-inq-status" hidden role="status" aria-live="polite"></div>',
      '  </form>',
      '</div>'
    ].join("\n");
    document.body.appendChild(wrap);

    var closeBtn = document.getElementById("exg-inq-close");
    closeBtn.addEventListener("click", function () { wrap.hidden = true; });
    wrap.addEventListener("click", function (ev) {
      if (ev.target === wrap) wrap.hidden = true;
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !wrap.hidden) wrap.hidden = true;
    });

    var form = document.getElementById("exg-inq-form");
    form.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var submitBtn = document.getElementById("exg-inq-submit");
      var statusEl = document.getElementById("exg-inq-status");
      var fallbackEl = document.getElementById("exg-inq-mailto-fallback");
      var activeMeta = wrap._exgMeta || {};

      var payload = {
        category: activeMeta.category || inferCategory(activeMeta.recipient, window.location.pathname),
        requested_recipient: activeMeta.recipient || "ai@exergynet.org",
        sender_name: document.getElementById("exg-inq-name").value.trim(),
        sender_email: document.getElementById("exg-inq-email").value.trim(),
        organization: document.getElementById("exg-inq-org").value.trim(),
        subject: document.getElementById("exg-inq-subject").value.trim(),
        message: document.getElementById("exg-inq-message").value.trim(),
        source_page: window.location.pathname || "/",
        website_url: document.getElementById("exg-inq-hp").value,
        metadata: activeMeta.metadata || {}
      };

      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting...";
      statusEl.hidden = true;

      try {
        var res = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        var data = await res.json();
        statusEl.hidden = false;
        if (data.mailto_fallback) {
          fallbackEl.setAttribute("href", data.mailto_fallback);
        }
        if (res.ok && data.email_delivered) {
          statusEl.className = "exg-inq-status ok";
          statusEl.textContent = "Confirmed & emailed (" + data.reference_id + "). A confirmation email has been sent to " + payload.sender_email + ".";
        } else if (data.inquiry_persisted && data.reference_id) {
          statusEl.className = "exg-inq-status warn";
          statusEl.textContent = (data.message || ("Saved under reference " + data.reference_id + ".")) + " You can also send immediately via the Open Email Client button.";
        } else {
          statusEl.className = "exg-inq-status err";
          statusEl.textContent = data.error || "Unable to submit inquiry. Use the Open Email Client button below.";
        }
      } catch (_err) {
        statusEl.hidden = false;
        statusEl.className = "exg-inq-status warn";
        statusEl.textContent = "Network check interrupted. Please use Open Email Client (mailto) below so your inquiry is not lost.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Send Inquiry";
      }
    });

    return wrap;
  }

  function openInquiryModal(opts) {
    var wrap = ensureModal();
    var recipient = (opts.recipient || "ai@exergynet.org").toLowerCase();
    var category = opts.category || inferCategory(recipient, window.location.pathname);
    wrap._exgMeta = {
      recipient: recipient,
      category: category,
      metadata: opts.metadata || {}
    };
    document.getElementById("exg-inq-route-label").textContent = "Routing: " + recipient + " (" + category + ")";
    document.getElementById("exg-inq-subject").value = opts.subject || ("ExergyNet " + category + " Inquiry");
    if (opts.organization) document.getElementById("exg-inq-org").value = opts.organization;
    if (opts.message) document.getElementById("exg-inq-message").value = opts.message;
    document.getElementById("exg-inq-mailto-fallback").setAttribute("href", opts.rawHref || ("mailto:" + recipient));
    var statusEl = document.getElementById("exg-inq-status");
    statusEl.hidden = true;
    wrap.hidden = false;
    document.getElementById("exg-inq-name").focus();
  }

  function initMailtoEnhancement() {
    document.addEventListener("click", function (ev) {
      if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var anchor = ev.target && ev.target.closest ? ev.target.closest('a[href^="mailto:"]') : null;
      if (!anchor) return;
      if (anchor.id === "exg-inq-mailto-fallback" || anchor.dataset.directMailto === "1") return;
      var parsed = parseMailtoHref(anchor.getAttribute("href"));
      if (!parsed) return;
      ev.preventDefault();
      var extra = {};
      if (anchor.id === "cica-mailto") {
        var orgEl = document.getElementById("cica-org");
        var contactEl = document.getElementById("cica-contact");
        var svcEl = document.getElementById("cica-service");
        var stackEl = document.getElementById("cica-stack");
        extra.organization = orgEl ? orgEl.value.trim() : "";
        extra.metadata = {
          technical_contact: contactEl ? contactEl.value.trim() : "",
          service_requested: svcEl ? svcEl.value : "",
          target_stack: stackEl ? stackEl.value : ""
        };
      }
      openInquiryModal({
        recipient: parsed.recipient,
        subject: parsed.subject,
        message: parsed.body,
        rawHref: parsed.rawHref,
        organization: extra.organization || "",
        metadata: extra.metadata || {}
      });
    });
  }

  function initCicaDirectButton() {
    var cicaShell = document.getElementById("cica-qual-form");
    var cicaMailto = document.getElementById("cica-mailto");
    if (!cicaShell || !cicaMailto || document.getElementById("cica-submit-direct")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "cica-submit-direct";
    btn.className = "btn btn-primary";
    btn.textContent = "Submit Qualification Request Directly";
    cicaMailto.parentNode.insertBefore(btn, cicaMailto);
    cicaMailto.className = "btn btn-secondary";
    cicaMailto.dataset.directMailto = "1";
    btn.addEventListener("click", function () {
      var parsed = parseMailtoHref(cicaMailto.getAttribute("href")) || {
        recipient: "ai@exergynet.org",
        subject: "ExergyNet CICA Qualification Request",
        body: "",
        rawHref: cicaMailto.getAttribute("href")
      };
      var orgEl = document.getElementById("cica-org");
      var contactEl = document.getElementById("cica-contact");
      var svcEl = document.getElementById("cica-service");
      var stackEl = document.getElementById("cica-stack");
      openInquiryModal({
        recipient: parsed.recipient,
        category: "CICA",
        subject: parsed.subject,
        message: parsed.body,
        rawHref: parsed.rawHref,
        organization: orgEl ? orgEl.value.trim() : "",
        metadata: {
          technical_contact: contactEl ? contactEl.value.trim() : "",
          service_requested: svcEl ? svcEl.value : "",
          target_stack: stackEl ? stackEl.value : ""
        }
      });
    });
  }

  function boot() {
    initMailtoEnhancement();
    initCicaDirectButton();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.ExergyNetInquiry = {
    ENDPOINT: ENDPOINT,
    ALLOWED_RECIPIENTS: Object.keys(ALLOWED_RECIPIENTS),
    inferCategory: inferCategory,
    parseMailtoHref: parseMailtoHref,
    openInquiryModal: openInquiryModal
  };
})();
