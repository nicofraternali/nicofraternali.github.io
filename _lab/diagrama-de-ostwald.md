---
ref: ostwald
lang: es
title: "el diagrama de ostwald"
date: 2026-11-28
description: "Dos números de un analizador de gases, O2 y CO2, alcanzan para saber qué tan bien quema un fuego. El triángulo de Ostwald deducido a partir de un balance de moles."
---

Metés una sonda en la chimenea de una caldera y el analizador de gases te devuelve dos números: cuánto $$O_2$$ y cuánto $$CO_2$$ hay en los humos secos. Nada más, dos porcentajes. Y con solo esos dos se puede saber cuánto aire está tomando el quemador, si está desperdiciando combustible como monóxido de carbono y cuánto.

La herramienta para eso es el diagrama de Ostwald, un triángulo dibujado en el plano $$O_2$$–$$CO_2$$ donde vive cualquier combustión posible de un combustible dado. Quería entender de dónde sale en vez de leerlo de un gráfico de libro, así que acá va la deducción desde cero, sin más que contar átomos, y una versión interactiva al final.

## el combustible y el aire

Tomemos un combustible genérico

$$
C_m H_p S_r O_q N_t
$$

que quema en aire seco, que tratamos como $$O_2 + \psi N_2$$ con $$\psi = 3.76$$ (21 % de oxígeno y 79 % de nitrógeno en volumen). Combustión completa quiere decir que cada elemento termina en su forma más oxidada

$$
\begin{aligned}
C + O_2 &\longrightarrow CO_2 \\
S + O_2 &\longrightarrow SO_2 \\
H + \tfrac{1}{4} O_2 &\longrightarrow \tfrac{1}{2} H_2O
\end{aligned}
$$

El oxígeno que ya trae el combustible reduce lo que hay que pedirle al aire, y el nitrógeno no hace nada: viaja de pasajero hasta los humos. Entonces el oxígeno necesario por unidad de combustible es

$$
O_{req} = m + r + \tfrac{1}{4}p - \tfrac{1}{2}q
$$

Para sacarse de encima las fracciones, multiplicamos por cuatro y lo llamamos $$B$$

$$
B = 4 O_{req} = 4m + 4r + p - 2q
$$

$$B$$ tiene una lectura linda por sí solo: es la cantidad de electrones que el combustible entrega al oxidarse por completo. El carbono y el azufre pasan de 0 a +4, el hidrógeno de 0 a +1, y cada oxígeno que ya está en el combustible tomó dos electrones por adelantado.

El aire que acompaña a ese oxígeno, en las mismas unidades ×4 (de acá en adelante solo importan proporciones, así que el factor no molesta), es

$$
V_{air} = B (1 + \psi) = 4.76\, B
$$

## los humos, quemando perfecto

Con exactamente el aire estequiométrico, los humos secos (el analizador condensa el agua) contienen el $$CO_2$$, el $$SO_2$$, el nitrógeno del combustible y el del aire

$$
\begin{aligned}
V_{flg} &= m + r + \tfrac{t}{2} + \psi O_{req} \\
4 V_{flg} &= 4m + 4r + 2t + \psi B \\
&= (4m + 4r + 2t - B) + (1+\psi) B \\
&= \underbrace{2t + 2q - p}_{A} + V_{air}
\end{aligned}
$$

La nueva constante $$A$$ es el cambio neto de volumen de gas que aporta el propio combustible: su oxígeno y su nitrógeno suman a los humos, su hidrógeno resta, porque sale como agua y el agua condensa.

## los humos, quemando mal

Ningún quemador real lo hace exacto. Supongamos que le damos $$n$$ veces el aire estequiométrico ($$n = \lambda = 1 + e$$, con $$e$$ el exceso de aire), y que $$b$$ de los $$m$$ moles de carbono solo llegan a $$CO$$. Como el $$CO$$ usa la mitad del oxígeno que el $$CO_2$$, sobra oxígeno: $$d$$ moles de $$O_2$$ libre

$$
\begin{aligned}
C_m H_p S_r O_q N_t + n O_{req} (O_2 + \psi N_2) \longrightarrow\ & (m-b)\, CO_2 + b\, CO + d\, O_2 \\
&+ r\, SO_2 + \tfrac{p}{2} H_2O \\
&+ \left(n \psi O_{req} + \tfrac{t}{2}\right) N_2
\end{aligned}
$$

Para encontrar $$d$$ contamos átomos de oxígeno. Entran: $$q$$ del combustible y $$2nO_{req}$$ del aire. Salen: dos por cada $$CO_2$$, uno por cada $$CO$$, dos por cada $$SO_2$$, uno por cada $$H_2O$$ y dos por cada $$O_2$$ libre

$$
q + 2 n O_{req} = 2(m-b) + b + 2r + \tfrac{p}{2} + 2d
$$

Multiplicando por dos, usando $$4 n O_{req} = nB$$ y despejando

$$
\begin{aligned}
4d &= 2q + nB - 4m + 2b - 4r - p \\
&= nB - (4m + 4r + p - 2q) + 2b \\
&= B(n-1) + 2b
\end{aligned}
$$

$$
d = \tfrac{1}{4}\left( B(n-1) + 2b \right)
$$

Las dos maneras de que sobre oxígeno están ahí a la vista: demasiado aire ($$n > 1$$) o carbono que se quedó a mitad de camino ($$b > 0$$).

Sumando todos los gases secos a la salida, los $$b$$ moles de carbono cuentan una sola vez, sean $$CO$$ o $$CO_2$$

$$
\begin{aligned}
4 V_{flg} &= 4m + 4r + 4d + 4 n \psi O_{req} + 2t \\
&= 4m + 4r + 2t - B + 2b + nB(1 + \psi) \\
&= A + 2b + n V_{air}
\end{aligned}
$$

## tres coordenadas

Ahora cada concentración es simplemente moles sobre $$V_{flg}$$, y los factores cuatro se cancelan. Oxígeno en el eje horizontal, dióxido de carbono en el vertical y monóxido de carbono como tercera magnitud

$$
\begin{aligned}
x_{O_2} &= \frac{100\left(B(n-1) + 2b\right)}{A + 2b + n V_{air}} \\[4pt]
y_{CO_2} &= \frac{400\,(m-b)}{A + 2b + n V_{air}} \\[4pt]
z_{CO} &= \frac{400\, b}{A + 2b + n V_{air}}
\end{aligned}
$$

Para un combustible dado ($$A$$, $$B$$ y $$m$$ fijos) dependen solo de dos cosas: el coeficiente de aire $$n$$ y el carbono sin quemar $$b$$. Dos incógnitas, dos mediciones: por eso alcanzan los dos números del analizador.

## el triángulo

La región a la que puede llegar el combustible está limitada por tres vértices.

**Combustión perfecta**, $$n = 1$$, $$b = 0$$. Nada de oxígeno libre y el máximo $$CO_2$$ que puede dar el combustible

$$
x = 0 \qquad y = CO_{2,max} = \frac{400\, m}{A + V_{air}}
$$

**Aire puro**, $$n \to \infty$$, $$b = 0$$. Tanto aire que los productos de combustión se pierden en él: $$x \to 100B / V_{air} = 21$$, $$y \to 0$$.

**Todo el carbono a CO**, $$n = 1$$, $$b = m$$. Aire estequiométrico, pero todo el carbono se queda en $$CO$$: no hay $$CO_2$$ y queda libre la mitad del oxígeno del carbono

$$
x = \frac{200\, m}{A + 2m + V_{air}} \qquad y = 0
$$

Los lados que los unen son rectas, y también lo es cada línea de exceso de aire constante ($$n$$ fijo, $$b$$ de $$0$$ a $$m$$) y cada línea de $$CO$$ constante. No es evidente mirando las fórmulas, pero cada familia es un cociente de expresiones lineales en un único parámetro, y una función así siempre lleva ese parámetro a una recta. En las líneas de $$CO$$, fijar $$z$$ ata $$n$$ a $$b$$, y tanto $$x$$ como $$y$$ quedan lineales en $$1/b$$.

El lado de arriba, de la combustión perfecta al aire puro, es combustión completa con cada vez más aire: un quemador sano está sobre él, un poco a la derecha del vértice. El lado que baja de la combustión perfecta al vértice de $$CO$$ es aire estequiométrico con cada vez más $$CO$$. Adentro, cada punto es alguna mezcla de los dos errores.

## cómo leerlo

Elegí un combustible y pasá por encima del diagrama (o tocalo). La lectura resuelve los tres balances al revés, de $$(x, y)$$ a $$n$$, $$b$$ y $$z$$: con $$x$$ e $$y$$ fijos, las ecuaciones de arriba son lineales en $$V_{flg}$$, $$b$$ y $$n$$, así que es un sistema lineal de 3×3.

<figure class="ostwald" data-fuel="coal">
  <div class="ostwald-fuel" role="group" aria-label="Combustible">
    <span class="ostwald-presets">
      <button type="button" data-preset="methane">metano</button>
      <button type="button" data-preset="diesel">gasoil</button>
      <button type="button" data-preset="coal">carbón</button>
      <button type="button" data-preset="wood">madera seca</button>
    </span>
    <span class="ostwald-inputs">
      <label>C <input type="number" inputmode="decimal" data-el="C" min="0" max="100" step="0.1"></label>
      <label>H <input type="number" inputmode="decimal" data-el="H" min="0" max="100" step="0.1"></label>
      <label>S <input type="number" inputmode="decimal" data-el="S" min="0" max="100" step="0.1"></label>
      <label>O <input type="number" inputmode="decimal" data-el="O" min="0" max="100" step="0.1"></label>
      <label>N <input type="number" inputmode="decimal" data-el="N" min="0" max="100" step="0.1"></label>
      <span class="muted">% en peso</span>
    </span>
  </div>
  <ul class="ostwald-legend">
    <li><i class="k-complete"></i>combustión completa</li>
    <li><i class="k-stoich"></i>aire estequiométrico</li>
    <li><i class="k-excess"></i>exceso de aire, %</li>
    <li><i class="k-co"></i>CO, % vol</li>
  </ul>
  <div class="ostwald-plot">
    <svg viewBox="0 0 600 600" role="img" aria-label="Diagrama de Ostwald: CO2 en función de O2 en humos secos, con líneas de exceso de aire constante y de CO constante. Mové el puntero, o enfocalo y usá las flechas, para leer un punto."></svg>
    <div class="ostwald-tip" aria-hidden="true"></div>
  </div>
  <p class="ostwald-live visually-hidden" aria-live="polite"></p>
  <details class="ostwald-table">
    <summary>valores para este combustible</summary>
    <table><tbody></tbody></table>
  </details>
  <figcaption>Diagrama de Ostwald del combustible elegido. Pasá por encima del gráfico (o tocalo, o enfocalo y usá las flechas) para leer el coeficiente de aire, el exceso de aire y el CO en cualquier punto.</figcaption>
</figure>
<script src="{{ '/assets/js/ostwald.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>

Jugando un rato con él salen varias cosas.

El metano llega como mucho a 11.7 % de $$CO_2$$, el gasoil a 15.4 %, el carbón y la madera a alrededor de 20 %. El hidrógeno se quema a agua, que el analizador nunca ve, así que los combustibles ricos en hidrógeno dan menos $$CO_2$$ por unidad de humos. Por eso una lectura de $$CO_2$$ sola no dice nada hasta que sabés el combustible, y por eso el diagrama se dibuja para cada combustible.

La misma lectura de $$O_2$$ puede significar cosas muy distintas. Con 4 % de oxígeno, un quemador de carbón puede estar andando limpio con alrededor de 20 % de exceso de aire, o con menos aire y mucho $$CO$$: solo la lectura de $$CO_2$$ los distingue, y por eso hacen falta los dos números.

Un punto por encima de la línea de combustión completa es imposible para ese combustible: no se puede tener más $$CO_2$$ del que da la combustión completa. Si el analizador lo dice, o hay que calibrarlo o el combustible no es el que creés. Ese control cruzado es probablemente lo más útil que hace el diagrama en la práctica.

A la izquierda de la línea de aire estequiométrico el quemador se está quedando sin aire. El modelo sigue devolviendo números ahí, pero supone que todo el hidrógeno se quema, y en una llama real con falta de aire no pasa: aparecen hidrógeno, hollín y combustible sin quemar, así que esa zona hay que tomarla como una advertencia, no como una medición.

Un último detalle. La receta habitual primero convierte las fracciones en masa en una fórmula entera $$C_m H_p S_r O_q N_t$$, pero no hace falta: cada coordenada es un cociente, así que los moles en 100 g de combustible funcionan igual de bien, y la figura los usa directamente.
