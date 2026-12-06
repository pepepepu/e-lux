// Aplica o tema salvo ANTES da primeira pintura (evita "flash" claro no modo escuro).
// Fica num arquivo (e não inline) para a Content-Security-Policy aceitar só 'self'.
try {
  var t = localStorage.getItem("elux:theme");
  if (t === "dark" || t === "light") document.documentElement.dataset.theme = t;
} catch (e) {}
