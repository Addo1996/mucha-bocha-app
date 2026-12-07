// Reduce una imagen elegida por el usuario antes de guardarla en LocalStorage,
// que tiene poco espacio. Devuelve la imagen como data URL en formato JPEG.
export function comprimirImagen(archivo: File, ladoMaximo = 900): Promise<string> {
  return new Promise((resolver, rechazar) => {
    if (!archivo.type.startsWith("image/")) {
      rechazar(new Error("El archivo debe ser una imagen (JPG o PNG)."));
      return;
    }
    const url = URL.createObjectURL(archivo);
    const imagen = new Image();
    imagen.onload = () => {
      const escala = Math.min(1, ladoMaximo / Math.max(imagen.width, imagen.height));
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.round(imagen.width * escala);
      lienzo.height = Math.round(imagen.height * escala);
      const contexto = lienzo.getContext("2d");
      URL.revokeObjectURL(url);
      if (!contexto) {
        rechazar(new Error("No se pudo procesar la imagen."));
        return;
      }
      // Fondo blanco para las imágenes PNG con transparencia.
      contexto.fillStyle = "#ffffff";
      contexto.fillRect(0, 0, lienzo.width, lienzo.height);
      contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
      resolver(lienzo.toDataURL("image/jpeg", 0.75));
    };
    imagen.onerror = () => {
      URL.revokeObjectURL(url);
      rechazar(new Error("No se pudo leer la imagen."));
    };
    imagen.src = url;
  });
}
