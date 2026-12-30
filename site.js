(function () {
  "use strict";

  var profiles = [
    { id: "discord", title: "Discord", description: { ru: "Discord", en: "Discord" }, handle: "человек", handleLabel: { ru: "человек", en: "человек" }, href: "https://discord.com/users/1546478963428425839" },
    { id: "github", title: "GitHub", description: { ru: "GitHub", en: "GitHub" }, handle: "al_cull", handleLabel: { ru: "al_cull", en: "al_cull" }, href: "https://github.com/guiahrdouhiath" },
    { id: "xbox", title: "Xbox", description: { ru: "Xbox", en: "Xbox" }, handle: "AweninKing", handleLabel: { ru: "AweninKing", en: "AweninKing" }, href: "https://www.xbox.com/play/user/AweninKing" }
  ];
  var routes = { home: true, links: true, files: true, about: true };
  var copy = {
    ru: {
      siteTitle: "boom.Cloud",
      archive: "",
      lead: "",
      openFiles: "Открыть файлы",
      myLinks: "Мои ссылки",
      archiveSections: "",
      sections: "Разделы",
      chooseSection: "Выберите нужный раздел",
      profileList: "Discord, GitHub и Xbox",
      fileList: "",
      smpTitle: "Переход на СМПи",
      smpDescription: "",
      smpAction: "Перейти на портал",
      linksTitle: "Мои ссылки",
      linksIntro: "Профили и внешние контакты",
      linksSection: "",
      filesTitle: "Файлы",
      filesIntro: "",
      filesSection: "",
      loading: "Загрузка",
      search: "Поиск по имени файла",
      allExtensions: "Все",
      shown: "Показано {shown} из {total}",
      noMatches: "Нет совпадений. Измените запрос или фильтр.",
      download: "Скачать",
      go: "Перейти",
      copy: "Скопировать",
      copied: "Скопировано",
      sectionsCount: "раздела",
      filesCount: "файлов",
      home: "Главная",
      links: "Мои ссылки",
      files: "Файлы",
      about: "Обо мне",
      nicknameLabel: "Ник", serverLabel: "Сервер",
      themeMinecraft: "Minecraft Original", themeAero: "Frutiger Aero",
      themeMinecraftShort: "Minecraft", themeAeroShort: "Aero",
      switchTheme: "Текущая тема — {theme}. Переключить на {nextTheme}"
    },
    en: {
      siteTitle: "boom.Cloud",
      archive: "",
      lead: "",
      openFiles: "Open files",
      myLinks: "My links",
      archiveSections: "",
      sections: "Sections",
      chooseSection: "Choose a section",
      profileList: "Discord, GitHub and Xbox",
      fileList: "",
      smpTitle: "SMP portal",
      smpDescription: "",
      smpAction: "Go to SMP",
      linksTitle: "My links",
      linksIntro: "Profiles and external contacts",
      linksSection: "",
      filesTitle: "Files",
      filesIntro: "",
      filesSection: "",
      loading: "Loading",
      search: "Search by file name",
      allExtensions: "All",
      shown: "Showing {shown} of {total}",
      noMatches: "No matches. Change the query or filter.",
      download: "Download",
      go: "Open",
      copy: "Copy",
      copied: "Copied",
      sectionsCount: "sections",
      filesCount: "files",
      home: "Home",
      links: "My links",
      files: "Files",
      about: "About",
      nicknameLabel: "Nickname", serverLabel: "Server",
      themeMinecraft: "Minecraft Original", themeAero: "Frutiger Aero",
      themeMinecraftShort: "Minecraft", themeAeroShort: "Aero",
      switchTheme: "Current theme: {theme}. Switch to {nextTheme}"
    }
  };

  var state = {
    language: readLanguage(),
    theme: readTheme(),
    files: null,
    query: "",
    extension: "all"
  };
  var app = document.getElementById("app");
  var particleFrames = [];
  var particleFramePromise = null;
  var sharedAudioContext = null;
  var activeIntroSources = [];
  var introTimers = [];
  var introRaf = 0;
  var currentYaw = 0;
  var spinDirection = 1;
  var angularSpeed = 360 / 14000;
  var yawLastTimestamp = null;
  var creeperSpinElement = document.querySelector(".creeper-display__spin");
  var creeperSceneCycle = { active: false, generation: 0, timers: [], raf: 0, phase: "idle", tntThrown: false };
  var tntThrow = { active: false, held: false, overlay: null, raf: 0, lastX: 0, lastY: 0, vx: 0, vy: 0, heldAt: 0, damaged: [] };
  var host = window.location.hostname || window.location.host || window.location.origin || "boom.creepers.cloud";

  function animateCreeperYaw(timestamp) {
    if (yawLastTimestamp !== null) {
      var deltaTime = timestamp - yawLastTimestamp;
      currentYaw += deltaTime * angularSpeed * spinDirection;
    }
    yawLastTimestamp = timestamp;
    if (creeperSpinElement) {
      creeperSpinElement.style.animation = "none";
      creeperSpinElement.style.transform = "rotateY(" + currentYaw + "deg)";
    }
    window.requestAnimationFrame(animateCreeperYaw);
  }

  function readLanguage() {
    try {
      var stored = window.localStorage.getItem("cloud_language");
      return stored === "en" ? "en" : "ru";
    } catch (error) {
      return "ru";
    }
  }

  function readTheme() {
    try {
      return window.localStorage.getItem("cloud_theme") === "frutiger-aero" ? "frutiger-aero" : "minecraft";
    } catch (error) {
      return "minecraft";
    }
  }

  function text(key, values) {
    var value = copy[state.language][key] || copy.ru[key] || key;
    Object.keys(values || {}).forEach(function (name) {
      value = value.replace("{" + name + "}", values[name]);
    });
    return value;
  }

  function localized(value) {
    return typeof value === "string" ? value : value[state.language];
  }

  function esc(value) {
    return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function cleanPathname(pathname) {
    return pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  }

  function route() {
    var pathname = cleanPathname(window.location.pathname);
    var value = pathname === "/" ? "home" : pathname.slice(1);
    return routes[value] ? value : "home";
  }

  function pathForRoute(name) {
    return name === "home" ? "/" : "/" + name;
  }

  function navigateToPath(path, replace) {
    var url = new URL(path, window.location.origin);
    var pathname = cleanPathname(url.pathname);
    var value = pathname === "/" ? "home" : pathname.slice(1);
    if (url.origin !== window.location.origin || !routes[value]) return false;
    if (replace) window.history.replaceState(null, "", pathForRoute(value));
    else window.history.pushState(null, "", pathForRoute(value));
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (route() === "files" && !state.files) loadFiles();
    return true;
  }

  function extension(name) {
    var match = String(name).match(/\.([^.]+)$/);
    return match ? "." + match[1].toLowerCase() : "без расширения";
  }

  function updateLanguageControls() {
    document.documentElement.lang = state.language;
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      var key = node.getAttribute("data-i18n");
      if (copy[state.language][key]) node.textContent = copy[state.language][key];
    });
    document.querySelectorAll("[data-language]").forEach(function (button) {
      var active = button.getAttribute("data-language") === state.language;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-pressed", "true");
      else button.setAttribute("aria-pressed", "false");
    });
    updateThemeControl();
  }

  function updateThemeControl() {
    var button = document.getElementById("theme-toggle");
    var label = button && button.querySelector(".theme-toggle__label");
    if (!button || !label) return;
    var isAero = state.theme === "frutiger-aero";
    var currentName = text(isAero ? "themeAero" : "themeMinecraft");
    var nextName = text(isAero ? "themeMinecraft" : "themeAero");
    label.textContent = text(isAero ? "themeAeroShort" : "themeMinecraftShort");
    button.setAttribute("aria-pressed", isAero ? "true" : "false");
    button.setAttribute("aria-label", text("switchTheme", { theme: currentName, nextTheme: nextName }));
    button.title = currentName;
    document.documentElement.setAttribute("data-theme", state.theme);
    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute("content", isAero ? "#91d7f3" : "#111411");
  }

  var themeTransitionBusy = false;

  function waitForThemeFade(overlay) {
    return new Promise(function (resolve) {
      var done = false;
      var durationText = window.getComputedStyle(overlay).transitionDuration.split(",")[0].trim();
      var duration = parseFloat(durationText) || 0;
      if (durationText.indexOf("ms") === -1) duration *= 1000;
      var fallback;
      function finish(event) {
        if (event && (event.target !== overlay || event.propertyName !== "opacity")) return;
        if (done) return;
        done = true;
        window.clearTimeout(fallback);
        overlay.removeEventListener("transitionend", finish);
        resolve();
      }
      overlay.addEventListener("transitionend", finish);
      fallback = window.setTimeout(finish, duration + 120);
    });
  }

  function transitionTheme() {
    if (themeTransitionBusy) return;
    var button = document.getElementById("theme-toggle");
    var overlay = document.getElementById("theme-transition");
    if (!button || !overlay) return;
    themeTransitionBusy = true;
    button.disabled = true;
    var nextTheme = state.theme === "frutiger-aero" ? "minecraft" : "frutiger-aero";
    window.requestAnimationFrame(function () { overlay.classList.add("is-visible"); });
    waitForThemeFade(overlay).then(function () {
      state.theme = nextTheme;
      try { window.localStorage.setItem("cloud_theme", nextTheme); } catch (error) {}
      updateThemeControl();
      return new Promise(function (resolve) {
        window.requestAnimationFrame(function () { window.requestAnimationFrame(resolve); });
      });
    }).then(function () {
      overlay.classList.remove("is-visible");
      return waitForThemeFade(overlay);
    }).then(function () {
      themeTransitionBusy = false;
      button.disabled = false;
    });
  }

  function updateNavigation(current) {
    document.querySelectorAll("[data-route]").forEach(function (link) {
      var active = link.getAttribute("data-route") === current;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function setHost() {
    document.title = text("siteTitle");
    document.getElementById("header-host").textContent = host;
    document.getElementById("footer-host").textContent = host;
  }

  function initLogo() {
    var image = document.getElementById("site-logo");
    if (!image) return;
    image.addEventListener("load", function () { image.hidden = false; });
    image.addEventListener("error", function () { image.hidden = true; });
    if (image.complete && image.naturalWidth > 0) image.hidden = false;
  }

  function getAudioContext() {
    if (sharedAudioContext) return sharedAudioContext;
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    try {
      sharedAudioContext = new AudioContextClass();
      return sharedAudioContext;
    } catch (error) {
      return null;
    }
  }

  function resumeAudioContext(ctx) {
    if (!ctx || ctx.state !== "suspended") return;
    try {
      var resumePromise = ctx.resume();
      if (resumePromise && resumePromise.catch) resumePromise.catch(function () {});
    } catch (error) {}
  }

  function createNoiseBuffer(ctx, duration) {
    var frameCount = Math.ceil(ctx.sampleRate * duration);
    var buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
    var samples = buffer.getChannelData(0);
    var previous = 0;
    for (var index = 0; index < frameCount; index += 1) {
      previous = previous * 0.78 + (Math.random() * 2 - 1) * 0.22;
      samples[index] = previous;
    }
    return buffer;
  }

  function trackIntroSource(name, source) {
    var activeEntry = { name: name, source: source };
    activeIntroSources.push(activeEntry);
    source.onended = function () {
      activeIntroSources = activeIntroSources.filter(function (active) { return active !== activeEntry; });
    };
  }

  function playFuseSound(ctx) {
    var startedAt = ctx.currentTime;
    var noise = ctx.createBufferSource();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();
    noise.buffer = createNoiseBuffer(ctx, 1.5);
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1550, startedAt);
    filter.frequency.exponentialRampToValueAtTime(1050, startedAt + 1.5);
    filter.Q.value = 0.9;
    gain.gain.setValueAtTime(0.0001, startedAt);
    gain.gain.exponentialRampToValueAtTime(0.13, startedAt + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.07, startedAt + 1.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, startedAt + 1.5);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    trackIntroSource("fuse", noise);
    noise.start(startedAt);
    noise.stop(startedAt + 1.5);
  }

  function playExplosionSound(ctx) {
    var startedAt = ctx.currentTime;
    var rumble = ctx.createOscillator();
    var rumbleGain = ctx.createGain();
    var noise = ctx.createBufferSource();
    var lowPass = ctx.createBiquadFilter();
    var noiseGain = ctx.createGain();
    rumble.type = "triangle";
    rumble.frequency.setValueAtTime(96, startedAt);
    rumble.frequency.exponentialRampToValueAtTime(32, startedAt + 1.2);
    rumbleGain.gain.setValueAtTime(0.0001, startedAt);
    rumbleGain.gain.exponentialRampToValueAtTime(0.30, startedAt + 0.02);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, startedAt + 1.2);
    noise.buffer = createNoiseBuffer(ctx, 1.2);
    lowPass.type = "lowpass";
    lowPass.frequency.setValueAtTime(1250, startedAt);
    lowPass.frequency.exponentialRampToValueAtTime(105, startedAt + 1.2);
    noiseGain.gain.setValueAtTime(0.0001, startedAt);
    noiseGain.gain.exponentialRampToValueAtTime(0.42, startedAt + 0.018);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, startedAt + 1.2);
    rumble.connect(rumbleGain);
    rumbleGain.connect(ctx.destination);
    noise.connect(lowPass);
    lowPass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    trackIntroSource("explode", rumble);
    trackIntroSource("explode", noise);
    rumble.start(startedAt);
    noise.start(startedAt);
    rumble.stop(startedAt + 1.2);
    noise.stop(startedAt + 1.2);
  }

  function playIntroSound(name) {
    var ctx = getAudioContext();
    if (!ctx) return;
    resumeAudioContext(ctx);
    try {
      if (name === "fuse") playFuseSound(ctx);
      if (name === "explode") playExplosionSound(ctx);
    } catch (error) {}
  }

  function stopIntroSounds(name) {
    activeIntroSources.forEach(function (active) {
      if (name && active.name !== name) return;
      try { active.source.stop(0); } catch (error) {}
    });
    activeIntroSources = name ? activeIntroSources.filter(function (active) { return active.name !== name; }) : [];
  }

  function loadParticleFrames() {
    if (particleFramePromise) return particleFramePromise;
    var loads = Array.from({ length: 16 }, function (unused, i) {
      return new Promise(function (resolve, reject) {
        var image = new Image();
        image.onload = function () { resolve(image); };
        image.onerror = function () { reject(new Error("Could not load explosion_" + i + ".png")); };
        image.src = "/explosion_" + i + ".png";
      });
    });
    particleFramePromise = Promise.all(loads).then(function (images) {
      if (images.length !== 16) throw new Error("All 16 explosion textures are required");
      particleFrames = images;
      return images;
    });
    return particleFramePromise;
  }

  function isIntroVisible() {
    var intro = document.getElementById("intro");
    return !!intro && !intro.hidden;
  }

  function homeView() {
    var fileCount = state.files ? state.files.length : 0;
    var fileCountLabel = state.language === "en" ? (fileCount === 1 ? "file" : "files") : (fileCount === 1 ? "файл" : "файла");
    var stats = '<div class="summary-row"><span>3 ' + (state.language === "en" ? "sections" : "раздела") + '</span><span class="summary-separator">·</span><span>' + fileCount + ' ' + fileCountLabel + '</span></div>';
    return '<section class="view home-grid"><div><h1>' + text("siteTitle") + '</h1></div><aside class="archive-summary">' + stats + '</aside></section><section class="view section"><div class="section-head"><h2>' + text("sections") + '</h2></div><div class="link-list"><a class="link-row" href="/links"><span class="link-info"><h3>' + text("myLinks") + '</h3><p>' + text("profileList") + '</p></span><span class="arrow">›</span></a><a class="link-row" href="/files"><span class="link-info"><h3>' + text("filesTitle") + '</h3></span><span class="arrow">›</span></a><a class="link-row" href="/about"><span class="link-info"><h3>' + text("about") + '</h3></span><span class="arrow">›</span></a><a class="link-row smp-row" href="https://naxyu.creepers.lol" target="_blank" rel="noreferrer noopener"><span class="link-info"><h3>' + text("smpTitle") + '</h3><span class="smp-address">naxyu.creepers.lol</span></span><span class="arrow">↗</span></a></div></section>';
  }

  function aboutView() {
    var rows = [[text("nicknameLabel"), "itz_leetME"], [text("serverLabel"), "naxyu.creepers.lol"]];
    return '<section class="view page-title"><h1>' + text("about") + '</h1></section><section class="view section"><div class="link-list service-list about-list">' + rows.map(function (row) { return '<article class="link-row about-row"><span class="link-info"><h3>' + esc(row[0]) + '</h3><span class="link-id">' + esc(row[1]) + '</span></span></article>'; }).join("") + '</div></section>';
  }

  function serviceIcon(profile) {
    var label = esc(profile.title);
    if (profile.id === "discord") return '<span class="service-icon-wrap"><svg class="service-icon" viewBox="0 0 24 24" role="img" aria-label="' + label + '"><path fill="currentColor" d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189s2.1757 1.0952 2.1568 2.419c0 1.3332-.946 2.4189-2.1568 2.4189z"/></svg></span>';
    if (profile.id === "github") return '<span class="service-icon-wrap"><svg class="service-icon" viewBox="0 0 24 24" role="img" aria-label="' + label + '"><path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.18c-3.22.7-3.9-1.38-3.9-1.38-.53-1.37-1.3-1.73-1.3-1.73-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.57-.3-5.27-1.29-5.27-5.75 0-1.27.45-2.3 1.2-3.12-.12-.3-.52-1.48.12-3.08 0 0 .98-.31 3.17 1.19A11 11 0 0 1 12 5.9c.99 0 1.98.13 2.9.39 2.2-1.5 3.18-1.19 3.18-1.19.64 1.6.24 2.78.12 3.08.75.82 1.2 1.85 1.2 3.12 0 4.47-2.71 5.45-5.29 5.74.42.36.78 1.08.78 2.18v3.23c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg></span>';
    return '<span class="service-icon-wrap"><svg class="service-icon" viewBox="0 0 24 24" role="img" aria-label="' + label + '"><path fill="currentColor" transform="scale(.064416)" d="M169.18811 359.44924C140.50497 356.70211 111.4651 346.40125 86.518706 330.1252 65.614374 316.48637 60.893704 310.87967 60.893704 299.69061c0-22.47524 24.711915-61.84014 66.992496-106.71584 24.01246-25.48631 57.46022-55.36001 61.0775-54.55105 7.0309 1.57238 63.25048 56.41053 84.29655 82.2252 33.28077 40.82148 48.58095 74.24535 40.808 89.14682-5.9087 11.32753-42.57224 33.4669-69.50775 41.97242-22.19984 7.01011-51.35538 9.9813-75.37239 7.68108zM32.660004 276.3228C15.288964 249.67326 6.5125436 223.43712 2.2752336 185.49086c-1.39917-12.53-.89778-19.69701 3.17715-45.41515 5.07882-32.05404 23.33301-69.136381 45.26713-91.957616 9.34191-9.719732 10.17624-9.956543 21.56341-6.120482 13.828357 4.658436 28.595936 14.857457 51.498366 35.56661l13.36254 12.082873-7.2969 8.96431c-22.66632 27.61273-58.423546 86.59772-71.899356 123.09021-7.32599 19.83862-10.28084 39.75281-7.12868 48.04363 2.12818 5.59752.17339 3.51093-6.95276-7.42154zm304.915426 4.53255c1.71605-8.37719-.4544-23.76257-5.5413-39.28002-11.01667-33.60598-47.83964-96.12421-81.65282-138.63054L239.73699 89.563875l11.51586-10.574091c15.03631-13.806637 25.47602-22.073835 36.74025-29.094513 8.88881-5.540156 21.59109-10.444558 27.05113-10.444558 3.36626 0 15.21723 12.298726 24.78421 25.720611 14.81725 20.787711 25.71782 45.986976 31.24045 72.219686 3.56833 16.9498 3.8657 53.23126.57486 70.13935-2.70068 13.87582-8.40314 31.87484-13.9661 44.08195-4.16823 9.14657-14.53521 26.91044-19.0783 32.69074-2.33569 2.97175-2.33761 2.96527-1.02393-3.4477zM172.25917 33.104812c-15.60147-7.922671-39.6696-16.427164-52.96493-18.715209-4.66097-.802124-12.61193-1.249474-17.6688-.994114-10.969613.55394-10.479662-.0197 7.11783-8.3336652 14.63023-6.912081 26.83386-10.976696 43.40044-14.455218 18.6362-3.9130858 53.66559-3.9590088 72.00507-.0944 19.80818 4.174105 43.13297 12.854085 56.27623 20.9423862l3.90633 2.403927-8.96247-.452584c-17.81002-.899366-43.76575 6.295879-71.63269 19.857459-8.40538 4.090523-15.71788 7.357511-16.25 7.25997-.53211-.09754-7.38426-3.43589-15.22701-7.418555z"/></svg></span>';
  }

  function linksView() {
    return '<section class="view page-title"><h1>' + text("linksTitle") + '</h1></section><section class="view section"><div class="link-list service-list">' + profiles.map(function (profile) {
      var canCopy = profile.handle && profile.handle.indexOf("your_") !== 0;
      var copyButton = canCopy ? '<button class="copy-icon" type="button" data-copy="' + esc(profile.handle) + '" title="' + text("copy") + '" aria-label="' + text("copy") + '">⧉</button>' : '';
      return '<article class="link-row service-row"><a class="service-link" href="' + esc(profile.href) + '" target="_blank" rel="noreferrer noopener">' + serviceIcon(profile) + '<span class="link-info"><span class="service-title-line"><h3>' + esc(localized(profile.description)) + '</h3><span class="arrow">↗</span></span><span class="link-id">' + esc(localized(profile.handleLabel)) + '</span></span></a>' + copyButton + '</article>';
    }).join("") + '</div></section>';
  }

  function filteredFiles() {
    var query = state.query.trim().toLowerCase();
    return (Array.isArray(state.files) ? state.files : []).filter(function (file) {
      var nameMatch = !query || file.name.toLowerCase().indexOf(query) !== -1;
      var fileExtension = (file.extension || extension(file.name)).toLowerCase();
      return nameMatch && (state.extension === "all" || state.extension === fileExtension);
    });
  }

  function formatSize(file) {
    if (typeof file.sizeBytes === "number") return file.sizeBytes + (state.language === "en" ? " B" : " Б");
    return file.sizeFormatted || "";
  }

  function fileRows() {
    var files = filteredFiles();
    if (!files.length) return '<div class="empty">' + text("noMatches") + '</div>';
    return files.map(function (file) {
      var name = esc(file.name);
      var fileExtension = esc(file.extension || extension(file.name));
      var size = esc(formatSize(file));
      var path = esc(file.path || "/" + encodeURIComponent(file.name));
      return '<article class="file-row"><span class="file-main"><span class="file-name" title="' + name + '">' + name + '</span><span class="file-type">' + fileExtension.replace('.', '').toUpperCase() + '</span></span><span class="file-size">' + size + '</span><a class="button quiet file-action" href="' + path + '" download="' + name + '"><span class="download-icon">↓</span>' + text("download") + '</a></article>';
    }).join("");
  }

  function filesView() {
    if (!state.files)     return '<section class="view page-title"><h1>' + text("filesTitle") + '</h1><p>' + text("loading") + '</p></section><div class="loading">' + text("loading") + '</div>';
    var extensions = Array.from(new Set(state.files.map(function (file) { return (file.extension || extension(file.name)).toLowerCase(); }))).sort();
    var options = '<option value="all">' + text("allExtensions") + '</option>' + extensions.map(function (fileExtension) { return '<option value="' + esc(fileExtension) + '"' + (state.extension === fileExtension ? " selected" : "") + '>' + esc(fileExtension) + '</option>'; }).join("");
    return '<section class="view page-title"><h1>' + text("filesTitle") + '</h1></section><section class="view toolbar"><label><span class="sr-only">' + text("search") + '</span><input class="field" id="file-query" type="search" placeholder="' + text("search") + '" value="' + esc(state.query) + '"></label><label><span class="sr-only">' + text("allExtensions") + '</span><select class="field" id="file-extension">' + options + '</select></label><span class="results" id="file-results">' + text("shown", { shown: filteredFiles().length, total: state.files.length }) + '</span></section><section class="view file-list" id="file-list">' + fileRows() + '</section>';
  }

  function render() {
    var current = route();
    app.innerHTML = current === "links" ? linksView() : current === "files" ? filesView() : current === "about" ? aboutView() : homeView();
    updateNavigation(current);
    updateLanguageControls();
    bindHandlers(current);
  }

  function showToast(message) {
    var box = document.getElementById("toast");
    box.textContent = message;
    box.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(function () { box.classList.remove("show"); }, 1800);
  }

  function bindHandlers(current) {
    document.querySelectorAll("[data-copy]").forEach(function (button) {
      button.addEventListener("click", function () {
        var value = button.getAttribute("data-copy");
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(value).catch(function () {});
        showToast(text("copied"));
      });
    });
    document.querySelectorAll("[data-language]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.language = button.getAttribute("data-language");
        try { window.localStorage.setItem("cloud_language", state.language); } catch (error) {}
        setHost();
        render();
      });
    });
    if (current !== "files" || !state.files) return;
    var query = document.getElementById("file-query");
    var select = document.getElementById("file-extension");
    var list = document.getElementById("file-list");
    var result = document.getElementById("file-results");
    function refresh() {
      state.query = query.value;
      state.extension = select.value;
      list.innerHTML = fileRows();
      result.textContent = text("shown", { shown: filteredFiles().length, total: state.files.length });
    }
    query.addEventListener("input", refresh);
    select.addEventListener("change", refresh);
  }

  function loadFiles() {
    state.files = [
  {
    "name": "demo-note.txt",
    "extension": ".txt",
    "sizeBytes": 149,
    "sizeFormatted": "149 Б",
    "path": "/demo-note.txt"
  },
  {
    "name": "sample-data.json",
    "extension": ".json",
    "sizeBytes": 123,
    "sizeFormatted": "123 Б",
    "path": "/sample-data.json"
  }
];
    render();
  }

  var particleLayout = [
    { x: 0, y: -1.00, size: 0.95 }, { x: 0.42, y: -0.92, size: 0.82 },
    { x: 0.78, y: -0.62, size: 0.88 }, { x: 1.00, y: -0.10, size: 0.75 },
    { x: 0.92, y: 0.42, size: 0.92 }, { x: 0.62, y: 0.80, size: 0.80 },
    { x: 0.16, y: 1.00, size: 0.90 }, { x: -0.34, y: 0.94, size: 0.78 },
    { x: -0.72, y: 0.68, size: 0.88 }, { x: -1.00, y: 0.18, size: 0.76 },
    { x: -0.94, y: -0.36, size: 0.92 }, { x: -0.64, y: -0.76, size: 0.80 },
    { x: -0.18, y: -0.98, size: 0.86 }, { x: 0.16, y: -0.54, size: 0.72 },
    { x: 0.54, y: 0.12, size: 0.80 }, { x: -0.42, y: 0.34, size: 0.84 }
  ];
  var introRunId = 0;

  function markIntroSeen() {
    try { window.localStorage.setItem("boom_intro_clean", "1"); } catch (error) {}
  }

  function ensureIntroLayer() {
    var intro = document.getElementById("intro");
    document.documentElement.classList.remove("intro-seen");
    if (!intro) {
      intro = document.createElement("div");
      intro.id = "intro";
      intro.className = "intro";
      var stage = document.createElement("div");
      stage.className = "intro-stage";
      stage.setAttribute("aria-hidden", "true");
      var canvas = document.createElement("canvas");
      canvas.id = "intro-canvas";
      canvas.className = "intro-canvas";
      stage.appendChild(canvas);
      intro.appendChild(stage);
      document.body.insertBefore(intro, document.body.firstChild);
    }
    intro.hidden = false;
    intro.classList.remove("is-leaving", "is-exploding");
    return intro;
  }

  function prepareIntroCanvas() {
    var canvas = document.getElementById("intro-canvas");
    if (!canvas) return null;
    var context = canvas.getContext("2d");
    if (!context) return null;
    var box = canvas.getBoundingClientRect();
    var ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(box.width * ratio));
    canvas.height = Math.max(1, Math.round(box.height * ratio));
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.imageSmoothingEnabled = false;
    return { canvas: canvas, context: context, width: box.width, height: box.height };
  }

  function drawPngExplosion(progress) {
    var prepared = prepareIntroCanvas();
    if (!prepared) return;
    var context = prepared.context;
    var width = prepared.width;
    var height = prepared.height;
    context.clearRect(0, 0, width, height);
    context.imageSmoothingEnabled = false;
    var centerX = width / 2;
    var centerY = height / 2;
    var spread = Math.max(44, Math.min(width, height) * (0.05 + progress * 0.22));
    var baseSize = Math.max(30, Math.floor(Math.min(width, height) / 7));
    particleLayout.forEach(function (position, index) {
      var sprite = particleFrames[index];
      var size = Math.max(18, Math.floor(baseSize * position.size * (1 - progress * 0.18)));
      var x = Math.round(centerX + position.x * spread - size / 2);
      var y = Math.round(centerY + position.y * spread - size / 2);
      context.drawImage(sprite, x, y, size, size);
    });
  }

  function prepareCreeperSceneCanvas() {
    var canvas = document.getElementById("creeper-explosion-canvas");
    if (!canvas) return null;
    var width = canvas.clientWidth;
    var height = canvas.clientHeight;
    if (!width || !height) return null;
    var ratio = window.devicePixelRatio || 1;
    var pixelWidth = Math.max(1, Math.round(width * ratio));
    var pixelHeight = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    var context = canvas.getContext("2d");
    if (!context) return null;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.imageSmoothingEnabled = false;
    return { canvas: canvas, context: context, width: width, height: height };
  }

  function drawCreeperSceneEffect(mode, progress) {
    var prepared = prepareCreeperSceneCanvas();
    if (!prepared || particleFrames.length !== 16) return;
    var ctx = prepared.context;
    var width = prepared.width;
    var height = prepared.height;
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = false;
    var centerX = width / 2;
    var centerY = height * 0.55;
    var spread = mode === "burst" ? 12 + progress * 66 : 8 + progress * 34;
    var size = mode === "burst" ? 64 * (1 - progress * 0.34) : 42 + progress * 12;
    var puffIndices = mode === "burst" ? particleFrames.map(function (unused, i) { return i; }) : [8, 9, 10, 11, 12, 13, 14, 15];
    puffIndices.forEach(function (frameIndex, index) {
      var position = particleLayout[index * (mode === "burst" ? 1 : 2)];
      if (!position) return;
      var sprite = particleFrames[frameIndex];
      var x = centerX + position.x * spread - size / 2;
      var y = centerY + position.y * spread * 0.7 - size / 2;
      ctx.globalAlpha = mode === "burst" ? 1 - progress * 0.62 : 0.88 * (1 - progress * 0.78);
      ctx.drawImage(sprite, Math.round(x), Math.round(y), Math.round(size), Math.round(size));
    });
    ctx.globalAlpha = 1;
  }

  function clearCreeperSceneCycle(generation) {
    if (generation !== creeperSceneCycle.generation) return;
    creeperSceneCycle.timers.forEach(function (timer) { window.clearTimeout(timer); });
    creeperSceneCycle.timers = [];
    if (creeperSceneCycle.raf) window.cancelAnimationFrame(creeperSceneCycle.raf);
    creeperSceneCycle.raf = 0;
  }

  function creeperSceneTimeout(generation, callback, delay) {
    var timer = window.setTimeout(function () {
      creeperSceneCycle.timers = creeperSceneCycle.timers.filter(function (item) { return item !== timer; });
      if (creeperSceneCycle.active && generation === creeperSceneCycle.generation) callback();
    }, delay);
    creeperSceneCycle.timers.push(timer);
    return timer;
  }

  function animateCreeperSceneEffect(generation, mode, duration) {
    var canvas = document.getElementById("creeper-explosion-canvas");
    if (!canvas || generation !== creeperSceneCycle.generation) return;
    canvas.classList.add("is-active");
    var startedAt = performance.now();
    function animate(now) {
      if (!creeperSceneCycle.active || generation !== creeperSceneCycle.generation) return;
      var progress = Math.min(1, (now - startedAt) / duration);
      drawCreeperSceneEffect(mode, progress);
      if (progress < 1) {
        creeperSceneCycle.raf = window.requestAnimationFrame(animate);
      } else {
        creeperSceneCycle.raf = 0;
        var prepared = prepareCreeperSceneCanvas();
        if (prepared) prepared.context.clearRect(0, 0, prepared.width, prepared.height);
        canvas.classList.remove("is-active");
      }
    }
    creeperSceneCycle.raf = window.requestAnimationFrame(animate);
  }

  function finishCreeperSceneCycle(generation) {
    if (generation !== creeperSceneCycle.generation) return;
    clearCreeperSceneCycle(generation);
    var button = document.getElementById("creeper-display");
    var canvas = document.getElementById("creeper-explosion-canvas");
    if (button) {
      button.classList.remove("is-fusing", "is-exploded", "is-respawning");
      button.disabled = false;
    }
    if (canvas) canvas.classList.remove("is-active");
    creeperSceneCycle.active = false;
    creeperSceneCycle.phase = "idle";
    creeperSceneCycle.tntThrown = false;
    restoreBlastDamaged();
    removeThrownTnt();
  }

  function beginCreeperRespawn(generation) {
    var button = document.getElementById("creeper-display");
    if (!button || generation !== creeperSceneCycle.generation) return;
    if (creeperSceneCycle.tntThrown) {
      startTntPlacePhase(generation, function () { completeCreeperRespawn(generation); });
      return;
    }
    completeCreeperRespawn(generation);
  }

  function startTntPlacePhase(generation, onComplete) {
    var cube = document.querySelector(".tnt-cube");
    if (!cube || generation !== creeperSceneCycle.generation) return;
    creeperSceneCycle.phase = "tnt_place";
    removeThrownTnt();
    cube.style.opacity = "1";
    cube.style.transform = "translate(-50%, -50%) translateY(-18px) scale3d(1.12, 1.12, 1.12)";
    if (creeperSpinElement) creeperSpinElement.style.transform = "rotateY(" + currentYaw + "deg)";
    var startedAt = performance.now();
    var placeSoundPlayed = false;
    creeperSceneTimeout(generation, function () {
      if (placeSoundPlayed) return;
      placeSoundPlayed = true;
      playBlockPlaceSound();
    }, 95);
    creeperSceneTimeout(generation, function () {
      if (!creeperSceneCycle.active || generation !== creeperSceneCycle.generation) return;
      cube.style.opacity = "1";
      cube.style.transform = "translate(-50%, -50%)";
      if (creeperSpinElement) creeperSpinElement.style.transform = "rotateY(" + currentYaw + "deg)";
      creeperSceneCycle.raf = 0;
      if (typeof onComplete === "function") onComplete();
    }, 140);

    function animatePlace(timestamp) {
      if (!creeperSceneCycle.active || generation !== creeperSceneCycle.generation || creeperSceneCycle.phase !== "tnt_place") return;
      var elapsed = Math.max(0, Math.min(140, timestamp - startedAt));
      var yOffset;
      var scale;
      if (elapsed <= 95) {
        var fallProgress = elapsed / 95;
        yOffset = -18 + 20 * fallProgress;
        scale = 1.12 - 0.12 * fallProgress;
      } else {
        var recoilProgress = Math.min(1, (elapsed - 95) / 45);
        yOffset = 2 * (1 - recoilProgress);
        scale = 1;
      }
      cube.style.opacity = "1";
      cube.style.transform = "translate(-50%, -50%) translateY(" + yOffset + "px) scale3d(" + scale + ", " + scale + ", " + scale + ")";
      if (creeperSpinElement) creeperSpinElement.style.transform = "rotateY(" + currentYaw + "deg)";
      if (elapsed < 140) creeperSceneCycle.raf = window.requestAnimationFrame(animatePlace);
    }
    creeperSceneCycle.raf = window.requestAnimationFrame(animatePlace);
  }

  function completeCreeperRespawn(generation) {
    var button = document.getElementById("creeper-display");
    if (!button || generation !== creeperSceneCycle.generation) return;
    spinDirection *= -1;
    if (creeperSpinElement) creeperSpinElement.style.transform = "rotateY(" + currentYaw + "deg)";
    button.disabled = true;
    button.classList.remove("is-exploded", "is-fusing");
    button.classList.add("is-respawning");
    creeperSceneCycle.phase = "respawning";
    loadParticleFrames().then(function () {
      if (creeperSceneCycle.active && generation === creeperSceneCycle.generation) {
        animateCreeperSceneEffect(generation, "smoke", 850);
      }
    }).catch(function () {});
    creeperSceneTimeout(generation, function () { restoreBlastDamaged(); }, 300);
    creeperSceneTimeout(generation, function () { finishCreeperSceneCycle(generation); }, 1250);
  }

  function beginCreeperExplosion(generation) {
    var button = document.getElementById("creeper-display");
    if (!button || generation !== creeperSceneCycle.generation) return;
    stopIntroSounds("fuse");
    playIntroSound("explode");
    button.classList.remove("is-fusing");
    button.classList.add("is-exploded");
    creeperSceneCycle.phase = "gap";
    button.disabled = false;
    loadParticleFrames().then(function () {
      if (creeperSceneCycle.active && generation === creeperSceneCycle.generation) {
        animateCreeperSceneEffect(generation, "burst", 700);
      }
    }).catch(function () {});
    creeperSceneTimeout(generation, function () { beginCreeperRespawn(generation); }, 3000);
  }

  function startCreeperSceneCycle() {
    var button = document.getElementById("creeper-display");
    if (!button || creeperSceneCycle.active) return;
    creeperSceneCycle.active = true;
    creeperSceneCycle.phase = "fuse";
    creeperSceneCycle.tntThrown = false;
    creeperSceneCycle.generation += 1;
    var generation = creeperSceneCycle.generation;
    button.disabled = true;
    button.classList.remove("is-exploded", "is-respawning");
    button.classList.add("is-fusing");
    playIntroSound("fuse");
    loadParticleFrames().catch(function () {});
    creeperSceneTimeout(generation, function () { beginCreeperExplosion(generation); }, 1500);
  }

  function clearIntroTimers() {
    introTimers.forEach(function (timer) { window.clearTimeout(timer); });
    introTimers = [];
    if (introRaf) window.cancelAnimationFrame(introRaf);
    introRaf = 0;
  }

  function runPngExplosion(runId) {
    var startedAt = performance.now();
    function animate(now) {
      if (runId !== introRunId || !isIntroVisible()) return;
      var progress = Math.min(1, (now - startedAt) / 550);
      drawPngExplosion(progress);
      if (progress < 1) introRaf = window.requestAnimationFrame(animate);
    }
    introRaf = window.requestAnimationFrame(animate);
  }

  function beginExplosion(runId) {
    var intro = document.getElementById("intro");
    if (!intro || intro.hidden || runId !== introRunId) return;
    intro.classList.add("is-exploding");
    stopIntroSounds("fuse");
    playIntroSound("explode");
    runPngExplosion(runId);
  }

  function scheduleIntroTimeline(intro, runId) {
    introTimers.push(window.setTimeout(function () {
      if (runId === introRunId && isIntroVisible()) playIntroSound("fuse");
    }, 50));
    introTimers.push(window.setTimeout(function () { beginExplosion(runId); }, 1550));
    introTimers.push(window.setTimeout(function () {
      if (runId === introRunId && isIntroVisible()) intro.classList.add("is-leaving");
    }, 1700));
    introTimers.push(window.setTimeout(function () {
      if (runId === introRunId) finishIntro();
    }, 2100));
  }

  function buildThrownTnt() {
    var overlay = document.createElement("div");
    overlay.className = "tnt-throw-overlay";
    ["front", "back", "right", "left", "top", "bottom"].forEach(function (face) {
      var node = document.createElement("span");
      node.className = "tnt-face tnt-face--" + face;
      overlay.appendChild(node);
    });
    document.body.appendChild(overlay);
    return overlay;
  }

  function playBlockPlaceSound() {
    var ctx = getAudioContext();
    if (!ctx) return;
    resumeAudioContext(ctx);
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var filter = ctx.createBiquadFilter();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(170, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.068);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(380, now);
      filter.frequency.exponentialRampToValueAtTime(145, now + 0.065);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.24, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.070);
    } catch (error) {}
  }

  function removeThrownTnt() {
    if (tntThrow.raf) cancelAnimationFrame(tntThrow.raf);
    tntThrow.raf = 0;
    tntThrow.active = false;
    tntThrow.held = false;
    if (tntThrow.overlay) tntThrow.overlay.remove();
    tntThrow.overlay = null;
    var cube = document.querySelector(".tnt-cube");
    if (cube) cube.classList.remove("tnt-hidden");
  }

  function restoreBlastDamaged() {
    tntThrow.damaged.forEach(function (element) { element.classList.remove("blast-damaged"); });
    tntThrow.damaged = [];
  }

  function hideBlastDamaged(x, y) {
    restoreBlastDamaged();
    var radius = 145;
    document.querySelectorAll(".nav a, .link-row, .button, .copy-icon, .language button").forEach(function (element) {
      if (element.closest(".creeper-display") || element.closest(".tnt-throw-overlay")) return;
      var rect = element.getBoundingClientRect();
      var dx = rect.left + rect.width / 2 - x;
      var dy = rect.top + rect.height / 2 - y;
      if (Math.sqrt(dx * dx + dy * dy) <= radius) {
        element.classList.add("blast-damaged");
        tntThrow.damaged.push(element);
      }
    });
  }

  function animateThrownExplosionAt(centerX, centerY) {
    if (particleFrames.length !== 16) return;
    var canvas = document.createElement("canvas");
    canvas.className = "tnt-blast-canvas";
    canvas.width = 220;
    canvas.height = 220;
    canvas.style.left = Math.round(centerX - 110) + "px";
    canvas.style.top = Math.round(centerY - 110) + "px";
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    if (!ctx) { canvas.remove(); return; }
    ctx.imageSmoothingEnabled = false;
    var started = performance.now();
    function frame(now) {
      var progress = Math.min(1, (now - started) / 700);
      ctx.clearRect(0, 0, 220, 220);
      ctx.imageSmoothingEnabled = false;
      var spread = 12 + progress * 72;
      particleLayout.forEach(function (position, index) {
        var size = Math.round(58 * (1 - progress * 0.3));
        var x = Math.round(110 + position.x * spread - size / 2);
        var y = Math.round(110 + position.y * spread - size / 2);
        ctx.globalAlpha = 1 - progress * 0.55;
        ctx.drawImage(particleFrames[index], x, y, size, size);
      });
      ctx.globalAlpha = 1;
      if (progress < 1) requestAnimationFrame(frame);
      else canvas.remove();
    }
    requestAnimationFrame(frame);
  }

  function explodeThrownTnt() {
    if (!tntThrow.overlay) return;
    var rect = tntThrow.overlay.getBoundingClientRect();
    var centerX = rect.left + rect.width / 2;
    var centerY = rect.top + rect.height / 2;
    tntThrow.overlay.remove();
    tntThrow.overlay = null;
    tntThrow.active = false;
    var cube = document.querySelector(".tnt-cube");
    if (cube) cube.classList.add("tnt-hidden");
    playIntroSound("explode");
    hideBlastDamaged(centerX, centerY);
    var generation = creeperSceneCycle.generation;
    animateThrownExplosionAt(centerX, centerY);
    creeperSceneCycle.timers.forEach(function (timer) { clearTimeout(timer); });
    creeperSceneCycle.timers = [];
    creeperSceneTimeout(generation, function () { beginCreeperRespawn(generation); }, 3000);
  }

  function onTntPointerDown(event) {
    if (!creeperSceneCycle.active || creeperSceneCycle.phase !== "gap" || creeperSceneCycle.tntThrown || tntThrow.active) return;
    var cube = event.currentTarget;
    event.preventDefault();
    creeperSceneCycle.tntThrown = true;
    if (creeperSceneCycle.timers.length) {
      creeperSceneCycle.timers.forEach(function (timer) { clearTimeout(timer); });
      creeperSceneCycle.timers = [];
    }
    var rect = cube.getBoundingClientRect();
    tntThrow.overlay = buildThrownTnt();
    tntThrow.overlay.style.left = rect.left + "px";
    tntThrow.overlay.style.top = rect.top + "px";
    tntThrow.overlay.style.transform = "rotateY(" + currentYaw + "deg)";
    cube.classList.add("tnt-hidden");
    tntThrow.active = true;
    tntThrow.held = true;
    tntThrow.overlay.classList.add("is-hot");
    tntThrow.heldAt = performance.now();
    tntThrow.lastX = event.clientX;
    tntThrow.lastY = event.clientY;
    tntThrow.vx = 0;
    tntThrow.vy = 0;
    document.addEventListener("pointermove", onTntPointerMove);
    document.addEventListener("pointerup", onTntPointerUp, { once: true });
    document.addEventListener("pointercancel", onTntPointerUp, { once: true });
  }

  function onTntPointerMove(event) {
    if (!tntThrow.held || !tntThrow.overlay) return;
    var dx = event.clientX - tntThrow.lastX;
    var dy = event.clientY - tntThrow.lastY;
    tntThrow.vx = dx * 0.75;
    tntThrow.vy = dy * 0.75;
    tntThrow.lastX = event.clientX;
    tntThrow.lastY = event.clientY;
    tntThrow.overlay.style.left = (event.clientX - 48) + "px";
    tntThrow.overlay.style.top = (event.clientY - 48) + "px";
  }

  function onTntPointerUp(event) {
    document.removeEventListener("pointermove", onTntPointerMove);
    if (!tntThrow.held || !tntThrow.overlay) return;
    tntThrow.held = false;
    if (tntThrow.overlay) tntThrow.overlay.classList.remove("is-hot");
    var dx = event.clientX - tntThrow.lastX;
    var dy = event.clientY - tntThrow.lastY;
    tntThrow.vx = Math.max(-24, Math.min(24, tntThrow.vx + dx * 0.45));
    tntThrow.vy = Math.max(-24, Math.min(24, tntThrow.vy + dy * 0.45 - 5));
    var last = performance.now();
    function fly(now) {
      if (!tntThrow.overlay) return;
      var dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      var x = parseFloat(tntThrow.overlay.style.left) + tntThrow.vx * dt * 60;
      var y = parseFloat(tntThrow.overlay.style.top) + tntThrow.vy * dt * 60;
      tntThrow.vy += 18 * dt;
      var maxX = Math.max(0, window.innerWidth - 96);
      var maxY = Math.max(0, window.innerHeight - 96);
      if (x < 0 || x > maxX) { x = Math.max(0, Math.min(maxX, x)); tntThrow.vx *= -0.72; }
      if (y < 0 || y > maxY) { y = Math.max(0, Math.min(maxY, y)); tntThrow.vy *= -0.66; tntThrow.vx *= 0.88; }
      tntThrow.overlay.style.left = x + "px";
      tntThrow.overlay.style.top = y + "px";
      tntThrow.overlay.style.transform = "rotateY(" + currentYaw + "deg) rotateZ(" + Math.max(-28, Math.min(28, tntThrow.vx * 1.6)) + "deg)";
      if (now - tntThrow.heldAt > 1500) { explodeThrownTnt(); return; }
      tntThrow.raf = requestAnimationFrame(fly);
    }
    tntThrow.raf = requestAnimationFrame(fly);
  }

  var tntCube = document.querySelector(".tnt-cube");
  if (tntCube) tntCube.addEventListener("pointerdown", onTntPointerDown);

  function startIntroSequence() {
    var intro = ensureIntroLayer();
    clearIntroTimers();
    stopIntroSounds();
    introRunId += 1;
    var runId = introRunId;
    var canvas = document.getElementById("intro-canvas");
    if (canvas) {
      var context = canvas.getContext("2d");
      if (context) context.clearRect(0, 0, canvas.width, canvas.height);
    }
    loadParticleFrames().then(function () {
      if (runId !== introRunId || !isIntroVisible()) return;
      scheduleIntroTimeline(intro, runId);
    }).catch(function () {
      if (runId === introRunId) finishIntro();
    });
  }

  function finishIntro() {
    var intro = document.getElementById("intro");
    if (!intro || intro.hidden) return;
    clearIntroTimers();
    stopIntroSounds();
    markIntroSeen();
    intro.hidden = true;
    intro.remove();
  }

  function showIntro() {
    var intro = document.getElementById("intro");
    var alreadySeen = false;
    try { alreadySeen = window.localStorage.getItem("boom_intro_clean") === "1"; } catch (error) {}
    if (alreadySeen) {
      if (intro) intro.remove();
      return;
    }
    startIntroSequence();
  }

  function replayIntroFromLogo() {
    var audioCtx = getAudioContext();
    if (audioCtx) {
      try {
        var resumePromise = audioCtx.resume();
        if (resumePromise && resumePromise.catch) resumePromise.catch(function () {});
      } catch (error) {}
    }
    try { window.localStorage.removeItem("boom_intro_clean"); } catch (error) {}
    navigateToPath("/", false);
    startIntroSequence();
  }

  function playClick() {
    var ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    try {
      var startedAt = ctx.currentTime;
      var oscillator = ctx.createOscillator();
      var gain = ctx.createGain();
      oscillator.type = "square";
      oscillator.frequency.setValueAtTime(1500, startedAt);
      oscillator.frequency.exponentialRampToValueAtTime(900, startedAt + 0.025);
      gain.gain.setValueAtTime(0.035, startedAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, startedAt + 0.025);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(startedAt);
      oscillator.stop(startedAt + 0.026);
    } catch (error) {}
  }

  document.addEventListener("click", function (event) {
    if (tntThrow.held || tntThrow.active || creeperSceneCycle.phase === "gap") { if (event.target && event.target.closest && event.target.closest("#creeper-display")) return; }
    var intro = document.getElementById("intro");
    var target = event.target && event.target.closest ? event.target.closest("a, button, select, input") : null;
    if (!target || target.id === "creeper-display" || (intro && !intro.hidden && intro.contains(target))) return;
    playClick();
    if (target.tagName === "A" && target.hasAttribute("data-route")) {
      var routeName = target.getAttribute("data-route");
      if (routes[routeName]) {
        event.preventDefault();
        navigateToPath(pathForRoute(routeName), false);
      }
      return;
    }
    if (target.tagName === "A" && target.classList.contains("link-row")) {
      var internalPath = target.getAttribute("href");
      if (internalPath && internalPath.charAt(0) === "/" && navigateToPath(internalPath, false)) event.preventDefault();
    }
  });

  var creeperDisplay = document.getElementById("creeper-display");
  if (creeperDisplay) creeperDisplay.addEventListener("click", function () {
    if (creeperSceneCycle.active) return;
    var audioCtx = getAudioContext();
    if (audioCtx && audioCtx.state === "suspended") {
      var resumePromise = audioCtx.resume();
      if (resumePromise && resumePromise.catch) resumePromise.catch(function () {});
    }
    startCreeperSceneCycle();
  });

  var brand = document.querySelector(".brand");
  if (brand) brand.addEventListener("click", function (event) {
    event.preventDefault();
    navigateToPath("/", false);
    replayIntroFromLogo();
  });

  initLogo();
  var themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) themeToggle.addEventListener("click", transitionTheme);
  setHost();
  render();
  loadFiles();
  showIntro();
  loadParticleFrames().catch(function () {});
  window.requestAnimationFrame(animateCreeperYaw);
  window.addEventListener("popstate", function () {
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (route() === "files" && !state.files) loadFiles();
  });
}());
