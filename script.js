import { db } from "./firebase-config.js";
import { collection, addDoc, Timestamp } 
from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

window.createTournament = async function () {
  const name = document.getElementById("tName").value;
  const deadlineDate = document.getElementById("tDeadline").value;

  if (!name || !deadlineDate) {
    alert("Fill all fields");
    return;
  }

  // midnight auto close
  const deadline = new Date(deadlineDate);
  deadline.setHours(23,59,59,999);

  const docRef = await addDoc(collection(db, "tournaments"), {
    name,
    deadline: deadline,
    isClosed: false,
    createdAt: Timestamp.now()
  });

  const link = `${window.location.origin}/register.html?t=${docRef.id}`;
  document.getElementById("generatedLink").value = link;

  alert("Tournament Created!");
};

window.openAdminPage = function () {
  window.location.href = "admin-registrations.html";
};

let TOTAL_POINTS = 50000;
const STORAGE_KEY = "auctionData";
const THEME_KEY = "darkMode";
const CARD_STATE_KEY = "cardState";
const MAX_PLAYERS_KEY = "maxPlayers";
const TOTAL_PURSE_KEY = "totalPurse";

/* ✅ NEW: Auction Name Storage */
const AUCTION_NAME_KEY = "auctionName";

/* MAX PLAYERS */
let MAX_PLAYERS = Number(localStorage.getItem(MAX_PLAYERS_KEY)) || 15;

/* TOTAL PURSE */
TOTAL_POINTS = Number(localStorage.getItem(TOTAL_PURSE_KEY)) || 50000;

/* ✅ AUCTION NAME */
let AUCTION_NAME = localStorage.getItem(AUCTION_NAME_KEY) || "Auction";

let lastDeleted = null;
let undoTimer = null;
let toastTimer = null;

let teams = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let cardState = JSON.parse(localStorage.getItem(CARD_STATE_KEY)) || {};

/* ✅ NEW: Selected Team for Context Menu */
let selectedTeamIndex = null;

/* ===================================== */
/* ✅ DRAG & DROP GLOBALS */
/* ===================================== */
let dragData = null; // {fromTeamIndex, fromPlayerIndex, player}
let isTouchDragging = false;
let dragGhost = null;
let currentDropTeamIndex = null;

/* auto scroll while dragging */
let autoScrollInterval = null;
let lastTouchY = 0;

/* ============================= */
/* MENU DRAWER OPEN/CLOSE */
/* ============================= */
function openMenu() {
    menuDropdown.classList.add("show");
    menuOverlay.classList.add("show");
}

function closeMenu() {
    menuDropdown.classList.remove("show");
    menuOverlay.classList.remove("show");
}

function toggleMenu() {
    if (menuDropdown.classList.contains("show")) closeMenu();
    else openMenu();
}

/* Close menu when clicking outside */
document.addEventListener("click", (e) => {
    if (
        menuDropdown.classList.contains("show") &&
        !e.target.closest("#menuDropdown") &&
        !e.target.closest(".menu-btn")
    ) {
        closeMenu();
    }

    /* Close team action menu */
    if (!e.target.closest("#teamActionMenu")) {
        hideTeamActionMenu();
    }
});

/* Close menu on ESC */
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        closeMenu();
        hideTeamActionMenu();
        closeEditTeamModal();
        cancelTouchDrag();
    }
});

function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
}

/* ============================= */
/* THEME */
/* ============================= */
function toggleTheme() {
    const isDark = document.body.classList.toggle("dark");
    localStorage.setItem(THEME_KEY, isDark ? "1" : "0");
    updateThemeButton();
}

function updateThemeButton() {
    themeToggleBtn.innerHTML = document.body.classList.contains("dark")
        ? `<i class="fa-solid fa-sun"></i> Light Mode`
        : `<i class="fa-solid fa-moon"></i> Dark Mode`;
}

if (localStorage.getItem(THEME_KEY) === "1") {
    document.body.classList.add("dark");
}
updateThemeButton();

/* ============================= */
/* ✅ AUCTION NAME INIT */
/* ============================= */
auctionNameInput.value = AUCTION_NAME;

function updateAuctionTitleUI() {
    const title = (AUCTION_NAME || "Auction").trim();
    auctionTitleText.innerText = title ? title : "Auction";
}

updateAuctionTitleUI();

auctionNameInput.oninput = () => {
    AUCTION_NAME = auctionNameInput.value;
    localStorage.setItem(AUCTION_NAME_KEY, AUCTION_NAME);
    updateAuctionTitleUI();
};

/* ============================= */
/* TOTAL PURSE INPUT INIT */
/* ============================= */
totalPurseInput.value = TOTAL_POINTS;

totalPurseInput.onchange = () => {
    const value = +totalPurseInput.value;

    if (!value || value < 1) {
        totalPurseInput.value = TOTAL_POINTS;
        return;
    }

    TOTAL_POINTS = value;
    localStorage.setItem(TOTAL_PURSE_KEY, value);

    // recalc all team remaining based on used points
    recalculateAllTeamsRemaining();

    save();
    render();

    showToast(`Total purse updated: ${TOTAL_POINTS}`);
};

/* ============================= */
/* MAX PLAYERS INPUT INIT */
/* ============================= */
maxPlayersInput.value = MAX_PLAYERS;

maxPlayersInput.onchange = () => {
    const value = +maxPlayersInput.value;
    if (value < 1) return;
    MAX_PLAYERS = value;
    localStorage.setItem(MAX_PLAYERS_KEY, value);
    render();
};

/* ============================= */
/* TOAST */
/* ============================= */
function showToast(msg) {
    toast.innerText = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

/* ============================= */
/* ✅ RECALCULATE REMAINING */
/* ============================= */
function recalculateAllTeamsRemaining() {
    teams.forEach((team) => {
        const used = team.players.reduce((sum, p) => sum + (+p.points || 0), 0);
        team.remaining = TOTAL_POINTS - used;
    });
}

/* ============================= */
/* ✅ AUTO SCROLL TO TEAM CARD */
/* ============================= */
function scrollToTeamCard(teamIndex) {
    const targetId = `mobileTeamCard-${teamIndex}`;

    // wait DOM update
    setTimeout(() => {
        const card = document.getElementById(targetId);
        if (!card) return;

        // open card automatically if closed
        if (!cardState[teamIndex]) {
            cardState[teamIndex] = true;
            localStorage.setItem(CARD_STATE_KEY, JSON.stringify(cardState));
            render();
        }

        // after render again, scroll
        setTimeout(() => {
            const card2 = document.getElementById(targetId);
            if (!card2) return;

            card2.scrollIntoView({ behavior: "smooth", block: "start" });

            // small highlight effect
            card2.style.borderColor = "#2563eb";
            setTimeout(() => {
                card2.style.borderColor = "transparent";
            }, 1200);

        }, 120);
    }, 50);
}

/* ✅ NEW SAFE SCROLL (BY TEAM NAME) */
function scrollToTeamCardByName(teamName) {
    if (!teamName) return;

    const index = teams.findIndex(t => t.name === teamName);
    if (index === -1) return;

    scrollToTeamCard(index);
}

/* ============================= */
/* TEAM */
/* ============================= */
function addTeam() {
    const name = teamNameInput.value.trim();
    if (!name) return showToast("Enter team name");

    teams.push({ name, players: [], remaining: TOTAL_POINTS });
    teamNameInput.value = "";
    save();
    render();
}

function updateTeamDropdowns() {
    teamSelect.innerHTML = "";
    filterTeam.innerHTML = `<option value="">All Teams</option>`;

    teams.forEach((team, index) => {
        teamSelect.add(new Option(team.name, index));
        filterTeam.add(new Option(team.name, index));
    });
}

/* ============================= */
/* PLAYER */
/* ============================= */
function addPlayer() {
    if (!teams.length) return showToast("Add teams first");

    const name = playerName.value.trim();
    const points = +playerPoints.value;
    const teamIndex = teamSelect.value;

    if (!name || points <= 0) return showToast("Invalid input");
    if (teams[teamIndex].players.length >= MAX_PLAYERS) return showToast("Max players reached");
    if (teams[teamIndex].remaining < points) return showToast("Not enough points");

    teams[teamIndex].players.push({ name, points });
    teams[teamIndex].remaining -= points;

    playerName.value = "";
    playerPoints.value = "";

    save();
    render();

    /* ✅ Auto scroll */
    scrollToTeamCard(+teamIndex);
}

/* REMOVE / UNDO */
function removePlayer(teamIndex, playerIndex) {
    lastDeleted = { teamIndex, ...teams[teamIndex].players[playerIndex] };
    teams[teamIndex].remaining += lastDeleted.points;
    teams[teamIndex].players.splice(playerIndex, 1);
    save();
    render();
    showUndo();
}

function showUndo() {
    undoToast.classList.add("show");
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => undoToast.classList.remove("show"), 5000);
}

function undoDelete() {
    if (!lastDeleted) return;

    teams[lastDeleted.teamIndex].players.push({
        name: lastDeleted.name,
        points: lastDeleted.points
    });
    teams[lastDeleted.teamIndex].remaining -= lastDeleted.points;
    lastDeleted = null;

    undoToast.classList.remove("show");
    save();
    render();
}

function updateTeamName(index, value) {
    teams[index].name = value;
    save();
    updateTeamDropdowns();
}

/* ============================= */
/* ✅ SEARCH HIGHLIGHT HELPERS */
/* ============================= */
function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (m) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[m]));
}

function highlightMatch(text, query) {
    const safeText = escapeHtml(text);

    if (!query) return safeText;

    const q = query.trim();
    if (!q) return safeText;

    // case-insensitive replace
    const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig");
    return safeText.replace(re, `<mark class="search-highlight">$1</mark>`);
}

/* ============================= */
/* SEARCH SCROLL */
/* ============================= */
function scrollToFirstMatch() {
    const search = searchInput.value.trim().toLowerCase();
    const filter = filterTeam.value;

    if (!search && filter === "") return;

    let firstMatchIndex = null;

    teams.forEach((team, tIndex) => {
        if (firstMatchIndex !== null) return;

        if (filter !== "" && filter != tIndex) return;

        const teamMatch = team.name.toLowerCase().includes(search);

        const playerMatch = team.players.some(p =>
            p.name.toLowerCase().includes(search)
        );

        if (teamMatch || playerMatch) firstMatchIndex = tIndex;
    });

    if (firstMatchIndex === null) return;

    const targetId = `mobileTeamCard-${firstMatchIndex}`;
    const el = document.getElementById(targetId);
    if (!el) return;

    el.scrollIntoView({ behavior: "smooth", block: "start" });

    if (!cardState[firstMatchIndex]) {
        cardState[firstMatchIndex] = true;
        localStorage.setItem(CARD_STATE_KEY, JSON.stringify(cardState));
        render();

        setTimeout(() => {
            const el2 = document.getElementById(targetId);
            if (el2) el2.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 150);
    }
}

/* ============================= */
/* CARD TOGGLE */
/* ============================= */
function toggleCard(index, el) {
    const body = el.nextElementSibling;
    const arrow = el.querySelector(".arrow");

    body.classList.toggle("show");
    const isOpen = body.classList.contains("show");

    arrow.innerHTML = `<i class="fa-solid fa-caret-down"></i>`;
    arrow.classList.toggle("open", isOpen);

    cardState[index] = isOpen;
    localStorage.setItem(CARD_STATE_KEY, JSON.stringify(cardState));
}

/* ============================= */
/* TEAM ACTION MENU */
/* ============================= */
function showTeamActionMenu(x, y, teamIndex) {
    selectedTeamIndex = teamIndex;

    const menu = teamActionMenu;
    menu.style.display = "block";

    const menuWidth = 200;
    const menuHeight = 120;

    let posX = x;
    let posY = y;

    if (posX + menuWidth > window.innerWidth) posX = window.innerWidth - menuWidth - 10;
    if (posY + menuHeight > window.innerHeight) posY = window.innerHeight - menuHeight - 10;

    menu.style.left = posX + "px";
    menu.style.top = posY + "px";
}

function hideTeamActionMenu() {
    teamActionMenu.style.display = "none";
}

/* ============================= */
/* EDIT TEAM MODAL */
/* ============================= */
function openEditTeamModal() {
    hideTeamActionMenu();

    if (selectedTeamIndex === null || !teams[selectedTeamIndex]) return;

    const team = teams[selectedTeamIndex];

    editTeamNameInput.value = team.name;

    editPlayersContainer.innerHTML = team.players.map((p, i) => `
        <div class="player-edit-row">
            <input type="text" id="editPlayerName-${i}" value="${p.name}">
            <input type="number" id="editPlayerPoints-${i}" value="${p.points}">
        </div>
    `).join("");

    editTeamModal.classList.add("show");
}

function closeEditTeamModal() {
    editTeamModal.classList.remove("show");
}

/* SAVE EDITED TEAM */
function saveEditedTeam() {
    if (selectedTeamIndex === null || !teams[selectedTeamIndex]) return;

    const team = teams[selectedTeamIndex];

    const newTeamName = editTeamNameInput.value.trim();
    if (!newTeamName) return showToast("Team name cannot be empty");

    const newPlayers = [];
    let used = 0;

    for (let i = 0; i < team.players.length; i++) {
        const n = document.getElementById(`editPlayerName-${i}`).value.trim();
        const pts = +document.getElementById(`editPlayerPoints-${i}`).value;

        if (!n) return showToast("Player name cannot be empty");
        if (pts <= 0) return showToast("Bid points must be > 0");

        used += pts;
        newPlayers.push({ name: n, points: pts });
    }

    if (used > TOTAL_POINTS) {
        return showToast(`Total used purse cannot exceed ${TOTAL_POINTS}`);
    }

    team.name = newTeamName;
    team.players = newPlayers;
    team.remaining = TOTAL_POINTS - used;

    save();
    closeEditTeamModal();
    render();

    showToast("Team updated successfully");
}

/* ============================= */
/* DELETE TEAM */
/* ============================= */
function deleteSelectedTeam() {
    hideTeamActionMenu();

    if (selectedTeamIndex === null || !teams[selectedTeamIndex]) return;

    const teamName = teams[selectedTeamIndex].name;

    if (!confirm(`Delete team "${teamName}" ?`)) return;

    teams.splice(selectedTeamIndex, 1);

    const newCardState = {};
    Object.keys(cardState).forEach((k) => {
        const idx = +k;
        if (idx < selectedTeamIndex) newCardState[idx] = cardState[idx];
        else if (idx > selectedTeamIndex) newCardState[idx - 1] = cardState[idx];
    });
    cardState = newCardState;

    selectedTeamIndex = null;

    localStorage.setItem(CARD_STATE_KEY, JSON.stringify(cardState));
    save();
    render();

    showToast("Team deleted");
}

/* ===================================== */
/* ✅ DRAG & DROP LOGIC (PC + MOBILE) */
/* ===================================== */

/* move player function (SAFE) */
function movePlayer(fromTeamIndex, fromPlayerIndex, toTeamIndex) {
    if (fromTeamIndex === toTeamIndex) return;

    const player = teams[fromTeamIndex].players[fromPlayerIndex];
    if (!player) return;

    /* ✅ FIX: store destination team name BEFORE render/sort */
    const destinationTeamName = teams[toTeamIndex].name;

    // validations
    if (teams[toTeamIndex].players.length >= MAX_PLAYERS) {
        showToast("Max players reached");
        return;
    }
    if (teams[toTeamIndex].remaining < player.points) {
        showToast("Not enough points");
        return;
    }

    // remove from old
    teams[fromTeamIndex].players.splice(fromPlayerIndex, 1);
    teams[fromTeamIndex].remaining += player.points;

    // add to new
    teams[toTeamIndex].players.push(player);
    teams[toTeamIndex].remaining -= player.points;

    save();
    render();

    /* ✅ FIX: toast always correct */
    showToast(`Moved to ${destinationTeamName} ✅`);

    /* ✅ FIX: scroll always correct even after sorting */
    scrollToTeamCardByName(destinationTeamName);
}

/* ============================= */
/* PC DRAG (HTML5) */
/* ============================= */
function handleDragStart(e) {
    const fromTeamIndex = +e.target.dataset.teamIndex;
    const fromPlayerIndex = +e.target.dataset.playerIndex;

    const player = teams[fromTeamIndex]?.players[fromPlayerIndex];
    if (!player) return;

    dragData = { fromTeamIndex, fromPlayerIndex, player };

    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", JSON.stringify(dragData));

    e.target.classList.add("dragging");
}

function handleDragEnd(e) {
    e.target.classList.remove("dragging");
    dragData = null;
    clearDragOverHighlights();
}

function handleDragOverTeam(e) {
    e.preventDefault();
    const teamIndex = +e.currentTarget.dataset.teamIndex;
    currentDropTeamIndex = teamIndex;

    e.currentTarget.classList.add("drag-over");
}

function handleDragLeaveTeam(e) {
    e.currentTarget.classList.remove("drag-over");
}

function handleDropOnTeam(e) {
    e.preventDefault();

    const teamIndex = +e.currentTarget.dataset.teamIndex;

    let data = null;
    try {
        data = JSON.parse(e.dataTransfer.getData("text/plain"));
    } catch {
        return;
    }

    clearDragOverHighlights();

    if (!data) return;

    movePlayer(data.fromTeamIndex, data.fromPlayerIndex, teamIndex);
}

/* ============================= */
/* MOBILE TOUCH DRAG */
/* ============================= */
function startTouchDrag(playerEl, touch) {
    const fromTeamIndex = +playerEl.dataset.teamIndex;
    const fromPlayerIndex = +playerEl.dataset.playerIndex;

    const player = teams[fromTeamIndex]?.players[fromPlayerIndex];
    if (!player) return;

    dragData = { fromTeamIndex, fromPlayerIndex, player };
    isTouchDragging = true;

    playerEl.classList.add("dragging");

    // create ghost
    dragGhost = document.createElement("div");
    dragGhost.style.position = "fixed";
    dragGhost.style.left = touch.clientX + "px";
    dragGhost.style.top = touch.clientY + "px";
    dragGhost.style.transform = "translate(-50%, -50%)";
    dragGhost.style.padding = "10px 14px";
    dragGhost.style.borderRadius = "12px";
    dragGhost.style.background = "#111827";
    dragGhost.style.color = "#ffffff";
    dragGhost.style.fontWeight = "600";
    dragGhost.style.zIndex = "999999";
    dragGhost.style.pointerEvents = "none";
    dragGhost.style.boxShadow = "0 10px 30px rgba(0,0,0,0.35)";
    dragGhost.innerText = `${player.name} (${player.points})`;

    document.body.appendChild(dragGhost);

    lastTouchY = touch.clientY;
    startAutoScroll();
}

function moveTouchGhost(touch) {
    if (!dragGhost) return;
    dragGhost.style.left = touch.clientX + "px";
    dragGhost.style.top = touch.clientY + "px";
    lastTouchY = touch.clientY;

    // detect team under finger
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const teamCard = el?.closest(".team-card");

    clearDragOverHighlights();

    if (teamCard) {
        teamCard.classList.add("drag-over");
        currentDropTeamIndex = +teamCard.dataset.teamIndex;
    } else {
        currentDropTeamIndex = null;
    }
}

function endTouchDrag() {
    if (!isTouchDragging || !dragData) return;

    // drop
    if (currentDropTeamIndex !== null) {
        movePlayer(dragData.fromTeamIndex, dragData.fromPlayerIndex, currentDropTeamIndex);
    }

    cancelTouchDrag();
}

function cancelTouchDrag() {
    isTouchDragging = false;
    dragData = null;
    currentDropTeamIndex = null;

    clearDragOverHighlights();

    // remove ghost
    if (dragGhost) {
        dragGhost.remove();
        dragGhost = null;
    }

    stopAutoScroll();
}

/* ============================= */
/* AUTO SCROLL WHILE DRAGGING */
/* ============================= */
function startAutoScroll() {
    stopAutoScroll();

    autoScrollInterval = setInterval(() => {
        if (!isTouchDragging) return;

        const threshold = 80; // distance from top/bottom
        const speed = 14;     // scroll speed

        if (lastTouchY < threshold) {
            window.scrollBy(0, -speed);
        } else if (lastTouchY > window.innerHeight - threshold) {
            window.scrollBy(0, speed);
        }
    }, 16);
}

function stopAutoScroll() {
    if (autoScrollInterval) {
        clearInterval(autoScrollInterval);
        autoScrollInterval = null;
    }
}

/* ============================= */
/* HELPERS */
/* ============================= */
function clearDragOverHighlights() {
    document.querySelectorAll(".team-card.drag-over").forEach(el => {
        el.classList.remove("drag-over");
    });
}

/* ===================================== */
/* ✅ SORT TEAMS (HIGHEST REMAINING FIRST) */
/* ===================================== */
function sortTeamsByRemaining() {
    // preserve old index mapping for cardState
    const oldTeams = teams.map((t, idx) => ({ t, idx }));

    // sort by remaining desc
    oldTeams.sort((a, b) => b.t.remaining - a.t.remaining);

    // rebuild teams
    const newTeams = oldTeams.map(x => x.t);

    // rebuild cardState so open/close stays correct after sort
    const newCardState = {};
    oldTeams.forEach((x, newIndex) => {
        newCardState[newIndex] = cardState[x.idx] || false;
    });

    // update selectedTeamIndex correctly after sort
    if (selectedTeamIndex !== null) {
        const found = oldTeams.findIndex(x => x.idx === selectedTeamIndex);
        selectedTeamIndex = found === -1 ? null : found;
    }

    teams = newTeams;
    cardState = newCardState;

    localStorage.setItem(CARD_STATE_KEY, JSON.stringify(cardState));
    save();
}

/* ============================= */
/* RENDER */
/* ============================= */
function render() {
    // ✅ ensure remaining is always correct (important after purse change)
    recalculateAllTeamsRemaining();

    // ✅ sort before showing
    sortTeamsByRemaining();

    auctionTable.innerHTML = "";
    mobileCards.innerHTML = "";
    updateTeamDropdowns();

    const searchRaw = searchInput.value.trim();
    const search = searchRaw.toLowerCase();
    const filter = filterTeam.value;

    teams.forEach((team, tIndex) => {
        const teamMatch = team.name.toLowerCase().includes(search);
        if (filter !== "" && filter != tIndex) return;

        const players = team.players.filter(
            p => p.name.toLowerCase().includes(search) || teamMatch
        );
        if (!players.length && search && !teamMatch) return;

        const usedPurse = TOTAL_POINTS - team.remaining;
        const progressPercent = Math.min((team.players.length / MAX_PLAYERS) * 100, 100);

        // ✅ highlight team name
        const teamNameHighlighted = highlightMatch(team.name, searchRaw);

        auctionTable.innerHTML += `
        <tr id="desktopTeamRow-${tIndex}">
            <td class="team-name">
                <input value="${team.name}" onchange="updateTeamName(${tIndex}, this.value)">
            </td>
            <td>
                <ol>
                    ${players.map((p, i) => {
                        const playerNameHighlighted = highlightMatch(p.name, searchRaw);

                        return `
                        <li class="player-row" draggable="true"
                            data-team-index="${tIndex}" data-player-index="${i}">
                            <span class="player-name">${playerNameHighlighted}</span>
                            <span>(${p.points})</span>
                            <button class="delete-btn" onclick="removePlayer(${tIndex},${i})">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </li>`;
                    }).join("")}
                </ol>
                <div class="progress-container">
                    <div class="progress-fill" style="width:${progressPercent}%"></div>
                </div>
            </td>
            <td>${team.players.length}</td>
            <td>${usedPurse}</td>
            <td>${team.remaining}</td>
        </tr>`;

        const isOpen = cardState[tIndex] || false;
        const isFull = team.players.length >= MAX_PLAYERS;

        mobileCards.innerHTML += `
        <div class="team-card ${isFull ? "full-team" : ""}" id="mobileTeamCard-${tIndex}" data-team-index="${tIndex}">
            <div class="team-card-header" onclick="toggleCard(${tIndex}, this)">
                <div>
                    <h3>${teamNameHighlighted}</h3>
                    <div class="team-stats">
                        Players: ${team.players.length} | Used: ${usedPurse} | Remain: ${team.remaining}
                    </div>
                    <div class="progress-container">
                        <div class="progress-fill" style="width:${progressPercent}%"></div>
                    </div>
                    <div class="progress-text">
                        ${team.players.length} / ${MAX_PLAYERS}
                    </div>
                </div>

                <div class="arrow ${isOpen ? "open" : ""}">
                    <i class="fa-solid fa-caret-down"></i>
                </div>
            </div>

            <div class="team-card-body ${isOpen ? "show" : ""}">
                <ol>
                    ${players.map((p, i) => {
                        const playerNameHighlighted = highlightMatch(p.name, searchRaw);

                        return `
                        <li class="player-row" draggable="true"
                            data-team-index="${tIndex}" data-player-index="${i}">
                            <span class="player-name">${playerNameHighlighted}</span>
                            <span>(${p.points})</span>
                            <button class="delete-btn" onclick="removePlayer(${tIndex},${i})">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </li>`;
                    }).join("")}
                </ol>
            </div>
        </div>`;
    });

    attachTeamContextEvents();
    attachDragDropEvents();
}

/* ============================= */
/* Attach events AFTER render */
/* ============================= */
function attachTeamContextEvents() {
    const cards = document.querySelectorAll(".team-card");

    cards.forEach((card) => {
        const teamIndex = +card.dataset.teamIndex;

        /* RIGHT CLICK (DESKTOP) */
        card.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            showTeamActionMenu(e.clientX, e.clientY, teamIndex);
        });

        /* LONG PRESS (MOBILE) */
        let pressTimer = null;

        card.addEventListener("touchstart", (e) => {
            if (e.touches.length !== 1) return;

            const touch = e.touches[0];

            pressTimer = setTimeout(() => {
                showTeamActionMenu(touch.clientX, touch.clientY, teamIndex);
            }, 500);
        });

        card.addEventListener("touchend", () => {
            clearTimeout(pressTimer);
        });

        card.addEventListener("touchmove", () => {
            clearTimeout(pressTimer);
        });
    });
}

/* ===================================== */
/* Attach Drag Events AFTER render */
/* ===================================== */
function attachDragDropEvents() {
    /* TEAM DROP EVENTS */
    const cards = document.querySelectorAll(".team-card");
    cards.forEach((card) => {
        card.addEventListener("dragover", handleDragOverTeam);
        card.addEventListener("dragleave", handleDragLeaveTeam);
        card.addEventListener("drop", handleDropOnTeam);
    });

    /* PLAYER DRAG EVENTS */
    const playerRows = document.querySelectorAll(".player-row");

    playerRows.forEach((row) => {
        /* PC */
        row.addEventListener("dragstart", handleDragStart);
        row.addEventListener("dragend", handleDragEnd);

        /* MOBILE TOUCH */
        let touchStartTimer = null;

        row.addEventListener("touchstart", (e) => {
            if (e.touches.length !== 1) return;

            const touch = e.touches[0];

            // delay start so click doesn't instantly drag
            touchStartTimer = setTimeout(() => {
                startTouchDrag(row, touch);
            }, 200);
        }, { passive: true });

        row.addEventListener("touchmove", (e) => {
            if (!touchStartTimer && !isTouchDragging) return;

            // if dragging started
            if (isTouchDragging) {
                e.preventDefault(); // important for scrolling control
                const touch = e.touches[0];
                moveTouchGhost(touch);
            } else {
                // user is scrolling, cancel drag start
                clearTimeout(touchStartTimer);
                touchStartTimer = null;
            }
        }, { passive: false });

        row.addEventListener("touchend", () => {
            clearTimeout(touchStartTimer);
            touchStartTimer = null;

            if (isTouchDragging) {
                endTouchDrag();
            }
        });

        row.addEventListener("touchcancel", () => {
            clearTimeout(touchStartTimer);
            touchStartTimer = null;
            cancelTouchDrag();
        });
    });
}

/* ============================= */
/* SEARCH */
/* ============================= */
searchInput.oninput = () => {
    render();
    scrollToFirstMatch();
};

filterTeam.onchange = () => {
    render();
    scrollToFirstMatch();
};

/* ============================= */
/* EXPORT (WITH AUCTION NAME ON TOP) */
/* ============================= */
function exportToExcel() {
    const auctionTitle = (AUCTION_NAME || "Auction").trim() || "Auction";

    // data rows
    const data = [];
    teams.forEach(team =>
        team.players.forEach(p =>
            data.push({ Team: team.name, Player: p.name, Points: p.points })
        )
    );

    // create sheet with headers at row 2 (we will insert title at row 1)
    const ws = XLSX.utils.json_to_sheet(data, { origin: "A2" });

    // add title in A1
    XLSX.utils.sheet_add_aoa(ws, [[auctionTitle]], { origin: "A1" });

    // merge A1:C1 (Team, Player, Points)
    ws["!merges"] = ws["!merges"] || [];
    ws["!merges"].push({ s: { r: 0, c: 0 }, e: { r: 0, c: 2 } });

    // make columns nicer width
    ws["!cols"] = [
        { wch: 18 },
        { wch: 22 },
        { wch: 10 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Auction");

    // filename includes auction name
    const safeName = auctionTitle.replace(/[\\/:*?"<>|]/g, "").trim() || "Auction";
    XLSX.writeFile(wb, `${safeName}.xlsx`);
}

/* ============================= */
/* RESET */
/* ============================= */
function resetAuction() {
    if (!confirm("Reset auction including teams?")) return;
    localStorage.clear();
    teams = [];
    cardState = {};
    MAX_PLAYERS = 15;
    TOTAL_POINTS = 50000;

    // ✅ reset auction name
    AUCTION_NAME = "Auction";

    render();
    updateAuctionTitleUI();
}

import { db } from "./firebase-config.js";
import { collection, addDoc, Timestamp } 
from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

render();
