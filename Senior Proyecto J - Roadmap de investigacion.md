---
proyecto: Senior Proyecto J
tipo: roadmap-investigacion
fecha: 2026-11-30
---

# Roadmap de investigación: Senior Proyecto J

> [!info] Cómo leer esta nota
> Solo hay **una pregunta esencial**, con 7 preguntas secundarias. Como la pregunta esencial no dice *qué* se va a monitorear, la reformulo en **3 versiones delimitadas** (A, B y C). El ranking final compara esas tres versiones, no preguntas distintas.
> Los datos marcados con **[verificar]** hay que confirmarlos con una fuente antes de citarlos.

---

## Pregunta esencial 1: How can a monitoring system be designed to not be intrusive?

**Preguntas secundarias originales:**
1. Definiciones, características y herramientas del monitoreo no intrusivo.
2. Diferencia entre monitoreo intrusivo y no intrusivo (impacto en el usuario y recolección de datos).
3. Sensores existentes que capturan métricas sin alterar la vida del usuario.
4. Compromisos (*trade-offs*) entre granularidad de datos, precisión e intrusividad.
5. Cómo las leyes de privacidad, la ética y el consentimiento limitan el flujo de datos.
6. Criterios y métricas para evaluar si un sistema es realmente no intrusivo y efectivo.
7. Cómo integrar todo en un prototipo usable.

### 1. Diagnóstico

🟡 **Amarillo: viable, pero con ajustes.**
Está bien planteada y la pregunta 7 ya apunta a un prototipo, lo cual es una ventaja. El problema es que **no define qué se monitorea, a quién ni dónde**. Sin eso no se puede medir la "intrusividad" ni la "efectividad". Hay que elegir un solo caso de uso y un solo lugar.

### 2. Pregunta de investigación reformulada

Tres versiones delimitadas. Hay que escoger **una**:

**Opción A: monitoreo ambiental de un salón sin cámaras (recomendada)**
> ¿Con qué exactitud puede un prototipo de bajo costo basado en sensores no identificadores (CO₂, nivel de ruido en decibelios sin grabar audio, y movimiento/presencia) estimar la ocupación y la calidad del ambiente de **un salón de grado 11 de un colegio en Cali**, comparado con un conteo manual, durante **3 semanas de clase**, y cómo perciben su intrusividad los estudiantes y docentes de ese salón?

- Variables: exactitud de la estimación (% de acierto frente al conteo manual) y percepción de intrusividad (escala de 1 a 5 en una encuesta).

**Opción B: monitoreo de energía en el hogar (NILM)**
> ¿Puede un sensor de corriente de pinza instalado en el tablero eléctrico, sin tocar los cables ni los electrodomésticos, identificar cuándo se encienden **3 a 5 electrodomésticos** de **un hogar en Cali** durante **2 semanas**, y con qué exactitud frente a un registro manual?

- Nota: *Non-Intrusive Load Monitoring* (NILM) es un término técnico real y una palabra clave muy útil para buscar fuentes. Esta opción tiene el menor riesgo ético, pero exige más procesamiento de señales.

**Opción C: rutina de un adulto mayor sin cámaras ni wearables**
> ¿Qué combinación de sensores de bajo costo (movimiento PIR, contacto en puertas y temperatura) permite detectar cambios en la rutina diaria de **un adulto mayor que vive en un hogar en Cali**, durante **4 semanas**, con un nivel de intrusividad percibida bajo (≤ 2 de 5)?

- Es la opción más "humana", pero también la más delicada en ética y la que tiene menos casos para comparar (n = 1).

### 3. Qué hay que entender primero

En orden de aprendizaje:

1. [[Monitoreo intrusivo vs no intrusivo]]: qué hace que un sistema sea intrusivo: contacto físico, identificación de personas, interrupciones o sensación de vigilancia. *(Responde a las preguntas secundarias 1 y 2.)*
2. [[Sensores y microcontroladores]]: cómo un sensor convierte un fenómeno físico (CO₂, sonido, movimiento, corriente) en un dato y cómo lo lee una placa como ESP32 o Arduino. *(Pregunta 3.)*
3. [[Minimización de datos]] y [[Procesamiento en el borde]]: recoger solo lo necesario y procesarlo en el dispositivo (por ejemplo, guardar decibelios y no audio). Es el corazón del diseño no intrusivo. *(Pregunta 4.)*
4. [[Privacidad desde el diseño]]: integrar la privacidad desde el inicio y no "parcharla" al final. *(Pregunta 5.)*
5. [[Protección de datos personales en Colombia]] y [[Consentimiento informado]]: qué exige la ley colombiana (Ley 1581 de 2012, de habeas data [verificar]) y qué cambia cuando hay menores (Código de la Infancia y la Adolescencia, Ley 1098 de 2006 [verificar]). *(Pregunta 5.)*
6. [[Métricas de evaluación]]: exactitud, falsos positivos y negativos, y escalas de percepción y usabilidad, como la *System Usability Scale* (SUS). *(Pregunta 6.)*

### 4. Dónde investigar

**Académicas abiertas**
- Google Académico, SciELO, Redalyc, Dialnet, arXiv (sección eess/cs) y IEEE Xplore (solo resúmenes abiertos; muchos autores suben el PDF a ResearchGate o a su universidad).
- Palabras clave en inglés: `non-intrusive monitoring`, `unobtrusive sensing`, `privacy-preserving sensing`, `ambient sensing occupancy estimation`, `CO2-based occupancy detection`, `NILM non-intrusive load monitoring`, `privacy by design IoT`, `perceived intrusiveness`, `ambient assisted living sensors`.
- Palabras clave en español: `monitoreo no intrusivo`, `sensado ambiental ocupación`, `estimación de ocupación CO2`, `internet de las cosas privacidad`, `calidad del aire en aulas`, `desagregación de consumo eléctrico`.
- Busca también tesis de pregrado de ingeniería electrónica en repositorios institucionales colombianos (escribe en Google `site:edu.co` más la palabra clave).

**Datos oficiales**
- **Superintendencia de Industria y Comercio (SIC)**: es la autoridad de protección de datos personales en Colombia; tiene guías sobre tratamiento de datos [verificar]. *(Todas las opciones.)*
- **IDEAM / SISAIRE** y la autoridad ambiental de Cali (**DAGMA**): datos de calidad del aire exterior para comparar con el salón. *(Opción A.)*
- **Ministerio de Educación** y normas técnicas sobre ambientes escolares (busca "NTC 4595 ambientes escolares" [verificar]). *(Opción A.)*
- **DANE**: Encuesta Nacional de Calidad de Vida (equipamiento del hogar) y datos de envejecimiento. *(Opciones B y C.)*
- **Comisión de Regulación de Energía y Gas (CREG)** y tu operador de energía local: tarifas y consumo promedio. *(Opción B.)*

**Fuentes primarias que el estudiante puede generar**
- **Experimento o prototipo**: el sistema mismo, comparado contra una "verdad de referencia" (conteo manual de personas, registro de cuándo se encendió cada electrodoméstico o diario de rutina).
- **Encuesta** de percepción de intrusividad y usabilidad (escala de 1 a 5 más la SUS) a los usuarios del sistema: estudiantes y docentes del salón (A), la familia (B) o el adulto mayor y su cuidador (C).
- **Entrevista semiestructurada** a 2 o 3 expertos (ver abajo) para validar el diseño y los criterios.
- **Observación**: registro de si las personas cambian su comportamiento cuando saben que hay un sensor (el llamado efecto Hawthorne).
- ⚠️ **Si la encuesta o la observación incluye a menores de edad (opción A), se necesita consentimiento informado de los padres o acudientes, asentimiento del estudiante y autorización del colegio** antes de recolectar cualquier dato.

**Expertos o instituciones en Cali o Colombia (tipos de actor)**
- Profesores de facultades de ingeniería electrónica, de sistemas o biomédica de universidades de Cali, y grupos de investigación en IoT o domótica.
- Abogados o asesores en protección de datos personales, o la oficina jurídica del colegio.
- Fablabs, makerspaces o clubes de robótica, para el apoyo técnico con ESP32 o Arduino.
- Profesores de física y tecnología del propio colegio.
- Personal de salud ocupacional o ambiental (A), electricistas o técnicos del operador de energía (B), geriatras o cuidadores (C).

### 5. Método sugerido

**Mixto.** La parte cuantitativa mide si el sistema funciona (exactitud frente a la referencia) y la cualitativa mide si se siente no intrusivo (encuesta y entrevistas). La pregunta esencial exige las dos cosas.

### 6. Comentarios del asesor

**Riesgos**
- **Ética con menores (A)**: aunque los sensores no identifiquen a nadie, encuestar a estudiantes requiere consentimiento. Pide la autorización del colegio desde la semana 1, porque puede tardar.
- **"Falsa no intrusividad"**: un micrófono que "solo mide decibelios" puede verse como un micrófono. La intrusividad *percibida* importa tanto como la técnica. Hay que explicar el sistema con un letrero o una ficha visible.
- **Sesgo de muestra pequeña**: un salón o un hogar no permite generalizar. Hay que declararlo como estudio de caso.
- **Riesgo técnico**: sensores baratos que llegan dañados o descalibrados, y envíos internacionales que tardan semanas. Compra en la semana 3 como máximo y ten repuestos. Presupuesto estimado: menos de COP 200.000 [verificar].
- **Seguridad eléctrica (B)**: el sensor de pinza no requiere abrir cables, pero tocar el tablero debe hacerse con un adulto calificado.

**Qué haría la pregunta más interesante**
- Comparar **dos niveles de granularidad** (por ejemplo, un dato por minuto frente a uno cada 10 minutos, o solo CO₂ frente a CO₂ + movimiento) y mostrar cuánto se pierde de exactitud a cambio de menos intrusividad. Eso responde directamente la pregunta secundaria 4 con datos propios, no solo con teoría.
- Proponer una **"lista de verificación de no intrusividad"** propia como producto final (pregunta 6). Es un aporte original y reutilizable.

**Error típico que se debe evitar**
- Pasar 10 semanas leyendo teoría y armar el prototipo al final, sin tiempo para medir. El prototipo mínimo debe tomar datos **antes de la semana 8**. Otro error común es no definir la "verdad de referencia" (contra qué se compara) antes de recolectar datos.

---

## Ranking

| Puesto | Opción | Viabilidad | Por qué |
|---|---|---|---|
| 1 | **A: salón sin cámaras** | 🟢 Alta | Sensores baratos y fáciles, acceso diario al lugar, permite medir exactitud *y* percepción, y conecta con las 7 preguntas secundarias. Su único freno es el consentimiento, que se resuelve con trámite temprano. |
| 2 | **B: energía en el hogar (NILM)** | 🟡 Media | Mínimo riesgo ético y mucha literatura. Pero identificar electrodomésticos exige procesamiento de señales, y la parte de "percepción del usuario" queda más débil. Es buena para un perfil muy técnico. |
| 3 | **C: rutina de un adulto mayor** | 🟠 Media-baja | Es la más significativa socialmente, pero tiene n = 1, alta sensibilidad ética y dificultad para tener una referencia confiable de la rutina. |

**Recomendación:** quedarse con la **Opción A**. La B queda como plan alternativo si el colegio no autoriza el estudio en el salón.

---

## Cronograma

Cronograma de 16 semanas para la **Opción A**:

| Semana | Fase | Actividad | Entregable |
|---|---|---|---|
| 1 | Exploración | Delimitar la pregunta final y pedir permiso al colegio. Redactar los consentimientos y asentimientos. | Pregunta de investigación final y solicitud de permiso enviada |
| 2 | Exploración | Búsqueda inicial con las palabras clave y lectura de 8 a 10 resúmenes. | Matriz de fuentes (autor, año, idea clave, enlace) |
| 3 | Exploración | Elegir sensores y placa, hacer la lista de materiales y comprar. | Lista de materiales con costos y pedido hecho |
| 4 | Marco teórico | [[Monitoreo intrusivo vs no intrusivo]] y [[Sensores y microcontroladores]] (preguntas 1, 2 y 3). | Borrador de la sección 1 del marco teórico |
| 5 | Marco teórico | [[Minimización de datos]], [[Privacidad desde el diseño]] y el marco legal colombiano (preguntas 4 y 5). | Borrador de la sección 2 y tabla de requisitos legales y éticos |
| 6 | Marco teórico | [[Métricas de evaluación]] (pregunta 6). Diseñar la encuesta y la plantilla de conteo manual. Primera entrevista a un experto. | Instrumentos validados por el tutor y notas de la entrevista |
| 7 | Recolección de datos | Montar el prototipo mínimo y hacer pruebas en casa. | Prototipo funcionando con datos guardados (CSV o hoja de cálculo) |
| 8 | Recolección de datos | Instalar en el salón (con permisos firmados) y hacer una prueba piloto de 2 o 3 días. | Informe del piloto: qué falló y qué se ajustó |
| 9 a 10 | Recolección de datos | Medición formal de 2 semanas con conteo manual en franjas definidas. Probar los dos niveles de granularidad. | Base de datos completa y bitácora de campo |
| 11 | Recolección de datos | Aplicar la encuesta de percepción y la SUS, y hacer la segunda entrevista a un experto. Retirar el prototipo. | Respuestas de la encuesta tabuladas |
| 12 | Análisis | Calcular la exactitud frente al conteo manual, comparar granularidades y hacer gráficas. | Resultados cuantitativos con gráficas |
| 13 | Análisis | Analizar la encuesta y las entrevistas, y redactar la lista de verificación de no intrusividad (preguntas 6 y 7). | Resultados cualitativos y la lista de verificación |
| 14 | Redacción | Escribir el documento completo: introducción, marco, método, resultados, discusión y limitaciones. | Borrador completo del informe |
| 15 | Redacción | Revisión con el tutor, corrección de citas (normas APA) y versión final. | Informe final |
| 16 | Presentación | Preparar la presentación y una demo en vivo del prototipo, y ensayar. | Presentación y demo del prototipo |
