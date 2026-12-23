/* ==========================================================================
   Bruno Giubilei · portfolio
   Interactive hero terminal: a tiny fake shell with history, tab completion,
   a read-only fake filesystem and four terminal programs.
   Everything runs in the browser - no real files are ever touched.
   ========================================================================== */

(function () {
  "use strict";

  var root = document.getElementById("hero-terminal");
  if (!root) return;

  var outputEl = document.getElementById("terminal-output");
  var scrollEl = document.getElementById("terminal-scroll");
  var modeEl = document.getElementById("terminal-mode");
  var inputLine = document.getElementById("terminal-input-line");
  var inputEl = document.getElementById("terminal-input");
  var promptUserEl = document.getElementById("terminal-prompt-user");
  var promptPathEl = document.getElementById("terminal-prompt-path");
  var titleEl = document.getElementById("terminal-title");
  var exitBtn = document.getElementById("terminal-exit");

  var HOME = "/home/bruno";
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(pointer: fine)");

  var state = {
    root: false,
    cwd: HOME,
    history: [],
    historyIndex: -1,
    draft: "",
    await: null,
    vim: false,
    down: false,
    booting: true,
    program: null,
    busy: false
  };

  /* -------------------------------- Helpers -------------------------------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function span(className, text) {
    return el("span", className, text);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function padEnd(value, length) {
    var text = String(value);
    while (text.length < length) text += " ";
    return text;
  }

  function padStart(value, length) {
    var text = String(value);
    while (text.length < length) text = " " + text;
    return text;
  }

  function truncate(value, length) {
    var text = String(value);
    return text.length > length ? text.slice(0, Math.max(0, length - 1)) + "…" : text;
  }

  function prefersReduced() {
    return reducedMotion.matches;
  }

  function meter(percent, width) {
    var filled = Math.round((Math.max(0, Math.min(100, percent)) / 100) * width);
    var text = "";
    for (var i = 0; i < width; i++) text += i < filled ? "|" : " ";
    return text;
  }

  function randomGlyph() {
    var glyphs = "0123456789abcdef#$%*+=/\\|:.";
    return glyphs.charAt(Math.floor(Math.random() * glyphs.length));
  }

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------ Output area ------------------------------ */

  function isPinned() {
    return scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight < 48;
  }

  function scrollToBottom() {
    scrollEl.scrollTop = scrollEl.scrollHeight;
  }

  function appendNode(node) {
    var pinned = isPinned();
    outputEl.appendChild(node);
    if (pinned) scrollToBottom();
  }

  function appendLine(className, text) {
    var line = el("div", "term-line" + (className ? " " + className : ""), text);
    appendNode(line);
    return line;
  }

  function print(text, className) {
    String(text === undefined || text === null ? "" : text)
      .split("\n")
      .forEach(function (line) {
        appendLine(className, line);
      });
  }

  function printAll(lines, className) {
    (lines || []).forEach(function (line) {
      print(line, className);
    });
  }

  function clearOutput() {
    outputEl.innerHTML = "";
    scrollEl.scrollTop = 0;
  }

  /* --------------------------------- Prompt -------------------------------- */

  function displayPath() {
    if (state.cwd === HOME) return "~";
    if (state.cwd.indexOf(HOME + "/") === 0) return "~" + state.cwd.slice(HOME.length);
    return state.cwd;
  }

  function userLabel() {
    return (state.root ? "root" : "bruno") + "@linux";
  }

  function promptLabel() {
    return ":" + displayPath() + (state.root ? "#" : "$");
  }

  function updatePrompt() {
    promptUserEl.textContent = userLabel();
    promptPathEl.textContent = promptLabel();
    titleEl.textContent = userLabel() + ": " + displayPath();
    promptUserEl.classList.toggle("is-root", state.root);
    promptPathEl.classList.toggle("is-root", state.root);
  }

  function resetInputPrompt() {
    inputEl.type = "text";
    updatePrompt();
  }

  function syncInputValue() {
    inputLine.classList.toggle("has-value", inputEl.value.length > 0);
  }

  function echoPrompt(command) {
    var line = el("div", "term-line term-echo");
    line.appendChild(span("t-user", userLabel()));
    line.appendChild(span("t-prompt", promptLabel()));
    line.appendChild(document.createTextNode(" " + command));
    appendNode(line);
  }

  /* ---------------------------- Fake filesystem ---------------------------- */

  function dir(entries) {
    return { type: "dir", entries: entries };
  }

  function file(lines) {
    return { type: "file", lines: Array.isArray(lines) ? lines : [lines] };
  }

  var FS = {
    "/": dir(["bin", "dev", "etc", "home", "proc", "tmp", "usr", "var"]),
    "/home": dir(["bruno"]),
    "/home/bruno": dir([
      "about.txt",
      "contact.md",
      "projects",
      "secrets",
      ".bash_history",
      ".profile"
    ]),
    "/home/bruno/about.txt": file([
      "Bruno Giubilei",
      "Backend developer · 15+ years",
      "ERP integrations (Protheus), event-driven Java, data tooling.",
      "Based in São Sebastião do Paraíso, Minas Gerais, Brazil.",
      "",
      "Try: cat contact.md · ls projects · cd secrets"
    ]),
    "/home/bruno/contact.md": file([
      "email    brunogiubilei@gmail.com",
      "github   https://github.com/BrunoGiubilei",
      "linkedin https://www.linkedin.com/in/bruno-nicolini-giubilei-740096210"
    ]),
    "/home/bruno/projects": dir(["brunogiubilei", "erp-bridge", "kafka-lab", "data-tools"]),
    "/home/bruno/projects/brunogiubilei": dir(["index.html", "js", "css", "README.md"]),
    "/home/bruno/projects/brunogiubilei/README.md": file([
      "This very site. Plain HTML, CSS and JavaScript.",
      "No frameworks were harmed in the making of this portfolio."
    ]),
    "/home/bruno/projects/brunogiubilei/index.html": file(["<!-- you are here -->"]),
    "/home/bruno/projects/brunogiubilei/js": dir(["app.js", "i18n.js", "terminal.js"]),
    "/home/bruno/projects/brunogiubilei/js/terminal.js": file(["It is turtles all the way down."]),
    "/home/bruno/projects/brunogiubilei/css": dir(["styles.css"]),
    "/home/bruno/projects/brunogiubilei/css/styles.css": file([":root { --mood: curious; }"]),
    "/home/bruno/projects/erp-bridge": dir(["README.md"]),
    "/home/bruno/projects/erp-bridge/README.md": file([
      "ERP integrations that actually talk to each other.",
      "Protheus · REST · queues · webhooks."
    ]),
    "/home/bruno/projects/kafka-lab": dir(["README.md"]),
    "/home/bruno/projects/kafka-lab/README.md": file([
      "Event-driven experiments. Producers, consumers and one very confused partition."
    ]),
    "/home/bruno/projects/data-tools": dir(["README.md"]),
    "/home/bruno/projects/data-tools/README.md": file([
      "Python · Streamlit · PostgreSQL dashboards for messy business data."
    ]),
    "/home/bruno/secrets": dir(["do-not-open.txt", ".env"]),
    "/home/bruno/secrets/do-not-open.txt": file([
      "You opened it. Typical.",
      "",
      "Favorite command: sudo rm -rf /",
      "Least favorite command: sudo rm -rf /"
    ]),
    "/home/bruno/secrets/.env": file([
      "PASSWORD=hunter2",
      "COFFEE=infinite",
      "BUGS=feature"
    ]),
    "/home/bruno/.bash_history": file([
      "ls",
      "sudo su",
      "echo 'why did I do this'",
      "sudo rm -rf /",
      "reboot"
    ]),
    "/home/bruno/.profile": file([
      "export PS1='bruno@linux:~$ '",
      "alias please='sudo'",
      "alias htop='htop' # obviously"
    ]),
    "/etc": dir(["hostname", "motd", "passwd", "os-release"]),
    "/etc/hostname": file(["linux"]),
    "/etc/motd": file([
      "Welcome to brunogiubilei.github.io",
      "No warranty. Especially not after `sudo rm -rf /`."
    ]),
    "/etc/passwd": file([
      "root:x:0:0:root:/root:/bin/bash",
      "bruno:x:1000:1000:Bruno Giubilei:/home/bruno:/bin/bash",
      "postgres:x:999:999::/var/lib/postgresql:/bin/bash"
    ]),
    "/etc/os-release": file([
      'NAME="BrunoOS"',
      'VERSION="15.0 (Curious)"',
      "ID=brunoos",
      'PRETTY_NAME="BrunoOS 15.0 (Curious)"'
    ]),
    "/bin": dir(["bash", "ls", "rm", "sudo", "htop", "cava", "bonsai"]),
    "/bin/rm": file(["ELF binary · handle with care"]),
    "/dev": dir(["null", "random", "zero"]),
    "/dev/null": file([]),
    "/tmp": dir(["cache", "please-ignore.tmp"]),
    "/tmp/please-ignore.tmp": file(["nothing to see here"]),
    "/usr": dir(["bin", "share"]),
    "/usr/bin": dir(["java", "python3", "node", "opencode"]),
    "/var": dir(["log"]),
    "/var/log": dir(["site.log"]),
    "/var/log/site.log": file([
      "2026-12-23 INFO  site started",
      "2026-12-23 WARN  user typed 'sudo su'",
      "2026-12-23 ERROR user typed 'sudo rm -rf /'",
      "2026-12-23 INFO  rebooting..."
    ]),
    "/proc": dir(["cpuinfo", "meminfo"]),
    "/proc/cpuinfo": file([
      "processor : 0",
      "model name : Bruno's brain (overclocked)",
      "cores : curious"
    ])
  };

  function resolvePath(input) {
    var raw = input == null ? "" : String(input);
    var path;
    if (raw === "~") path = HOME;
    else if (raw.indexOf("~/") === 0) path = HOME + raw.slice(1);
    else if (raw.charAt(0) === "/") path = raw;
    else path = (state.cwd === "/" ? "" : state.cwd) + "/" + raw;

    var parts = path.split("/");
    var out = [];
    parts.forEach(function (part) {
      if (!part || part === ".") return;
      if (part === "..") out.pop();
      else out.push(part);
    });
    return "/" + out.join("/");
  }

  function joinPath(base, name) {
    return base === "/" ? "/" + name : base + "/" + name;
  }

  function baseName(path) {
    var parts = String(path).split("/").filter(Boolean);
    return parts.length ? parts[parts.length - 1] : "/";
  }

  /* -------------------------------- History -------------------------------- */

  function addHistory(command) {
    if (!command) return;
    if (state.history[state.history.length - 1] !== command) {
      state.history.push(command);
    }
    if (state.history.length > 100) state.history.shift();
  }

  function historyStep(direction) {
    if (!state.history.length) return;
    if (state.await && state.await.kind === "password") return;

    if (direction < 0) {
      if (state.historyIndex === -1) {
        state.draft = inputEl.value;
        state.historyIndex = state.history.length - 1;
      } else if (state.historyIndex > 0) {
        state.historyIndex--;
      }
      inputEl.value = state.history[state.historyIndex];
    } else {
      if (state.historyIndex === -1) return;
      if (state.historyIndex < state.history.length - 1) {
        state.historyIndex++;
        inputEl.value = state.history[state.historyIndex];
      } else {
        state.historyIndex = -1;
        inputEl.value = state.draft;
      }
    }

    if (inputEl.setSelectionRange) {
      inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
    }
    syncInputValue();
  }

  /* ------------------------------ Input engine ----------------------------- */

  function tokenize(input) {
    var tokens = [];
    var re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    var match;
    while ((match = re.exec(input))) {
      tokens.push(
        match[1] !== undefined ? match[1] : match[2] !== undefined ? match[2] : match[3]
      );
    }
    return tokens;
  }

  function getCommand(name) {
    return Object.prototype.hasOwnProperty.call(commands, name) ? commands[name] : null;
  }

  function complete() {
    var value = inputEl.value;
    var parts = value.split(" ");
    var last = parts[parts.length - 1];
    var candidates = [];

    if (parts.length === 1) {
      candidates = Object.keys(commands)
        .filter(function (name) {
          return name.indexOf(last) === 0;
        })
        .sort();
    } else {
      var slash = last.lastIndexOf("/");
      var dirPart = slash >= 0 ? last.slice(0, slash + 1) : "";
      var prefix = slash >= 0 ? last.slice(slash + 1) : last;
      var node = FS[resolvePath(dirPart || ".")];

      if (node && node.type === "dir") {
        candidates = node.entries
          .filter(function (name) {
            return name.indexOf(prefix) === 0;
          })
          .map(function (name) {
            var full = dirPart + name;
            var child = FS[joinPath(resolvePath(dirPart || "."), name)];
            if (child && child.type === "dir") full += "/";
            return full;
          })
          .sort();
      }
    }

    if (!candidates.length) return;

    if (candidates.length === 1) {
      parts[parts.length - 1] = candidates[0];
      inputEl.value = parts.join(" ") + (parts.length === 1 ? " " : "");
      syncInputValue();
    } else {
      print(candidates.join("   "), "t-dim");
    }
  }

  function submit() {
    if (state.booting || state.busy || state.program) return;

    var value = inputEl.value;
    inputEl.value = "";
    syncInputValue();

    if (state.await) {
      var pending = state.await;
      state.await = null;
      resetInputPrompt();
      pending.onInput(value);
      return;
    }

    runCommand(value);
  }

  function runCommand(raw) {
    var command = raw.trim();
    echoPrompt(raw.replace(/\s+$/, ""));

    if (!command) return;

    if (state.vim) {
      handleVim(command);
      return;
    }

    if (state.down) {
      handleDown(command);
      return;
    }

    addHistory(command);
    state.historyIndex = -1;
    state.draft = "";

    var argv = tokenize(command);
    var name = argv[0];
    var args = argv.slice(1);
    var cmd = getCommand(name);

    if (!cmd) {
      print("bash: " + name + ": command not found", "t-error");
      print("type 'help' for the list of commands", "t-dim");
      return;
    }

    cmd.run(args, command);
  }

  /* ------------------------------- Awaiting -------------------------------- */

  function askPassword(callback) {
    state.await = {
      kind: "password",
      onInput: function (value) {
        if (!value) {
          print("[sudo] password for bruno: (empty) - try again", "t-dim");
          askPassword(callback);
          return;
        }
        print(
          "[sudo] password for bruno: " + "•".repeat(Math.min(value.length, 16)),
          "t-dim"
        );
        callback();
      }
    };

    inputEl.type = "password";
    promptUserEl.textContent = "";
    promptPathEl.textContent = "[sudo] password for bruno:";
    promptUserEl.classList.remove("is-root");
    promptPathEl.classList.remove("is-root");
    inputEl.focus();
  }

  function askConfirm(question, onYes, onNo) {
    print(question + " [y/N]", "t-warn");
    state.await = {
      kind: "confirm",
      onInput: function (value) {
        print(value, "t-dim");
        if (/^(y|yes)$/i.test(value.trim())) {
          onYes();
        } else {
          if (onNo) onNo();
        }
      }
    };
  }

  /* --------------------------------- Sudo ---------------------------------- */

  function sudoRoot() {
    if (state.root) {
      print("You are already root.", "t-dim");
      return;
    }
    askPassword(function () {
      state.root = true;
      updatePrompt();
      print("root shell spawned. welcome, root.", "t-accent");
      print("tip: 'rm -rf /' now does something.", "t-dim");
    });
  }

  function sudoCommand(args, raw) {
    if (!args.length) {
      print("usage: sudo <command>", "t-dim");
      return;
    }

    var first = args[0];

    if (first === "su" || first === "-i" || first === "bash" || first === "-s") {
      sudoRoot();
      return;
    }

    if (first === "-l") {
      print("User bruno may run the following commands on linux:", "t-out");
      print("    (ALL : ALL) ALL", "t-dim");
      print("    (ALL : ALL) NOPASSWD: /bin/rm -rf /", "t-warn");
      return;
    }

    if (first === "make" && args.slice(1).join(" ") === "me a sandwich") {
      print("Okay.", "t-accent");
      print("    .--.");
      print("   /    \\");
      print("  |  ()  |");
      print("   \\____/");
      return;
    }

    if (first === "!!") {
      print("sudo: !!: event not found", "t-error");
      return;
    }

    var rmArgs = null;
    if (first === "rm") {
      rmArgs = args.slice(1);
    } else if (/^-[a-zA-Z]*[rR][a-zA-Z]*m/.test(first) || /^-[a-zA-Z]*m[a-zA-Z]*[rR]/.test(first)) {
      rmArgs = [first].concat(args.slice(1));
    }

    if (rmArgs) {
      var wasRoot = state.root;
      state.root = true;
      rmCommand(rmArgs);
      state.root = wasRoot;
      updatePrompt();
      return;
    }

    var sub = getCommand(first);
    if (!sub) {
      print("sudo: " + first + ": command not found", "t-error");
      return;
    }

    var previous = state.root;
    state.root = true;
    updatePrompt();
    sub.run(args.slice(1), args.join(" "));
    state.root = previous;
    updatePrompt();
  }

  /* ---------------------------- Destructive fun ---------------------------- */

  function rmCommand(args) {
    var flags = "";
    var targets = [];

    args.forEach(function (arg) {
      if (arg.charAt(0) === "-" && arg.length > 1) flags += arg.slice(1);
      else targets.push(arg);
    });

    var recursive = /[rR]/.test(flags);

    if (!targets.length) {
      print("rm: missing operand", "t-error");
      print("usage: rm [-rf] <path>", "t-dim");
      return;
    }

    targets.forEach(function (target) {
      if (target === "/" || resolvePath(target) === "/") {
        if (!recursive) {
          print("rm: cannot remove '/': Is a directory", "t-error");
          return;
        }
        if (!state.root) {
          print("rm: cannot remove '/': Permission denied", "t-error");
          print("nice try. maybe try `sudo su` first?", "t-dim");
          return;
        }
        destroySite();
        return;
      }

      if (target === "~" || resolvePath(target) === HOME) {
        print("rm: refusing to remove your home directory. that would be rude.", "t-warn");
        return;
      }

      if (!FS[resolvePath(target)]) {
        print("rm: cannot remove '" + target + "': No such file or directory", "t-error");
        return;
      }

      print(
        "rm: cannot remove '" + target + "': Read-only file system (this is a website)",
        "t-error"
      );
    });
  }

  function destroySite() {
    if (state.down) return;
    print("rm: WARNING: '/' is the whole site.", "t-warn");
    print("rm: this will destroy everything except this terminal.", "t-warn");
    askConfirm(
      "rm: remove '/' recursively?",
      function () {
        beginNuke();
      },
      function () {
        print("rm: aborted. the site lives another day.", "t-dim");
      }
    );
  }

  function beginNuke() {
    state.busy = true;
    state.down = true;
    inputEl.disabled = true;
    root.classList.add("is-glitching");

    var targets = [];
    var header = document.querySelector(".site-header");
    var footer = document.querySelector(".site-footer");
    var copy = document.querySelector(".hero-copy");

    if (header) targets.push(header);
    Array.prototype.forEach.call(document.querySelectorAll("main > section:not(.hero)"), function (section) {
      targets.push(section);
    });
    if (footer) targets.push(footer);
    if (copy) targets.push(copy);

    var steps = [
      "rm: removing /home/bruno ...",
      "rm: removing /etc ...",
      "rm: removing /usr ...",
      "rm: removing /var ...",
      "rm: removing /proc ...",
      "rm: removing /dev ...",
      "rm: removing / ..."
    ];

    var delay = prefersReduced() ? 0 : 170;
    var index = 0;

    print("rm: descending into / ...", "t-dim");

    function step() {
      if (index < steps.length) {
        print(steps[index], "t-error");
        if (targets[index]) targets[index].classList.add("is-erased");
        index++;
        if (delay) window.setTimeout(step, delay);
        else step();
      } else {
        finishNuke(targets);
      }
    }

    step();
  }

  function finishNuke(targets) {
    targets.forEach(function (target) {
      target.classList.add("is-erased");
    });

    document.body.classList.remove("is-glitching");
    document.body.classList.add("is-nuked");

    state.busy = false;
    state.root = true;
    state.cwd = "/";
    updatePrompt();
    inputEl.disabled = false;

    print("", null);
    print("Kernel panic - not syncing: Attempted to kill init! exitcode=0x00000009", "t-error");
    print("CPU: 0 PID: 1 Comm: brunogiubilei Tainted: G      D   6.9.0-bruno", "t-dim");
    print("Call Trace:", "t-dim");
    print("  panic+0x1a2/0x3c0", "t-dim");
    print("  rm_rf+0x1337/0x1337", "t-dim");
    print("---[ end Kernel panic - not syncing ]---", "t-error");
    print("", null);
    print("Nothing was actually deleted. This is a website.", "t-warn");
    print("Type 'reboot' to bring it back (or press F5).", "t-accent");
    scrollToBottom();

    if (finePointer.matches) inputEl.focus({ preventScroll: true });
  }

  function restoreSite() {
    document.body.classList.remove("is-nuked");
    document.body.classList.remove("is-glitching");

    Array.prototype.forEach.call(document.querySelectorAll(".is-erased"), function (node) {
      node.classList.remove("is-erased");
    });

    state.down = false;
    state.root = false;
    state.cwd = HOME;
    updatePrompt();
    scrollToBottom();

    print("reboot: restarting ...", "t-dim");

    var lines = [
      "BIOS: brunogiubilei v15.0 - 15 years of uptime",
      "Mounting / ... ok",
      "Loading projects.json ... ok",
      "Starting portfolio.service ... ok",
      "[  OK  ] Reached target Multi-User System."
    ];

    var delay = prefersReduced() ? 0 : 220;
    var index = 0;

    function next() {
      if (index < lines.length) {
        print(lines[index], index === lines.length - 1 ? "t-ok" : "t-dim");
        index++;
        if (delay) window.setTimeout(next, delay);
        else next();
      } else {
        print("Welcome back. The site survived your curiosity.", "t-accent");
        if (finePointer.matches) inputEl.focus({ preventScroll: true });
      }
    }

    next();
  }

  function handleDown(command) {
    if (command === "reboot" || command === "sudo reboot") {
      restoreSite();
      return;
    }
    print("system is down. type 'reboot' to restore.", "t-error");
  }

  function handleVim(command) {
    if (command === ":q!" || command === ":q") {
      state.vim = false;
      print("vim: released you. never run it again.", "t-dim");
    } else {
      print("E37: No write since last change (add ! to override)", "t-error");
      print("hint: :q!", "t-dim");
    }
  }

  /* ------------------------------- Commands -------------------------------- */

  function helpCommand() {
    var groups = [
      ["about me", "whoami · stack · ai · status · projects · contact"],
      ["files", "ls [-a] [-l] [path] · cd [path] · pwd · cat <file>"],
      ["system", "uname [-a] · hostname · date · echo <text> · history · clear · man <cmd>"],
      ["root", "sudo <cmd> · su · rm [-rf] <path>"],
      ["fun", "neofetch · theme dark|light · open github|linkedin|email · cowsay [text]"],
      ["more fun", "vim · nano · curl [url]"],
      ["interactive", "htop · cava · bonsai · matrix"]
    ];

    print("Available commands", "t-accent");
    groups.forEach(function (group) {
      print("  " + group[0], "t-out");
      print("    " + group[1], "t-dim");
    });
    print("  Tab completes · ↑/↓ history · Ctrl+L clears", "t-dim");
    print("  Some commands are more destructive than others.", "t-warn");
  }

  function lsCommand(args) {
    var flags = "";
    var target = null;

    args.forEach(function (arg) {
      if (arg.charAt(0) === "-" && arg.length > 1) flags += arg.slice(1);
      else target = arg;
    });

    var path = resolvePath(target || ".");
    var node = FS[path];

    if (!node) {
      print("ls: cannot access '" + (target || path) + "': No such file or directory", "t-error");
      return;
    }

    var items;

    if (node.type === "file") {
      items = [{ name: baseName(path), node: node }];
    } else {
      items = node.entries
        .filter(function (name) {
          return flags.indexOf("a") !== -1 || name.charAt(0) !== ".";
        })
        .map(function (name) {
          return { name: name, node: FS[joinPath(path, name)] };
        });
    }

    if (!items.length) return;

    if (flags.indexOf("l") !== -1) {
      items.forEach(function (item) {
        var child = item.node || file([]);
        var perms = child.type === "dir" ? "drwxr-xr-x" : "-rw-r--r--";
        var size =
          child.type === "dir"
            ? "4096"
            : padStart(String((child.lines || []).join("\n").length + 1), 4);
        var date = "Dec 23 18:00";
        print(
          perms +
            " 2 bruno bruno " +
            size +
            " " +
            date +
            " " +
            item.name +
            (child.type === "dir" ? "/" : "")
        );
      });
      return;
    }

    print(
      items
        .map(function (item) {
          return item.name + (item.node && item.node.type === "dir" ? "/" : "");
        })
        .join("   ")
    );
  }

  function cdCommand(args) {
    var target = args[0] || "~";
    var path = resolvePath(target);
    var node = FS[path];

    if (!node) {
      print("cd: " + target + ": No such file or directory", "t-error");
      return;
    }

    if (node.type !== "dir") {
      print("cd: " + target + ": Not a directory", "t-error");
      return;
    }

    state.cwd = path;
    updatePrompt();
  }

  function catCommand(args) {
    if (!args.length) {
      print("usage: cat <file>", "t-dim");
      return;
    }

    args.forEach(function (arg) {
      var path = resolvePath(arg);
      var node = FS[path];

      if (!node) {
        print("cat: " + arg + ": No such file or directory", "t-error");
        return;
      }

      if (node.type === "dir") {
        print("cat: " + arg + ": Is a directory", "t-error");
        return;
      }

      printAll(node.lines || []);
    });
  }

  function pwdCommand() {
    print(state.cwd);
  }

  function whoamiCommand() {
    print(state.root ? "root" : "bruno");
  }

  function idCommand() {
    print(
      state.root
        ? "uid=0(root) gid=0(root) groups=0(root)"
        : "uid=1000(bruno) gid=1000(bruno) groups=1000(bruno),27(sudo),999(docker)"
    );
  }

  function unameCommand(args) {
    if (args.indexOf("-a") !== -1 || args.indexOf("--all") !== -1) {
      print(
        "Linux linux 6.9.0-bruno #1 SMP PREEMPT_DYNAMIC Tue Dec 23 18:00:00 -03 2026 x86_64 GNU/Linux"
      );
    } else {
      print("Linux");
    }
  }

  function echoCommand(args) {
    print(args.join(" "));
  }

  function historyCommand() {
    var items = state.history.slice();
    if (items[items.length - 1] === "history") items.pop();
    items.forEach(function (command, index) {
      print("  " + padStart(index + 1, 4) + "  " + command);
    });
  }

  function themeCommand(args) {
    var wanted = args[0];
    if (wanted !== "dark" && wanted !== "light") {
      print("usage: theme dark|light", "t-dim");
      return;
    }
    if (document.documentElement.dataset.theme === wanted) {
      print("Theme is already " + wanted + ".", "t-dim");
      return;
    }
    var button = document.getElementById("theme-toggle");
    if (button) button.click();
    else document.documentElement.dataset.theme = wanted;
    print("Theme set to " + wanted + ".", "t-dim");
  }

  function openCommand(args) {
    var key = (args[0] || "").toLowerCase();
    var targets = {
      github: ["https://github.com/BrunoGiubilei", "GitHub"],
      linkedin: [
        "https://www.linkedin.com/in/bruno-nicolini-giubilei-740096210",
        "LinkedIn"
      ],
      email: ["mailto:brunogiubilei@gmail.com", "email"],
      site: ["https://brunogiubilei.github.io/brunogiubilei/", "this site"]
    };

    if (!Object.prototype.hasOwnProperty.call(targets, key)) {
      print("usage: open github|linkedin|email|site", "t-dim");
      return;
    }

    var url = targets[key][0];
    print("Opening " + targets[key][1] + " · " + url, "t-dim");

    var link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function projectsCommand() {
    var seen = {};
    var links = [];

    Array.prototype.forEach.call(
      document.querySelectorAll("#spotlight h3 a, #featured h3 a, #projects-grid h3 a"),
      function (anchor) {
        var name = (anchor.textContent || "").trim();
        if (!name || seen[name]) return;
        seen[name] = true;
        links.push({ name: name, href: anchor.getAttribute("href") || "" });
      }
    );

    if (!links.length) {
      print("No project cards loaded. Try `open github` instead.", "t-dim");
      return;
    }

    print("Projects (" + links.length + ")", "t-accent");
    links.slice(0, 12).forEach(function (item) {
      print("  " + item.name, "t-out");
      if (item.href) print("    " + item.href, "t-dim");
    });
    if (links.length > 12) {
      print("  ... and " + (links.length - 12) + " more", "t-dim");
    }
  }

  function contactCommand() {
    print("email    brunogiubilei@gmail.com", "t-out");
    print("github   https://github.com/BrunoGiubilei", "t-out");
    print(
      "linkedin https://www.linkedin.com/in/bruno-nicolini-giubilei-740096210",
      "t-out"
    );
  }

  function stackCommand() {
    print("java · spring · python · postgres · kafka · react · typescript", "t-out");
    print("ERP integrations (Protheus) · event-driven backends · data tooling", "t-dim");
  }

  function aiCommand() {
    print("copilot · gemini · claude · opencode", "t-out");
    print("multi-model workflows since 2024", "t-dim");
  }

  function statusText() {
    var I18N = window.I18N;
    if (I18N && typeof I18N.t === "function") {
      try {
        return I18N.t("hero.status");
      } catch (error) {
        /* fall through */
      }
    }
    return "open to new opportunities";
  }

  function statusCommand() {
    print(statusText(), "t-accent");
    print("location: São Sebastião do Paraíso, Minas Gerais, Brazil", "t-dim");
  }

  function neofetchCommand() {
    var logo = [
      "   ██████╗ ",
      "   ██╔══██╗",
      "   ██████╔╝",
      "   ██╔══██╗",
      "   ██████╔╝",
      "   ╚═════╝ "
    ];
    var info = [
      "bruno@linux",
      "-----------",
      "OS: BrunoOS 15.0 (Curious)",
      "Host: brunogiubilei.github.io",
      "Kernel: 6.9.0-bruno",
      "Shell: bash 5.2",
      "Uptime: 15+ years",
      "Languages: Java, Python, TS, SQL",
      "AI: Copilot, Gemini, Claude, OpenCode",
      "Location: São Sebastião do Paraíso, MG",
      "Mood: open to new opportunities"
    ];
    var width = logo.reduce(function (max, line) {
      return Math.max(max, line.length);
    }, 0);
    var rows = Math.max(logo.length, info.length);

    for (var i = 0; i < rows; i++) {
      print(padEnd(logo[i] || "", width) + "  " + (info[i] || ""));
    }
  }

  function cowsayCommand(args) {
    var message = args.join(" ") || "moo.";
    var border = "-".repeat(message.length + 2);
    print(" " + border);
    print("< " + message + " >");
    print(" " + border);
    print("        \\   ^__^");
    print("         \\  (oo)\\_______");
    print("            (__)\\       )\\/\\");
    print("                ||----w |");
    print("                ||     ||");
  }

  function curlCommand(args) {
    var url = args.filter(function (arg) {
      return arg.charAt(0) !== "-";
    })[0];

    if (!url) {
      print("curl: try URL", "t-error");
      return;
    }

    if (/brunogiubilei|localhost|127\.0\.0\.1/.test(url)) {
      print("<!doctype html>", "t-dim");
      print('<html lang="en">', "t-dim");
      print("  <head><title>Bruno Giubilei · Backend Developer</title></head>", "t-dim");
      print("  <body>", "t-dim");
      print("    <p>You are already here. Try <code>ls</code> instead.</p>", "t-out");
      print("  </body>", "t-dim");
      print("</html>", "t-dim");
    } else {
      print("curl: (6) Could not resolve host: " + url, "t-error");
      print("hint: the only host you need is brunogiubilei.github.io", "t-dim");
    }
  }

  function vimCommand() {
    state.vim = true;
    print("Vim - Vi IMproved 9.1 (this is a trap)", "t-accent");
    print("You are now inside vim. Type ':q!' to escape.", "t-dim");
  }

  function nanoCommand() {
    print("nano: command not found. vim users are laughing.", "t-error");
  }

  function manCommand(args) {
    var name = args[0];
    var command = getCommand(name);

    if (!command) {
      print("No manual entry for " + (name || ""), "t-error");
      return;
    }

    print(String(name).toUpperCase() + "(1)", "t-accent");
    print("NAME", "t-dim");
    print("  " + name + " - " + command.desc);
    if (command.usage) {
      print("SYNOPSIS", "t-dim");
      print("  " + command.usage);
    }
  }

  function exitCommand() {
    if (state.root) {
      state.root = false;
      updatePrompt();
      print("exit");
      print("back to bruno@linux. the power was fleeting.", "t-dim");
      return;
    }
    print("logout");
    print("This terminal has no exit. Try 'clear' or close the tab.", "t-dim");
  }

  function rebootCommand() {
    if (state.root) print("reboot: nothing to reboot. (yet.)", "t-dim");
    else print("reboot: must be root (or press F5)", "t-error");
  }

  function clearCommand() {
    clearOutput();
  }

  var commands = {
    help: { desc: "List available commands", usage: "help", run: helpCommand },
    ls: {
      desc: "List files in a directory",
      usage: "ls [-a] [-l] [path]",
      run: lsCommand
    },
    ll: {
      desc: "Alias for ls -l",
      run: function (args) {
        lsCommand(["-l"].concat(args));
      }
    },
    cd: { desc: "Change directory", usage: "cd [path]", run: cdCommand },
    pwd: { desc: "Print working directory", run: pwdCommand },
    cat: { desc: "Print a file", usage: "cat <file>", run: catCommand },
    whoami: { desc: "Print current user", run: whoamiCommand },
    id: { desc: "Print user and group ids", run: idCommand },
    uname: {
      desc: "Print system information",
      usage: "uname [-a]",
      run: unameCommand
    },
    hostname: {
      desc: "Print the host name",
      run: function () {
        print("linux");
      }
    },
    date: {
      desc: "Print the current date",
      run: function () {
        print(new Date().toString());
      }
    },
    echo: { desc: "Print text", usage: "echo <text>", run: echoCommand },
    history: { desc: "Show command history", run: historyCommand },
    clear: { desc: "Clear the terminal", run: clearCommand },
    cls: {
      desc: "Alias for clear",
      run: clearCommand
    },
    man: { desc: "Show help for a command", usage: "man <command>", run: manCommand },
    neofetch: { desc: "Show system and profile info", run: neofetchCommand },
    theme: {
      desc: "Switch the site theme",
      usage: "theme dark|light",
      run: themeCommand
    },
    open: {
      desc: "Open a link",
      usage: "open github|linkedin|email|site",
      run: openCommand
    },
    projects: { desc: "List portfolio projects", run: projectsCommand },
    contact: { desc: "Show contact links", run: contactCommand },
    stack: { desc: "Show the tech stack", run: stackCommand },
    ai: { desc: "Show the AI stack", run: aiCommand },
    status: { desc: "Show availability", run: statusCommand },
    sudo: { desc: "Run a command as root", usage: "sudo <command>", run: sudoCommand },
    su: { desc: "Switch to root (pretend)", run: sudoRoot },
    rm: { desc: "Remove files (careful)", usage: "rm [-rf] <path>", run: rmCommand },
    vim: { desc: "The editor trap", run: vimCommand },
    nano: { desc: "Not installed", run: nanoCommand },
    cowsay: { desc: "A cow says something", usage: "cowsay [text]", run: cowsayCommand },
    curl: { desc: "Fetch a URL", usage: "curl [url]", run: curlCommand },
    htop: {
      desc: "Interactive process viewer",
      run: function () {
        startHtop();
      }
    },
    cava: {
      desc: "Console audio visualizer (simulated)",
      run: function () {
        startCava();
      }
    },
    bonsai: {
      desc: "Grow an ASCII bonsai",
      run: function () {
        startBonsai();
      }
    },
    matrix: {
      desc: "Digital rain",
      run: function () {
        startMatrix();
      }
    },
    reboot: { desc: "Reboot after the disaster", run: rebootCommand },
    exit: { desc: "Leave the shell", run: exitCommand },
    logout: {
      desc: "Alias for exit",
      run: exitCommand
    }
  };

  /* ------------------------------- Programs -------------------------------- */

  function modeCols() {
    var width = modeEl.clientWidth || scrollEl.clientWidth || 360;
    var charWidth = (state.program && state.program.charWidth) || measureCharWidth();
    return Math.max(20, Math.floor(width / charWidth));
  }

  function measureCharWidth() {
    var probe = document.createElement("span");
    probe.textContent = "M".repeat(20);
    probe.style.position = "absolute";
    probe.style.visibility = "hidden";
    probe.style.whiteSpace = "pre";
    modeEl.appendChild(probe);
    var width = probe.getBoundingClientRect().width / 20;
    probe.remove();
    return width || 8;
  }

  function startProgram(config) {
    if (state.program) return;

    state.program = {
      name: config.name,
      draw: config.draw,
      interval: config.interval || 0,
      onKey: config.onKey || null,
      startedAt: window.performance.now(),
      lastDraw: -Infinity,
      lastElapsed: 0,
      dirty: true,
      static: prefersReduced(),
      raf: 0
    };

    root.classList.add("is-program");
    modeEl.hidden = false;
    modeEl.className = "terminal-mode is-" + config.name;
    modeEl.innerHTML = "";
    inputLine.hidden = true;
    exitBtn.hidden = false;
    inputEl.blur();
    state.program.charWidth = measureCharWidth();

    var program = state.program;
    modeEl.innerHTML = program.draw(0);
    program.dirty = false;
    program.raf = window.requestAnimationFrame(programLoop);
    document.addEventListener("keydown", programKey, true);
  }

  function programLoop(timestamp) {
    var program = state.program;
    if (!program) return;

    var elapsed = timestamp - program.startedAt;
    program.lastElapsed = elapsed;

    var due = program.interval === 0 || timestamp - program.lastDraw >= program.interval;

    if (program.dirty || (!program.static && due)) {
      program.dirty = false;
      program.lastDraw = timestamp;
      modeEl.innerHTML = program.draw(elapsed);
    }

    program.raf = window.requestAnimationFrame(programLoop);
  }

  function stopProgram() {
    var program = state.program;
    if (!program) return;

    window.cancelAnimationFrame(program.raf);
    document.removeEventListener("keydown", programKey, true);

    state.program = null;
    root.classList.remove("is-program");
    modeEl.hidden = true;
    modeEl.innerHTML = "";
    modeEl.className = "terminal-mode";
    inputLine.hidden = false;
    exitBtn.hidden = true;

    print(program.name + ": process exited with code 0", "t-dim");

    if (finePointer.matches) inputEl.focus({ preventScroll: true });
  }

  function programKey(event) {
    var program = state.program;
    if (!program) return;

    var key = event.key;
    if (
      key === "q" ||
      key === "Escape" ||
      key === "F10" ||
      (event.ctrlKey && (key === "c" || key === "C"))
    ) {
      event.preventDefault();
      stopProgram();
      return;
    }

    if (program.onKey) program.onKey(event);
  }

  function startHtop() {
    var selected = 1;

    var processes = [
      { pid: 1, user: "root", baseCpu: 0.3, baseMem: 0.2, cmd: "/sbin/init" },
      { pid: 42, user: "bruno", baseCpu: 12.4, baseMem: 4.1, cmd: "java -jar erp-integration.jar" },
      { pid: 108, user: "postgres", baseCpu: 3.2, baseMem: 8.7, cmd: "postgres: writer" },
      { pid: 256, user: "bruno", baseCpu: 0.7, baseMem: 2.4, cmd: "python -m streamlit run dashboard.py" },
      { pid: 512, user: "bruno", baseCpu: 0, baseMem: 0.1, cmd: "vim index.html" },
      { pid: 777, user: "kafka", baseCpu: 5.6, baseMem: 6.3, cmd: "kafka-server-start.sh server.properties" },
      { pid: 1024, user: "bruno", baseCpu: 1.2, baseMem: 1.1, cmd: "opencode" },
      { pid: 2048, user: "bruno", baseCpu: 0.1, baseMem: 0.3, cmd: "cava" },
      { pid: 4096, user: "bruno", baseCpu: 99.9, baseMem: 0.1, cmd: "htop" }
    ];

    startProgram({
      name: "htop",
      interval: 900,
      draw: function (elapsed) {
        processes.forEach(function (process) {
          process.cpu = Math.max(0, process.baseCpu + (Math.random() - 0.5) * 1.8);
          process.mem = Math.max(0, process.baseMem + (Math.random() - 0.5) * 0.5);
        });

        var cpu = 18 + Math.sin(elapsed / 700) * 10 + Math.random() * 8;
        var memUsed = 5.2 + Math.sin(elapsed / 1100) * 0.8;
        var cols = modeCols();

        var lines = [];
        lines.push(
          '<div class="htop-head">htop 3.3.0 · ' +
            escapeHtml(userLabel()) +
            " · up 15 years</div>"
        );
        lines.push(
          '<div><span class="htop-bar">CPU[' +
            meter(cpu, 12) +
            "]</span> " +
            padStart(cpu.toFixed(1), 5) +
            '%  <span class="htop-meta">Tasks: 128</span></div>'
        );
        lines.push(
          '<div><span class="htop-bar">Mem[' +
            meter((memUsed / 16) * 100, 12) +
            "]</span> " +
            memUsed.toFixed(1) +
            'G/16G <span class="htop-meta">Load: 0.42</span></div>'
        );
        lines.push(
          '<div><span class="htop-meta">Swp[|          128M/2G]</span></div>'
        );
        lines.push('<div class="htop-cols">  PID USER      CPU%  MEM%  COMMAND</div>');

        processes.forEach(function (process, index) {
          var commandWidth = Math.max(12, cols - 32);
          var row =
            padStart(process.pid, 5) +
            " " +
            padEnd(process.user, 8) +
            " " +
            padStart(process.cpu.toFixed(1), 5) +
            " " +
            padStart(process.mem.toFixed(1), 5) +
            "  " +
            truncate(process.cmd, commandWidth);
          lines.push(
            '<div class="' +
              (index === selected ? "htop-selected" : "htop-row") +
              '">' +
              escapeHtml(row) +
              "</div>"
          );
        });

        lines.push('<div class="htop-hint">F10 Quit · ↑↓ select · q quit</div>');
        return lines.join("");
      },
      onKey: function (event) {
        if (event.key === "ArrowUp" || event.key === "k") {
          selected = (selected + processes.length - 1) % processes.length;
          state.program.dirty = true;
          event.preventDefault();
        } else if (event.key === "ArrowDown" || event.key === "j") {
          selected = (selected + 1) % processes.length;
          state.program.dirty = true;
          event.preventDefault();
        }
      }
    });
  }

  function startCava() {
    var values = [];
    var rows = 8;

    startProgram({
      name: "cava",
      interval: 110,
      draw: function (elapsed) {
        var bars = Math.max(6, Math.floor((modeCols() - 2) / 2));

        if (values.length !== bars) {
          values = new Array(bars).fill(0).map(function () {
            return Math.random() * rows;
          });
        }

        values = values.map(function (value, index) {
          var target = Math.pow(Math.random(), 1.6) * rows;
          target += Math.sin(elapsed / 300 + index * 0.7) * 1.2;
          target = Math.max(0, Math.min(rows, target));
          return value + (target - value) * 0.35;
        });

        var lines = [];

        for (var row = rows - 1; row >= 0; row--) {
          var text = "";
          for (var index = 0; index < bars; index++) {
            var level = values[index];
            if (level >= row + 1) text += "█ ";
            else if (level > row) text += "▄ ";
            else text += "  ";
          }
          var className =
            row > rows * 0.66 ? "cava-hi" : row > rows * 0.33 ? "cava-mid" : "cava-lo";
          lines.push('<div class="' + className + '">' + text + "</div>");
        }

        lines.push('<div class="t-dim">cava 0.10 · ' + bars + " bars · q to quit</div>");
        return lines.join("");
      }
    });
  }

  function drawBonsai(stage) {
    var width = Math.min(modeCols(), 56);
    var height = 12;
    var grid = [];

    for (var row = 0; row < height; row++) {
      grid.push(new Array(width).fill(" "));
    }

    var rng = mulberry32(20261223);
    var center = Math.floor(width / 2);

    function put(x, y, char) {
      if (x >= 0 && x < width && y >= 0 && y < height) grid[y][x] = char;
    }

    function branch(x, y, angle, length, depth) {
      var px = x;
      var py = y;
      var steps = Math.max(1, Math.round(length));

      for (var step = 0; step < steps; step++) {
        px += Math.cos(angle);
        py -= Math.sin(angle);
        var ix = Math.round(px);
        var iy = Math.round(py);
        if (iy < 0 || iy >= height - 2 || ix < 0 || ix >= width) break;

        var char;
        if (Math.abs(Math.sin(angle)) > 0.7) char = "|";
        else char = Math.cos(angle) > 0 ? "/" : "\\";
        put(ix, iy, char);

        // Side branches make it look like a bonsai, not a popsicle stick.
        if (depth > 1 && step > 0 && step % 2 === 0 && rng() > 0.45) {
          branch(
            px,
            py,
            angle + (rng() > 0.5 ? 0.85 : -0.85),
            length * 0.55,
            depth - 1
          );
        }
      }

      if (depth > 0) {
        var spread = 0.6 + rng() * 0.25;
        branch(px, py, angle + spread, length * 0.82, depth - 1);
        branch(px, py, angle - spread, length * 0.82, depth - 1);
        if (rng() > 0.5) {
          branch(px, py, angle + (rng() - 0.5) * 0.4, length * 0.7, depth - 1);
        }
      } else if (stage > 0.4) {
        for (var leaf = 0; leaf < 4; leaf++) {
          put(
            Math.round(px) + Math.round((rng() - 0.5) * 3),
            Math.round(py) + Math.round((rng() - 0.5) * 2),
            rng() > 0.5 ? "*" : "~"
          );
        }
      }
    }

    var depth = stage < 0.3 ? 1 : stage < 0.6 ? 2 : 3;
    branch(center, height - 3, Math.PI / 2, 2 + stage * 3, depth);

    var pot = ["\\_______/", " \\_____/ "];
    var potX = center - 4;
    pot.forEach(function (line, index) {
      for (var k = 0; k < line.length; k++) {
        put(potX + k, height - 2 + index, line[k]);
      }
    });

    var rendered = grid
      .map(function (line) {
        return line.join("").replace(/\s+$/, "");
      })
      .join("\n");

    return (
      rendered +
      '\n<div class="t-dim">bonsai · ' +
      Math.round(stage * 100) +
      "% grown · q to quit</div>"
    );
  }

  function startBonsai() {
    startProgram({
      name: "bonsai",
      interval: 420,
      draw: function (elapsed) {
        return drawBonsai(Math.min(1, elapsed / 4800));
      }
    });
  }

  function startMatrix() {
    var rows = 11;
    var columns = [];

    startProgram({
      name: "matrix",
      interval: 90,
      draw: function () {
        var cols = modeCols();

        if (columns.length !== cols) {
          columns = new Array(cols).fill(0).map(function () {
            return {
              y: Math.floor(Math.random() * rows),
              speed: 0.4 + Math.random() * 1.1,
              trail: 4 + Math.floor(Math.random() * 5),
              glyphs: []
            };
          });
        }

        columns.forEach(function (column) {
          column.y += column.speed;
          if (column.y > rows + 6) {
            column.y = -Math.random() * 5;
            column.speed = 0.4 + Math.random() * 1.1;
            column.trail = 4 + Math.floor(Math.random() * 5);
          }
          column.glyphs.unshift(randomGlyph());
          if (column.glyphs.length > 16) column.glyphs.pop();
        });

        var lines = [];

        for (var row = 0; row < rows; row++) {
          var line = "";
          columns.forEach(function (column) {
            var head = Math.floor(column.y);
            var offset = head - row;
            if (offset === 0) {
              line += "█";
            } else if (offset === 1) {
              line += "▓";
            } else if (offset === 2) {
              line += "▒";
            } else if (offset === 3) {
              line += "░";
            } else if (
              offset > 3 &&
              offset < column.trail + 4 &&
              Math.random() > 0.4
            ) {
              line += column.glyphs[offset] || randomGlyph();
            } else {
              line += " ";
            }
          });
          lines.push(line);
        }

        lines.push('<div class="t-dim">matrix · q to quit</div>');
        return lines.join("\n");
      }
    });
  }

  /* --------------------------------- Boot ---------------------------------- */

  var bootItems = [];
  var bootIndex = 0;
  var bootTimers = [];

  function bootSequence() {
    var pairs = [
      ["whoami", "bruno giubilei"],
      ["stack --focus", "java · spring · python · postgres"],
      ["ai --stack", "copilot · gemini · claude · opencode"],
      ["status", statusText()]
    ];

    bootItems = [];

    pairs.forEach(function (pair) {
      bootItems.push({ kind: "echo", text: pair[0] });
      bootItems.push({
        kind: "out",
        text: pair[1],
        className: pair[0] === "status" ? "t-accent" : "t-out"
      });
    });

    bootItems.push({ kind: "hint" });

    inputEl.disabled = true;

    if (prefersReduced()) {
      finishBoot();
    } else {
      stepBoot();
    }
  }

  function renderBootItem(item) {
    if (item.kind === "echo") {
      echoPrompt(item.text);
    } else if (item.kind === "out") {
      print(item.text, item.className);
    } else {
      print("type 'help' to explore · try htop, cava, bonsai", "t-dim");
    }
  }

  function stepBoot() {
    if (bootIndex >= bootItems.length) {
      finishBoot();
      return;
    }
    renderBootItem(bootItems[bootIndex++]);
    bootTimers.push(window.setTimeout(stepBoot, 120));
  }

  function finishBoot() {
    if (!state.booting) return;

    bootTimers.forEach(function (timer) {
      window.clearTimeout(timer);
    });
    bootTimers = [];

    while (bootIndex < bootItems.length) {
      renderBootItem(bootItems[bootIndex++]);
    }

    state.booting = false;
    inputEl.disabled = false;
    inputLine.hidden = false;
    updatePrompt();
  }

  /* -------------------------------- Events --------------------------------- */

  function focusInput() {
    if (state.program || state.booting) return;
    inputEl.focus({ preventScroll: true });
  }

  root.addEventListener("click", function (event) {
    if (event.target.closest("button")) return;
    if (state.booting) finishBoot();
    if (!state.program) focusInput();
  });

  inputEl.addEventListener("input", function () {
    syncInputValue();
  });

  inputEl.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      complete();
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      historyStep(-1);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      historyStep(1);
      return;
    }

    if (event.ctrlKey && (event.key === "c" || event.key === "C")) {
      event.preventDefault();
      if (state.await) {
        state.await = null;
        resetInputPrompt();
      }
      print("^C", "t-dim");
      inputEl.value = "";
      syncInputValue();
      return;
    }

    if (event.ctrlKey && (event.key === "l" || event.key === "L")) {
      event.preventDefault();
      clearOutput();
      return;
    }

    if (event.ctrlKey && (event.key === "u" || event.key === "U")) {
      event.preventDefault();
      inputEl.value = "";
      syncInputValue();
    }
  });

  exitBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    stopProgram();
  });

  updatePrompt();
  bootSequence();
})();
