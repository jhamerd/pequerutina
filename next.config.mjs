import { readdirSync } from "node:fs";

// Las fotos puestas en public/guias (id-de-la-dinámica.jpg) reemplazan al dibujo al publicar.
const photos = readdirSync(new URL("./public/guias/", import.meta.url)).filter((f) => f.endsWith(".jpg")).map((f) => f.slice(0, -4));

export default { devIndicators: false, env: { GUIDE_PHOTOS: photos.join(",") } };
