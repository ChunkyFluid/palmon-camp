(function () {
  var KEY = "palmon-ledger-v1";
  var FILTER_KEY = "palmon-ledger-filter";
  var SEED_REV = 6;
  var SEED = {
    "camp-voltbolt-1": true,
    "camp-voltbolt-2": true,
    "camp-voltbolt-3": true,
    "camp-voltbolt-4": true,
    "camp-maximito-1": true,
    "camp-maximito-2": true,
    "camp-maximito-3": true,
    "camp-lendanear-1": true,
    "camp-axollium-1": true,
    "breed-1": true,
    "breed-3": true,
    "breed-4": true,
    "breed-6": true,
    "breed-7": true,
    "breed-8": true,
    "breed-9": true,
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
      if (rev < 5) {
        delete stored["camp-herculeaf-1"];
        delete stored["camp-herculeaf-2"];
        delete stored["camp-herculeaf-3"];
        delete stored["camp-herculeaf-4"];
        changed = true;
      }
      if (rev < 6) {
        stored["camp-lendanear-1"] = true;
        stored["camp-axollium-1"] = true;
        stored["breed-7"] = true;
        stored["breed-8"] = true;
        stored["breed-9"] = true;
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
      fold.style.setProperty("--pct", inputs.length ? Math.round((done / inputs.length) * 100) + "%" : "0%");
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
      stateNodes[t].textContent = foldState(stateNodes[t].closest("[data-fold]"));
    }
    paintOverview();
  }

  function foldState(fold) {
    if (fold.classList.contains("is-done")) return "Done";
    if (fold.classList.contains("is-next")) return "Next";
    if (fold.hasAttribute("data-hold")) return fold.getAttribute("data-hold");
    if (blocked(fold)) return "Waiting";
    return "Later";
  }

  function gradeOf(li) {
    var g = li.querySelector(".g");
    if (!g) return "";
    if (g.classList.contains("s")) return "s";
    if (g.classList.contains("a")) return "a";
    if (g.classList.contains("b")) return "b";
    return "";
  }

  function chip(grade, text) {
    var span = document.createElement("span");
    if (grade) span.className = grade;
    span.textContent = text;
    span.title = text;
    return span;
  }

  function buildOverview() {
    var body = document.querySelector("[data-overview]");
    if (!body) return;
    var lane = body.getAttribute("data-overview");
    var folds = document.querySelectorAll('[data-lane="' + lane + '"]');
    for (var i = 0; i < folds.length; i++) {
      var fold = folds[i];
      var small = fold.querySelector(".title small");
      var place = small ? small.textContent.split("·")[0].trim() : "";
      var group = fold.getAttribute("data-group") || "";
      var row = document.createElement("tr");
      row.setAttribute("data-srow", "");
      row._fold = fold;

      var cells = [place, group, fold.getAttribute("data-need") || ""];
      cells.forEach(function (text, n) {
        var td = document.createElement("td");
        td.textContent = text;
        if (n === 1) td.className = "cat";
        if (n === 2) td.className = "who-cell";
        row.appendChild(td);
      });

      var items = fold.querySelectorAll("ul.traits li");
      var ranks = document.createElement("td");
      var rankBox = document.createElement("span");
      rankBox.className = "ranks";
      var loadoutCell = document.createElement("td");
      var loadout = document.createElement("div");
      loadout.className = "loadout";
      for (var j = 0; j < items.length; j++) {
        var grade = gradeOf(items[j]);
        var r = document.createElement("span");
        r.className = grade ? "r" + grade : "";
        r.textContent = grade ? grade.toUpperCase() : "·";
        rankBox.appendChild(r);
        var full = items[j].textContent.replace(/^\s*[SAB]\s+/, "").trim();
        var name = full.split(/\s(?=[+\u2212-]|energy\b)/)[0];
        var piece = chip(grade, (grade ? grade.toUpperCase() + " " : "") + name);
        piece.title = full;
        loadout.appendChild(piece);
      }
      ranks.appendChild(rankBox);
      loadoutCell.appendChild(loadout);

      var copies = document.createElement("td");
      copies.className = "num";
      copies.setAttribute("data-copies", "");
      var status = document.createElement("td");
      status.innerHTML = '<span class="pill" data-pill></span>';

      row.appendChild(ranks);
      row.appendChild(copies);
      row.appendChild(loadoutCell);
      row.appendChild(status);
      row.addEventListener("click", function () {
        var target = this._fold;
        target.open = true;
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      body.appendChild(row);
    }
  }

  function paintOverview() {
    var rows = document.querySelectorAll("[data-overview] tr[data-srow]");
    for (var i = 0; i < rows.length; i++) {
      var fold = rows[i]._fold;
      if (!fold) continue;
      var tally = fold.querySelector("[data-tally]");
      rows[i].querySelector("[data-copies]").textContent = tally ? tally.textContent : "";
      var state = foldState(fold);
      var pill = rows[i].querySelector("[data-pill]");
      pill.textContent = state;
      pill.className = "pill" + (state === "Done" ? " done" : state === "Next" ? " next" : "");
      rows[i].classList.toggle("is-done", fold.classList.contains("is-done"));
      rows[i].classList.toggle("is-next", fold.classList.contains("is-next"));
    }
  }

  var FRONT = [["s", "Vigorous"], ["s", "Diamond Skull"], ["s", "Unshakeable"], ["s", "Iron Will"]];
  var BACK = [["s", "Warlike"], ["s", "Deadeye"], ["s", "Blessed"], ["s", "Heartless"]];

  function decorateSquadRows() {
    var rows = document.querySelectorAll(".row[data-row]");
    for (var i = 0; i < rows.length; i++) {
      var sub = rows[i].querySelector(".sub");
      if (!sub || rows[i].querySelector(".loadout")) continue;
      var text = sub.textContent.trim();
      var side = text.indexOf("Front") === 0 ? "front" : text.indexOf("Back") === 0 ? "back" : "";
      if (!side) continue;
      var role = document.createElement("span");
      role.className = "role " + side;
      role.textContent = side;
      sub.textContent = text.replace(/^(Front|Back)\s*·\s*/, "");
      sub.insertBefore(role, sub.firstChild);
      var loadout = document.createElement("div");
      loadout.className = "loadout";
      if (rows[i].hasAttribute("data-mythic")) {
        var locked = document.createElement("span");
        locked.className = "locked";
        locked.textContent = "Traits locked";
        loadout.appendChild(locked);
      } else {
        (side === "front" ? FRONT : BACK).forEach(function (pair) {
          loadout.appendChild(chip(pair[0], "S " + pair[1]));
        });
      }
      rows[i].appendChild(loadout);
    }
  }

  function applySearch(query) {
    var q = query.trim().toLowerCase();
    var targets = document.querySelectorAll("[data-fold], tr[data-srow], .row[data-row]");
    for (var i = 0; i < targets.length; i++) {
      var hit = !q || targets[i].textContent.toLowerCase().indexOf(q) !== -1;
      targets[i].classList.toggle("is-filtered", !hit);
    }
    if (!q) return;
    var folds = document.querySelectorAll("[data-fold]");
    for (var f = 0; f < folds.length; f++) {
      var rowsInside = folds[f].querySelectorAll(".row[data-row]");
      var anyRow = false;
      for (var r = 0; r < rowsInside.length; r++) {
        if (!rowsInside[r].classList.contains("is-filtered")) anyRow = true;
      }
      if (anyRow) {
        folds[f].classList.remove("is-filtered");
        folds[f].open = true;
      }
    }
  }

  function paintBoard() {
    var boards = document.querySelectorAll("[data-board]");
    for (var i = 0; i < boards.length; i++) {
      var prefix = boards[i].getAttribute("data-prefix");
      var total = Number(boards[i].getAttribute("data-total"));
      var count = 0;
      for (var id in checks) {
        if (Object.prototype.hasOwnProperty.call(checks, id) && checks[id] && id.indexOf(prefix) === 0) count++;
      }
      boards[i].textContent = count + " / " + total + " checked";
    }
    var counters = document.querySelectorAll("[data-count]");
    for (var c = 0; c < counters.length; c++) {
      var n = countPrefix(counters[c].getAttribute("data-prefix"));
      var bar = counters[c].closest(".stat") && counters[c].closest(".stat").querySelector(".bar i");
      var all = Number(counters[c].getAttribute("data-total"));
      counters[c].textContent = n;
      if (bar && all) bar.style.setProperty("--pct", Math.round((n / all) * 100) + "%");
    }
  }

  function countPrefix(prefix) {
    var count = 0;
    for (var id in checks) {
      if (Object.prototype.hasOwnProperty.call(checks, id) && checks[id] && id.indexOf(prefix) === 0) count++;
    }
    return count;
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
    buildOverview();
    decorateSquadRows();
    var search = document.querySelector("[data-search]");
    if (search) {
      search.addEventListener("input", function () {
        applySearch(search.value);
      });
    }
    applyBoxes();
    openNext();
    paintBoard();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
