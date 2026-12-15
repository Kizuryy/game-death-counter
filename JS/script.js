const KEY = "game-death-counter-v1";
      const blank = () => ({
        game: "",
        challenge: "",
        deaths: 0,
        attempts: 0,
        wins: 0,
        events: [],
        notes: "",
      });
      let state = blank();
      try {
        const v = JSON.parse(localStorage.getItem(KEY));
        if (v && typeof v === "object") state = { ...blank(), ...v };
      } catch {}
      const el = (id) => document.getElementById(id);
      ["game", "challenge", "notes"].forEach((k) => {
        el(k).value = state[k] || "";
        el(k).addEventListener("input", () => {
          state[k] = el(k).value;
          persist();
        });
      });
      function persist() {
        localStorage.setItem(KEY, JSON.stringify(state));
        draw();
      }
      function record(type) {
        state.events.unshift({
          type,
          game: state.game,
          challenge: state.challenge,
          date: new Date().toISOString(),
        });
        if (type === "death") {
          state.deaths++;
          state.attempts++;
        } else if (type === "attempt") state.attempts++;
        else if (type === "win") {
          state.wins++;
          state.attempts++;
        }
        persist();
      }
      function safe(s) {
        return String(s).replace(
          /[&<>"']/g,
          (c) =>
            ({
              "&": "&amp;",
              "<": "&lt;",
              ">": "&gt;",
              '"': "&quot;",
              "'": "&#39;",
            })[c],
        );
      }
      function draw() {
        el("deaths").textContent = state.deaths;
        el("attempts").textContent = state.attempts;
        el("wins").textContent = state.wins;
        let p = state.attempts
          ? Math.round((state.deaths / state.attempts) * 100)
          : 0;
        el("rate").textContent = p + "%";
        el("bar").style.width = p + "%";
        el("avg").textContent = state.wins
          ? (state.attempts / state.wins).toFixed(1)
          : "—";
        el("count").textContent = state.events.length + " eventos";
        const meta = {
          death: ["MORTE", "red"],
          attempt: ["TENTATIVA", "gold"],
          win: ["VITÓRIA", "green"],
        };
        el("events").innerHTML = state.events.length
          ? state.events
              .map((e) => {
                let [name, color] = meta[e.type] || ["EVENTO", ""];
                return `<div class="event"><div><strong class="${color}">${name}</strong><small>${safe(e.game || "Jogo não informado")}${e.challenge ? " · " + safe(e.challenge) : ""}</small></div><small>${new Date(e.date).toLocaleString("pt-BR")}</small></div>`;
              })
              .join("")
          : '<div class="empty">Nenhum registro ainda. Comece sua sessão!</div>';
      }
      el("death").onclick = () => record("death");
      el("attempt").onclick = () => record("attempt");
      el("win").onclick = () => record("win");
      el("undo").onclick = () => {
        let e = state.events.shift();
        if (!e) return;
        if (e.type === "death") {
          state.deaths = Math.max(0, state.deaths - 1);
          state.attempts = Math.max(0, state.attempts - 1);
        } else if (e.type === "attempt")
          state.attempts = Math.max(0, state.attempts - 1);
        else if (e.type === "win") {
          state.wins = Math.max(0, state.wins - 1);
          state.attempts = Math.max(0, state.attempts - 1);
        }
        persist();
      };
      el("reset").onclick = () => {
        if (
          confirm("Tem certeza que deseja limpar os registros desta sessão?")
        ) {
          state = blank();
          ["game", "challenge", "notes"].forEach((k) => (el(k).value = ""));
          persist();
        }
      };
      el("export").onclick = () => {
        let b = new Blob([JSON.stringify(state, null, 2)], {
            type: "application/json",
          }),
          a = document.createElement("a");
        a.href = URL.createObjectURL(b);
        a.download = "game-death-counter-backup.json";
        a.click();
        URL.revokeObjectURL(a.href);
      };
      el("import").onclick = () => el("file").click();
      el("file").onchange = async (e) => {
        let f = e.target.files[0];
        if (!f) return;
        try {
          let v = JSON.parse(await f.text());
          if (
            !v ||
            !Array.isArray(v.events) ||
            !Number.isFinite(v.deaths) ||
            !Number.isFinite(v.attempts) ||
            !Number.isFinite(v.wins)
          )
            throw 0;
          state = { ...blank(), ...v };
          ["game", "challenge", "notes"].forEach(
            (k) => (el(k).value = state[k] || ""),
          );
          persist();
        } catch {
          alert("Backup inválido.");
        }
        e.target.value = "";
      };
      draw();