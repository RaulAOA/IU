/* Persistencia en localStorage: encuestas creadas por el usuario y respuestas. */

const Store = (() => {
  const CUSTOM_KEY = "iu.custom-surveys";
  const RESP_PREFIX = "iu.responses.";

  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

  return {
    customSurveys: () => read(CUSTOM_KEY, []),

    allSurveys() {
      return [...BUILTIN_SURVEYS.map((s) => ({ ...s, builtin: true })), ...this.customSurveys()];
    },

    getSurvey(id) {
      return this.allSurveys().find((s) => s.id === id) || null;
    },

    saveCustom(survey) {
      const list = this.customSurveys().filter((s) => s.id !== survey.id);
      list.push(survey);
      write(CUSTOM_KEY, list);
    },

    deleteCustom(id) {
      write(CUSTOM_KEY, this.customSurveys().filter((s) => s.id !== id));
      localStorage.removeItem(RESP_PREFIX + id);
    },

    responses: (id) => read(RESP_PREFIX + id, []),

    addResponse(id, answers) {
      const list = read(RESP_PREFIX + id, []);
      list.push({ at: new Date().toISOString(), answers });
      write(RESP_PREFIX + id, list);
    },

    clearResponses: (id) => localStorage.removeItem(RESP_PREFIX + id),

    importResponses(id, list) {
      write(RESP_PREFIX + id, [...read(RESP_PREFIX + id, []), ...list]);
    },
  };
})();
