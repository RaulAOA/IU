/*
 * Definiciones de encuestas incluidas en el proyecto.
 *
 * Cada encuesta es un objeto con:
 *   id, title, description, category, sections[]
 * Cada sección tiene: title, questions[]
 * Cada pregunta tiene:
 *   id        identificador único dentro de la encuesta
 *   type      text | textarea | email | number | date | single | multiple | select | scale | consent
 *   label     enunciado
 *   help      (opcional) texto de ayuda
 *   required  (opcional) obligatoria
 *   options   (single / multiple / select) lista de opciones
 *   other     (opcional, single / multiple) añade la opción "Otro" con texto libre
 *   min, max, minLabel, maxLabel   (scale / number)
 *   max_select (opcional, multiple) número máximo de opciones
 *   showIf    (opcional) { q: "idPregunta", in: ["valor", ...] } → solo se muestra si
 *             la respuesta a esa pregunta coincide con alguno de los valores
 */

const BUILTIN_SURVEYS = [
  {
    id: "futbol-espana",
    title: "Cómo vemos el fútbol en España (2026)",
    description:
      "Encuesta anónima sobre la forma de consumir fútbol hoy en España: plataformas, " +
      "precios de la oferta legal y el auge de la piratería (IPTV, webs y apps no oficiales). " +
      "Tarda unos 4 minutos. No se recoge ningún dato que te identifique.",
    category: "Satisfacción · Consumo",
    accent: "#16a34a",
    sections: [
      {
        title: "Sobre ti",
        questions: [
          {
            id: "edad",
            type: "single",
            label: "¿Qué edad tienes?",
            required: true,
            options: ["Menos de 18", "18–24", "25–34", "35–44", "45–54", "55–64", "65 o más"],
          },
          {
            id: "ccaa",
            type: "select",
            label: "¿En qué comunidad autónoma vives?",
            required: true,
            options: [
              "Andalucía", "Aragón", "Asturias", "Baleares", "Canarias", "Cantabria",
              "Castilla-La Mancha", "Castilla y León", "Cataluña", "Ceuta", "Comunidad Valenciana",
              "Extremadura", "Galicia", "La Rioja", "Madrid", "Melilla", "Murcia", "Navarra",
              "País Vasco", "Vivo fuera de España",
            ],
          },
          {
            id: "frecuencia",
            type: "single",
            label: "¿Con qué frecuencia ves partidos de fútbol?",
            required: true,
            options: [
              "Varias veces por semana",
              "Una vez por semana",
              "Algunas veces al mes",
              "Solo partidos importantes",
              "Casi nunca",
            ],
          },
          {
            id: "competiciones",
            type: "multiple",
            label: "¿Qué competiciones sigues?",
            help: "Marca todas las que apliquen.",
            required: true,
            options: [
              "LaLiga EA Sports (Primera)",
              "LaLiga Hypermotion (Segunda)",
              "Champions / Europa / Conference League",
              "Copa del Rey / Supercopa",
              "Liga F (fútbol femenino)",
              "Selección española",
              "Ligas extranjeras (Premier, Serie A…)",
            ],
            other: true,
          },
        ],
      },
      {
        title: "Cómo lo ves",
        questions: [
          {
            id: "medios",
            type: "multiple",
            label: "¿Por qué vías ves fútbol habitualmente?",
            help: "Respuesta anónima. Marca todas las que uses.",
            required: true,
            options: [
              "Suscripción propia de operador o plataforma (Movistar+, DAZN, Orange, etc.)",
              "Cuenta compartida con familia o amigos",
              "En un bar o restaurante",
              "TV en abierto",
              "Lista IPTV no oficial",
              "Webs de streaming no oficiales",
              "Apps o decodificadores modificados",
              "Resúmenes en redes sociales / YouTube",
            ],
            other: true,
          },
          {
            id: "gasto",
            type: "single",
            label: "¿Cuánto gastas al mes, aproximadamente, en ver fútbol de forma legal?",
            required: true,
            options: ["0 €", "Menos de 15 €", "15–30 €", "30–50 €", "50–80 €", "Más de 80 €"],
          },
          {
            id: "dispositivo",
            type: "single",
            label: "¿Dónde lo ves con más frecuencia?",
            options: ["Televisión", "Ordenador", "Móvil", "Tablet", "Proyector"],
          },
        ],
      },
      {
        title: "Precio de la oferta legal",
        questions: [
          {
            id: "precio_justo",
            type: "scale",
            label: "¿Cómo de justo te parece el precio actual para ver todo el fútbol de forma legal?",
            required: true,
            min: 1,
            max: 5,
            minLabel: "Nada justo",
            maxLabel: "Muy justo",
          },
          {
            id: "fragmentacion",
            type: "scale",
            label: "¿Cuánto te molesta tener que contratar varias plataformas para ver todas las competiciones?",
            required: true,
            min: 1,
            max: 5,
            minLabel: "Nada",
            maxLabel: "Muchísimo",
          },
          {
            id: "precio_max",
            type: "number",
            label: "¿Cuánto pagarías como máximo al mes por un paquete con TODO el fútbol que te interesa?",
            help: "En euros. Escribe 0 si no pagarías nada.",
            required: true,
            min: 0,
            max: 300,
          },
          {
            id: "satisfaccion_legal",
            type: "scale",
            label: "Si pagas por ver fútbol, ¿qué satisfacción tienes con el servicio (calidad, estabilidad, app…)?",
            min: 1,
            max: 10,
            minLabel: "Muy baja",
            maxLabel: "Muy alta",
          },
        ],
      },
      {
        title: "Piratería",
        questions: [
          {
            id: "pirateria_uso",
            type: "single",
            label: "En los últimos 12 meses, ¿has visto fútbol por vías no oficiales (IPTV, webs, apps)?",
            help: "La encuesta es anónima: responde con sinceridad.",
            required: true,
            options: ["Sí, de forma habitual", "Sí, de vez en cuando", "No, nunca", "Prefiero no responder"],
          },
          {
            id: "pirateria_motivos",
            type: "multiple",
            label: "¿Cuáles son los principales motivos?",
            required: true,
            showIf: { q: "pirateria_uso", in: ["Sí, de forma habitual", "Sí, de vez en cuando"] },
            options: [
              "El precio de la oferta legal",
              "Tener que pagar varias plataformas",
              "Solo quiero ver partidos sueltos",
              "Es más cómodo / fácil de usar",
              "Mi equipo no se emite en lo que tengo contratado",
              "Todo el mundo a mi alrededor lo hace",
            ],
            other: true,
          },
          {
            id: "pirateria_gasto",
            type: "single",
            label: "¿Pagas algo por ese acceso no oficial?",
            showIf: { q: "pirateria_uso", in: ["Sí, de forma habitual", "Sí, de vez en cuando"] },
            options: ["No, es gratis", "Menos de 5 € al mes", "5–15 € al mes", "Más de 15 € al mes"],
          },
          {
            id: "bloqueos",
            type: "single",
            label: "¿Has notado bloqueos de webs o servicios durante los partidos (medidas antipiratería)?",
            required: true,
            options: [
              "Sí, me han afectado a la piratería",
              "Sí, me han afectado a webs o servicios legales que no tenían nada que ver",
              "He oído hablar de ello, pero no me ha afectado",
              "No sabía nada",
            ],
          },
          {
            id: "volver_legal",
            type: "single",
            label: "¿Qué te haría ver el fútbol solo por vías legales?",
            required: true,
            options: [
              "Un precio más bajo",
              "Una sola plataforma con todo",
              "Pases por partido o por jornada",
              "Mejor calidad / menos retraso",
              "Multas o bloqueos más duros",
              "Nada, ya lo veo legal",
            ],
            other: true,
          },
          {
            id: "opinion_sanciones",
            type: "scale",
            label: "¿Estás de acuerdo con multar a los usuarios que ven fútbol pirata?",
            min: 1,
            max: 5,
            minLabel: "Totalmente en desacuerdo",
            maxLabel: "Totalmente de acuerdo",
          },
          {
            id: "comentarios",
            type: "textarea",
            label: "¿Algo más que quieras contar?",
            help: "Opcional. No incluyas datos personales.",
          },
        ],
      },
    ],
  },

  {
    id: "evento-tech",
    title: "Confirmación de asistencia · Jornada Tech 2027",
    description:
      "Formulario de inscripción a un evento tecnológico: datos de contacto, modalidad, " +
      "charlas y talleres que te interesan y necesidades de accesibilidad o alimentación.",
    category: "Asistencia · Eventos",
    accent: "#4f46e5",
    sections: [
      {
        title: "Tus datos",
        questions: [
          { id: "nombre", type: "text", label: "Nombre y apellidos", required: true },
          { id: "email", type: "email", label: "Correo electrónico", required: true, help: "Te enviaremos la entrada aquí." },
          { id: "empresa", type: "text", label: "Empresa, universidad u organización" },
          {
            id: "perfil",
            type: "single",
            label: "¿Cuál describe mejor tu perfil?",
            required: true,
            options: [
              "Desarrollo / Ingeniería",
              "Datos / IA",
              "Sistemas / DevOps / Cloud",
              "Ciberseguridad",
              "Producto / Diseño",
              "Estudiante",
              "Dirección / Negocio",
            ],
            other: true,
          },
          {
            id: "experiencia",
            type: "single",
            label: "Años de experiencia en el sector",
            options: ["Ninguna aún", "Menos de 2", "2–5", "5–10", "Más de 10"],
          },
        ],
      },
      {
        title: "Asistencia",
        questions: [
          {
            id: "modalidad",
            type: "single",
            label: "¿Cómo vas a asistir?",
            required: true,
            options: ["Presencial", "Online (streaming)", "Todavía no lo sé"],
          },
          {
            id: "dias",
            type: "multiple",
            label: "¿Qué días vas a venir?",
            required: true,
            showIf: { q: "modalidad", in: ["Presencial", "Todavía no lo sé"] },
            options: ["Día 1 · Charlas", "Día 2 · Talleres", "Día 3 · Networking y hackathon"],
          },
          {
            id: "tracks",
            type: "multiple",
            label: "¿Qué temas te interesan más?",
            help: "Elige hasta 3.",
            required: true,
            max_select: 3,
            options: [
              "Inteligencia artificial y agentes",
              "Desarrollo web y móvil",
              "Cloud y plataformas",
              "Ciberseguridad",
              "Datos y analítica",
              "Hardware, IoT y robótica",
              "Carrera profesional y emprendimiento",
            ],
          },
          {
            id: "taller",
            type: "select",
            label: "Taller práctico al que quieres apuntarte (plazas limitadas)",
            showIf: { q: "dias", in: ["Día 2 · Talleres"] },
            options: [
              "Construye tu primer agente con IA",
              "Despliegue con contenedores en 60 minutos",
              "Capture the Flag para principiantes",
              "Visualización de datos en el navegador",
              "Ninguno",
            ],
          },
          {
            id: "como_conociste",
            type: "single",
            label: "¿Cómo te enteraste del evento?",
            options: ["Redes sociales", "Compañeros de trabajo / clase", "Universidad", "Newsletter", "Comunidad o meetup"],
            other: true,
          },
          {
            id: "expectativas",
            type: "scale",
            label: "¿Qué expectativas tienes con el evento?",
            min: 1,
            max: 5,
            minLabel: "Bajas",
            maxLabel: "Muy altas",
          },
        ],
      },
      {
        title: "Logística",
        questions: [
          {
            id: "alimentacion",
            type: "multiple",
            label: "Necesidades de alimentación",
            showIf: { q: "modalidad", in: ["Presencial", "Todavía no lo sé"] },
            options: ["Ninguna", "Vegetariana", "Vegana", "Sin gluten", "Sin lactosa", "Halal"],
            other: true,
          },
          {
            id: "accesibilidad",
            type: "textarea",
            label: "¿Necesitas alguna adaptación de accesibilidad?",
            help: "Movilidad, intérprete de lengua de signos, subtítulos… Opcional.",
          },
          {
            id: "camiseta",
            type: "single",
            label: "Talla de camiseta del evento",
            showIf: { q: "modalidad", in: ["Presencial"] },
            options: ["XS", "S", "M", "L", "XL", "XXL", "No quiero camiseta"],
          },
          {
            id: "pregunta_ponentes",
            type: "textarea",
            label: "¿Qué te gustaría preguntar a los ponentes?",
          },
          {
            id: "rgpd",
            type: "consent",
            label:
              "Acepto que mis datos se usen únicamente para gestionar mi inscripción a este evento y " +
              "que se eliminen al terminar.",
            required: true,
          },
        ],
      },
    ],
  },
];
