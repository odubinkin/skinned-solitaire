const tableau = document.getElementById("tableau") as HTMLElement;
const newGameBtn = document.getElementById("newGameBtn") as HTMLButtonElement;
const skinSelect = document.getElementById("skinSelect") as HTMLSelectElement;

const statMoves = document.getElementById("statMoves") as HTMLElement;
const statTime = document.getElementById("statTime") as HTMLElement;
const statAuto = document.getElementById("statAuto") as HTMLElement;
const statStreak = document.getElementById("statStreak") as HTMLElement;

const state = {
  moves: 0,
  time: 0,
  autoMoves: 0,
  streak: 0,
};

function renderTableauColumns() {
  tableau.innerHTML = "";
  for (let i = 0; i < 7; i += 1) {
    const column = document.createElement("div");
    column.className = "tableau-column";
    column.dataset.column = String(i);
    tableau.appendChild(column);
  }
}

function updateStats() {
  statMoves.textContent = String(state.moves);
  statTime.textContent = `${String(Math.floor(state.time / 60)).padStart(2, "0")}:${String(state.time % 60).padStart(2, "0")}`;
  statAuto.textContent = String(state.autoMoves);
  statStreak.textContent = String(state.streak);
}

function startTimer() {
  window.setInterval(() => {
    state.time += 1;
    updateStats();
  }, 1000);
}

function setupSkinMenu() {
  const options = [
    { id: "classic", label: "Classic Noir" },
    { id: "sunset", label: "Sunset Lines" },
  ];
  for (const option of options) {
    const el = document.createElement("option");
    el.value = option.id;
    el.textContent = option.label;
    skinSelect.appendChild(el);
  }
}

function resetGame() {
  state.moves = 0;
  state.time = 0;
  state.autoMoves = 0;
  updateStats();
}

newGameBtn.addEventListener("click", () => {
  resetGame();
});

setupSkinMenu();
renderTableauColumns();
updateStats();
startTimer();
