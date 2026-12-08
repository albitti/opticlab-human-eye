(function () {
  "use strict";
  const printBtn = document.getElementById("privacy-print-btn");
  if (printBtn) {
    printBtn.addEventListener("click", function () {
      window.print();
    });
  }
  const backBtn = document.getElementById("privacy-back-btn");
  const backBtnBottom = document.getElementById("privacy-back-btn-bottom");
  const brandHome = document.getElementById("privacy-brand-home");
  if (document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      if (refUrl.origin === window.location.origin && !/datenschutz/i.test(refUrl.pathname)) {
        const target = refUrl.pathname + refUrl.search;
        if (backBtn) backBtn.href = target;
        if (backBtnBottom) backBtnBottom.href = target;
        if (brandHome) brandHome.href = target;
      }
    } catch (e) {
      // Standard-Ziel index.html beibehalten
    }
  }
})();
