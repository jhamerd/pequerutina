import { readdirSync } from "node:fs";

// Al publicar, se detectan las fotos (id-de-la-dinámica.jpg) y videos (id-de-la-dinámica.mp4) de public/guias.
const files = readdirSync(new URL("./public/guias/", import.meta.url));
const ids = (ext) => files.filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).join(",");

export default { devIndicators: false, env: { GUIDE_PHOTOS: ids(".jpg"), GUIDE_VIDEOS: ids(".mp4") } };
