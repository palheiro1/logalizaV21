const photo = document.getElementById("photograph");
const dialog = document.querySelector("dialog");

if (typeof dialog.showModal === "function") {
  photo.closest("a").addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    const full = dialog.querySelector("img");
    full.src = photo.src;
    full.alt = photo.alt;
    dialog.showModal();
  });
  dialog.addEventListener("click", () => dialog.close());
}
