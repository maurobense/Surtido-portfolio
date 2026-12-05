import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password) {
  console.error("Uso: npm run hash-password -- \"tu-contraseña\"");
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 12);
// Los "$" del hash bcrypt hay que escaparlos en un archivo .env local, porque
// Next.js expande $VARIABLE dentro de esos archivos (no hace falta en Netlify:
// ahí las variables de entorno se configuran directo en el dashboard, sin pasar
// por ese parser).
const escapedForEnvFile = hash.replaceAll("$", "\\$");

console.log("\nPara tu archivo .env local:");
console.log(`APP_PASSWORD_HASH="${escapedForEnvFile}"`);
console.log("\nPara las variables de entorno de Netlify (pegar el hash tal cual, sin barras):");
console.log(hash);
