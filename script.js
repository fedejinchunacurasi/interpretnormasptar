(function () {
  "use strict";

  var views = Array.prototype.slice.call(document.querySelectorAll(".view"));
  var navItems = Array.prototype.slice.call(document.querySelectorAll(".nav-item"));
  var sidebar = document.getElementById("sidebar");
  var menuToggle = document.getElementById("menuToggle");
  var navOverlay = document.getElementById("navOverlay");
  var content = document.getElementById("content");
  var progressBar = document.getElementById("progressBar");
  var searchInput = document.getElementById("searchInput");

  var viewMap = {};
  views.forEach(function (v) { viewMap[v.id] = v; });

  /* ----------------------------------------------------------
     NAVEGACIÓN ENTRE SECCIONES
  ---------------------------------------------------------- */
  function showView(id, opts) {
    opts = opts || {};
    if (!viewMap[id]) { id = "portada"; }

    views.forEach(function (v) {
      v.classList.toggle("is-visible", v.id === id);
    });

    navItems.forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-target") === id);
    });

    if (!opts.preserveScroll) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    if (history.replaceState) {
      history.replaceState(null, "", "#" + id);
    }

    closeMobileNav();
    updateProgress();

    // si se pide desplazar a un sub-anclaje dentro de la vista (p.ej. cuadro de valores)
    if (opts.scrollTo) {
      requestAnimationFrame(function () {
        var target = document.getElementById(opts.scrollTo);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }
  }

  function handleNavClick(el) {
    var target = el.getAttribute("data-target");
    if (target) { showView(target); }
  }

  // Delegación: cualquier elemento con data-target navega
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-target]");
    if (el) {
      e.preventDefault();
      handleNavClick(el);
    }
  });

  // Enlaces internos del cuadro de valores (values-toc-item) -> ya están dentro de #valores,
  // sólo necesitan scroll suave hacia el ancla.
  document.querySelectorAll("[data-scroll]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      var anchor = el.getAttribute("data-scroll");
      showView("valores", { scrollTo: anchor });
    });
  });

  /* ----------------------------------------------------------
     MENÚ MÓVIL
  ---------------------------------------------------------- */
  function openMobileNav() {
    sidebar.classList.add("is-open");
    navOverlay.classList.add("is-open");
    menuToggle.classList.add("is-open");
    menuToggle.setAttribute("aria-expanded", "true");
  }
  function closeMobileNav() {
    sidebar.classList.remove("is-open");
    navOverlay.classList.remove("is-open");
    menuToggle.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  }
  menuToggle.addEventListener("click", function () {
    if (sidebar.classList.contains("is-open")) { closeMobileNav(); }
    else { openMobileNav(); }
  });
  navOverlay.addEventListener("click", closeMobileNav);

  /* ----------------------------------------------------------
     BARRA DE PROGRESO DE LECTURA
  ---------------------------------------------------------- */
  function updateProgress() {
    var activeView = document.querySelector(".view.is-visible");
    if (!activeView) { progressBar.style.width = "0%"; return; }
    var rect = activeView.getBoundingClientRect();
    var total = activeView.offsetHeight - window.innerHeight;
    var scrolled = -rect.top;
    var pct = total > 0 ? Math.min(100, Math.max(0, (scrolled / total) * 100)) : 0;
    progressBar.style.width = pct + "%";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);

  /* ----------------------------------------------------------
     BÚSQUEDA EN EL MENÚ
  ---------------------------------------------------------- */
  function normalize(str) {
    return str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  // índice simple: texto del botón + texto del contenido de la sección que apunta
  var searchIndex = navItems.map(function (btn) {
    var targetId = btn.getAttribute("data-target");
    var section = viewMap[targetId];
    var haystack = normalize(btn.textContent + " " + (section ? section.textContent.slice(0, 4000) : ""));
    return { btn: btn, haystack: haystack };
  });

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      var q = normalize(searchInput.value.trim());
      if (!q) {
        navItems.forEach(function (btn) { btn.style.display = ""; });
        document.querySelectorAll(".nav-group-label").forEach(function (l) { l.style.display = ""; });
        return;
      }
      document.querySelectorAll(".nav-group-label").forEach(function (l) { l.style.display = "none"; });
      searchIndex.forEach(function (entry) {
        entry.btn.style.display = entry.haystack.indexOf(q) !== -1 ? "" : "none";
      });
    });

    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        var firstVisible = navItems.find(function (btn) { return btn.style.display !== "none"; });
        if (firstVisible) { handleNavClick(firstVisible); }
      }
    });
  }

  /* ----------------------------------------------------------
     INICIALIZACIÓN — respeta el hash de la URL si existe
  ---------------------------------------------------------- */
  var initial = (location.hash || "").replace("#", "");
  showView(viewMap[initial] ? initial : "portada", { preserveScroll: true });

  window.addEventListener("hashchange", function () {
    var id = (location.hash || "").replace("#", "");
    if (viewMap[id]) { showView(id); }
  });

})();