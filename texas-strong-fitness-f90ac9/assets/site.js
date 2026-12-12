/* Texas Strong preview: scroll reveal and the tour form. The form sends nothing anywhere. */
(function () {
  document.documentElement.classList.add("js");

  // reveal on scroll
  var els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add("in"); });
  }

  // buttons that pre-pick an interest ("Book Youth Session")
  var form = document.getElementById("tour-form");
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-interest]");
    if (!b || !form) return;
    var r = form.querySelector('input[name="interest"][value="' + b.getAttribute("data-interest") + '"]');
    if (r) r.checked = true;
  });

  if (!form) return;
  var err = form.querySelector(".form-error"), done = form.querySelector(".form-done");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var first = form.first.value.trim(), phone = form.phone.value.replace(/\D/g, "");
    form.querySelector("#f-first").parentNode.classList.toggle("bad", !first);
    form.querySelector("#f-phone").parentNode.classList.toggle("bad", phone.length < 10);
    if (!first || phone.length < 10) { err.hidden = false; return; }
    err.hidden = true;
    var interest = form.querySelector('input[name="interest"]:checked');
    done.querySelector("[data-name]").textContent = first;
    done.querySelector("[data-interest-out]").textContent = interest ? interest.value.toLowerCase() : "tour";
    done.hidden = false;
  });
  done.querySelector("[data-reset]").addEventListener("click", function () { form.reset(); done.hidden = true; });
})();
