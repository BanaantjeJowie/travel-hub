const sharp = require("sharp");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="7" fill="#0d9488"/>
  <circle cx="16" cy="16" r="7.5" fill="none" stroke="#ffffff" stroke-width="2"/>
  <path d="M16 5.5v21M5.5 16h21" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
</svg>`;
(async () => {
  await sharp(Buffer.from(svg)).resize(180, 180).png().toFile("src/app/apple-icon.png");
  await sharp(Buffer.from(svg)).resize(512, 512).png().toFile("src/app/icon.png");
  console.log("ok");
})();
