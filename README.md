# URVIA — red social inmobiliaria para Perú

Web: [URVIA](https://cyarquitectos26-prog.github.io/urvia/) · [Mapa](https://cyarquitectos26-prog.github.io/urvia/map/).

Primera versión navegable de un marketplace de descubrimiento inmobiliario. El feed, los perfiles de agentes y City conectan propiedades con contenido social y pantallas digitales identificadas como patrocinadas cuando corresponde.

## Identidad URVIA

Identidad original: luna creciente champán con una esfera clara y el nombre URVIA en letra geométrica (`public/brand/urvia-brand-identity.png`). Paleta: azul petróleo `#1E3A52`, champán `#D4B286`, gris cálido `#E9E7E2` y negro `#0F0F0F`. `public/brand/` contiene las versiones SVG horizontal, principal, monocroma e icono, además de la imagen para compartir en redes (`urvia-og.jpg`).

Tipografías alojadas en `app/fonts/` con `next/font/local`: **Sora** para titulares y **Manrope** para lectura (licencia SIL OFL). La compilación ya no depende de Google Fonts.

### Portada

`lib/hero.ts` elige la escena. `"ciudad"` usa una animación 3D propia: la luna del logotipo sobre una laguna, frente a la ciudad de noche, en horizontal para computadora y en vertical para celular. `"lima"` recupera el montaje anterior con tomas reales de Lima (`urvia-lima-background.mp4`), extraído de un video de YouTube de otra persona: conviene usarlo solo con permiso de su autor.

La portada mantiene el control de pausa, la detención automática al salir de pantalla y la preferencia de movimiento reducido.

### Inicio

A la izquierda, el panel azul petróleo (`components/home-widgets.tsx`) reúne distritos, mapa ilustrado de Lima (`components/lima-mini-map.tsx`) y agentes para seguir. A la derecha, las publicaciones usan `PropertyCard` con `variant="post"` y `variant="feature"` en cuatro columnas; las consultas de contenedor de `app/urvia-ui.css` las reducen a tres o dos cuando falta ancho.

Las fotos `property-9.jpg` a `property-16.jpg` son renders 3D propios para los ejemplos que repetían imagen.

### Equipo digital, Nosotros y Videos

- `/equipo`: diez agentes. Seis funcionan en el navegador con reglas y datos públicos (`lib/equipo.ts`): búsqueda en lenguaje natural, comparación de precio por m², cuota y alcabala, lista de documentos, orientación solar y señales de estafa. Los otros cuatro aparecen como «Pronto».
- `/nosotros`: presentación del fundador.
- `/videos`: reproductor de la serie URVIA. Los archivos están en `public/videos/serie/` y la lista en `lib/data/serie.ts`. Estas versiones llevan música propia y efectos, sin voz.
- `lib/contact.ts`: completa correo, WhatsApp, Instagram y TikTok cuando existan. Los enlaces aparecen solos en el pie de página.

### Datos que hay que actualizar

| Dato | Dónde | Vigencia |
| --- | --- | --- |
| UIT (alcabala) | `lib/equipo.ts`, `uit` | 2026: S/ 5 500. Cambia cada 1 de enero |
| Tasa hipotecaria promedio en soles | `lib/equipo.ts`, `averageRate` | SBS, 24 de diciembre de 2026 |
| Precio mediano por m² | `lib/equipo.ts`, `pricePerSqm` | BCRP, primer trimestre de 2026 |

Los avatares de los agentes de ejemplo (`public/images/avatars/`) son ilustraciones propias. No representan a personas reales.

El almacenamiento mantiene la clave heredada `urba-demo-v1` para conservar las publicaciones, colecciones y acciones previas en este navegador.

## Ejecutar

Requiere **Node.js 20.9 o superior** (recomendado 24).

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Para validar: `npm run typecheck`, `npm run lint`, `npm run build`.

## Rutas

| Ruta | Función |
| --- | --- |
| `/` | Landing y feed social |
| `/explore`, `/map`, `/videos`, `/city` | Descubrimiento |
| `/property/[slug]`, `/district/[slug]` | Detalles públicos |
| `/agents`, `/agent/[username]` | Agentes y seguimiento |
| `/equipo`, `/nosotros` | Equipo digital y fundador |
| `/collections`, `/messages` | Guardados y conversaciones |
| `/publish` | Publicación paso a paso |
| `/dashboard`, `/dashboard/promote`, `/dashboard/promote/create` | Panel y campañas |
| `/auth/login`, `/auth/register`, `/auth/forgot-password` | Acceso demo |
| `/onboarding` | Preferencias para personalizar compatibilidad |

## Exportar para GitHub Pages

`npm run build:pages` genera la web estática en `out/`, con todas las páginas, imágenes sin servidor de optimización, enlaces a directorios y `.nojekyll`. La exportación usa `basePath: /urvia` para `https://cyarquitectos26-prog.github.io/urvia/`. `lib/paths.ts` aplica ese prefijo a medios, iconos y texturas, incluyendo publicaciones guardadas con rutas anteriores. Next añade el prefijo a enlaces y navegación. `URVIA_PAGES_URL` permite ajustar los metadatos. `npm run dev` conserva el modo habitual en la raíz local.

El repositorio `cyarquitectos26-prog/urvia` conserva el historial del código anterior. En Settings → Pages, la fuente es GitHub Actions. `.github/workflows/pages.yml` instala con `npm ci`, compila y publica exclusivamente `out/` al actualizar `main`. No se exportan los datos almacenados en el navegador. Las claves heredadas se conservan: el dominio de GitHub Pages sigue siendo el mismo y cambiar de subcarpeta no separa su localStorage.

Los repositorios originales `orbe-proptech` y `cyarquitectos26-prog.github.io` se conservan. La publicación de Pages del segundo se desactiva tras comprobar URVIA. No hay redirección desde la dirección anterior.

Las propiedades precargadas mantienen sus rutas. En la versión estática, las publicaciones creadas después del despliegue abren `/property/published/?slug=…`, una página que lee el estado local del navegador. Así se pueden abrir y recargar fichas nuevas sin necesitar un servidor. Los guardados, mensajes, visitas, campañas y publicaciones continúan siendo funciones demo almacenadas por navegador; no son un backend compartido.

## Arquitectura

- `app/`: rutas App Router, metadata y estilos.
- `components/`: shell, tarjetas, billboards, mapa, agenda, formularios y estado de la demo.
- `components/city3d/`: escena React Three Fiber aislada, controles, pantallas interactivas, clips silenciosos y alternativa editorial 2D.
- `lib/city/`: inventario espacial de Central Avenue (21 pantallas), selección de contenido y medición local de viewability.
- `components/ui/`: primitivos compatibles con la convención de shadcn/ui; Tailwind v3 está configurado junto con tokens CSS propios.
- `types/`: modelos de dominio sin `any`.
- `lib/data/mock.ts`: 30 propiedades coherentes de Lima y contenido relacionado.
- `lib/domain.ts`: búsqueda, compatibilidad, precios y score de promociones, deterministas.
- `lib/providers/`: interfaces y mocks para búsqueda IA, mapa, auth, promociones, visitas, almacenamiento y pagos.
- `supabase/migrations/`: esquema PostgreSQL con RLS preparado para integración.
- `public/images/`: fotografía original generada para la propiedad principal y fotos de desarrollo.

El estado de guardados, colecciones, seguimiento, mensajes, visitas, propiedades creadas y campañas se conserva en `localStorage`. Todo ocurre en el navegador; no hay pagos ni mensajes externos. La ruta de Videos y los mapas compactos son experiencias visuales mock. `/map` usa un mapa geográfico interactivo real con inventario demo. La estimación de precio es referencial y se basa solo en los datos demo.

## Búsqueda por mapa

`/map` integra Leaflet 1.9.4 y calles de OpenStreetMap, con atribución visible. El mapa se carga en un componente separado solo en el navegador. Muestra todas las propiedades que cumplen los filtros, incluidas las publicaciones locales; agrupa los marcadores cercanos y permite ampliar, mover, localizar desde la lista, abrir una vista previa y acceder al detalle.

El mapa adopta la referencia visual oscura: fondo azul petróleo, calles y textos en tonos gris azulados, pines circulares champán con un halo suave y controles discretos en la esquina inferior derecha. Los precios permanecen debajo de cada pin. Las etiquetas de distrito usan sus coordenadas existentes, evitan solaparse y se ocultan al acercarse al nivel de calles. El tratamiento de color se aplica en CSS a las teselas existentes de OpenStreetMap; no requiere otro proveedor ni una nueva clave.

La búsqueda combina texto libre, distrito, operación, tipo, moneda, presupuesto y características reconocidas. Acepta nombres de distritos con o sin tildes. **Buscar en esta zona** limita el inventario al área visible; limpiar o cambiar filtros restaura el encuadre del resultado. Un resultado vacío mantiene cero propiedades y cero pines, sin volver a mostrar el inventario completo.

Las coordenadas son referenciales y no corresponden a domicilios reales. Las nuevas publicaciones demo toman el centro del distrito seleccionado; las publicaciones anteriores con la coordenada fija heredada se ubican por distrito al leerlas, sin modificar su almacenamiento. Las agrupaciones incluyen todas las propiedades del resultado y se abren al ampliar. A máximo zoom, las propiedades que comparten ubicación se pueden elegir en una lista.

Las calles requieren conexión. Si el proveedor no responde, la lista, los filtros y los marcadores siguen disponibles con un aviso. `NEXT_PUBLIC_MAP_TILE_URL` y `NEXT_PUBLIC_MAP_ATTRIBUTION` permiten configurar otro proveedor. Para tráfico comercial sostenido, usar un proveedor con capacidad y condiciones adecuadas. Referencias: [Leaflet](https://leafletjs.com/) y [política de teselas de OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/).

## City 3D

`/city` muestra una avenida nocturna ficticia con 14 edificios y 21 pantallas. Usa las mismas propiedades, agentes, preferencias, guardados y campañas que el resto de la app. El anunciante puede seleccionar una de cinco pantallas premium en `/dashboard/promote/create`; la promoción creada aparece en su ubicación dentro de City. Un enlace como `/city?billboard=A12` enfoca una pantalla. Las impresiones locales exigen visibilidad en cámara, distancia y 1,2 segundos de exposición. El dashboard muestra esas métricas de sesión separadas de las cifras demo precargadas.

Controles: `W`/`↑` avanzar; `S`/`↓` retroceder; `A`/`←` y `D`/`→` desplazarse lateralmente; arrastrar para mirar; scroll para avanzar; botones táctiles en móvil. Hay recorrido automático, búsqueda/teletransporte, minimapa opcional, calidades Auto/Baja/Media/Alta y vista 2D manual o automática cuando no hay WebGL o baja el rendimiento. El sonido ambiental solo empieza si el usuario lo activa. Dos pantallas reproducen clips de seis segundos, creados desde fotos de las propiedades, en loop y sin audio. No son tours reales.

El modelo espacial contiene zona, edificio, fachada, identificador, formato, visibilidad estimada, orientación, posición y rotación. La segunda migración extiende `billboard_placements`, vincula promociones a pantallas y prepara eventos de servidor con RLS. No se ha ejecutado contra una base de datos. `CityZone`, `CitySeason`, `CityTakeover` y el catálogo de productos publicitarios preparan futuras zonas, semanas temáticas y patrocinios. Solo Central Avenue está construida. Cinco espacios reservados para campañas dejan al menos 16 pantallas orgánicas.

## Revisión de acabado visual

Se revisaron las 19 páginas de la demo en escritorio y móvil, con comprobaciones adicionales a 885 y 320 píxeles. Los paneles del feed tienen márgenes interiores y títulos contenidos; las tarjetas distribuyen precio, agente y botones según su ancho. Los formularios de acceso mantienen espacio interior, la vista previa de publicación usa una columna en móvil y City separa el logo del buscador. Las páginas, el estado local y el fondo de cinco clips se conservan.

El informe y las capturas de esta revisión están en `outputs/urvia-layout-audit/`. `design-qa.md` resume cobertura, comprobaciones y límites.

## Variables de entorno

Copiar `.env.example` a `.env.local` si se va a conectar servicios. `NEXT_PUBLIC_APP_NAME` permite cambiar la marca. `NEXT_PUBLIC_SITE_URL` sirve para OpenGraph. `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `NEXT_PUBLIC_MAPBOX_TOKEN` están reservadas para integraciones futuras; la aplicación no las necesita para ejecutar la demo. No incluir claves privadas en variables `NEXT_PUBLIC_`.

## Próximos pasos

1. Conectar Supabase Auth, Storage y tablas usando los proveedores existentes; probar RLS con varios roles.
2. Conectar coordenadas verificadas y un proveedor de mapas para producción, sustituir los clips promocionales por tours reales y registrar las métricas en el servidor.
3. Implementar backend de mensajería, visitas, moderación y métricas de campañas.
4. Conectar las preferencias de onboarding a recomendaciones de servidor, búsqueda IA real, colaboración en colecciones y checkout de promociones.
