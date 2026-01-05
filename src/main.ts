type Suit = "hearts" | "diamonds" | "clubs" | "spades";

type Card = {
  id: string;
  suit: Suit;
  rank: number;
  faceUp: boolean;
};

type SkinMeta = {
  id: string;
  name: string;
  path: string;
};

type SkinDefinition = {
  id: string;
  name: string;
  cardWidth: number;
  cardHeight: number;
  back: string;
  cards: Record<string, string>;
};

type SkinEntry = SkinDefinition & { path: string };

type PileLocation =
  | { area: "stock" }
  | { area: "waste" }
  | { area: "foundation"; index: number }
  | { area: "tableau"; index: number; cardIndex: number };

type DragState = {
  cards: Card[];
  from: PileLocation;
  offsetX: number;
  offsetY: number;
  layer: HTMLDivElement;
};

const tableau = document.getElementById("tableau") as HTMLElement;
const newGameBtn = document.getElementById("newGameBtn") as HTMLButtonElement;
const skinSelect = document.getElementById("skinSelect") as HTMLSelectElement;
const statusMessage = document.getElementById("statusMessage") as HTMLElement;

const stockPile = document.getElementById("stockPile") as HTMLElement;
const wastePile = document.getElementById("wastePile") as HTMLElement;
const foundationRow = document.getElementById("foundationRow") as HTMLElement;

const statMoves = document.getElementById("statMoves") as HTMLElement;
const statTime = document.getElementById("statTime") as HTMLElement;
const statAuto = document.getElementById("statAuto") as HTMLElement;
const statStreak = document.getElementById("statStreak") as HTMLElement;

const suits: Suit[] = ["hearts", "diamonds", "clubs", "spades"];
const suitSymbols: Record<Suit, string> = {
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
  spades: "♠",
};
const suitColors: Record<Suit, "red" | "black"> = {
  hearts: "red",
  diamonds: "red",
  clubs: "black",
  spades: "black",
};

const state = {
  stock: [] as Card[],
  waste: [] as Card[],
  foundations: [[], [], [], []] as Card[][],
  tableau: [[], [], [], [], [], [], []] as Card[][],
  moves: 0,
  time: 0,
  autoMoves: 0,
  streak: 0,
  timerId: 0 as number | 0,
};

let dragState: DragState | null = null;
let skins: SkinEntry[] = [];
let currentSkin: SkinEntry | null = null;

function createDeck(): Card[] {
  const deck: Card[] = [];
  let counter = 0;
  for (const suit of suits) {
    for (let rank = 1; rank <= 13; rank += 1) {
      deck.push({
        id: `${suit}-${rank}-${counter}`,
        suit,
        rank,
        faceUp: false,
      });
      counter += 1;
    }
  }
  return deck;
}

function shuffle(deck: Card[]): Card[] {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function dealNewGame() {
  const deck = shuffle(createDeck());
  state.stock = [];
  state.waste = [];
  state.foundations = [[], [], [], []];
  state.tableau = [[], [], [], [], [], [], []];

  let deckIndex = 0;
  for (let col = 0; col < 7; col += 1) {
    for (let row = 0; row <= col; row += 1) {
      const card = deck[deckIndex];
      card.faceUp = row === col;
      state.tableau[col].push(card);
      deckIndex += 1;
    }
  }

  for (let i = deckIndex; i < deck.length; i += 1) {
    deck[i].faceUp = false;
    state.stock.push(deck[i]);
  }

  state.moves = 0;
  state.time = 0;
  state.autoMoves = 0;
  statusMessage.textContent = "";
  updateStats();
  renderBoard();
}

function updateStats() {
  statMoves.textContent = String(state.moves);
  statTime.textContent = `${String(Math.floor(state.time / 60)).padStart(2, "0")}:${String(state.time % 60).padStart(2, "0")}`;
  statAuto.textContent = String(state.autoMoves);
  statStreak.textContent = String(state.streak);
}

function startTimer() {
  if (state.timerId) {
    window.clearInterval(state.timerId);
  }
  state.timerId = window.setInterval(() => {
    state.time += 1;
    updateStats();
  }, 1000);
}

function getRankLabel(rank: number): string {
  const labels = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  return labels[rank - 1] ?? String(rank);
}

function getCardKey(card: Card): string {
  const rankLabel = getRankLabel(card.rank);
  const suitMap: Record<Suit, string> = { hearts: "H", diamonds: "D", clubs: "C", spades: "S" };
  return `${rankLabel}${suitMap[card.suit]}`;
}

function createCardElement(card: Card, location: PileLocation): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "card";
  el.dataset.cardId = card.id;
  el.dataset.area = location.area;
  if (location.area === "tableau") {
    el.dataset.column = String(location.index);
    el.dataset.cardIndex = String(location.cardIndex);
  }
  if (location.area === "foundation") {
    el.dataset.foundation = String(location.index);
  }

  if (currentSkin) {
    const skinFile = card.faceUp ? currentSkin.cards[getCardKey(card)] : currentSkin.back;
    if (skinFile) {
      el.classList.add("card-skin");
      el.style.backgroundImage = `url(${currentSkin.path}/${skinFile})`;
      el.style.width = `${currentSkin.cardWidth}px`;
      el.style.height = `${currentSkin.cardHeight}px`;
      el.setAttribute("aria-label", `${getRankLabel(card.rank)}${suitSymbols[card.suit]}`);
      if (!card.faceUp) el.classList.add("face-down");
      return el;
    }
  }

  if (!card.faceUp) {
    el.classList.add("face-down");
    el.innerHTML = `<div class="corner">?</div><div class="center">✦</div><div class="corner bottom">?</div>`;
    return el;
  }

  const suitSymbol = suitSymbols[card.suit];
  const rankLabel = getRankLabel(card.rank);
  const color = suitColors[card.suit];
  el.innerHTML = `
    <div class="corner" style="color:${color === "red" ? "#d4452f" : "#1b1b1b"}">${rankLabel}${suitSymbol}</div>
    <div class="center" style="color:${color === "red" ? "#d4452f" : "#1b1b1b"}">${suitSymbol}</div>
    <div class="corner bottom" style="color:${color === "red" ? "#d4452f" : "#1b1b1b"}">${rankLabel}${suitSymbol}</div>
  `;
  return el;
}

function renderBoard() {
  tableau.innerHTML = "";
  const cardHeight = currentSkin?.cardHeight ?? 170;
  for (let col = 0; col < state.tableau.length; col += 1) {
    const columnEl = document.createElement("div");
    columnEl.className = "tableau-column drop-target";
    columnEl.dataset.dropType = "tableau";
    columnEl.dataset.column = String(col);

    const cards = state.tableau[col];
    cards.forEach((card, index) => {
      const cardEl = createCardElement(card, { area: "tableau", index: col, cardIndex: index });
      cardEl.style.top = `${index * 26}px`;
      columnEl.appendChild(cardEl);
    });

    const spacer = document.createElement("div");
    spacer.className = "card-stack-spacer";
    spacer.style.height = `${Math.max(0, cards.length - 1) * 26 + cardHeight}px`;
    columnEl.appendChild(spacer);
    tableau.appendChild(columnEl);
  }

  stockPile.querySelectorAll(".card").forEach((el) => el.remove());
  wastePile.querySelectorAll(".card").forEach((el) => el.remove());
  foundationRow.querySelectorAll(".card").forEach((el) => el.remove());

  if (state.stock.length > 0) {
    const cardEl = createCardElement(state.stock[state.stock.length - 1], { area: "stock" });
    cardEl.classList.add("face-down");
    cardEl.style.position = "absolute";
    cardEl.style.top = "4px";
    cardEl.style.left = "4px";
    stockPile.appendChild(cardEl);
  }

  if (state.waste.length > 0) {
    const card = state.waste[state.waste.length - 1];
    const cardEl = createCardElement(card, { area: "waste" });
    cardEl.style.position = "absolute";
    cardEl.style.top = "4px";
    cardEl.style.left = "4px";
    wastePile.appendChild(cardEl);
  }

  for (let i = 0; i < state.foundations.length; i += 1) {
    const pile = foundationRow.querySelector(`.pile[data-foundation="${i}"]`) as HTMLElement | null;
    if (!pile) continue;
    const top = state.foundations[i][state.foundations[i].length - 1];
    if (top) {
      const cardEl = createCardElement(top, { area: "foundation", index: i });
      cardEl.style.position = "absolute";
      cardEl.style.top = "4px";
      cardEl.style.left = "4px";
      pile.appendChild(cardEl);
    }
  }
}

function canPlaceOnTableau(card: Card, targetColumn: Card[]): boolean {
  if (targetColumn.length === 0) {
    return card.rank === 13;
  }
  const top = targetColumn[targetColumn.length - 1];
  const colorMatch = suitColors[card.suit] !== suitColors[top.suit];
  return colorMatch && card.rank === top.rank - 1;
}

function canPlaceOnFoundation(card: Card, foundation: Card[]): boolean {
  if (foundation.length === 0) {
    return card.rank === 1;
  }
  const top = foundation[foundation.length - 1];
  return card.suit === top.suit && card.rank === top.rank + 1;
}

function findCardLocation(cardId: string): PileLocation | null {
  if (state.waste.some((card) => card.id === cardId)) {
    return { area: "waste" };
  }
  for (let i = 0; i < state.foundations.length; i += 1) {
    if (state.foundations[i].some((card) => card.id === cardId)) {
      return { area: "foundation", index: i };
    }
  }
  for (let i = 0; i < state.tableau.length; i += 1) {
    const index = state.tableau[i].findIndex((card) => card.id === cardId);
    if (index !== -1) {
      return { area: "tableau", index: i, cardIndex: index };
    }
  }
  if (state.stock.some((card) => card.id === cardId)) {
    return { area: "stock" };
  }
  return null;
}

function moveCards(cards: Card[], from: PileLocation, to: PileLocation): boolean {
  if (to.area === "tableau") {
    const targetColumn = state.tableau[to.index];
    if (!canPlaceOnTableau(cards[0], targetColumn)) return false;
    if (from.area === "tableau") {
      state.tableau[from.index].splice(from.cardIndex, cards.length);
    } else if (from.area === "waste") {
      state.waste.pop();
    } else if (from.area === "foundation") {
      state.foundations[from.index].pop();
    }
    targetColumn.push(...cards);
    if (from.area === "tableau") {
      const previous = state.tableau[from.index][from.cardIndex - 1];
      if (previous && !previous.faceUp) {
        previous.faceUp = true;
      }
    }
    return true;
  }

  if (to.area === "foundation") {
    if (cards.length !== 1) return false;
    const targetFoundation = state.foundations[to.index];
    if (!canPlaceOnFoundation(cards[0], targetFoundation)) return false;
    if (from.area === "tableau") {
      state.tableau[from.index].splice(from.cardIndex, 1);
      const previous = state.tableau[from.index][from.cardIndex - 1];
      if (previous && !previous.faceUp) {
        previous.faceUp = true;
      }
    } else if (from.area === "waste") {
      state.waste.pop();
    } else if (from.area === "foundation") {
      state.foundations[from.index].pop();
    }
    targetFoundation.push(cards[0]);
    return true;
  }

  return false;
}

function getDropTarget(x: number, y: number): PileLocation | null {
  const element = document.elementFromPoint(x, y) as HTMLElement | null;
  if (!element) return null;
  const target = element.closest("[data-drop-type]") as HTMLElement | null;
  if (!target) return null;
  const type = target.dataset.dropType;
  if (type === "tableau") {
    const column = Number(target.dataset.column ?? 0);
    return { area: "tableau", index: column, cardIndex: 0 };
  }
  if (type === "foundation") {
    const index = Number(target.dataset.foundation ?? 0);
    return { area: "foundation", index };
  }
  return null;
}

function setDropHighlight(location: PileLocation | null) {
  document.querySelectorAll(".active-drop").forEach((el) => el.classList.remove("active-drop"));
  if (!location) return;
  if (location.area === "tableau") {
    const column = tableau.querySelector(`.tableau-column[data-column="${location.index}"]`);
    column?.classList.add("active-drop");
  }
  if (location.area === "foundation") {
    const pile = foundationRow.querySelector(`.pile[data-foundation="${location.index}"]`);
    pile?.classList.add("active-drop");
  }
}

function handlePointerDown(event: PointerEvent) {
  const target = event.target as HTMLElement | null;
  if (!target) return;
  const cardEl = target.closest(".card") as HTMLElement | null;
  if (!cardEl) return;
  const cardId = cardEl.dataset.cardId;
  if (!cardId) return;

  const location = findCardLocation(cardId);
  if (!location) return;

  if (location.area === "stock") return;

  let cards: Card[] = [];
  if (location.area === "waste") {
    const card = state.waste[state.waste.length - 1];
    if (!card || !card.faceUp) return;
    cards = [card];
  }

  if (location.area === "foundation") {
    const card = state.foundations[location.index][state.foundations[location.index].length - 1];
    if (!card || !card.faceUp) return;
    cards = [card];
  }

  if (location.area === "tableau") {
    const columnCards = state.tableau[location.index];
    const picked = columnCards.slice(location.cardIndex);
    if (picked.length === 0 || !picked[0].faceUp) return;
    cards = picked;
  }

  if (cards.length === 0) return;

  event.preventDefault();

  const layer = document.createElement("div");
  layer.className = "drag-layer";
  document.body.appendChild(layer);

  cards.forEach((card, index) => {
    const clone = createCardElement(card, location);
    clone.classList.add("dragging");
    clone.style.top = `${event.clientY - 80 + index * 26}px`;
    clone.style.left = `${event.clientX - 60}px`;
    layer.appendChild(clone);
  });

  dragState = {
    cards,
    from: location,
    offsetX: event.clientX,
    offsetY: event.clientY,
    layer,
  };
}

function handlePointerMove(event: PointerEvent) {
  if (!dragState) return;
  const activeDrag = dragState;
  const deltaX = event.clientX - activeDrag.offsetX;
  const deltaY = event.clientY - activeDrag.offsetY;
  const cards = Array.from(activeDrag.layer.querySelectorAll(".card"));
  cards.forEach((card, index) => {
    const el = card as HTMLElement;
    el.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
    el.style.top = `${activeDrag.offsetY - 80 + index * 26}px`;
    el.style.left = `${activeDrag.offsetX - 60}px`;
  });

  const target = getDropTarget(event.clientX, event.clientY);
  setDropHighlight(target);
}

function handlePointerUp(event: PointerEvent) {
  if (!dragState) return;
  const target = getDropTarget(event.clientX, event.clientY);
  let moved = false;
  if (target) {
    moved = moveCards(dragState.cards, dragState.from, target);
  }
  dragState.layer.remove();
  dragState = null;
  setDropHighlight(null);

  if (moved) {
    state.moves += 1;
    updateStats();
    checkWin();
  }
  renderBoard();
}

function handleStockClick() {
  if (state.stock.length > 0) {
    const card = state.stock.pop();
    if (!card) return;
    card.faceUp = true;
    state.waste.push(card);
    state.moves += 1;
    updateStats();
    renderBoard();
    return;
  }

  if (state.waste.length > 0) {
    state.stock = state.waste.map((card) => ({ ...card, faceUp: false })).reverse();
    state.waste = [];
    state.moves += 1;
    updateStats();
    renderBoard();
  }
}

function handleCardDoubleClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null;
  if (!target) return;
  const cardEl = target.closest(".card") as HTMLElement | null;
  if (!cardEl) return;
  const cardId = cardEl.dataset.cardId;
  if (!cardId) return;
  const location = findCardLocation(cardId);
  if (!location) return;

  let card: Card | null = null;
  if (location.area === "waste") {
    card = state.waste[state.waste.length - 1] ?? null;
  } else if (location.area === "tableau") {
    card = state.tableau[location.index][location.cardIndex] ?? null;
    if (location.cardIndex !== state.tableau[location.index].length - 1) return;
  } else if (location.area === "foundation") {
    return;
  }

  if (!card || !card.faceUp) return;
  for (let i = 0; i < state.foundations.length; i += 1) {
    if (canPlaceOnFoundation(card, state.foundations[i])) {
      const moved = moveCards([card], location, { area: "foundation", index: i });
      if (moved) {
        state.autoMoves += 1;
        state.moves += 1;
        updateStats();
        checkWin();
        renderBoard();
      }
      break;
    }
  }
}

function checkWin() {
  const done = state.foundations.every((pile) => pile.length === 13);
  if (!done) return;
  state.streak += 1;
  updateStats();
  statusMessage.textContent = "Победа! Отличная серия.";
  window.setTimeout(() => {
    statusMessage.textContent = "";
  }, 4000);
}

function setupSkinMenu() {
  skinSelect.innerHTML = "";
  for (const option of skins) {
    const el = document.createElement("option");
    el.value = option.id;
    el.textContent = option.name;
    skinSelect.appendChild(el);
  }
}

async function loadSkins() {
  try {
    const response = await fetch("./skins/index.json");
    if (!response.ok) throw new Error("skin index missing");
    const index = (await response.json()) as { skins: SkinMeta[] };
    const loaded: SkinEntry[] = [];
    for (const meta of index.skins) {
      const skinResponse = await fetch(`${meta.path}/skin.json`);
      if (!skinResponse.ok) continue;
      const skin = (await skinResponse.json()) as SkinDefinition;
      loaded.push({ ...skin, path: meta.path });
    }
    skins = loaded;
    setupSkinMenu();
    const saved = window.localStorage.getItem("solitaire.skin");
    const fallback = skins[0]?.id ?? "";
    const target = saved && skins.some((skin) => skin.id === saved) ? saved : fallback;
    if (target) {
      skinSelect.value = target;
      currentSkin = skins.find((skin) => skin.id === target) ?? null;
    }
  } catch {
    skins = [];
    setupSkinMenu();
    currentSkin = null;
  }
}

newGameBtn.addEventListener("click", () => {
  dealNewGame();
});

skinSelect.addEventListener("change", () => {
  const selected = skinSelect.value;
  currentSkin = skins.find((skin) => skin.id === selected) ?? null;
  window.localStorage.setItem("solitaire.skin", selected);
  renderBoard();
});

stockPile.addEventListener("click", handleStockClick);

document.addEventListener("pointerdown", handlePointerDown);
document.addEventListener("pointermove", handlePointerMove);
document.addEventListener("pointerup", handlePointerUp);
document.addEventListener("dblclick", handleCardDoubleClick);

loadSkins().finally(() => {
  renderBoard();
});
startTimer();
dealNewGame();
