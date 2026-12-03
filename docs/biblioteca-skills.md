# Biblioteca de skills y embudo hacia Skool

La web entrega recursos abiertos. Skool acompaña su uso. Toda pieza de redes lleva a la
biblioteca web; cada descarga invita a Skool (inscripción cruzada).

| Pieza | Qué ofrece |
| --- | --- |
| Web (`/centro/skills`, `/skills/<slug>`) | Skills y guías, descarga libre, sin pedir datos |
| Skool (`SKOOL_COMMUNITY_URL`) | Cursos gratuitos, comunidad para preguntar sobre proyectos propios y clases en vivo periódicas |

Fuente única de enlaces y textos: `lib/community.ts`. La invitación es `components/SkoolInvite.tsx`.

## Recorrido

1. Instagram: la persona comenta o responde una historia con la palabra clave **BOVEDA**
   (una sola automatización de Zernio para toda la biblioteca).
2. El DM envía `https://www.crececonia.cl` + `BOVEDA_DM_PATH`
   (`/centro/skills?utm_source=instagram&utm_medium=dm&utm_campaign=boveda`).
   Para otras piezas de la campaña usa `bovedaCampaignPath(medium, slug?)`.
3. La biblioteca muestra la invitación a Skool sobre el listado (`skills_index`).
4. Cada skill muestra la invitación bajo la descarga (`skill_detail`) y, al descargar,
   una invitación breve de siguiente paso (`skill_post_download`).

## Eventos (PostHog)

Todos llevan `route`, `page_type` y, si la visita llegó con campaña, las UTM de la sesión.
Nunca incluyen datos de la persona.

| Evento | Dónde | Propiedades propias |
| --- | --- | --- |
| `skill_viewed` | cliente, una vez por skill y sesión | `slug` |
| `skill_download_requested` | cliente, al pulsar descargar | `slug`, `file_type` |
| `skill_download_succeeded` | servidor, al entregar el archivo; usa el ID anónimo de la visita y sus UTM | `slug`, `file_type`, `utm_*` |
| `skill_download_failed` | cliente, error de red | `slug`, `reason` |
| `skool_invite_viewed` | cliente, invitación visible al 50 %, una vez por carga | `placement`, `slug?` |
| `skool_invite_clicked` | cliente, clic hacia Skool | `placement`, `slug?` |

Embudo sugerido en PostHog, filtrado por `utm_campaign = boveda`:
`skill_viewed` → `skill_download_succeeded` → `skool_invite_clicked`.

Las inscripciones ocurren dentro de Skool y no llegan a PostHog: el último paso medible
en la web es `skool_invite_clicked`. Para conversión real, compara esos clics con las altas
de Skool en el mismo período.

## Publicar una skill nueva

1. Agrega la entrada en `content/public-catalog.json` (`skills`).
2. Deja el ZIP en `public/downloads/skills/<archivo_nombre>`.
3. Al desplegar, la automatización «Nuevas skills de la web a Skool» detecta el permalink
   `/skills/<slug>` en el sitemap y prepara el anuncio en la comunidad.

## Encaje futuro con la Bóveda de Skills

El paquete de publicación de la Bóveda (`manifest.json`) se traduce a una entrada del catálogo:

| Manifiesto | Catálogo |
| --- | --- |
| `slug`, `title`, `version` | `slug`, `titulo`, `version` |
| `summary_human` | `descripcion_corta` |
| `guia.md` | `descripcion_larga`, `cuando_usar` |
| `category`, `tags` | `categoria`, `tags` |
| ZIP de `SKILL.md` | `archivo_nombre`, `archivo_size`, `archivo_tipo` |

El origen del video (`source.*`) es un registro interno de la Bóveda y no se copia al catálogo.
