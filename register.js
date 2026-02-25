import { db, storage } from "./firebase-config.js";
import { doc, getDoc, collection, addDoc, Timestamp }
from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL }
from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

const params = new URLSearchParams(window.location.search);
const tournamentId = params.get("t");

if (!tournamentId) {
  document.body.innerHTML = "Invalid Link";
}

const tRef = doc(db, "tournaments", tournamentId);
const tSnap = await getDoc(tRef);

if (!tSnap.exists()) {
  document.body.innerHTML = "Tournament Not Found";
}

const data = tSnap.data();

// auto close at midnight
if (data.isClosed || new Date() > data.deadline.toDate()) {
  document.body.innerHTML = "Registration Closed";
}

document.getElementById("regForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const file = photo.files[0];

  const storageRef = ref(storage, `tournaments/${tournamentId}/${Date.now()}_${file.name}`);
  await uploadBytes(storageRef, file);
  const photoURL = await getDownloadURL(storageRef);

  await addDoc(collection(db, "tournaments", tournamentId, "players"), {
    name: name.value,
    mobile: mobile.value,
    team: team.value,
    category: category.value,
    photoURL,
    createdAt: Timestamp.now()
  });

  status.innerText = "Registration Successful!";
  regForm.reset();
});