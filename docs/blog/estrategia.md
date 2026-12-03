# Estrategia editorial de CrececonIA

La edición inicial responde diez consultas con cincuenta artículos para personas que toman decisiones de operación en empresas y pymes chilenas. El resultado comercial que interesa es que un lector pueda elegir entre aprender por su cuenta, trabajar con mentoría o encargar una implementación. El comparador en `/ia` presenta las tres rutas.

## Mapa de intención

Cada tema tiene un artículo de entrada y cuatro preguntas más específicas. La primera pieza del tema apunta a la consulta amplia. Las demás se diferencian por el trabajo que el lector necesita terminar. El inventario incluye los títulos y URLs individuales al final de este documento.

| Consulta principal | Persona y decisión | Aplicación que diferencia al grupo | Destino de cierre |
| --- | --- | --- | --- |
| consultoría de inteligencia artificial para empresas en Chile | Dueño o gerencia que cotiza | Brief, costos en CLP, demo y traspaso | Comparador |
| qué procesos conviene automatizar con IA en una pyme | Jefatura que prioriza | Reglas de planilla, bandeja, espera, ahorro neto | Comparador |
| cómo empezar a usar Claude Code paso a paso | Profesional en su primera sesión | Carpeta aislada, plan, revisión e instrucciones de proyecto | Muestra del ebook |
| diferencia entre prompt y skill en Claude | Operador que repite una tarea | Decidir cuándo documentar, describir, probar y mantener una skill | Muestra del ebook |
| automatizar prospección de clientes con IA | Ventas que necesita una lista revisable | Perfil de cliente, fuentes, priorización y borrador de contacto | Captaclientes en contexto y comparador al cierre |
| mentoría de inteligencia artificial para empresas | Responsable con tiempo para ejecutar | Objetivo a 90 días, sesión inicial, bitácora y relevo | Mentoría |
| cuándo delegar la implementación de agentes de IA | Empresa con un proceso definido | Alcance, aprobaciones, aceptación y soporte | Comparador |
| implementación de IA sin saber programar | Operador que conoce el trabajo | Formulario, acta, planilla y decisión de integración | Muestra del ebook |
| cómo auditar un proceso antes de automatizar con IA | Responsable de operaciones | Mapa, línea base, excepciones y acta del piloto | Comparador |
| Claude para empresas guía en español | Equipo que incorpora Claude | Primera semana, contexto, propuestas, manual e informe | Muestra del ebook |

Los pilares son hipótesis editoriales propuestas por Sergio. El volumen de búsqueda, la dificultad y las tasas de conversión se evaluarán con datos de la propiedad. La página pública del Protocolo BPI comunica su retiro. La colección puede explicar Bases, Procesos e IA como antecedente metodológico. Para una oferta vigente, consultar las rutas del sitio. [Comparador](https://www.crececonia.cl/ia) · [Estado de BPI](https://www.crececonia.cl/protocolo-bpi) · [Captaclientes](https://www.crececonia.cl/skills/captaclientes).

## Lectura y copywriting

La portada del blog permite saltar directamente al tema. Cada artículo resuelve una pregunta desde el titular y el primer párrafo, deja un objeto de trabajo que el lector pueda usar y termina con una acción. Se mantiene la identidad de la web con su cabecera y pie, papel claro, acentos verdes, tipografía editorial y una muestra real del ebook.

- Escribe en español de Chile con verbos que nombren el trabajo. «Compara dos cotizaciones en CLP» permite anticipar el contenido. Un título como «Revoluciona tu empresa» oculta el entregable.
- Responde en 40–60 palabras bajo la H1. Usa esa extensión como regla de edición interna. Explica después el criterio, el límite y cómo comprobar el resultado.
- Construye el ejemplo con quien ejecuta la tarea, la entrada que recibe y la salida que debe entregar. Identifica explícitamente las cifras ilustrativas. Para un caso real, conserva fuente, fecha, permiso y metodología.
- Elige el formato según la pregunta. Una tabla alinea opciones comparables. Una secuencia muestra dependencias. Un fragmento de instrucción permite practicar. Revisa aritmética, unidades, nombres de producto, moneda y vigencia comercial.
- Escribe afirmaciones atribuibles, enlaza documentación primaria cerca de las afirmaciones de producto y explica quién firma la pieza. Evita copiar guías existentes, repetir literalmente la consulta en cada párrafo o presentar un ejemplo como testimonio.
- Decide el cierre según el trabajo pendiente del lector. Ofrece la muestra del ebook a quien quiere practicar, mentoría a quien requiere seguimiento y el comparador a quien evalúa rutas de servicio. Usa enlaces internos ordinarios sin UTM para conservar el origen de adquisición.

Google recomienda contenido útil, original y comprensible, también para sus funciones generativas. La indexación, el marcado y las respuestas directas ayudan a presentar el contenido, pero la selección de fuentes depende de cada buscador. [Guía de contenidos de Google](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) · [IA en Google Search](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) · [Marcado de artículos](https://developers.google.com/search/docs/appearance/structured-data/article).

## Distribución y conexiones

| Superficie | Conexión y comprobación | Decisión que informa |
| --- | --- | --- |
| Google Search y sus funciones de IA | HTML prerenderizado, una canónica por URL, enlaces desde el índice, sitemap anunciado en robots. Verificar la propiedad en Search Console, enviar el sitemap y revisar indexación y rendimiento filtrando páginas que contienen /blog/. | Qué preguntas generan impresiones, clics y visitas útiles |
| Bing y Copilot | Sitemap compartido, notificación IndexNow tras publicar y panel de Bing Webmaster Tools. Comprobar la propiedad y el procesamiento en su cuenta. AI Performance muestra una muestra de citas. | Qué URL obtiene menciones y si el buscador conoce la última edición |
| ChatGPT Search, Claude y Perplexity | Comprobar acceso público de sus rastreadores de búsqueda a artículos y recursos. El índice se enlaza también desde /llms.txt. Revisar origen de visitas y citas observadas por separado. | Qué pasajes necesitan mejor atribución o una fuente primaria más precisa |
| PostHog | Proyecto 533562, filtro de producción por host, sin identificadores personales en propiedades editoriales. Los enlaces de cierre usan la lista permitida del rastreador actual. | Qué artículos mueven al lector hacia una ruta útil |

Para comprobar descubrimiento después del despliegue, ejecutar `npm run blog:indexnow -- --inicial`. Comprueba en la web pública las 51 canónicas, el sitemap, BlogPosting y el archivo de prueba de control del dominio. Con `--enviar` notifica esas URLs a los motores participantes. Guardar código y fecha de la respuesta. Para ediciones posteriores pasar solo los slugs modificados. HTTP 200 confirma recepción del aviso y 202 deja pendiente validar la clave. Search Console usa el sitemap para este tipo de contenido. [IndexNow](https://www.indexnow.org/documentation) · [Sitemaps de Google](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) · [Verificación de propiedad](https://support.google.com/webmasters/answer/9008080) · [AI Performance de Bing](https://www.bing.com/webmasters/help/?topicid=9f8e7d6c).

## Analítica y decisiones

El tablero de PostHog contiene vistas por artículo, origen de las vistas y clics de cierre. El filtro compartido exige el host www.crececonia.cl y page_type = blog_article. El índice utiliza blog. El evento ecosystem_page_view incluye route y referrer_host cuando el navegador informa procedencia. ecosystem_cta_clicked incluye source = blog_article y cta = blog_routes, blog_ebook o blog_mentoring. La captura respeta los controles de privacidad existentes. [Tablero de PostHog](https://us.posthog.com/project/533562/dashboard/2451046).

1. **Tras publicar.** Abrir en producción una URL de cada ruta de cierre con una sesión que permita analítica. Comprobar vista y clic en PostHog con host, ruta y etiquetas correctos. Registrar el ensayo para excluirlo del análisis comercial. No crear compras ni solicitudes ficticias.
2. **Cada semana.** Comparar ventanas equivalentes y mostrar numeradores y denominadores. Diferenciar sesiones con visita, sesiones que hicieron clic después de la lectura y resultados posteriores del formulario o compra. Para la tasa de avance usar sesiones con ambos eventos en orden / sesiones con visita. Los tres gráficos del tablero muestran conteos de eventos. Un clic es interés y la venta requiere confirmación del flujo de pago.
3. **Cada cuatro semanas.** En Search Console comparar impresiones, clics y CTR por consulta y página. Si dos artículos compiten por la misma necesidad, revisar los resultados y consolidar o reescribir la intención antes de abrir otra URL. Si hay impresiones con pocos clics, revisar el título junto a la consulta. Con pocas observaciones, conservar el conteo y esperar otra ventana.
4. **Una vez al mes.** Probar las diez consultas en español en las superficies accesibles. Anotar fecha, motor, país o idioma, consulta literal, URL citada y respuesta observable. Distinguir cita enlazada, mención y ausencia. Si un motor no está disponible, marcarlo sin observación. El tráfico sin referente queda como origen desconocido. Las muestras de un panel o una consulta puntual no representan todas las respuestas.

## Continuidad editorial

La tarea de Codex se programa semanalmente, los lunes a las 09:00 de Santiago. Antes de escribir comprueba que las cincuenta piezas iniciales están públicas por su URL de producción. Conserva un registro de envíos IndexNow aceptados y revisa si existe ya un borrador de la semana. Prepara una pieza nueva para revisión cuando haya una pregunta distinta, o una actualización sustantiva si la evidencia corresponde a un artículo existente.

Prioriza primero una pregunta observada en buscadores, después una duda comercial documentada y por último una brecha concreta de la colección. Alterna intención práctica y decisión comercial. Revisa versión de producto y destino del CTA cada vez. El procedimiento y el formato están en [el prompt editorial](prompt.md). La publicación final sigue el flujo de revisión de CrececonIA.

## Inventario inicial

Las siguientes URLs corresponden al lote preparado para publicación.

- [Cuándo delegar la implementación de agentes de IA](https://www.crececonia.cl/blog/cuando-delegar-implementacion-agentes-ia)
- [Cómo acotar el piloto de un agente de IA a una sola tarea](https://www.crececonia.cl/blog/alcance-piloto-agente-ia)
- [Dónde poner una aprobación humana en un agente de IA](https://www.crececonia.cl/blog/aprobacion-humana-agentes-ia)
- [Cómo probar un agente de IA antes de aceptar la entrega](https://www.crececonia.cl/blog/aceptar-entrega-agente-ia)
- [Quién se hace cargo de un agente de IA después del piloto](https://www.crececonia.cl/blog/mantencion-agentes-ia-empresa)

- [Cómo auditar un proceso antes de automatizar con IA](https://www.crececonia.cl/blog/auditar-proceso-antes-automatizar-ia)
- [Cómo dibujar un proceso en una hoja con quien lo ejecuta](https://www.crececonia.cl/blog/mapa-proceso-en-una-hoja)
- [Cómo levantar una línea base antes del primer piloto de IA](https://www.crececonia.cl/blog/medir-linea-base-proceso)
- [Cómo inventariar excepciones antes de diseñar una automatización](https://www.crececonia.cl/blog/inventario-excepciones-proceso)
- [Cómo decidir si continuar, ajustar o detener un piloto de IA](https://www.crececonia.cl/blog/decision-continuar-o-detener-piloto)

- [Cómo empezar a usar Claude Code paso a paso con una carpeta de prueba](https://www.crececonia.cl/blog/empezar-claude-code-paso-a-paso)
- [Qué archivos poner en tu primera carpeta de Claude Code](https://www.crececonia.cl/blog/carpeta-practica-claude-code)
- [Cómo pedirle un plan a Claude Code antes de editar](https://www.crececonia.cl/blog/pedir-plan-antes-editar-claude-code)
- [Cómo revisar un cambio de Claude Code antes de aceptarlo](https://www.crececonia.cl/blog/revisar-cambios-claude-code)
- [Qué escribir en CLAUDE.md para trabajar con tu equipo](https://www.crececonia.cl/blog/instrucciones-proyecto-claude-md)

- [Claude para empresas: guía en español para la primera semana](https://www.crececonia.cl/blog/claude-para-empresas-guia-espanol)
- [Qué contexto darle a Claude para que el borrador sirva al negocio](https://www.crececonia.cl/blog/contexto-para-claude-empresa)
- [Cómo usar Claude para comparar propuestas de proveedores](https://www.crececonia.cl/blog/claude-comparar-propuestas-proveedores)
- [Cómo convertir notas dispersas en un manual operativo con Claude](https://www.crececonia.cl/blog/claude-manual-operativo)
- [Cómo preparar un informe semanal con Claude y comprobar las cifras](https://www.crececonia.cl/blog/claude-informe-semanal-operaciones)

- [Cómo elegir una consultoría de inteligencia artificial para empresas en Chile](https://www.crececonia.cl/blog/elegir-consultoria-ia-chile)
- [El brief de una página para cotizar un proyecto de IA](https://www.crececonia.cl/blog/brief-para-cotizar-ia)
- [¿Cuánto cuesta de verdad un piloto de IA en pesos chilenos?](https://www.crececonia.cl/blog/costo-total-proyecto-ia-clp)
- [Qué pedir en una demostración de IA para tu empresa](https://www.crececonia.cl/blog/evaluar-demo-proveedor-ia)
- [Qué debe quedar en tus manos al cerrar una consultoría de IA](https://www.crececonia.cl/blog/entrega-proyecto-ia-proveedor)

- [Mentoría de inteligencia artificial para empresas o curso grabado: cómo elegir](https://www.crececonia.cl/blog/mentoria-ia-empresas-o-curso)
- [Cómo formular un objetivo de 90 días para una mentoría de IA](https://www.crececonia.cl/blog/objetivo-90-dias-mentoria-ia)
- [Qué llevar a la primera sesión de mentoría de IA](https://www.crececonia.cl/blog/primera-sesion-mentoria-ia)
- [Una bitácora semanal para saber si la mentoría mueve el proceso](https://www.crececonia.cl/blog/seguimiento-semanal-mentoria-ia)
- [Cómo saber si tu equipo ya puede seguir sin mentoría](https://www.crececonia.cl/blog/cerrar-mentoria-autonomia-equipo)

- [Qué procesos conviene automatizar con IA en una pyme](https://www.crececonia.cl/blog/procesos-automatizar-ia-pyme)
- [¿Basta una regla de planilla o hace falta IA?](https://www.crececonia.cl/blog/reglas-o-ia-en-una-pyme)
- [Cómo probar una bandeja de posventa asistida por IA](https://www.crececonia.cl/blog/piloto-clasificar-correos-posventa)
- [¿Tu cuello de botella está en redactar o en esperar?](https://www.crececonia.cl/blog/cuello-de-botella-tiempo-de-espera)
- [Cómo medir las horas que realmente recupera tu equipo](https://www.crececonia.cl/blog/medir-ahorro-automatizacion-pyme)

- [Cómo automatizar la prospección de clientes con IA usando Captaclientes](https://www.crececonia.cl/blog/automatizar-prospeccion-clientes-ia)
- [Cómo definir a quién buscar antes de pedirle prospectos a la IA](https://www.crececonia.cl/blog/perfil-cliente-ideal-prospeccion)
- [Cómo verificar una lista de prospectos generada con IA](https://www.crececonia.cl/blog/verificar-lista-prospectos-ia)
- [Cómo priorizar prospectos sin inventar intención de compra](https://www.crececonia.cl/blog/priorizar-prospectos-con-senales)
- [Cómo convertir una señal comercial en un primer mensaje útil](https://www.crececonia.cl/blog/mensaje-comercial-desde-evidencia)

- [Cómo empezar una implementación de IA sin saber programar](https://www.crececonia.cl/blog/implementar-ia-sin-programar)
- [Cómo diseñar un formulario para que la IA reciba mejores solicitudes](https://www.crececonia.cl/blog/plantilla-solicitudes-sin-codigo)
- [Cómo sacar acuerdos de una reunión sin conectar otra plataforma](https://www.crececonia.cl/blog/minutas-con-ia-sin-integraciones)
- [Cómo revisar una planilla con IA conservando las fórmulas originales](https://www.crececonia.cl/blog/revisar-planilla-con-ia)
- [Cuándo un flujo sin código necesita apoyo técnico](https://www.crececonia.cl/blog/cuando-necesitas-integracion-tecnica)

- [¿Cuál es la diferencia entre un prompt y una skill en Claude?](https://www.crececonia.cl/blog/diferencia-prompt-skill-claude)
- [Cómo convertir un prompt que ya funciona en una skill](https://www.crececonia.cl/blog/convertir-prompt-en-skill)
- [Cómo escribir una descripción que ayude a elegir la skill correcta](https://www.crececonia.cl/blog/escribir-descripcion-skill)
- [Tres casos para evaluar una skill antes de compartirla](https://www.crececonia.cl/blog/probar-skill-con-casos)
- [Quién mantiene una skill cuando cambia el proceso](https://www.crececonia.cl/blog/mantener-skills-equipo)
