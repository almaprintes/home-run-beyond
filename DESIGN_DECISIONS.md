# Decisiones de dirección — alfa 0.1

## Preguntas respondidas autónomamente

**¿Simulación realista o juego arcade?** Arcade. Un primer batazo no debería salir del estadio; con habilidades avanzadas podrá cruzar carreteras, ríos y ciudades. La física mantiene trayectorias balísticas consistentes, pero las velocidades son deliberadamente fantásticas.

**¿Una o varias acciones?** Un control central. Una pulsación inicia la ronda, la siguiente batea el lanzamiento. El menú de recompensas ofrece un botón para volver a jugar. Las mejoras se realizan solo entre lanzamientos.

**¿Qué es lo que determina el resultado?** El momento del contacto y las tres habilidades. El timing humano sigue importando. Reflejos aumenta la ventana de contacto perfecto, swing reduce el tiempo de anticipación y aumenta la velocidad del bate, potencia aumenta la velocidad de salida.

**¿Qué ocurre al fallar?** Se produce un golpe flojo con distancia y recompensa reducidas. Evitamos bloquear la progresión tras un error.

**¿Cómo se progresa?** El jugador gana monedas reales de juego, proporcionales a los metros y al avance de niveles; compras con precio creciente. No hay necesidad de ver anuncios.

**¿Qué monetización?** Nada implementado en la alfa. Se propone publicidad recompensada opcional, nunca anuncios obligatorios intercalados cada swing. Nunca simular visualizaciones de anuncios.

**¿Cosméticos mejoran la jugabilidad?** No. Los bates cambian de aspecto, no alteran ninguna habilidad.

**¿Cuántos escenarios?** Un único mundo contínuo de extensión amplia, construido por zonas procedurales. Alcanza un límite técnico de 200 km en esta alfa por control de números de punto flotante.

**¿Orientación?** Vertical para jugar con una mano y mejorar compatibilidad con PWA iPhone. El diseño es responsive en horizontal/escritorio.

**¿Motor gráfico?** WebGL2 propio con instanciación y reserva Canvas 2D; sin paquetes npm ni descargas externas. Esto evita cambios inesperados de dependencias y permite jugar offline. WebGL2 es la versión visual preferida.

**¿Público y competencia?** Un jugador por dispositivo en esta primera versión. Clasificación mundial posterior, después de estabilizar físicas y economía.

**¿Públicación?** GitHub Actions + GitHub Pages, proyecto aislado de los repos de carreras; nunca modificar CraftRace, SlotRace ni sus servicios.

## Próximas prioridades

1. Probar la experiencia real en Safari iPhone, ajustar geometría, GPU y posiciones de cámara.
2. Mejorar animación de pitcher y swing, lectura del instante perfecto y variedad de lanzamientos.
3. Ampliar contenido procedural (bosques, puertos, aeronaves, puentes y objetivos especiales).
4. Añadir panel de ajustes, reducir espera de vuelos extremos y sincronizar progreso opcional.
5. Solo después de métricas de retención reales, conectar proveedor de monetización respetuosa.

## v0.2: interfaz de resultados y bonificación de habilidades

- El resultado es una tarjeta compacta en el tercio superior, sin oscurecer el mundo ni interponerse entre el usuario y la progresión.
- Las habilidades son la acción principal: dorado cuando son comprables, apagado únicamente cuando no hay monedas y verde cuando existe un bonus.
- Tras cada 4 **compras pagadas** se genera 1 crédito de habilidad extra que el usuario elige. El crédito no caduca y se guarda localmente. No cuenta como compra pagada al canjearlo.
- Alfa sin proveedor publicitario: se regala la mejora de forma transparente y se indica «BONO ALFA · SIN ANUNCIO», en lugar de simular que se ha visto un anuncio.
- Adaptador para futuros anuncios recompensados en `src/rewarded.js`, que solo concede el premio tras respuesta `{rewarded:true}`.
- En la migración de partidas anteriores, las mejoras ya obtenidas cuentan para desbloquear el primer bonus.

## Norma permanente: formas y rodadura de las pelotas (0.77.99)

- Cada diseño de pelota nuevo debe declarar explícitamente su perfil en `src/ball-shapes.js`: modo de render tridimensional, forma, peso arcade y resistencia al rodar.
- Una esfera puede usar proyección esférica con rotación por cuaterniones. Un objeto no esférico requiere geometría volumétrica propia que conserve su silueta y detalles identificativos desde cualquier ángulo; no se admite sustituirlo por una esfera texturizada.
- Está prohibido animar una imagen plana completa con `ctx.rotate(spin.angle)`. El arte aprobado de tienda se conserva; el modelo en juego debe respetar ese diseño. Una imagen estática es únicamente un fallback de seguridad si falla la API gráfica.
- El peso es un parámetro de equilibrio arcade (no masa física en kg). La gravedad tangencial actúa en ambas direcciones y lateralmente; los objetos pesados ganan más recorrido y una forma irregular puede apoyarse en un saliente a baja velocidad. Una pendiente fuerte supera esa resistencia.
- Los restos de cristales son exclusivamente visuales. Los huecos rotos permanecen abiertos; los bordes estructurales tienen contacto redondeado y no deben provocar microrebotes permanentes.
- Añadir pruebas de silueta y rotación, contacto de suelo, perfil de rodadura, conservación de efectos especiales y caché PWA en cada incorporación.

## Reposo gravitatorio de objetos irregulares (0.77.105)
Cada geometría volumétrica debe exponer su soporte real y un centro de masas aproximado. Antes del giro final, se busca un mínimo local de altura del centro de masas desde la orientación visible, se anima el vuelco y se conserva la pose. No se fuerza una cara fija; no se cambia el radio de colisión arcade ni se inventan metros durante el ajuste angular. Si la nueva pose libera la rodadura en una pendiente, se reanuda la simulación. Agua y túneles quedan excluidos.

Desde 0.77.106, el asentamiento angular tiene velocidad limitada a 0,32 rad/s como máximo, adaptada a la rodadura visual previa, y rampas cosenoidales de inicio y final. La duración depende del recorrido angular, sin comprimir vuelcos grandes en una animación corta.

Desde 0.77.107, la velocidad de asentamiento ya no es constante: se calcula por tramos a partir de la caída del centro de masas, con amortiguación, cambios de apoyo y frenada antes de la pose final. El máximo de seguridad es 1,55 rad/s, no una velocidad objetivo. Se mantiene la física traslacional y el apoyo real.

## Sincronización de contacto visible (0.77.110)
La calidad del golpe se fija con el reloj del último fotograma de lanzamiento dibujado, sin extrapolar el tiempo entre fotogramas al tocar. «AHORA» y el resultado deben coincidir, incluso en los bordes de la ventana perfecta. La interpolación del evento se conserva para el tiempo de apuntado. No se modifica la ventana de Swing ni la ralentización. La cuantización visual sigue dependiendo de los FPS.

## Anchura progresiva del escenario (0.77.167)

- Hasta el km 2, el terreno conserva los 600 m originales y no se mueven carreteras ni túneles.
- Entre los km 2 y 3 se abre suavemente. Luego crece 50 m por lado por cada kilómetro, sin cambiar la dirección elegida en la brújula.
- Terreno, paredes, rebotes y cámara comparten el perfil de anchura. Un tiro claramente lateral sigue pudiendo chocar; uno con 3° de desvío no toca el borde solo por llegar a 40 km.

## Marcador del estadio (0.77.245)
El marcador físico es opaco y sólido por delante, detrás, laterales, cubierta y soporte. Render y colisión usan los mismos prismas, con contacto esférico redondeado. La pantalla muestra el récord personal guardado y un consejo estable durante cada batazo. El texto usa geometría instanciada y caché de disposición, sin texturas dinámicas; no modifica recompensas ni la partida.

## Dificultad por equilibrio (0.77.246)
El jugador comienza con 140 ms de ventana perfecta y brújula de 3,2 s (clásico 3,5 s). Potencia y Swing equilibrados nunca aumentan la dificultad. Un margen de tres niveles o 15% permite alternar compras sin castigo. Solo el exceso de Potencia estrecha la ventana y acelera la brújula, de forma continua; subir Swing recupera el control. Sin asistencia al centro, cambios de economía, partidas, física ni velocidad del lanzamiento.

## Marcador de doble cara (0.77.247)
Ambas caras muestran el mismo récord y consejo, con orientación de glifos propia según el eje horizontal real de la cámara. Solo se dibuja el texto de la cara visible; el panel trasero tiene colisión y oclusión coherentes. No cambia la física del rebote ni el progreso.

## Tarjetas de estadísticas compartidas (0.77.249)
El diálogo y el PNG de todas las estadísticas comparten la dirección visual aprobada de Nuevo desbloqueo: estadio, laureles, cinta roja, marco dorado y placa verde. Se conserva el formato PNG cuadrado, la estadística seleccionada, su contexto, las acciones de compartir/guardar/copiar y el enlace público. Sin dependencias externas.

## Don Quijote y Sancho Panza (0.77.250)
Dos personajes originales aprobados, cinco poses independientes sin bate por personaje, lanza y cucharón intercambiables. Transferencia PTAB y normalización Athletic con silueta, suela, escala por pose y miniatura común; no alterar la complexión ni los desbloqueos existentes. Catálogo de 138 cosméticos, 53 personajes, 49 bates y 36 pelotas.

## Robin Hood y Pequeño Juan (0.77.251)
Diseños originales de la leyenda medieval: cinco poses sin bate por personaje, flecha gigante ornamentada y bastón de madera independientes. Transferencia PTAB y normalización respecto al Athletic, sin deformar la complexión; miniaturas y anclajes de suelo comunes. Catálogo de 142 cosméticos: 55 personajes, 51 bates y 36 pelotas. Se mantienen los desbloqueos anteriores.

## Rey Arturo y Merlín (0.77.252)
Diseños originales de la leyenda artúrica: cinco poses sin bate por personaje, Excalibur y bastón mágico independientes. Transferencia PTAB y normalización respecto al Athletic, sin deformar la complexión; miniaturas y anclajes de suelo comunes. Catálogo de 146 cosméticos: 57 personajes, 53 bates y 36 pelotas. Se mantienen los desbloqueos anteriores.

## Gran Valle: cascada y lago (0.77.253)
El arroyo termina en una caída de 10 m entre z=4740 y 4750, seguida de un lago irregular de 130 m de longitud y una salida de hierba suavizada hasta z=4940. La malla de terreno fija los bordes de agua y la altura física interpola sus mismos triángulos. La capa de emergencia queda debajo del lago, la espuma es decorativa y el hielo respeta la inclinación. Se mantienen los biomas, el catálogo y las partidas.
