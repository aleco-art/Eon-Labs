# Day Reformas · landing

Landing de Day Reformas (reformas y construcción en Ayamonte, Huelva), hecha por Eon Labs.

- **React 19 + TypeScript + Vite**, animaciones con `motion`, iconos `lucide-react` y tipografía **DM Sans**.
- **Calculadora de presupuesto** orientativo (tipo de trabajo, m², calidad, extras y plazo) que genera el mensaje de **WhatsApp** ya escrito, con el desglose.
- **Reseña de Google asistida**: el cliente marca estrellas y lo que destaca, se le redacta el texto, se copia y se abre Google. Incluye código QR y enlace directo `…/#resena`.
- Galería con filtros y visor de fotos, botón flotante de WhatsApp (barra de contacto en móvil), mapa que solo carga al pulsarlo y datos estructurados `GeneralContractor` para SEO local.
- Sin backend ni cookies: la web no guarda datos; el presupuesto viaja directo a WhatsApp.

## Desarrollo

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run lint
npm run typecheck
npm test
npm run build      # genera dist/
```

## Qué editar

| Qué | Dónde |
| --- | --- |
| Teléfono, WhatsApp, dirección, horario, enlace de Google, valoración | `src/config/business.ts` |
| Precios de la calculadora (€/m², calidades, extras, recargo de urgencia) | `src/config/pricing.ts` |
| Servicios | `src/data/services.ts` |
| Fotos y pies de foto | `src/data/projects.ts` y `src/assets/proyectos/` |
| Colores y estilos | variables al principio de `src/styles.css` |

## Pendiente de confirmar con el cliente

1. **Precios.** Los de `pricing.ts` son de referencia del mercado español (sin IVA), **no** tarifas de Day Reformas. Hay que ajustarlos antes de publicar.
2. **Place ID de Google** (`googlePlaceId`). Con él, el botón de reseña abre directamente la ventana de valorar. Sin él abre la ficha de Google. Se obtiene en la herramienta de [Place ID](https://developers.google.com/maps/documentation/places/web-service/place-id).
3. **Valoración y reseñas** (`rating`): la ficha que se compartió no las mostraba. Si se deja en `null`, la web no enseña ninguna.
4. **Horario**: solo se conocía "Cierra a las 17:00".
5. **Fotos**: son las 8 que se compartieron (algunas con la obra a medias, marcadas "En obra"). Dos de ellas muestran un escudo de un club de fútbol sobre una obra protegida: conviene confirmar con el cliente que puede enseñarlas.
6. **Dominio y `og.jpg`**: al publicar, poner la URL real en las metaetiquetas de `index.html`.

La reseña la publica siempre el cliente con su cuenta de Google. La web no puede ni debe publicarla por él.
