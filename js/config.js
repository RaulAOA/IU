/*
 * Configuración opcional.
 *
 * Por defecto las respuestas se guardan solo en el navegador (localStorage), lo que sirve
 * para demos, kioscos o recoger respuestas en un mismo dispositivo.
 *
 * Para recogerlas en un servidor, pon aquí una URL que acepte un POST con JSON
 * (por ejemplo un endpoint de Formspree, un Google Apps Script o tu propia API).
 * Se enviará: { surveyId, surveyTitle, submittedAt, answers }
 */
const CONFIG = {
  SUBMIT_URL: "",
};
