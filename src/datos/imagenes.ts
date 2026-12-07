// Imágenes de demostración (canchas y productos) alojadas como recursos del proyecto.
import agua from "@/assets/agua.jpg.asset.json";
import balon from "@/assets/balon.jpg.asset.json";
import barra from "@/assets/barra.jpg.asset.json";
import cancha1 from "@/assets/cancha-1.jpg.asset.json";
import cancha2 from "@/assets/cancha-2.jpg.asset.json";
import cancha3 from "@/assets/cancha-3.jpg.asset.json";
import canilleras from "@/assets/canilleras.jpg.asset.json";
import gaseosa from "@/assets/gaseosa.jpg.asset.json";
import hero from "@/assets/hero.jpg.asset.json";
import hidratante from "@/assets/hidratante.jpg.asset.json";
import medias from "@/assets/medias.jpg.asset.json";
import snack from "@/assets/snack.jpg.asset.json";

export const IMAGENES = {
  hero: hero.url,
  cancha1: cancha1.url,
  cancha2: cancha2.url,
  cancha3: cancha3.url,
  agua: agua.url,
  hidratante: hidratante.url,
  gaseosa: gaseosa.url,
  snack: snack.url,
  barra: barra.url,
  balon: balon.url,
  canilleras: canilleras.url,
  medias: medias.url,
} as const;
