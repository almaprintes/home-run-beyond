# Home Run Beyond — estándar permanente de escala de personajes

Referencia: Fútbol Athletic (`futbol_rojo`), aprobada por el usuario el 5 de diciembre de 2026.

- Medir la silueta visible sin bate con alfa >= 16 de cada una de las cinco poses; incluir sweep en críquet. No medir el tamaño del lienzo ni contar el arma.
- En ready, altura visible del Athletic = 100%. Un factor base uniforme en ambos ejes por personaje; no modificar la complexión ni los píxeles de los originales. Comparar las demás poses con la altura relativa de la misma pose del Athletic. Conservar las variaciones naturales dentro de +/-3%; compensar únicamente las desviaciones fuera de ese margen. Para sweep se utiliza la media de contact y follow.
- Mantener la coordenada horizontal de apoyo y los agarres de cada pose. Registrar la suela visible sobre el suelo. La escala de los bates sigue siendo la aprobada en 0.77.232 (64% de la altura de referencia; micrófono 50%, llave/sartén 56%, guitarra 60%; grosor máximo 24%). No multiplicar el tamaño del bate por la corrección del cuerpo. Usar la suela para evitar penetración.
- Las miniaturas de personajes se generan desde ready con bate clásico, con altura visible de cuerpo y línea de apoyo comunes, sin deformar ni recortar el arte. Las miniaturas de bates y pelotas no se modifican.
- El generador `tools/normalize_catalog.py` se ejecuta en cada horneado, escribe los metadatos de todos los personajes, el informe `assets/baked/outfit-scale.json` y una miniatura por skin. Al añadir personajes, mantener sincronizado el catálogo, sus contadores y el versionado de la miniatura.
- La validación automática exige cobertura completa, altura inicial exacta, poses dentro de tolerancia, miniaturas sin recortes y anclaje en suelo. Antes de aprobar visualmente una nueva skin, comprobar todas sus poses y el bate equipado en iPhone.
- No modificar precios, desbloqueos, física, bonificaciones ni partidas guardadas.
