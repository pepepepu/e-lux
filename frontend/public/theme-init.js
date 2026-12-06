try {
  var t = localStorage.getItem("elux:theme");
  if (t === "dark" || t === "light") document.documentElement.dataset.theme = t;
} catch (e) {}
