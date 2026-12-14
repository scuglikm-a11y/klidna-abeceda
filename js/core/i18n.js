/* ==========================================================================
   JÁDRO: Vícejazyčný motor (i18n) — připraveno pro cs, sk, en, de od 1. dne
   ========================================================================== */

(function (global) {
  'use strict';

  const PACKS = global.KLIDNA_LANG_PACKS || (global.KLIDNA_LANG_PACKS = {});
  let activeCode = 'cs';

  function setLang(code) {
    if (PACKS[code]) activeCode = code;
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = activeCode;
    }
    return getPack();
  }

  function getLang() {
    return activeCode;
  }

  function getPack() {
    return PACKS[activeCode] || PACKS.cs || {};
  }

  function t(key, fallback) {
    const pack = getPack();
    const strings = pack.strings || {};
    if (Object.prototype.hasOwnProperty.call(strings, key)) {
      return strings[key];
    }
    return fallback !== undefined ? fallback : key;
  }

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stripDiacritics(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  global.KlidnaI18n = {
    setLang,
    getLang,
    getPack,
    t,
    escapeHtml,
    stripDiacritics
  };
})(window);
