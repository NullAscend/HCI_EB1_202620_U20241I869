document.addEventListener("DOMContentLoaded", () => {
  /* ========================================================================
     1. Asistente de Ruta de Competencias (Control total del usuario)
     ======================================================================== */
  const interestCheckboxes = document.querySelectorAll('input[name="intereses"]');
  const courseCards = document.querySelectorAll(".course-card");
  const emptyCoursesMsg = document.getElementById("empty-courses-msg");
  const undoBanner = document.getElementById("undo-banner");
  const undoMessage = document.getElementById("undo-message");
  const btnUndo = document.getElementById("btn-undo");

  const discardedIds = new Set();
  let lastAction = null;

  function updateVisibleCourses() {
    if (!courseCards.length) return;

    const selectedInterests = Array.from(interestCheckboxes)
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);

    let visibleCount = 0;

    courseCards.forEach((card) => {
      const category = card.dataset.category;
      const courseId = card.dataset.courseId;
      const isDiscarded = discardedIds.has(courseId);
      const matchesInterest = selectedInterests.includes(category);

      // Mostrar hasta 2 sugerencias iniciales o las que coincidan con el filtro del usuario
      if (!isDiscarded && matchesInterest && visibleCount < 2) {
        card.hidden = false;
        visibleCount++;
      } else if (!isDiscarded && matchesInterest && selectedInterests.length === 1) {
        card.hidden = false;
        visibleCount++;
      } else {
        card.hidden = true;
      }
    });

    if (emptyCoursesMsg) {
      emptyCoursesMsg.hidden = visibleCount > 0;
    }
  }

  interestCheckboxes.forEach((checkbox) => {
    checkbox.addEventListener("change", updateVisibleCourses);
  });

  // Revelación progresiva: "¿Por qué me lo sugieren?"
  document.querySelectorAll(".explain-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("aria-controls");
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      const isExpanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!isExpanded));
      targetEl.hidden = isExpanded;
    });
  });

  // Botones "Agregar a mi ruta"
  document.querySelectorAll(".btn-add-route").forEach((btn) => {
    btn.addEventListener("click", () => {
      const courseId = btn.dataset.course;
      const card = document.querySelector(`.course-card[data-course-id="${courseId}"]`);
      if (!card) return;

      const isAdded = card.classList.toggle("is-added");
      btn.textContent = isAdded ? "Agregado a mi ruta ✓" : "Agregar a mi ruta";
      btn.classList.toggle("is-confirmed", isAdded);

      lastAction = { type: "toggle-add", courseId, previousState: !isAdded };
      if (undoBanner && undoMessage) {
        undoMessage.textContent = isAdded
          ? "Curso agregado manualmente a tu ruta semanal."
          : "Curso retirado de tu ruta semanal.";
        undoBanner.hidden = false;
      }
    });
  });

  // Botones "Descartar"
  document.querySelectorAll(".btn-discard").forEach((btn) => {
    btn.addEventListener("click", () => {
      const courseId = btn.dataset.course;
      discardedIds.add(courseId);
      lastAction = { type: "discard", courseId };

      updateVisibleCourses();

      if (undoBanner && undoMessage) {
        undoMessage.textContent = "Sugerencia descartada. La IA no volverá a agregarla sin tu permiso.";
        undoBanner.hidden = false;
      }
    });
  });

  // Botón "Deshacer"
  if (btnUndo) {
    btnUndo.addEventListener("click", () => {
      if (!lastAction) return;

      if (lastAction.type === "discard") {
        discardedIds.delete(lastAction.courseId);
        updateVisibleCourses();
      } else if (lastAction.type === "toggle-add") {
        const card = document.querySelector(`.course-card[data-course-id="${lastAction.courseId}"]`);
        const addBtn = card ? card.querySelector(".btn-add-route") : null;
        if (card && addBtn) {
          card.classList.toggle("is-added", lastAction.previousState);
          addBtn.classList.toggle("is-confirmed", lastAction.previousState);
          addBtn.textContent = lastAction.previousState ? "Agregado a mi ruta ✓" : "Agregar a mi ruta";
        }
      }

      lastAction = null;
      if (undoBanner) {
        undoBanner.hidden = true;
      }
    });
  }

  /* ========================================================================
     2. Recordatorios de Oportunidades Guardadas
     ======================================================================== */
  const reminderButtons = document.querySelectorAll(".btn-remind");
  const reminderFeedback = document.getElementById("reminder-feedback");

  reminderButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const isPressed = btn.getAttribute("aria-pressed") === "true";
      const nextState = !isPressed;
      const offerName = btn.dataset.offer || "esta oferta";

      btn.setAttribute("aria-pressed", String(nextState));
      btn.textContent = nextState ? "Recordatorio activo ✓" : "Recordarme";

      if (reminderFeedback) {
        reminderFeedback.textContent = nextState
          ? `Recordatorio activado para "${offerName}" (aviso 24 h antes del cierre).`
          : `Recordatorio desactivado para "${offerName}".`;
      }
    });
  });

  /* ========================================================================
     3. Postulación Única con Prevención de Reenvíos
     ======================================================================== */
  const applyForm = document.getElementById("form-postulacion");
  const btnSubmit = document.getElementById("btn-enviar-postulacion");
  const badgeStatus = document.getElementById("badge-postulacion");
  const confirmationNote = document.getElementById("mensaje-confirmacion");
  const offerSelect = document.getElementById("postulante-oferta");
  const emailInput = document.getElementById("postulante-correo");

  const submittedOffers = new Set();

  function syncApplicationState() {
    if (!offerSelect || !btnSubmit || !badgeStatus || !confirmationNote) return;

    const currentOffer = offerSelect.value;
    if (submittedOffers.has(currentOffer)) {
      btnSubmit.disabled = true;
      btnSubmit.textContent = "Postulación enviada";
      badgeStatus.textContent = "Estado: Recibida";
      badgeStatus.classList.add("received");
      confirmationNote.textContent = `Tu postulación a "${currentOffer}" ya fue recibida. No necesitas reenviar tu CV.`;
      confirmationNote.classList.add("is-success");
    } else {
      btnSubmit.disabled = false;
      btnSubmit.textContent = "Enviar postulación";
      badgeStatus.textContent = "Estado: Lista para enviar";
      badgeStatus.classList.remove("received");
      confirmationNote.textContent = "Al enviar, bloquearemos reenvíos accidentales para esta vacante.";
      confirmationNote.classList.remove("is-success");
    }
  }

  if (offerSelect) {
    offerSelect.addEventListener("change", syncApplicationState);
  }

  if (applyForm) {
    applyForm.addEventListener("submit", (event) => {
      event.preventDefault();

      if (emailInput && !emailInput.checkValidity()) {
        emailInput.focus();
        if (confirmationNote) {
          confirmationNote.textContent = "Por favor, verifica que tu correo electrónico tenga un formato válido.";
        }
        return;
      }

      const selectedOffer = offerSelect ? offerSelect.value : "Oportunidad seleccionada";
      if (submittedOffers.has(selectedOffer)) return;

      submittedOffers.add(selectedOffer);
      syncApplicationState();
    });
  }
});


/* ==========================================================================
   Módulo Profesionales en Transición (profesionales.html)
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const skillCheckboxes = document.querySelectorAll('input[name="habilidades"]');
  const affinityLive = document.getElementById("afinidad-live");

  // 1. Recálculo de afinidad por sector según habilidades marcadas
  const sectorWeights = {
    producto: {
      Planificación: 30,
      Comunicación: 25,
      Liderazgo: 30,
      Datos: 10,
      Creatividad: 5,
    },
    analitica: {
      Planificación: 25,
      Comunicación: 15,
      Liderazgo: 10,
      Datos: 40,
      Creatividad: 10,
    },
    experiencia: {
      Planificación: 10,
      Comunicación: 30,
      Liderazgo: 25,
      Datos: 5,
      Creatividad: 30,
    },
  };

  function recalculateAffinity() {
    if (!skillCheckboxes.length) return;

    const activeSkills = Array.from(skillCheckboxes)
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);

    const summaryParts = [];

    Object.entries(sectorWeights).forEach(([sectorKey, weights]) => {
      let score = 0;
      const usedFactors = [];

      activeSkills.forEach((skill) => {
        if (weights[skill]) {
          score += weights[skill];
          usedFactors.push(`${skill} (${weights[skill]}%)`);
        }
      });

      const bar = document.getElementById(`afinidad-bar-${sectorKey}`);
      const text = document.getElementById(`afinidad-text-${sectorKey}`);
      const detail = document.getElementById(`detalle-sector-${sectorKey}`);

      if (bar) {
        bar.value = score;
        bar.textContent = `${score}%`;
      }
      if (text) {
        text.textContent = `${score}%`;
      }
      if (detail) {
        detail.innerHTML = usedFactors.length
          ? `<strong>Datos usados por la IA:</strong> Afinidad calculada con tus habilidades activas: <em>${usedFactors.join(", ")}</em>.`
          : `<strong>Datos usados por la IA:</strong> No has marcado habilidades. Activa al menos una casilla para calcular tu compatibilidad.`;
      }

      summaryParts.push(`${sectorKey}: ${score}%`);
    });

    if (affinityLive) {
      affinityLive.textContent = `Afinidad recalculada. ${summaryParts.join(", ")}.`;
    }
  }

  skillCheckboxes.forEach((cb) => {
    cb.addEventListener("change", recalculateAffinity);
  });

  if (skillCheckboxes.length) {
    recalculateAffinity();
  }

  // 2. Comparador de ofertas y verificación de requisitos
  const offersCatalog = {
    "po-digital": {
      title: "Product Owner de Servicios Digitales",
      requirements: [
        { text: "Más de 5 años gestionando equipos multidisciplinarios y plazos.", met: true },
        { text: "Experiencia en definición de indicadores clave (KPI) y reportes.", met: true },
        { text: "Comunicación directa con clientes internos o partes interesadas.", met: true },
        { text: "Certificación oficial Scrum Product Owner (CSPO) vigente.", met: false },
      ],
    },
    "analista-ops": {
      title: "Especialista en Analítica de Operaciones",
      requirements: [
        { text: "Experiencia analizando métricas operativas y tableros de control.", met: true },
        { text: "Capacidad demostrada de planificación y mejora de procesos.", met: true },
        { text: "Síntesis ejecutiva para presentar hallazgos a gerencia.", met: true },
        { text: "Experiencia previa trabajando en modalidad 100% remota.", met: true },
      ],
    },
    "lider-cx": {
      title: "Coordinador de Experiencia de Cliente (CX)",
      requirements: [
        { text: "Liderazgo de equipos de atención, soporte o relación con clientes.", met: true },
        { text: "Comunicación empática y resolución de incidencias complejas.", met: true },
        { text: "Manejo de herramientas de mapeo de viaje del cliente (Customer Journey).", met: false },
        { text: "Dominio avanzado de software de diseño de interfaces (Figma).", met: false },
      ],
    },
    "gestor-proyectos": {
      title: "Líder de Proyectos de Transformación",
      requirements: [
        { text: "Más de 5 años liderando proyectos transversales de negocio.", met: true },
        { text: "Planificación presupuestal y seguimiento de hitos trimestrales.", met: true },
        { text: "Coordinación con áreas técnicas y de operaciones.", met: true },
        { text: "Disponibilidad para trabajo presencial en sede central.", met: true },
      ],
    },
  };

  const modalityFilter = document.getElementById("filtro-modalidad");
  const salaryFilter = document.getElementById("filtro-sueldo");
  const tableRows = document.querySelectorAll("#tabla-ofertas tbody tr");
  const emptyTableMsg = document.getElementById("tabla-vacia-msg");
  const offerRadios = document.querySelectorAll('input[name="oferta-elegida"]');

  const reqSubtitle = document.getElementById("subtitulo-oferta-activa");
  const reqCounter = document.getElementById("recuento-requisitos");
  const reqList = document.getElementById("lista-requisitos");

  const proForm = document.getElementById("form-postulacion-pro");
  const btnPostularPro = document.getElementById("btn-postular-pro");
  const statusPro = document.getElementById("estado-postulacion-pro");
  const feedbackPro = document.getElementById("feedback-postulacion-pro");
  const warningBox = document.getElementById("aviso-requisito-faltante");
  const warningText = document.getElementById("texto-requisito-faltante");
  const btnPostularIgual = document.getElementById("btn-postular-igual");
  const btnCancelarEnvio = document.getElementById("btn-cancelar-envio");

  const submittedProOffers = new Set();

  function getSelectedOfferId() {
    const checked = document.querySelector('input[name="oferta-elegida"]:checked');
    return checked ? checked.value : "po-digital";
  }

  function renderRequirementsAndStatus() {
    const offerId = getSelectedOfferId();
    const offer = offersCatalog[offerId];
    if (!offer || !reqList) return;

    tableRows.forEach((row) => {
      row.classList.toggle("is-selected-row", row.dataset.offerId === offerId);
    });

    if (reqSubtitle) {
      reqSubtitle.textContent = `Oferta elegida: ${offer.title}`;
    }

    const metCount = offer.requirements.filter((r) => r.met).length;
    const totalCount = offer.requirements.length;

    if (reqCounter) {
      reqCounter.textContent = `Cumples ${metCount} de ${totalCount} requisitos`;
    }

    reqList.innerHTML = offer.requirements
      .map(
        (req) => `
        <li class="req-item ${req.met ? "is-met" : "is-missing"}">
          <span class="req-badge ${req.met ? "met" : "missing"}">${req.met ? "Cumples" : "No cumples"}</span>
          <span>${req.text}</span>
        </li>
      `
      )
      .join("");

    if (warningBox) {
      warningBox.hidden = true;
    }

    if (btnPostularPro && statusPro && feedbackPro) {
      if (submittedProOffers.has(offerId)) {
        btnPostularPro.disabled = true;
        btnPostularPro.textContent = "Postulación enviada";
        statusPro.textContent = "Estado: Recibida";
        statusPro.classList.add("received");
        feedbackPro.textContent = `Tu postulación a "${offer.title}" ya está registrada.`;
        feedbackPro.classList.add("is-success");
      } else {
        btnPostularPro.disabled = false;
        btnPostularPro.textContent = "Postular";
        statusPro.textContent = "Estado: Lista para revisar";
        statusPro.classList.remove("received");
        feedbackPro.textContent = "Verificaremos tus requisitos antes de registrar el envío.";
        feedbackPro.classList.remove("is-success");
      }
    }
  }

  function filterComparisonTable() {
    if (!tableRows.length) return;

    const selectedModality = modalityFilter ? modalityFilter.value : "todas";
    const minSalary = salaryFilter ? Number(salaryFilter.value) || 0 : 0;
    let visibleRows = 0;

    tableRows.forEach((row) => {
      const rowModality = row.dataset.modality;
      const rowSalary = Number(row.dataset.salary) || 0;
      const matchesModality = selectedModality === "todas" || rowModality === selectedModality;
      const matchesSalary = rowSalary >= minSalary;

      const isVisible = matchesModality && matchesSalary;
      row.hidden = !isVisible;
      if (isVisible) visibleRows++;
    });

    if (emptyTableMsg) {
      emptyTableMsg.hidden = visibleRows > 0;
    }
  }

  if (modalityFilter) modalityFilter.addEventListener("change", filterComparisonTable);
  if (salaryFilter) salaryFilter.addEventListener("input", filterComparisonTable);

  offerRadios.forEach((radio) => {
    radio.addEventListener("change", renderRequirementsAndStatus);
  });

  tableRows.forEach((row) => {
    row.addEventListener("click", (event) => {
      if (event.target.tagName === "INPUT" || event.target.tagName === "LABEL") return;
      const radio = row.querySelector('input[type="radio"]');
      if (radio) {
        radio.checked = true;
        renderRequirementsAndStatus();
      }
    });
  });

  function finalizeProApplication(offerId) {
    submittedProOffers.add(offerId);
    renderRequirementsAndStatus();
  }

  if (proForm) {
    proForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const offerId = getSelectedOfferId();
      const offer = offersCatalog[offerId];
      if (!offer || submittedProOffers.has(offerId)) return;

      const missingReqs = offer.requirements.filter((r) => !r.met);

      if (missingReqs.length > 0 && warningBox && warningText) {
        const missingDescriptions = missingReqs.map((r) => r.text).join(" / ");
        warningText.textContent = `No cumples con: ${missingDescriptions}. Muchas empresas valoran tu experiencia equivalente, pero puedes decidir si deseas postular igual.`;
        warningBox.hidden = false;
        if (btnPostularIgual) btnPostularIgual.focus();
      } else {
        finalizeProApplication(offerId);
      }
    });
  }

  if (btnPostularIgual) {
    btnPostularIgual.addEventListener("click", () => {
      const offerId = getSelectedOfferId();
      finalizeProApplication(offerId);
    });
  }

  if (btnCancelarEnvio && warningBox) {
    btnCancelarEnvio.addEventListener("click", () => {
      warningBox.hidden = true;
      const compareSection = document.getElementById("comparar");
      if (compareSection) compareSection.scrollIntoView({ behavior: "smooth" });
    });
  }

  if (reqList) {
    renderRequirementsAndStatus();
  }
});


/* ==========================================================================
   Módulo Vista Accesible y Preferencias Persistentes (accesible.html)
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "conecta_empleo_a11y_prefs";
  const fontScales = ["normal", "lg", "xl"];
  let prefs = { fontScale: "normal", highContrast: false };

  function loadA11yPrefs() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && fontScales.includes(parsed.fontScale)) {
          prefs.fontScale = parsed.fontScale;
        }
        if (parsed && typeof parsed.highContrast === "boolean") {
          prefs.highContrast = parsed.highContrast;
        }
      }
    } catch (error) {
      // Fallback silencioso si localStorage no está disponible
    }
  }

  function saveA11yPrefs() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (error) {
      // Ignorar errores de cuota o privacidad del navegador
    }
  }

  const btnFontDecrease = document.getElementById("btn-font-decrease");
  const btnFontIncrease = document.getElementById("btn-font-increase");
  const btnHighContrast = document.getElementById("btn-high-contrast");
  const btnReadAloud = document.getElementById("btn-read-aloud");
  const a11yStatus = document.getElementById("a11y-status");

  function applyA11yPrefs() {
    const root = document.documentElement;
    root.classList.remove("font-scale-lg", "font-scale-xl", "high-contrast");

    if (prefs.fontScale === "lg") {
      root.classList.add("font-scale-lg");
    } else if (prefs.fontScale === "xl") {
      root.classList.add("font-scale-xl");
    }

    if (prefs.highContrast) {
      root.classList.add("high-contrast");
    }

    if (btnHighContrast) {
      btnHighContrast.setAttribute("aria-pressed", String(prefs.highContrast));
    }

    if (a11yStatus) {
      const scaleLabels = {
        normal: "Tamaño normal",
        lg: "Letra grande (112%)",
        xl: "Letra extra grande (125%)",
      };
      const contrastText = prefs.highContrast ? " · Alto contraste activo" : "";
      a11yStatus.textContent = `${scaleLabels[prefs.fontScale]}${contrastText}. Tus ajustes se guardan automáticamente.`;
    }
  }

  // Cargar y aplicar preferencias en todas las páginas de Conecta Empleo
  loadA11yPrefs();
  applyA11yPrefs();

  if (btnFontDecrease) {
    btnFontDecrease.addEventListener("click", () => {
      const idx = fontScales.indexOf(prefs.fontScale);
      if (idx > 0) {
        prefs.fontScale = fontScales[idx - 1];
        saveA11yPrefs();
        applyA11yPrefs();
      }
    });
  }

  if (btnFontIncrease) {
    btnFontIncrease.addEventListener("click", () => {
      const idx = fontScales.indexOf(prefs.fontScale);
      if (idx < fontScales.length - 1) {
        prefs.fontScale = fontScales[idx + 1];
        saveA11yPrefs();
        applyA11yPrefs();
      }
    });
  }

  if (btnHighContrast) {
    btnHighContrast.addEventListener("click", () => {
      prefs.highContrast = !prefs.highContrast;
      saveA11yPrefs();
      applyA11yPrefs();
    });
  }

  // Lectura en voz alta (con respaldo visual si el navegador no soporta síntesis de voz)
  if (btnReadAloud) {
    btnReadAloud.addEventListener("click", () => {
      const isReading = btnReadAloud.getAttribute("aria-pressed") === "true";

      if (isReading) {
        btnReadAloud.setAttribute("aria-pressed", "false");
        btnReadAloud.textContent = "Leer en voz alta";
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        if (a11yStatus) {
          a11yStatus.textContent = "Lectura en voz alta detenida.";
        }
        return;
      }

      btnReadAloud.setAttribute("aria-pressed", "true");
      btnReadAloud.textContent = "Detener lectura";

      const textToRead =
        "Rosa, busca empleo a tu ritmo. Tienes tres opciones principales: Buscar empleo, Mis postulaciones, y Ayuda y privacidad. Tu postulación actual está en etapa de revisión.";

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(textToRead);
        utterance.lang = "es-PE";
        utterance.onend = () => {
          btnReadAloud.setAttribute("aria-pressed", "false");
          btnReadAloud.textContent = "Leer en voz alta";
        };
        window.speechSynthesis.speak(utterance);
      }

      if (a11yStatus) {
        a11yStatus.textContent = "Leyendo resumen de la pantalla en voz alta...";
      }
    });
  }

  // Asistente de dictado por voz simulado con revisión y corrección previa
  const toggleVoiceAssistant = document.getElementById("toggle-asistente-voz");
  const btnDictateVoice = document.getElementById("btn-dictar-voz");
  const searchInputRosa = document.getElementById("campo-busqueda-rosa");
  const voiceConfirmBox = document.getElementById("panel-entendimos-voz");
  const voiceUnderstoodText = document.getElementById("texto-entendimos-voz");
  const btnEditVoiceText = document.getElementById("btn-corregir-texto");
  const btnDiscardVoice = document.getElementById("btn-descartar-voz");
  const searchFormRosa = document.getElementById("form-busqueda-accesible");
  const searchStatusRosa = document.getElementById("estado-busqueda-rosa");
  const jobTitleRosa = document.getElementById("titulo-oferta-rosa");
  const btnApplyRosa = document.getElementById("btn-postular-rosa");
  const trackingOfferRosa = document.getElementById("oferta-seguimiento-rosa");

  const simulatedVoicePhrases = [
    "Atención al cliente turno mañana",
    "Recepción o apoyo administrativo cerca de mi casa",
    "Cajera medio tiempo sin experiencia previa",
  ];
  let phraseIndex = 0;

  if (toggleVoiceAssistant && btnDictateVoice) {
    toggleVoiceAssistant.addEventListener("change", () => {
      const enabled = toggleVoiceAssistant.checked;
      btnDictateVoice.disabled = !enabled;
      if (!enabled && voiceConfirmBox) {
        voiceConfirmBox.hidden = true;
      }
      if (searchStatusRosa) {
        searchStatusRosa.textContent = enabled
          ? "Asistente de voz activado. Siempre puedes escribir directamente."
          : "Asistente de voz desactivado. Usa el cuadro de texto para buscar.";
      }
    });
  }

  if (btnDictateVoice && searchInputRosa && voiceConfirmBox && voiceUnderstoodText) {
    btnDictateVoice.addEventListener("click", () => {
      const recognized = simulatedVoicePhrases[phraseIndex % simulatedVoicePhrases.length];
      phraseIndex++;

      searchInputRosa.value = recognized;
      voiceUnderstoodText.textContent = `Entendimos: «${recognized}». Puedes corregirlo.`;
      voiceConfirmBox.hidden = false;

      if (searchStatusRosa) {
        searchStatusRosa.textContent = "Revisa el texto dictado y pulsa Buscar empleo cuando estés lista.";
      }
    });
  }

  if (btnEditVoiceText && searchInputRosa) {
    btnEditVoiceText.addEventListener("click", () => {
      searchInputRosa.focus();
      searchInputRosa.select();
    });
  }

  if (btnDiscardVoice && searchInputRosa && voiceConfirmBox) {
    btnDiscardVoice.addEventListener("click", () => {
      searchInputRosa.value = "";
      voiceConfirmBox.hidden = true;
      searchInputRosa.focus();
      if (searchStatusRosa) {
        searchStatusRosa.textContent = "Dictado borrado. Escribe lo que deseas buscar.";
      }
    });
  }

  if (searchFormRosa && searchInputRosa && searchStatusRosa) {
    searchFormRosa.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = searchInputRosa.value.trim();

      if (!query) {
        searchStatusRosa.textContent = "Escribe o dicta un tipo de trabajo antes de buscar.";
        searchInputRosa.focus();
        return;
      }

      if (voiceConfirmBox) {
        voiceConfirmBox.hidden = true;
      }
      searchStatusRosa.textContent = `Búsqueda confirmada para «${query}». Mostrando oferta compatible en lenguaje claro.`;
    });
  }

  if (btnApplyRosa && jobTitleRosa && trackingOfferRosa) {
    btnApplyRosa.addEventListener("click", () => {
      btnApplyRosa.disabled = true;
      btnApplyRosa.textContent = "Postulación registrada ✓";
      trackingOfferRosa.textContent = `Seguimiento de: ${jobTitleRosa.textContent}`;
    });
  }

  // Control de privacidad del CV
  const cvVisibilityCheck = document.getElementById("check-visibilidad-cv");
  const cvPrivacyStatus = document.getElementById("estado-privacidad-cv");

  if (cvVisibilityCheck && cvPrivacyStatus) {
    cvVisibilityCheck.addEventListener("change", () => {
      cvPrivacyStatus.textContent = cvVisibilityCheck.checked
        ? "Tu CV está visible solo para empresas verificadas."
        : "Tu CV está oculto. Ninguna empresa podrá verlo hasta que vuelvas a marcar esta casilla.";
    });
  }
});
