import { db } from "./firebase-config.js";
import { collection, getDocs }
from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

import html2canvas from "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/+esm";

const select = document.getElementById("tournamentSelect");
const container = document.getElementById("playersContainer");

let currentPlayers = [];
let currentTournamentName = "";

const tournaments = await getDocs(collection(db, "tournaments"));

tournaments.forEach(doc => {
  select.innerHTML += `<option value="${doc.id}">${doc.data().name}</option>`;
});

select.addEventListener("change", loadPlayers);

async function loadPlayers() {
  container.innerHTML = "";
  currentPlayers = [];

  const tId = select.value;

  const players = await getDocs(collection(db, "tournaments", tId, "players"));

  players.forEach(doc => {
    const p = doc.data();
    currentPlayers.push(p);

    container.innerHTML += `
      <div class="card" id="card-${doc.id}">
        <img src="${p.photoURL}" width="120">
        <h3>${p.name}</h3>
        <p>${p.team}</p>
        <p>${p.category}</p>
        <button onclick="downloadCard('card-${doc.id}','${p.name}')">
          Download PNG
        </button>
      </div>
    `;
  });
}

window.exportExcel = function () {
  const ws = XLSX.utils.json_to_sheet(currentPlayers);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Players");
  XLSX.writeFile(wb, "Tournament_Registrations.xlsx");
};

window.downloadCard = async function (cardId, name) {
  const element = document.getElementById(cardId);
  const canvas = await html2canvas(element);
  const link = document.createElement("a");
  link.download = `${name}.png`;
  link.href = canvas.toDataURL();
  link.click();
};