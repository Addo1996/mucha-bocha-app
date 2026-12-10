// Construye las etiquetas <head> de una página (título, descripción y vista previa al compartir).
export function cabecera(titulo: string, descripcion: string, privada = true, imagen?: string) {
  const completo = `${titulo} | ReservaGol`;
  return {
    meta: [
      { title: completo },
      { name: "description", content: descripcion },
      { property: "og:title", content: completo },
      { property: "og:description", content: descripcion },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(imagen?.startsWith("https://")
        ? [
            { property: "og:image", content: imagen },
            { name: "twitter:image", content: imagen },
          ]
        : []),
      // Las pantallas internas no deben aparecer en buscadores.
      ...(privada ? [{ name: "robots", content: "noindex" }] : []),
    ],
  };
}
