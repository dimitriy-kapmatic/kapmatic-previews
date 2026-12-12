/* Kapmatic preview chat assistant.
   Offline, rule-based stand-in for the live chat agent: it answers only from the
   facts in #assistant-data (the lead's own site, via site.json), hands anything
   else to the team, and never sends data anywhere. When the real chat agent is
   provisioned, site.json switches chat.mode to "embed" and this file is not used. */
(function () {
  var el = document.getElementById("assistant-data");
  if (!el) return;
  var D = JSON.parse(el.textContent);

  var STOP = "a an the and or of to for in on at is are am do does did can could would will you your yours i me my we our us it its this that with be have has how what when where who which any about there please hi hey hello ok so up if as by no go oh".split(" ");

  function words(s) {
    return (s || "").toLowerCase().replace(/[®™]/g, "").match(/[a-z0-9]+/g) || [];
  }
  var GENERIC = "class classes studio session sessions service services offer offers time times".split(" ");
  function keywords(s) {
    return words(s).filter(function (w) { return w.length > 1 && STOP.indexOf(w) < 0 && GENERIC.indexOf(w) < 0; })
      .map(function (w) { return w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w; });  // "privates" ~ "private"
  }
  function has(text, list) {
    var t = " " + words(text).join(" ") + " ";
    return list.some(function (k) { return t.indexOf(" " + k + " ") >= 0 || (k.indexOf(" ") > 0 && t.indexOf(k) >= 0); });
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function telHref(p) { var d = (p || "").replace(/\D/g, ""); if (d.length === 10) d = "1" + d; return "tel:+" + d; }

  function hoursText() {
    if (!D.hours.length) return D.hours_note || "Our hours aren't listed here yet. The team can confirm them for you.";
    var lines = D.hours.map(function (h) { return h.days + ": " + h.time; }).join("\n");
    return "Here are our hours:\n" + lines + (D.hours_note ? "\n" + D.hours_note : "");
  }
  function bookText() {
    var t = "Happy to help you book. ";
    if (D.booking_url) t += 'You can request a time <a href="' + esc(D.booking_url) + '" target="_blank" rel="noopener">here</a>, or ';
    else t += "You can ";
    t += 'call us at <a href="' + telHref(D.phone) + '">' + esc(D.phone) + "</a>. I can also take your details now so the team reaches out to schedule.";
    return t;
  }
  function serviceMatch(q) {
    var qk = keywords(q), best = null, bestScore = 0;
    D.service_details.forEach(function (s) {
      var hits = keywords(s.name).filter(function (w) { return qk.indexOf(w) >= 0; });
      var sk = keywords(s.name), score = sk.length ? hits.length / sk.length : 0;
      // a partial name match counts only on a distinctive word ("botox"), never a short one ("ups")
      if (score < 1 && !hits.some(function (w) { return w.length >= 5; })) score = 0;
      if (hits.length && score > bestScore) { best = s; bestScore = score; }
    });
    return bestScore >= 0.5 ? best : null;
  }
  function faqMatch(q) {
    var qk = keywords(q), best = null, bestScore = 0;
    D.faq.forEach(function (f) {
      var fk = keywords(f.q + " " + (f.keywords || []).join(" "));
      var hit = qk.filter(function (w) { return fk.indexOf(w) >= 0; }).length;
      var score = qk.length ? hit / qk.length : 0;
      if (hit && score > bestScore) { best = f; bestScore = score; }
    });
    return { f: best, score: bestScore };
  }

  var CAPTURE = "capture";
  function reply(q) {
    if (D.escalate_topics.length && has(q, D.escalate_topics)) {
      return { text: D.escalate_reply || "That's a great question for our provider, and I don't want to guess. Can I take your details so the team gets back to you?", then: CAPTURE };
    }
    if (has(q, ["bot", "robot", "ai", "human", "real person", "automated", "chatgpt"])) {
      return { text: "Good question: I'm an AI assistant for the " + D.name + " front desk. The team sees every conversation and confirms appointments themselves. What can I help you with?" };
    }
    if (has(q, ["price", "prices", "pricing", "cost", "costs", "much", "fee", "fees", "expensive", "cheap", "rate", "rates", "deal", "discount"])) {
      return { text: "Pricing depends on what you're looking for, so the team confirms it directly. I don't want to give you a wrong number. Want me to have them reach out?", then: CAPTURE };
    }
    if (has(q, ["hours", "what time", "when are", "when do you open", "open today", "open on", "are you open", "closing time"])) {
      return { text: hoursText() };
    }
    var svc = serviceMatch(q);
    var fm = faqMatch(q);
    if (fm.f && fm.score >= 0.5) return { text: fm.f.a };
    if (svc) {
      return { text: "Yes, we offer " + svc.name + "." + (svc.desc ? " " + svc.desc : "") + " Would you like the team to reach out to set up a visit?", then: "offer-capture" };
    }
    if (has(q, ["hours", "open", "close", "closed", "closing", "today", "tomorrow", "weekend", "saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "late", "early"])) {
      return { text: hoursText() };
    }
    if (has(q, ["where", "address", "located", "location", "directions", "find you"])) {
      return { text: "We're at " + D.address + ". " + '<a href="https://maps.google.com/?q=' + encodeURIComponent(D.address) + '" target="_blank" rel="noopener">Get directions</a>.' };
    }
    if (has(q, ["book", "booking", "appointment", "appointments", "schedule", "reserve", "availability", "available", "slot", "sign up", "signup", "register", "registration", "trial", "consult", "consultation"])) {
      return { text: bookText(), then: "offer-capture" };
    }
    if (has(q, ["phone", "number", "call", "email", "contact", "talk"])) {
      return { text: 'You can call us at <a href="' + telHref(D.phone) + '">' + esc(D.phone) + "</a>. Or leave your details here and the team will reach out.", then: "offer-capture" };
    }
    if (has(q, ["services", "service", "offer", "offerings", "treatments", "treatment", "menu", "options", "do you do", "what do you", "class", "classes", "kids", "children", "adults", "age", "ages", "year old"])) {
      var list = D.services.slice(0, 8).join(", ");
      return { text: "We offer " + list + (D.services.length > 8 ? ", and more" : "") + ". Is there one you're curious about?" };
    }
    if (has(q, ["thanks", "thank", "great", "perfect", "awesome", "bye"])) {
      return { text: "You're welcome! Anything else I can help with?" };
    }
    if (fm.f && fm.score >= 0.25) return { text: fm.f.a };
    return { text: "I'm not sure about that one, and I don't want to guess. Can I take your details so someone from the team gets back to you?", then: CAPTURE };
  }

  // ---------- UI
  var root = document.createElement("div");
  root.className = "kc";
  var initial = (D.agent || "A").charAt(0);
  root.innerHTML =
    '<button class="kc-launch" type="button" aria-label="Chat with ' + esc(D.agent) + '">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>' +
    "Questions? Chat with us</button>" +
    '<section class="kc-panel" role="dialog" aria-label="Chat with ' + esc(D.agent) + '">' +
    '<div class="kc-top"><div class="kc-avatar">' + esc(initial) + '</div><div><div class="kc-title">' + esc(D.agent) + " · " + esc(D.name) + '</div><div class="kc-sub">Usually replies instantly, day or night</div></div>' +
    '<button class="kc-close" type="button" aria-label="Close chat">&times;</button></div>' +
    '<div class="kc-log" aria-live="polite"></div>' +
    '<div class="kc-chips"></div>' +
    '<form class="kc-form"><input type="text" placeholder="Type your question…" aria-label="Your message" autocomplete="off"><button type="submit">Send</button></form>' +
    '<div class="kc-foot">Preview assistant: answers come from ' + esc(D.name) + "'s own website. Nothing you type is sent anywhere.</div>" +
    "</section>";
  document.body.appendChild(root);

  var log = root.querySelector(".kc-log"), chips = root.querySelector(".kc-chips");
  var form = root.querySelector(".kc-form"), input = form.querySelector("input");
  var started = false;

  function add(html, who) {
    var m = document.createElement("div");
    m.className = "kc-msg " + (who === "user" ? "kc-user" : "kc-bot");
    if (who === "user") m.textContent = html; else m.innerHTML = html;
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }
  function setChips(list) {
    chips.innerHTML = "";
    list.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "kc-chip"; b.textContent = c;
      b.onclick = function () { send(c); };
      chips.appendChild(b);
    });
  }
  function captureForm() {
    var m = add("", "bot");
    m.innerHTML = "Great. Just a few details:" +
      '<form class="kc-capture"><input name="n" placeholder="Your name" required aria-label="Your name">' +
      '<input name="p" placeholder="Best phone number" required aria-label="Phone number" inputmode="tel">' +
      '<input name="w" placeholder="What can we help with?" aria-label="What you need">' +
      '<button type="submit">Send to the team</button></form>';
    var f = m.querySelector("form");
    f.onsubmit = function (e) {
      e.preventDefault();
      var name = f.n.value.trim().split(" ")[0] || "there";
      f.remove();
      m.textContent = "Got it, thanks " + name + "!";
      botSay("In the live version, your details go straight to the " + D.name + " team with a text summary, so they can call you back. (This is a preview, so nothing was sent.)");
    };
    log.scrollTop = log.scrollHeight;
  }
  function botSay(text, then) {
    var t = document.createElement("div");
    t.className = "kc-typing"; t.textContent = D.agent + " is typing…";
    log.appendChild(t); log.scrollTop = log.scrollHeight;
    setTimeout(function () {
      t.remove();
      add(text, "bot");
      if (then === CAPTURE) captureForm();
      else if (then === "offer-capture") setChips(["Yes, have someone reach out", "Hours", "Where are you?"]);
      else setChips(["What do you offer?", "Hours", "Book an appointment"]);
    }, 450 + Math.min(900, text.length * 6));
  }
  function send(text) {
    text = (text || "").trim();
    if (!text) return;
    // an unanswered details form from an earlier turn is dropped once the visitor moves on
    Array.prototype.forEach.call(log.querySelectorAll(".kc-capture"), function (f) { f.parentNode.remove(); });
    add(text, "user");
    chips.innerHTML = "";
    if (/^yes, have someone reach out$/i.test(text) || /^(yes|yeah|yep|sure|ok|okay|please)\b/i.test(text)) {
      botSay("Perfect, I'll grab a few details.", CAPTURE);
      return;
    }
    var r = reply(text);
    botSay(r.text, r.then);
  }
  function open() {
    root.classList.add("kc-open");
    if (!started) {
      started = true;
      add(D.greeting, "bot");
      setChips(["What do you offer?", "Hours", "Book an appointment"]);
    }
    setTimeout(function () { input.focus(); }, 50);
  }
  root.querySelector(".kc-launch").onclick = open;
  root.querySelector(".kc-close").onclick = function () { root.classList.remove("kc-open"); };
  form.onsubmit = function (e) { e.preventDefault(); var v = input.value; input.value = ""; send(v); };
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-open-chat]");
    if (t) { e.preventDefault(); open(); }
  });
})();
