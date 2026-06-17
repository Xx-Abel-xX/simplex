# PROYECTO FINAL - MÉTODO SIMPLEX

## Información General

| Campo | Detalle |
|---|---|
| **Materia** | Métodos Numéricos |
| **Docente** | Ing. Gianella Peredo Luis Antonio |
| **Gestión** | 1-2026 |
| **Grupo** | 10 |

## Integrantes

| Nombre | Carnet |
|---|---|
| Mateo Peña Romero | 224028685 |
| Abel Olivera Flores | 224028456 |
| Milton Flores Morales | 224027417 |
| Jordi Rodríguez Mariaca | 223044091 |
| Flor Stefany Sala Soruco | 222048468 |
| Shecid Vilches Rodriguez | — |

---

## Contenido del Proyecto

---

### 1. Introducción

En el ámbito de la ingeniería, la economía y la administración, es frecuente enfrentarse a problemas donde se necesita optimizar el uso de recursos limitados. Ya sea maximizar ganancias, minimizar costos o aprovechar al máximo materiales disponibles, estos problemas comparten una estructura matemática común que puede resolverse de forma sistemática.

La **programación lineal** es la rama de las matemáticas que se encarga de modelar y resolver este tipo de problemas, y el **Método Simplex**, desarrollado por George Dantzig en 1947, es el algoritmo más utilizado y reconocido para encontrar soluciones óptimas dentro de este campo.

El presente proyecto tiene como finalidad estudiar el Método Simplex desde su fundamento teórico hasta su aplicación práctica mediante un ejemplo resuelto paso a paso. Se busca comprender no solo *cómo* funciona el algoritmo, sino también *por qué* funciona y cuál es su relevancia en la resolución de problemas reales de optimización.

El documento está organizado de la siguiente manera: primero se presentan los antecedentes históricos del método, luego se explica qué es y cómo funciona, después se plantea y resuelve un problema concreto, y finalmente se analiza la importancia del Método Simplex en el contexto actual.

---

### 2. Antecedentes

Los orígenes de la optimización matemática se remontan a los trabajos de **Leonid Kantorovich**, un matemático soviético que en 1939 formuló algunos de los primeros problemas de programación lineal aplicados a la planificación de la producción industrial. Sin embargo, su trabajo permaneció en gran parte desconocido fuera de la Unión Soviética durante varios años.

Fue en **1947** cuando **George Bernard Dantzig**, matemático estadounidense que trabajaba para la Fuerza Aérea de los Estados Unidos, desarrolló formalmente el **Método Simplex** como una herramienta para resolver problemas de asignación de recursos y planificación logística militar. El contexto de la posguerra (Segunda Guerra Mundial) exigía métodos eficientes para optimizar el transporte, la distribución de suministros y la asignación de personal, lo que motivó directamente la creación del algoritmo.

Dantzig no solo propuso el método, sino que demostró que era capaz de resolver de manera eficiente problemas con cientos de variables y restricciones, algo que en aquella época resultaba extraordinario. Su trabajo fue publicado formalmente y rápidamente adoptado en ámbitos como la economía, la industria y la investigación de operaciones.

En **1975**, Leonid Kantorovich recibió el **Premio Nobel de Economía** (compartido con Tjalling Koopmans) por sus contribuciones a la teoría de la asignación óptima de recursos, validando la importancia de la programación lineal a nivel mundial.

Desde entonces, el Método Simplex ha sido la base de innumerables avances en optimización. Aunque han surgido algoritmos alternativos — como el **método del punto interior** propuesto por Narendra Karmarkar en 1984 — el Simplex sigue siendo el método más utilizado en la práctica debido a su eficiencia y versatilidad en la mayoría de los casos reales.


---

### 3. ¿Qué es el Método Simplex?

El **Método Simplex** es un algoritmo matemático iterativo utilizado para resolver problemas de programación lineal. Su propósito principal es encontrar la solución óptima (el valor máximo o mínimo) de una **función objetivo** lineal, sujeta a un conjunto de restricciones que también se expresan como ecuaciones o inecuaciones lineales.

Conceptualmente, el método funciona bajo una base geométrica muy sólida:
1. **Región Factible:** Las restricciones definen un área geométrica (un polígono en dos dimensiones o un poliedro en dimensiones mayores) que contiene todas las soluciones posibles que cumplen con las reglas del problema.
2. **Los Vértices (Puntos Esquina):** La teoría matemática de la programación lineal demuestra que, si existe una solución óptima, esta se encontrará necesariamente en uno de los **vértices** (esquinas) de la región factible.
3. **Búsqueda Iterativa:** En lugar de probar todos los infinitos puntos de la región factible, el algoritmo Simplex se ubica en un vértice inicial (generalmente el origen o punto cero) y se mueve sistemáticamente a lo largo de las aristas del poliedro hacia vértices vecinos que mejoren el valor de la función objetivo. Este proceso se repite iterativamente hasta que se alcanza un vértice del cual ya no es posible moverse a otro mejor. Ese vértice representa la **solución óptima**.

---

### 4. Funcionamiento del Método Simplex

El algoritmo Simplex es un procedimiento iterativo que requiere que el problema esté en un formato estandarizado y que los signos y criterios se definan rigurosamente según el tipo de optimización (Maximización o Minimización) y el tipo de restricciones ($\le$, $\ge$, o $=$).

#### A. Estandarización de Restricciones Mixtas
Para aplicar el método simplex, todas las inecuaciones deben transformarse en ecuaciones de igualdad mediante la adición de variables auxiliares:

1. **Restricciones de tipo $\le$ (Menor o igual):** Representan límites de recursos. Se agrega una **variable de holgura** ($s_i \ge 0$) que representa la cantidad de recurso no utilizada.
   $$Ax \le B \implies Ax + s_i = B$$
2. **Restricciones de tipo $\ge$ (Mayor o igual):** Representan requisitos mínimos. Se resta una **variable de exceso** ($e_i \ge 0$) que mide el excedente sobre el mínimo. Sin embargo, para poder iniciar el algoritmo con una base factible, se debe sumar además una **variable artificial** ($a_i \ge 0$).
   $$Ax \ge B \implies Ax - e_i + a_i = B$$
3. **Restricciones de tipo $=$ (Igualdad):** Al no haber holgura ni exceso posible, se suma directamente una **variable artificial** ($a_i \ge 0$) para forzar matemáticamente una base inicial factible.
   $$Ax = B \implies Ax + a_i = B$$

*Nota:* Las variables artificiales ($a_i$) no tienen significado real en el problema original; son trucos matemáticos para arrancar el algoritmo y deben valer **cero** al final del proceso para que la solución sea válida.

---

#### B. El Método de la Gran M (Penalización de Variables Artificiales)
Para forzar a que las variables artificiales salgan de la solución final, se les aplica una penalización masiva en la función objetivo usando un número positivo extremadamente grande llamado **$M$**:
* **En Maximización:** Se penalizan restando el término en la función objetivo:
  $$\text{Maximizar } Z = \sum c_j x_j - M \sum a_i$$
* **En Minimización:** Se penalizan sumando el término en la función objetivo (para inflar el costo si no se eliminan):
  $$\text{Minimizar } Z = \sum c_j x_j + M \sum a_i$$

##### El "Paso de Preparación" en la Tabla Simplex
Dado que las variables artificiales ($a_i$) inician en la base de soluciones, la teoría del Simplex exige que sus coeficientes en la fila $Z$ de la tabla inicial sean estrictamente **cero**. Sin embargo, al igualar la función objetivo a cero, estas variables quedan inicialmente con coeficientes $+M$ o $-M$. 

Para limpiarlas de forma sistemática usando operaciones de fila antes de comenzar las iteraciones, aplicamos la siguiente regla:
* **Si el coeficiente de $a_i$ en la fila $Z$ es $-M$:** Sumamos a la fila $Z$ la fila de la restricción donde se encuentra $a_i$ multiplicada por $M$:
  $$\text{Nueva Fila } Z = \text{Fila } Z + M \times (\text{Fila } a_i)$$
* **Si el coeficiente de $a_i$ en la fila $Z$ es $+M$:** Restamos a la fila $Z$ la fila de la restricción donde se encuentra $a_i$ multiplicada por $M$:
  $$\text{Nueva Fila } Z = \text{Fila } Z - M \times (\text{Fila } a_i)$$


---

#### C. Comparativa de Criterios: Maximización vs. Minimización (Dos Formularios Directos)

Para evitar la confusión de tener que transformar signos a mitad del proceso, en este trabajo utilizaremos **dos formularios directos** independientes: uno diseñado exclusivamente para problemas de **Maximización** y otro diseñado exclusivamente para problemas de **Minimización**.

Las reglas de decisión para cada formulario se resumen en la siguiente tabla comparativa:

| Criterio | Maximización Directa | Minimización Directa |
|---|---|---|
| **Ecuación de $Z$ a igualar a $0$** | $Z - \sum c_j x_j + M \sum a_i = 0$ | $Z - \sum c_j x_j - M \sum a_i = 0$ |
| **Paso de preparación (Eliminación de $a_i$)** | Restar la fila de la variable artificial multiplicada por $M$ en la fila de $Z$ ($\text{Fila } Z - M \times \text{Fila } a_i$) | Sumar la fila de la variable artificial multiplicada por $M$ en la fila de $Z$ ($\text{Fila } Z + M \times \text{Fila } a_i$) |
| **Elección de columna pivote (Variable de Entrada)** | La variable con el coeficiente **más negativo** en la fila de $Z$. | La variable con el coeficiente **más positivo** en la fila de $Z$. |
| **Elección de fila pivote (Variable de Salida)** | Menor cociente positivo de: $\frac{\text{Solución}}{\text{Elemento de la col. pivote} > 0}$ | Menor cociente positivo de: $\frac{\text{Solución}}{\text{Elemento de la col. pivote} > 0}$ |
| **Criterio de parada (Solución Óptima)** | Cuando **no quedan coeficientes negativos** en la fila de $Z$ (todos son $\ge 0$). | Cuando **no quedan coeficientes positivos** en la fila de $Z$ (todos son $\le 0$). |

De esta manera, cada tipo de problema se resuelve usando su propio conjunto de reglas de principio a fin, lo que permite observar la diferencia analítica real entre optimizar ganancias y optimizar costos.


---

### 5. Planteamiento del Problema

Para ilustrar de forma exhaustiva el funcionamiento del Método Simplex ante restricciones mixtas ($\le$ y $\ge$) y optimización de costos, planteamos un problema clásico de **mezcla de compuestos químicos (minimización)** en la industria agrícola.

**Enunciado del problema:**
Una empresa de fertilizantes desea preparar diariamente un lote de abono de alta calidad combinando dos Compuestos Químicos: **Compuesto A** ($x_1$) y **Compuesto B** ($x_2$). Cada kilogramo del Compuesto A tiene un costo de **\$3 USD**, mientras que cada kilogramo del Compuesto B cuesta **\$8 USD**.

El abono final debe cumplir con las siguientes especificaciones operativas y de calidad:
1. **Requerimiento Mínimo de Nitrógeno ($\ge$):** El lote preparado debe contener **al menos 8 unidades de Nitrógeno**. Se sabe que cada kg de Compuesto A aporta 1 unidad de Nitrógeno y cada kg de Compuesto B aporta 1 unidad de Nitrógeno.
2. **Capacidad Máxima del Mezclador ($\le$):** Por limitaciones técnicas del equipo mezclador de la planta, el volumen ocupado por los compuestos no puede exceder las **12 unidades de capacidad**. Cada kg del Compuesto A ocupa 2 unidades de capacidad y cada kg del Compuesto B ocupa 1 unidad.

La empresa desea determinar la cantidad óptima en kg de cada compuesto químico a mezclar diariamente de modo que se cumplan las especificaciones técnicas al **menor costo posible**.

#### 5.1 Función Objetivo
La función representa el costo total diario ($Z$) que se busca minimizar:
$$\text{Minimizar } Z = 3x_1 + 8x_2$$

#### 5.2 Restricciones
El modelo matemático queda determinado por las siguientes restricciones técnicas y físicas:
* **Restricción de Calidad (Nitrógeno mínimo):**
  $$x_1 + x_2 \ge 8$$
* **Restricción de Capacidad (Volumen máximo del mezclador):**
  $$2x_1 + x_2 \le 12$$
* **Restricciones de No Negatividad:**
  $$x_1 \ge 0, \quad x_2 \ge 0$$

### 6. Ejemplos de Aplicación y Comparación (Minimización vs. Maximización)

Para contrastar el comportamiento del algoritmo, a continuación resolveremos dos casos diferenciados del mismo sistema básico. 

El **Caso A** representa el escenario planteado inicialmente de **Minimización con restricciones mixtas** (que requiere variables artificiales y penalización con el método de la Gran M). El **Caso B** representa el escenario alternativo de **Maximización con restricciones estándar de menor o igual ($\le$)**, el cual se resuelve de manera mucho más directa usando el Simplex estándar (sin variables artificiales).

---

#### 6.1 Caso A: Minimización con Restricciones Mixtas (Método de la Gran M - Directo)

Para resolver este modelo de minimización con restricciones mixtas, aplicaremos el **Método de la Gran M** resolviendo el problema de forma **directa** bajo las reglas de minimización (sin cambiar el signo de la función objetivo).

##### Paso 1: Conversión a la Forma Estándar
1. **Restricción de Nitrógeno ($\ge$):** Se resta una variable de exceso ($s_1$) y se suma una variable artificial ($a_1$):
   $$x_1 + x_2 - s_1 + a_1 = 8$$
2. **Restricción de Capacidad ($\le$):** Se suma una variable de holgura ($s_2$):
   $$2x_1 + x_2 + s_2 = 12$$
3. **Función Objetivo con Penalización:** Penalizamos la variable artificial $a_1$ sumando el término $+Ma_1$ (donde $M$ es un número infinitamente grande y positivo):
   $$\text{Minimizar } Z = 3x_1 + 8x_2 + Ma_1$$

##### Paso 2: Igualación de la Función Objetivo a Cero
Igualamos la función objetivo a cero trasladando todas las variables con coeficiente al lado izquierdo:
$$Z - 3x_1 - 8x_2 - Ma_1 = 0$$

##### Paso 3: Construcción de la Tabla Pre-Inicial
Antes de comenzar, colocamos todos los coeficientes del modelo en la tabla. Las variables básicas que inician en la solución son $a_1$ (de la primera restricción) y $s_2$ (de la segunda restricción).

| Base | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $a_1$ | Solución (RHS) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$Z$** | -3 | -8 | 0 | 0 | $-M$ | 0 |
| **$a_1$** | 1 | 1 | -1 | 0 | 1 | 8 |
| **$s_2$** | 2 | 1 | 0 | 1 | 0 | 12 |

---

##### Paso 4: Paso de Preparación (Hacer cero el coeficiente de $a_1$ en la fila de $Z$)
Por regla del Simplex, toda variable que está en la base (en este caso, la variable artificial $a_1$) debe tener un coeficiente de **cero** en la fila de la función objetivo ($Z$). Como en la tabla pre-inicial su coeficiente es $-M$, debemos "limpiar" esa columna.

Para lograrlo de forma sistemática en la tabla, aplicamos la siguiente operación de fila antes de iniciar la primera iteración:
$$\text{Nueva Fila } Z = \text{Fila } Z \text{ (Anterior)} + M \times (\text{Fila } a_1)$$

Realizamos la operación celda por celda:
* **Columna $x_1$:** $-3 + M(1) = M - 3$
* **Columna $x_2$:** $-8 + M(1) = M - 8$
* **Columna $s_1$:** $0 + M(-1) = -M$
* **Columna $s_2$:** $0 + M(0) = 0$
* **Columna $a_1$:** $-M + M(1) = 0$ *(¡Logramos hacerla cero!)*
* **Columna Solución:** $0 + M(8) = 8M$

---

##### Paso 5: Tabla Simplex Inicial (Iteración 0)
Colocamos la nueva fila de $Z$ calculada en el paso anterior. Esta es la tabla formal con la que arranca el algoritmo Simplex:

| Base | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $a_1$ | Solución (RHS) | Operación / Razón |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$Z$** | $M-3$ | $M-8$ | $-M$ | 0 | 0 | $8M$ | Fila objetivo |
| **$a_1$** | 1 | 1 | -1 | 0 | 1 | 8 | $8 / 1 = 8$ |
| **$s_2$** | 2 | 1 | 0 | 1 | 0 | 12 | $12 / 2 = 6$ (Fila Pivote) |


* **Variable de entrada:** Bajo las reglas de **Minimización Directa**, seleccionamos la variable con el coeficiente **más positivo** en la fila de $Z$. Como $M$ es positivo y enorme, $M-3$ es mayor que $M-8$. Por lo tanto, entra **$x_1$** (Columna Pivote).
* **Variable de salida:** Evaluamos los cocientes de la columna Solución entre los coeficientes de la columna de $x_1$:
  * Para $a_1$: $8 / 1 = 8$
  * Para $s_2$: $12 / 2 = 6$
  * El menor cociente positivo es $6$, por lo que sale **$s_2$** (Fila Pivote).
* **Elemento Pivote:** La intersección es **2**.

##### Paso 6: Primera Iteración (Iteración 1)
1. **Convertir el pivote en 1:** Dividimos la fila de $s_2$ entre $2$. La variable $x_1$ ingresa a la base.
   $$\text{Nueva Fila } x_1 = [1, 0.5, 0, 0.5, 0, 6]$$
2. **Hacer cero la columna de $x_1$ en las demás filas:**
   * **Fila $a_1$:** Le restamos la nueva fila de $x_1$ multiplicada por $1$.
     $$\text{Nueva Fila } a_1 = [1, 1, -1, 0, 1, 8] - 1 \times [1, 0.5, 0, 0.5, 0, 6] = [0, 0.5, -1, -0.5, 1, 2]$$
   * **Fila $Z$:** Le restamos la nueva fila de $x_1$ multiplicada por $(M-3)$.
     $$\text{Nueva Fila } Z = [M-3, M-8, -M, 0, 0, 8M] - (M-3) \times [1, 0.5, 0, 0.5, 0, 6]$$
     $$\text{Nueva Fila } Z = [0, 0.5M-6.5, -M, 1.5-0.5M, 0, 2M+18]$$

> 💡 **Nota Práctica para el Examen (Cálculo con M en Papel):**
> No necesitas hacer factorizaciones complejas en papel. Simplex con la Gran M se calcula aplicando la fórmula de Gauss-Jordan por separado para los coeficientes de $M$ y para los números constantes:
> 
> * **Ejemplo para la columna $x_2$:** Queremos hacer $(M-8) - (M-3) \times 0.5$.
>   1. *Operamos solo las $M$:* $1M - (1M \times 0.5) = 0.5M$
>   2. *Operamos solo los números:* $-8 - (-3 \times 0.5) = -8 + 1.5 = -6.5$
>   3. *Juntamos los resultados:* **$0.5M - 6.5$**
> 
> * **Ejemplo para la columna Solución (RHS):** Queremos hacer $8M - (M-3) \times 6$.
>   1. *Operamos solo las $M$:* $8M - (1M \times 6) = 2M$
>   2. *Operamos solo los números:* $0 - (-3 \times 6) = +18$
>   3. *Juntamos los resultados:* **$2M + 18$**


Armamos la tabla para la **Iteración 1**:

| Base | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $a_1$ | Solución (RHS) | Operación / Razón |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$Z$** | 0 | $0.5M-6.5$ | $-M$ | $1.5-0.5M$ | 0 | $2M+18$ | Fila objetivo |
| **$a_1$** | 0 | 0.5 | -1 | -0.5 | 1 | 2 | $2 / 0.5 = 4$ (Fila Pivote) |
| **$x_1$** | 1 | 0.5 | 0 | 0.5 | 0 | 6 | $6 / 0.5 = 12$ |

* **Variable de entrada:** El único coeficiente positivo en la fila de $Z$ es $0.5M-6.5$ (ya que $-M$ y $1.5-0.5M$ son negativos). Por lo tanto, entra **$x_2$** (Nueva Columna Pivote).
* **Variable de salida:** Calculamos los cocientes:
  * Para $a_1$: $2 / 0.5 = 4$
  * Para $x_1$: $6 / 0.5 = 12$
  * El menor cociente positivo es $4$, por lo que sale **$a_1$** (Fila Pivote).
* **Elemento Pivote:** La intersección es **0.5**.

##### Paso 7: Segunda Iteración (Iteración 2 - Tabla Final)
1. **Convertir el pivote en 1:** Dividimos la fila de $a_1$ entre $0.5$ (multiplicamos por 2). La variable $x_2$ entra a la base.
   $$\text{Nueva Fila } x_2 = [0, 1, -2, -1, 2, 4]$$
2. **Hacer cero la columna de $x_2$ en las demás filas:**
   * **Fila $x_1$:** Le restamos la nueva fila de $x_2$ multiplicada por $0.5$.
     $$\text{Nueva Fila } x_1 = [1, 0.5, 0, 0.5, 0, 6] - 0.5 \times [0, 1, -2, -1, 2, 4] = [1, 0, 1, 1, -1, 4]$$
   * **Fila $Z$:** Le restamos la nueva fila de $x_2$ multiplicada por $(0.5M-6.5)$.
     $$\text{Nueva Fila } Z = [0, 0.5M-6.5, -M, 1.5-0.5M, 0, 2M+18] - (0.5M-6.5) \times [0, 1, -2, -1, 2, 4]$$
     $$\text{Nueva Fila } Z = [0, 0, -13, -5, 13-M, 44]$$

Construimos la tabla correspondiente a la **Iteración 2**:

| Base | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $a_1$ | Solución (RHS) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$Z$** | 0 | 0 | -13 | -5 | $13-M$ | 44 |
| **$x_2$** | 0 | 1 | -2 | -1 | 2 | 4 |
| **$x_1$** | 1 | 0 | 1 | 1 | -1 | 4 |

##### Paso 8: Interpretación de los Resultados Óptimos
Bajo la regla de parada de **Minimización Directa**, el algoritmo se detiene cuando **no quedan coeficientes positivos** en la fila de $Z$. Como los coeficientes son $0$, $0$, $-13$, $-5$, e $13-M$ (todos menores o iguales a cero), se ha alcanzado la **solución óptima**.

* **Variables de Decisión:**
  * **$x_1 = 4 \text{ kg}$** (Cantidad diaria del Compuesto A)
  * **$x_2 = 4 \text{ kg}$** (Cantidad diaria del Compuesto B)
* **Costo Mínimo Óptimo:**
  * Se lee directamente de la columna Solución de la fila $Z$:
    * $Z = 44 \text{ USD}$ (Costo mínimo diario del fertilizante)

* **Variables de Holgura y Exceso:**
  * $s_1 = 0$: Significa que el nutriente Nitrógeno cumple exactamente con el mínimo requerido ($4\text{ kg} + 4\text{ kg} = 8$ unidades).
  * $s_2 = 0$: Significa que la capacidad del equipo mezclador se ocupó exactamente al máximo ($2 \times 4\text{ kg} + 4\text{ kg} = 12$ unidades).
  * $a_1 = 0$: La variable artificial fue totalmente eliminada de la base, lo que garantiza que la solución es factible y físicamente válida.


---

#### 6.2 Caso B: Maximización del mismo Sistema (Método Simplex Estándar)

Para ver la diferencia operativa frente a la minimización y el uso de la Gran M, planteamos ahora un caso de **Maximización** utilizando los mismos coeficientes, pero asumiendo restricciones tradicionales de tipo menor o igual ($\le$), las cuales no requieren variables artificiales ni penalizaciones complejas.

**Modelo Matemático:**
* **Función Objetivo:** Maximizar $Z = 3x_1 + 8x_2$
* **Restricciones:**
  $$x_1 + x_2 \le 8$$
  $$2x_1 + x_2 \le 12$$
  $$x_1, x_2 \ge 0$$

##### Paso 1: Conversión a la Forma Estándar
Al ser restricciones puramente de tipo $\le$, solo agregamos variables de holgura estándar ($s_1$ y $s_2$) para convertirlas en igualdades:
* Restricción 1: $x_1 + x_2 + s_1 = 8$
* Restricción 2: $2x_1 + x_2 + s_2 = 12$
* Función Objetivo (igualada a cero): $Z - 3x_1 - 8x_2 = 0$

##### Paso 2: Tabla Simplex Inicial (Iteración 0)
Las variables básicas iniciales en la base son simplemente las variables de holgura ($s_1$ y $s_2$).

| Base | $x_1$ | $x_2$ | $s_1$ | $s_2$ | Solución (RHS) | Operación / Razón |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$Z$** | -3 | -8 | 0 | 0 | 0 | Fila objetivo |
| **$s_1$** | 1 | 1 | 1 | 0 | 8 | $8 / 1 = 8$ (Fila Pivote) |
| **$s_2$** | 2 | 1 | 0 | 1 | 12 | $12 / 1 = 12$ |

* **Variable de entrada:** Seleccionamos el coeficiente **más negativo** en la fila de $Z$, que es **-8**, correspondiente a **$x_2$** (Columna Pivote).
* **Variable de salida:** Dividimos la columna de Solución entre la columna de $x_2$:
  * Para $s_1$: $8 / 1 = 8$
  * Para $s_2$: $12 / 1 = 12$
  * El menor cociente positivo es $8$, por lo que **$s_1$** sale de la base (Fila Pivote).
* **Elemento Pivote:** La intersección es **1**.

##### Paso 3: Operaciones de Pivoteo y Primera Iteración (Iteración 1 - Tabla Final)
1. **Convertir el pivote en 1:** Como el elemento pivote ya es $1$, la fila de la variable entrante $x_2$ se queda exactamente igual:
   $$\text{Nueva Fila } x_2 = [1, 1, 1, 0, 8]$$
2. **Hacer cero la columna de $x_2$ en las demás filas:**
   * **Fila $s_2$:** Le restamos la nueva fila de $x_2$ multiplicada por $1$.
     $$\text{Nueva Fila } s_2 = [2, 1, 0, 1, 12] - 1 \times [1, 1, 1, 0, 8] = [1, 0, -1, 1, 4]$$
   * **Fila $Z$:** Le sumamos la nueva fila de $x_2$ multiplicada por $8$ (para neutralizar el $-8$).
     $$\text{Nueva Fila } Z = [-3, -8, 0, 0, 0] + 8 \times [1, 1, 1, 0, 8] = [5, 0, 8, 0, 64]$$

Construimos la tabla correspondiente a la **Iteración 1**:

| Base | $x_1$ | $x_2$ | $s_1$ | $s_2$ | Solución (RHS) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **$Z$** | 5 | 0 | 8 | 0 | 64 |
| **$x_2$** | 1 | 1 | 1 | 0 | 8 |
| **$s_2$** | 1 | 0 | -1 | 1 | 4 |

##### Paso 4: Interpretación de los Resultados Óptimos en Maximización
Como todos los coeficientes de las variables en la fila de $Z$ son no negativos ($5 \ge 0$, $8 \ge 0$), se ha alcanzado la **solución óptima** en **tan solo una iteración**.

* **Resultados:**
  * **$x_1 = 0 \text{ kg}$** (No conviene producir nada del Compuesto A).
  * **$x_2 = 8 \text{ kg}$** (Se producen 8 kg del Compuesto B).
  * **$Z = 64 \text{ USD}$** (Máximo beneficio o valor de Z).
* **Variables de Holgura:**
  * $s_1 = 0$: La primera restricción está al límite de uso ($0 + 8 = 8$).
  * $s_2 = 4$: Restan 4 unidades del segundo recurso que no se utilizaron en el mezclador ($2 \times 0 + 8 + 4 = 12$).

---

#### 6.3 Resumen de Diferencias Clave entre Casos
Esta comparación evidencia de forma directa el impacto del tipo de optimización y las restricciones en el algoritmo:
1. **Sin variables artificiales (Maximización estándar $\le$):** El origen $(0,0)$ es un punto de inicio factible para arrancar el algoritmo. Solo se requieren variables de holgura ($s_i$). El problema es sencillo, requiere tablas con menos columnas y se resolvió en **1 iteración**.
2. **Con restricciones mixtas (Minimización $\ge$):** El origen $(0,0)$ no es factible (viola el mínimo $x_1+x_2 \ge 8$). Se introducen variables artificiales ($a_i$) para crear un punto de arranque alternativo, obligando al uso de penalizaciones como la **Gran M**. Requiere pasos adicionales para limpiar la fila $Z$ y el álgebra es más laboriosa. Se resolvió en **2 iteraciones**.

---


### 7. Importancia del Método Simplex

La importancia del Método Simplex radica en que revolucionó la toma de decisiones estratégicas en las organizaciones. Permitió pasar de decisiones intuitivas ("a ojo de buen cubero") a decisiones basadas en optimización matemática rigurosa. Actualmente, es el núcleo de muchos sistemas de planificación de recursos empresariales (ERP) y software de optimización logística, financiera y de cadenas de suministro.

A continuación, se detallan las principales **ventajas** y **desventajas** de este método:

#### Ventajas
* **Eficiencia Práctica Sobresaliente:** Aunque teóricamente puede requerir muchas operaciones, en el mundo real el algoritmo es sumamente veloz. Por lo general, encuentra la solución en un rango de entre $2m$ y $3m$ iteraciones (donde $m$ es el número de restricciones).
* **Análisis de Sensibilidad (Precios Sombra):** La tabla final de resultados no solo indica cuánto producir, sino que también revela el "precio sombra" (valor dual) de los recursos. Esto le permite a un administrador saber con exactitud cuánto aumentaría la ganancia si se consiguiera una unidad extra de madera o mano de obra, facilitando la toma de decisiones de inversión.
* **Facilidad de Implementación Computacional:** Al basarse en operaciones matriciales sistemáticas de Gauss-Jordan, es un algoritmo muy fácil de programar en computadoras y hojas de cálculo (como Microsoft Excel Solver).
* **Versatilidad Industrial:** Es aplicable en una cantidad inmensa de sectores: asignación de portafolios financieros, dietas de bajo costo en ganadería, mezcla de combustibles en refinerías, rutas de transporte de mercancías, entre otros.

#### Desventajas
* **Complejidad Teórica del Peor Caso:** En 1972, Klee y Minty demostraron que existen problemas específicos (casos patológicos) donde el Método Simplex se ve obligado a recorrer absolutamente todos los vértices de la región factible, lo que resulta en un tiempo de ejecución exponencial ($O(2^n)$).
* **Fenómeno del Ciclado (Degeneración):** Si existen empates al calcular los cocientes para elegir la variable de salida, es posible que el algoritmo entre en un bucle infinito (ciclado) volviendo siempre a la misma base de variables. Aunque existen métodos para evitarlo (como la Regla de Bland), requiere cuidado en su programación.
* **Rigidez de Linealidad:** Requiere de manera obligatoria que tanto la función objetivo como las restricciones sean estrictamente lineales (proporcionales y aditivas). Si hay economías de escala no lineales o rendimientos marginales decrecientes (curvas), el Simplex no funciona y debe recurrirse a la Programación No Lineal.


---

### 8. Conclusión

El desarrollo de este proyecto ha permitido profundizar en el estudio del **Método Simplex** y comprender su valor práctico y teórico dentro de los métodos numéricos y la optimización lineal. A partir del análisis realizado, podemos extraer las siguientes conclusiones clave:

1. **Resolución Científica de Problemas:** El Método Simplex ofrece una alternativa formal y matemática para resolver problemas complejos de toma de decisiones, superando métodos intuitivos o de "ensayo y error" que son ineficientes cuando el número de variables y restricciones aumenta.
2. **Resultados del Caso de Estudio:** A través del problema de la mezcla de fertilizantes, se demostró analíticamente que la combinación óptima para minimizar los costos a **\$44 USD** diarios consiste en mezclar exactamente **4 kg del Compuesto A y 4 kg del Compuesto B**. El algoritmo demostró de forma exacta cómo la distribución de recursos (volumen del mezclador y requerimiento de nitrógeno) llega a su límite de capacidad (holguras iguales a cero), garantizando el máximo rendimiento del proceso con el menor costo posible.
3. **Relevancia del Análisis Dual:** El método no solo provee la solución del problema directo, sino que los coeficientes finales en la fila del objetivo para las variables auxiliares (cuyos valores absolutos son 13 y 5 respectivamente) actúan como precios sombra. Esto nos indica que si la norma de calidad permitiera reducir el mínimo de Nitrógeno en 1 unidad, el costo diario disminuiría en \$13 USD; y si se ampliara la capacidad de la mezcladora en 1 unidad de volumen, el costo de producción caería en \$5 USD. Esta es una información gerencial invaluable para decidir sobre ampliaciones físicas o cambios de especificaciones de producto.
4. **Vigencia del Algoritmo:** A pesar de haber sido desarrollado hace más de 70 años, el Simplex sigue siendo una herramienta vigente y robusta. Su diseño algorítmico simple y repetitivo lo hace idóneo para su procesamiento computacional rápido, facilitando la resolución de modelos industriales a gran escala.


---

### Bibliografía

Para la elaboración de este documento y el sustento teórico del algoritmo, se consultaron las siguientes fuentes de referencia:

1. **Hillier, F. S., & Lieberman, G. J. (2010).** *Introducción a la Investigación de Operaciones* (9.ª ed.). México D.F., México: McGraw-Hill.
2. **Taha, H. A. (2012).** *Investigación de Operaciones* (9.ª ed.). Naucalpan de Juárez, México: Pearson Educación.
3. **Winston, W. L. (2005).** *Investigación de Operaciones: Algoritmos y aplicaciones* (4.ª ed.). México D.F., México: Cengage Learning.
4. **Dantzig, G. B. (1998).** *Linear Programming and Extensions*. Princeton University Press.


---

### Anexo

#### A. Verificación Geométrica (Método Gráfico)
Dado que el modelo matemático tiene solo dos variables de decisión ($x_1$ y $x_2$), podemos graficar la región factible en un plano bidimensional para constatar geométricamente el resultado analítico obtenido con el Método Simplex:

1. **Restricción 1 (Calidad):** $x_1 + x_2 \ge 8$
   * La frontera es la recta $x_1 + x_2 = 8$, que cruza los puntos $(8,0)$ y $(0,8)$.
   * Al ser de tipo $\ge$, la región factible se encuentra **arriba y a la derecha** de esta recta.
2. **Restricción 2 (Capacidad):** $2x_1 + x_2 \le 12$
   * La frontera es la recta $2x_1 + x_2 = 12$, que cruza los puntos $(6,0)$ y $(0,12)$.
   * Al ser de tipo $\le$, la región factible se encuentra **abajo y a la izquierda** de esta recta.
3. **No Negatividad:** $x_1, x_2 \ge 0$. Esto restringe la solución al primer cuadrante del plano cartesiano.

**Determinación de los Vértices de la Región Factible:**
Al graficar ambas rectas e intersectar sus áreas, se forma un área cerrada triangular delimitada por tres vértices principales:
* **Vértice A:** $(0, 12)$ (Intersección de la recta de capacidad con el eje $x_2$).
* **Vértice B:** $(0, 8)$ (Intersección de la recta de calidad con el eje $x_2$).
* **Vértice C:** $(4, 4)$ (Intersección de ambas rectas limitantes). Se calcula resolviendo el sistema:
  $$\begin{cases} 2x_1 + x_2 = 12 \\ x_1 + x_2 = 8 \end{cases} \implies x_1 = 4, \quad x_2 = 4$$

**Evaluación de la Función Objetivo ($Z = 3x_1 + 8x_2$):**
Evaluamos el costo en cada uno de los vértices factibles candidatos:
* Para el **Vértice A $(0, 12)$**: $Z = 3(0) + 8(12) = 96$ USD
* Para el **Vértice B $(0, 8)$**: $Z = 3(0) + 8(8) = 64$ USD
* Para el **Vértice C $(4, 4)$**: $Z = 3(4) + 8(4) = 12 + 32 = 44$ USD (Mínimo Costo)


*Conclusión Gráfica:* El punto de intersección $(4,4)$ representa efectivamente la solución óptima del problema de minimización, coincidiendo exactamente con la solución matricial arrojada por la iteración final del Método Simplex.

---

#### B. Código de Verificación en Python
Podemos automatizar la resolución de este problema utilizando el lenguaje de programación Python y la librería científica `scipy.optimize`. El siguiente script permite resolver y corroborar el resultado obtenido:

```python
from scipy.optimize import linprog

# 1. Coeficientes de la función objetivo a minimizar Z = 3*x1 + 8*x2
c = [3, 8]

# 2. Coeficientes de restricciones del tipo <= (menor o igual)
# Restricción 2: 2*x1 + 1*x2 <= 12
A_ub = [[2, 1]]
b_ub = [12]

# 3. Coeficientes de restricciones del tipo >= (mayor o igual)
# linprog por defecto trabaja con <=. Para x1 + x2 >= 8 multiplicamos por -1
# -1*x1 - 1*x2 <= -8
A_ub.append([-1, -1])
b_ub.append(-8)

# 4. Límites de no negatividad para las variables (x1 >= 0, x2 >= 0)
x1_bounds = (0, None)
x2_bounds = (0, None)

# 5. Resolver el problema lineal usando el método HiGHS (simplex de alta eficiencia)
resultado = linprog(c, A_ub=A_ub, b_ub=b_ub, bounds=[x1_bounds, x2_bounds], method='highs')

# 6. Imprimir los resultados en pantalla
if resultado.success:
    print("¡Optimización Exitosa!")
    print(f"Compuesto A (x1) a mezclar: {resultado.x[0]:.2f} kg")
    print(f"Compuesto B (x2) a mezclar: {resultado.x[1]:.2f} kg")
    print(f"Costo Mínimo diario total Z: ${resultado.fun:.2f} USD")
else:
    print("No se encontró una solución factible:", resultado.message)
```

