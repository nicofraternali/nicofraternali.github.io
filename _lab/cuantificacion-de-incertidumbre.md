---
ref: uq
lang: es
title: "cuantificación de incertidumbre"
date: 2026-11-28 12:00
description: "Un resorte, un amortiguador y muchos dados. Propagar un factor de amortiguamiento incierto a una respuesta en frecuencia con Monte Carlo, y después identificarlo a partir de mediciones con ruido."
---

A los modelos de ingeniería les encantan los números exactos: esta viga tiene rigidez $$k$$, ese amortiguador tiene coeficiente $$c$$. Las piezas reales no vienen con números exactos. Las propiedades del material varían de lote a lote, las uniones agregan amortiguamiento que nadie modeló, y cada sensor suma su propio ruido encima. La cuantificación de incertidumbre es la costumbre de tomarse eso en serio: tratar los parámetros que no conocés como variables aleatorias, y preguntarse qué le hace eso a las respuestas que te importan.

Estas notas siguen un libro corto de Daniel Alves Castello y Thiago Gamboa Ritto, *Quantificação de incerteza e estimação de parâmetros em dinâmica estrutural*, que construye todo a partir de ejemplos computacionales en MATLAB. Recorrí la teoría y pasé los ejemplos a Python; los notebooks están en [GitHub](https://github.com/nicofraternali/Uncertainty-Quantification). Acá va la versión condensada, con los dos ejemplos principales corriendo en la página.

## la receta

El libro plantea todo como un ciclo de seis pasos:

1. **modelo determinista.** Escribir la física y elegir de qué parámetros no estás seguro.
2. **modelo estocástico.** Darle a cada uno de esos parámetros una distribución de probabilidad. Una mala elección acá da una mala respuesta después, por más cuidadoso que sea el resto.
3. **propagación.** Obtener la distribución de las salidas. Hay teoremas que relacionan la densidad de salida con la de entrada, pero rara vez dan algo calculable, así que en la práctica esto significa Monte Carlo.
4. **identificación.** Usar mediciones para estimar los parámetros.
5. **análisis.** Usar el modelo estocástico: envolventes, confiabilidad, diseño robusto.
6. **actualización.** Cuando llegan datos nuevos, revisar las distribuciones (normalmente con Bayes) y dar otra vuelta.

Los dos ejemplos de abajo son los pasos 3 y 4 sobre el sistema dinámico más simple que existe.

## para entrar en calor: un resorte

Antes de que algo se mueva, un ensayo estático. Empujás un resorte, medís el desplazamiento $$d$$ y la fuerza $$F$$, y suponés la ley de Hooke. El sensor de fuerza tiene ruido, así que lo que realmente registrás es

$$
F^{exp}_i = k\, d_i + \nu_i \qquad \nu_i \sim N(0, \sigma_\nu^2)
$$

Mínimos cuadrados elige el $$k$$ que minimiza $$\sum (F^{exp}_i - k d_i)^2$$. Igualando la derivada a cero queda

$$
\hat{k} = \frac{\mathbf{d}^T \mathbf{F}^{exp}}{\mathbf{d}^T \mathbf{d}}
$$

Eso es una estimación puntual, un único número, y es fácil quedarse ahí. Pero si reemplazás $$\mathbf{F}^{exp}$$ por el modelo y mirás lo que sale

$$
\hat{k} = k + \frac{\mathbf{d}^T \boldsymbol{\nu}}{\mathbf{d}^T \mathbf{d}}
\qquad\Longrightarrow\qquad
\hat{k} \sim N\!\left(k,\ \frac{\sigma_\nu^2}{\mathbf{d}^T \mathbf{d}}\right)
$$

La estimación es ella misma una variable aleatoria. Es insesgada, y su dispersión se achica con $$\mathbf{d}^T\mathbf{d}$$: más puntos, o puntos con desplazamientos más grandes, la acotan mejor. Con los números del notebook ($$k = 10$$, cinco puntos en $$d = 1 \dots 5$$, $$\sigma_\nu = 4$$) el desvío estándar de $$\hat{k}$$ es $$4/\sqrt{55} \approx 0.54$$. Una corrida dio $$\hat{k} = 9.09$$, que parece un mal ajuste hasta que ves que está bien dentro de esa dispersión. Tenelo en mente, vuelve al final.

## el oscilador

Ahora una masa con un resorte y un amortiguador, el modelo de un grado de libertad que está detrás de una cantidad sorprendente de dinámica estructural

$$
m\ddot{x} + c\dot{x} + kx = f(t)
$$

Aplicando la transformada de Fourier, las derivadas se vuelven potencias de $$j\omega$$, así que el cociente entre desplazamiento y fuerza en cada frecuencia, la función de respuesta en frecuencia, es

$$
H(\omega) = \frac{\tilde{x}(\omega)}{\tilde{f}(\omega)} = \frac{1}{k - m\omega^2 + j c\omega}
= \frac{1}{m}\,\frac{1}{\omega_n^2 - \omega^2 + 2 j \zeta \omega_n \omega}
$$

con frecuencia natural $$\omega_n = \sqrt{k/m}$$ y factor de amortiguamiento $$\zeta = c / (2 m \omega_n)$$. Su módulo tiene un pico cerca de $$\omega_n$$, y la altura del pico la fija casi por completo el amortiguamiento: justo en $$\omega = \omega_n$$, $$|H| = 1/(2\zeta k)$$.

El amortiguamiento es el parámetro que peor conocemos. La rigidez y la masa se pueden calcular de los planos; el amortiguamiento sale del rozamiento en las uniones, de la histéresis del material y del aire, y casi siempre se estima a ojo. Así que fijamos $$m = 1$$ y $$\omega_n = 8$$ rad/s, y decimos que lo único que sabemos del factor de amortiguamiento es que está entre 5 % y 20 %

$$
\Xi \sim U(0.05,\ 0.20)
\qquad
H(\omega, \Xi) = \frac{1}{m}\,\frac{1}{\omega_n^2 - \omega^2 + 2 j \Xi\, \omega_n \omega}
$$

Ahora $$H$$ es una función aleatoria: una curva por cada valor de $$\Xi$$.

## propagarlo

Monte Carlo es la herramienta más bruta que funciona: sacar $$N$$ muestras $$\zeta_1 \dots \zeta_N$$ de la distribución, calcular la respuesta de cada una y tratar la pila de curvas como una muestra de la salida aleatoria. Las medias se aproximan con promedios,

$$
\mathbb{E}\big[\,|H(\omega)|\,\big] \approx \frac{1}{N}\sum_{i=1}^{N} |H(\omega, \zeta_i)|
$$

y una envolvente que contiene el 98 % de las respuestas son los percentiles 1 y 99 en cada frecuencia.

<figure class="uq uq-mc">
  <svg viewBox="0 0 600 420" role="img" aria-label="Módulo de la respuesta en frecuencia de un oscilador de un grado de libertad para muchos factores de amortiguamiento aleatorios, con la envolvente del 98 por ciento y la respuesta media"></svg>
  <p class="uq-readout" aria-live="polite"></p>
  <div class="uq-controls">
    <label>ζ mín <input type="range" data-k="zmin" min="0.01" max="0.40" step="0.01" value="0.05"><output data-k="zmin"></output></label>
    <label>ζ máx <input type="range" data-k="zmax" min="0.01" max="0.40" step="0.01" value="0.20"><output data-k="zmax"></output></label>
    <span>muestras</span>
    <button type="button" data-n="10" aria-pressed="false">10</button>
    <button type="button" data-n="40" aria-pressed="true">40</button>
    <button type="button" data-n="400" aria-pressed="false">400</button>
    <button type="button" data-n="4000" aria-pressed="false">4000</button>
    <button type="button" data-act="resample">sortear de nuevo</button>
  </div>
  <figcaption>Propagación por Monte Carlo de ζ ~ U(ζ mín, ζ máx) a |H(ω)|. Gris: muestras individuales. Ámbar: envolvente del 98 %. Trazos: respuesta media. Blanco fino: la respuesta con el ζ medio. Pasá por encima del gráfico para leer una frecuencia.</figcaption>
</figure>
<script src="{{ '/assets/js/uq.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>

Lo que dice la figura es más útil que cualquier curva sola.

Por debajo de unos 6 rad/s la envolvente es una cinta fina. El sistema ahí es casi estático, el resorte hace todo el trabajo, y no conocer el amortiguamiento casi no importa: a 6 rad/s toda la banda va de 0.030 a 0.035 m/N. Cerca de la resonancia es al revés. El pico va de 0.039 m/N con 20 % de amortiguamiento a 0.156 m/N con 5 %, un factor de cuatro. Si tus cargas están bien por debajo de $$\omega_n$$, podés dejar de preocuparte por el amortiguamiento. Si pueden llegar a ella, el amortiguamiento que estimaste decide la respuesta.

La media en trazos y la curva blanca fina no son lo mismo. La blanca es la respuesta del amortiguamiento promedio, la de trazos es el promedio de las respuestas, y en el pico la segunda es claramente más alta: alrededor de 0.072 contra 0.0625 m/N. El pico va como $$1/\zeta$$, que es convexa, así que las muestras con poco amortiguamiento tiran el promedio para arriba más de lo que las de mucho amortiguamiento lo tiran para abajo. Meter el parámetro medio en el modelo no da el comportamiento medio, y ese es el mejor argumento para hacer la propagación.

Probá con 10 muestras y apretá *sortear de nuevo* varias veces: la envolvente salta. La estimación de Monte Carlo también es una cantidad aleatoria, su error cae como $$1/\sqrt{N}$$, y los percentiles en las colas necesitan muchas más muestras que la media.

## identificarlo de vuelta

Hasta acá el modelo se alimentó a sí mismo. El paso 4 va en el otro sentido: dadas mediciones del sistema real, encontrar el amortiguamiento. El libro arma mediciones sintéticas tomando la respuesta real, con $$\zeta = 0.125$$, y multiplicando cada punto por un error independiente del 15 %

$$
H^{exp}(\omega_r) = |H(\zeta, \omega_r)|\,(1 + 0.15\,\nu_r) \qquad \nu_r \sim N(0, 1)
$$

y después busca el amortiguamiento que deja al modelo más cerca de los datos

$$
\hat{\zeta} = \arg\min_{\zeta} \sum_{r=1}^{N} \Big( H^{exp}(\omega_r) - |H(\zeta, \omega_r)| \Big)^2
$$

Esta vez el modelo no es lineal en el parámetro, así que no hay una fórmula cerrada como la de $$\hat{k}$$. La herramienta habitual es Levenberg–Marquardt. Con los residuos $$r_i(\zeta)$$ y sus derivadas $$J_i = \partial |H(\omega_i)| / \partial \zeta$$, cada iteración da el paso

$$
\delta\zeta = -\frac{\sum J_i r_i}{(1 + \lambda)\sum J_i^2}
$$

Con $$\lambda$$ cerca de cero es un paso de Gauss–Newton, que converge rápido cuando estás cerca. Con $$\lambda$$ grande se vuelve un paso corto en la dirección del gradiente, que es seguro cuando estás lejos. Después de cada paso, si el error bajó, $$\lambda$$ se divide por diez; si subió, el paso se descarta y $$\lambda$$ se multiplica por diez. La figura hace exactamente eso, arrancando de $$\zeta_0 = 0.05$$, igual que el notebook (que llama a `least_squares` de SciPy con `method='lm'`).

<figure class="uq uq-id">
  <svg viewBox="0 0 600 560" role="img" aria-label="Mediciones con ruido de la respuesta en frecuencia con las curvas real e identificada, y un histograma del factor de amortiguamiento identificado en ensayos repetidos"></svg>
  <p class="uq-readout" aria-live="polite"></p>
  <p class="uq-stats"></p>
  <div class="uq-controls">
    <label>ruido <input type="range" data-k="noise" min="0" max="40" step="1" value="15"><output data-k="noise"></output></label>
    <span>puntos</span>
    <button type="button" data-pts="21" aria-pressed="false">21</button>
    <button type="button" data-pts="101" aria-pressed="true">101</button>
    <button type="button" data-pts="401" aria-pressed="false">401</button>
    <button type="button" data-act="once">medir de nuevo</button>
    <button type="button" data-act="many">medir 100 veces</button>
  </div>
  <figcaption>Identificación de ζ por Levenberg–Marquardt. Arriba: un ensayo, mediciones en gris. Abajo: ζ̂ de todos los ensayos hasta ahora, en el mismo rango que la distribución a priori de la figura anterior; la línea de trazos es el valor real.</figcaption>
</figure>

Un ensayo da una curva que cae casi encima de la real, y es tentador dar el amortiguamiento por identificado y seguir. Apretá *medir 100 veces* y vuelve el ejemplo del resorte. Con 101 puntos y 15 % de ruido, $$\hat{\zeta}$$ cae alrededor de 0.125 con un desvío estándar de unos 0.006, más o menos 5 %. Es mucho más angosto que el 0.05 a 0.20 del que partimos, pero sigue siendo una distribución y no un número. Más puntos la achican, más ruido la ensancha, y con 21 puntos y 40 % de ruido se desparrama por casi todo el rango original y empieza a correrse para arriba: pocos puntos cerca del pico, con ruido multiplicativo ahí, es una mala combinación.

Ahí se cierra el ciclo. La dispersión de $$\hat{\zeta}$$ es justo lo que pide el paso 2: una distribución mejor informada para volver a meter en la propagación. Hacer esa actualización como corresponde, combinando lo que creíamos antes con lo que dicen los datos, es el trabajo del teorema de Bayes en el paso 6.
