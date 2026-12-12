(function () {
  var KEY = "palmon-ledger-v1";
  var FILTER_KEY = "palmon-ledger-filter";
  var SEED_REV = 4;
  var SEED = {
    "camp-herculeaf-1": true,
    "camp-herculeaf-2": true,
    "camp-herculeaf-3": true,
    "camp-herculeaf-4": true,
    "camp-voltbolt-1": true,
    "camp-voltbolt-2": true,
    "camp-voltbolt-3": true,
    "camp-voltbolt-4": true,
    "camp-maximito-1": true,
    "camp-maximito-2": true,
    "camp-maximito-3": true,
    "breed-1": true,
    "breed-3": true,
    "breed-4": true,
    "breed-6": true,
    "lab-smolder": true,
    "lab-squad1": true,
    "lab-duel": true
  };

  var checks = load();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) {
        var seeded = { version: 1, seedRev: SEED_REV, checks: SEED };
        localStorage.setItem(KEY, JSON.stringify(seeded));
        return Object.assign({}, SEED);
      }
      var data = JSON.parse(raw);
      var stored = data && data.checks ? data.checks : {};
      var rev = data && data.seedRev ? data.seedRev : 1;
      var changed = false;
      if (rev < 2) {
        stored["camp-herculeaf-1"] = true;
        stored["camp-herculeaf-2"] = true;
        stored["camp-herculeaf-3"] = true;
        changed = true;
      }
      if (rev < 3) {
        Object.keys(stored).forEach(function (id) {
          if (id.indexOf("research-") === 0) delete stored[id];
        });
        stored["lab-smolder"] = true;
        stored["lab-squad1"] = true;
        stored["lab-duel"] = true;
        changed = true;
      }
      if (rev < 4) {
        stored["camp-herculeaf-4"] = true;
        stored["breed-6"] = true;
        changed = true;
      }
      if (changed) {
        localStorage.setItem(KEY, JSON.stringify({ version: 1, seedRev: SEED_REV, checks: stored }));
      }
      return stored;
    } catch (err) {
      return {};
    }
  }

  function save() {
    var rev = SEED_REV;
    try {
      var prev = JSON.parse(localStorage.getItem(KEY) || "{}");
      if (prev && prev.seedRev) rev = prev.seedRev;
    } catch (err) {
      rev = SEED_REV;
    }
    localStorage.setItem(KEY, JSON.stringify({ version: 1, seedRev: rev, checks: checks }));
  }

  function boxes() {
    return Array.prototype.slice.call(document.querySelectorAll("input[data-check]"));
  }

  function foldDone(fold) {
    var inputs = fold.querySelectorAll("input[data-check]");
    if (!inputs.length) return false;
    for (var i = 0; i < inputs.length; i++) {
      if (!inputs[i].checked) return false;
    }
    return true;
  }

  function blocked(fold) {
    var after = fold.getAttribute("data-after");
    if (!after) return false;
    return !checks[after];
  }

  function paintStates() {
    var folds = document.querySelectorAll("[data-fold]");
    for (var i = 0; i < folds.length; i++) {
      var fold = folds[i];
      var inputs = fold.querySelectorAll("input[data-check]");
      var done = 0;
      for (var j = 0; j < inputs.length; j++) if (inputs[j].checked) done++;
      var tally = fold.querySelector("[data-tally]");
      if (tally) tally.textContent = done + "/" + inputs.length;
      fold.classList.toggle("is-done", inputs.length > 0 && done === inputs.length);
      fold.classList.remove("is-next");
    }

    ["blue", "purple", "camp", "research", "q1", "q2"].forEach(function (lane) {
      var steps = document.querySelectorAll('[data-lane="' + lane + '"]');
      var picked = null;
      var waiting = null;
      for (var n = 0; n < steps.length; n++) {
        if (steps[n].classList.contains("is-done")) continue;
        if (steps[n].hasAttribute("data-hold")) continue;
        if (blocked(steps[n])) {
          if (!waiting) waiting = steps[n];
          continue;
        }
        picked = steps[n];
        break;
      }
      if (picked) picked.classList.add("is-next");
      var label = document.querySelector('[data-next="' + lane + '"]');
      if (!label) return;
      if (picked) {
        var inner = picked.querySelector("input[data-label]:not(:checked)");
        label.textContent = (inner && inner.getAttribute("data-label")) || picked.getAttribute("data-need") || "";
      } else if (waiting) label.textContent = "Waiting on " + (waiting.getAttribute("data-need") || "the earlier step");
      else label.textContent = "Checked off";
    });

    var campSteps = document.querySelectorAll('[data-lane="camp"]');
    var short = [];
    for (var c = 0; c < campSteps.length; c++) {
      if (campSteps[c].classList.contains("is-done")) continue;
      var campTally = campSteps[c].querySelector("[data-tally]");
      short.push((campSteps[c].getAttribute("data-need") || "Job") + " " + (campTally ? campTally.textContent : ""));
    }
    var shortEl = document.querySelector("[data-short='camp']");
    if (shortEl) shortEl.textContent = short.length ? short.join(" · ") : "Every camp set is checked.";

    var squadBoxes = document.querySelectorAll("input[data-order]");
    var best = null;
    var bestN = 999;
    for (var s = 0; s < squadBoxes.length; s++) {
      var row = squadBoxes[s].closest("[data-row]");
      if (row) {
        row.classList.toggle("is-done", squadBoxes[s].checked);
        row.classList.remove("is-next");
      }
      var order = Number(squadBoxes[s].getAttribute("data-order"));
      if (!squadBoxes[s].checked && order < bestN) {
        bestN = order;
        best = squadBoxes[s];
      }
    }
    if (best) {
      var nextRow = best.closest("[data-row]");
      if (nextRow) nextRow.classList.add("is-next");
      var squadFold = best.closest("[data-fold]");
      if (squadFold) squadFold.classList.add("is-next");
      var squadLabel = document.querySelector('[data-next="squad"]');
      if (squadLabel) squadLabel.textContent = best.getAttribute("data-label") || "";
    }

    var filter = document.body.getAttribute("data-filter") || "all";
    var hideDone = filter === "open";
    var foldList = document.querySelectorAll("[data-fold]");
    for (var f = 0; f < foldList.length; f++) {
      foldList[f].hidden = hideDone && foldList[f].classList.contains("is-done");
    }
    var rows = document.querySelectorAll("[data-row]");
    for (var r = 0; r < rows.length; r++) {
      rows[r].hidden = hideDone && rows[r].classList.contains("is-done");
    }

    var stateNodes = document.querySelectorAll("[data-fold] [data-state]");
    for (var t = 0; t < stateNodes.length; t++) {
      var parent = stateNodes[t].closest("[data-fold]");
      if (parent.classList.contains("is-done")) stateNodes[t].textContent = "Done";
      else if (parent.classList.contains("is-next")) stateNodes[t].textContent = "Next";
      else if (parent.hasAttribute("data-hold")) stateNodes[t].textContent = parent.getAttribute("data-hold");
      else if (blocked(parent)) stateNodes[t].textContent = "Waiting";
      else stateNodes[t].textContent = "Later";
    }
  }

  function paintBoard() {
    var boards = document.querySelectorAll("[data-board]");
    if (!boards.length) return;
    for (var i = 0; i < boards.length; i++) {
      var prefix = boards[i].getAttribute("data-prefix");
      var total = Number(boards[i].getAttribute("data-total"));
      var count = 0;
      for (var id in checks) {
        if (Object.prototype.hasOwnProperty.call(checks, id) && checks[id] && id.indexOf(prefix) === 0) count++;
      }
      boards[i].textContent = count + " / " + total + " checked";
    }
  }

  function applyBoxes() {
    boxes().forEach(function (box) {
      box.checked = !!checks[box.getAttribute("data-check")];
    });
    paintStates();
  }

  function openNext() {
    var next = document.querySelectorAll(".fold.is-next");
    for (var i = 0; i < next.length; i++) next[i].open = true;
  }

  document.addEventListener("change", function (event) {
    var box = event.target;
    if (!box || !box.getAttribute || !box.getAttribute("data-check")) return;
    if (box.checked) checks[box.getAttribute("data-check")] = true;
    else delete checks[box.getAttribute("data-check")];
    save();
    paintStates();
    paintBoard();
  });

  document.addEventListener("click", function (event) {
    if (event.target.closest("summary .mark, summary .tick")) event.stopPropagation();
    var filterBtn = event.target.closest("[data-filter-set]");
    if (filterBtn) {
      var mode = filterBtn.getAttribute("data-filter-set");
      document.body.setAttribute("data-filter", mode);
      localStorage.setItem(FILTER_KEY, mode);
      var buttons = document.querySelectorAll("[data-filter-set]");
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].setAttribute("aria-pressed", buttons[i] === filterBtn ? "true" : "false");
      }
      paintStates();
    }
    if (event.target.closest("[data-export]")) {
      var blob = new Blob([JSON.stringify({ version: 1, checks: checks }, null, 2)], { type: "application/json" });
      var link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "palmon-checks.json";
      link.click();
      URL.revokeObjectURL(link.href);
    }
  });

  document.addEventListener("change", function (event) {
    var input = event.target;
    if (!input || !input.hasAttribute || !input.hasAttribute("data-import")) return;
    var file = input.files && input.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result));
        if (!data || !data.checks) return;
        checks = data.checks;
        save();
        applyBoxes();
        paintBoard();
      } catch (err) {
        return;
      }
    };
    reader.readAsText(file);
    input.value = "";
  });

  function init() {
    var savedFilter = localStorage.getItem(FILTER_KEY) || "open";
    if (document.querySelector("[data-filter-set]")) {
      document.body.setAttribute("data-filter", savedFilter);
      var buttons = document.querySelectorAll("[data-filter-set]");
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].setAttribute("aria-pressed", buttons[i].getAttribute("data-filter-set") === savedFilter ? "true" : "false");
      }
    }
    var marks = document.querySelectorAll("summary .mark");
    for (var m = 0; m < marks.length; m++) {
      marks[m].addEventListener("click", function (event) {
        event.stopPropagation();
      });
    }
    applyBoxes();
    openNext();
    paintBoard();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
