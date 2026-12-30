---
ref: flow-control
lang: es
title: "control de caudal compensado"
date: 2026-12-16 12:00
description: "Un orificio fija un caudal solo para una caída de presión. Con un carrete, un resorte y dos líneas de pilotaje lo sostiene haga lo que haga la alimentación. Una válvula reguladora de caudal, cortada al medio."
---

<link rel="stylesheet" href="{{ '/assets/css/flow-control.css' | relative_url }}?v={{ site.time | date: '%s' }}">

La forma más simple de fijar qué tan rápido se mueve un cilindro hidráulico es ponerle un agujero en el camino. Si el agujero es más chico pasa menos aceite y el pistón va más lento. Toda válvula reguladora de caudal arranca ahí, con un orificio, casi siempre una aguja en un asiento cónico que se enrosca y desenrosca.

El problema es que un orificio no fija un caudal. Fija una relación entre caudal y caída de presión, y la caída no la decide el orificio: es la que le deja el resto del circuito. Si baja la presión de alimentación, o cambia la carga sobre el cilindro, cambia la caída y con ella la velocidad. Una válvula compensada lo resuelve con una pieza móvil más, y es una linda realimentación mecánica: un carrete que mide la caída en la aguja y la mantiene constante.

Esta es la primera de unas notas sobre los componentes de un circuito hidráulico, cada una armada alrededor de un modelo con el que se puede jugar. Los números son de una válvula genérica que inventé para las figuras, no de una pieza de catálogo.

## un orificio

Un orificio de arista viva cumple la misma ley que el agua que sale de un tanque. Acelerar el aceite a través de la sección angosta cuesta presión, y la ecuación de la energía entre la entrada y el chorro da

$$
Q = C_d\, A_o \sqrt{\frac{2\,\Delta p}{\rho}}
$$

con $$A_o$$ el área abierta, $$\rho$$ la densidad del aceite (870 kg/m³ acá) y $$C_d$$ un coeficiente de descarga de 0,6 a 0,7 que tiene en cuenta que el chorro se contrae después de la arista. El caudal crece con la raíz cuadrada de la caída: cuatro veces la caída da el doble de caudal.

Es fácil leer esa ecuación al revés, como si el orificio produjera la caída. No es así. La geometría fija $$C_d A_o$$, o sea cuánta caída necesita el orificio para un caudal dado; cuánta caída recibe lo decide el circuito. Nuestra aguja, levantada 1,5 mm de un asiento de 6 mm con un semiángulo de 30°, abre

$$
A_o = \pi\, d\, h \sin\alpha = 14{,}1 \ \text{mm}^2
$$

y con 200 bar encima eso son 118 l/min. Alimentá la misma válvula desde un acumulador que se va vaciando, y para cuando la alimentación bajó a 50 bar el caudal cayó a más o menos la mitad. Lo que sea que ese aceite estaba moviendo se frena al mismo ritmo.

## un segundo orificio que se mueve

La solución es poner un segundo orificio, variable, en serie con la aguja, y dejar que un carrete lo ajuste. El carrete desliza en un alojamiento. El aceite de la entrada llega a la aguja por dos entallas en V talladas en uno de sus resaltes, así que al deslizar el carrete las entallas se abren o se cierran. Llamemos $$p_m$$ a la presión entre las entallas y la aguja. Un taladro lleva $$p_m$$ a un extremo del carrete, donde empuja para cerrar las entallas. El otro extremo está en una cámara conectada a la salida, a $$p_{sal}$$, y aloja un resorte que empuja para abrirlas. El carrete deja de moverse cuando las fuerzas se equilibran:

$$
(p_m - p_{sal})\, A_s = F_s(x)
$$

Pero $$p_m - p_{sal}$$ es justo la caída en la aguja. Entonces la aguja ve siempre $$F_s / A_s$$, pase lo que pase en la entrada. Con un carrete de 16 mm, $$A_s$$ es de 201 mm², y un resorte de 141 a 181 N a lo largo de la carrera mantiene la aguja entre 7 y 9 bar. Todo lo que sobra se lo comen las entallas: si la alimentación sube el carrete las cierra un poco, si baja las abre, y el caudal por la aguja no se mueve.

<figure class="iso hy hy-valve" data-theme="dark">
  <div class="iso-plate">
    <div class="iso-plate-corners" aria-hidden="true">
      <span class="iso-plate-corner" data-corner="fig">válvula reguladora</span>
      <span class="iso-plate-corner" data-corner="title">corte A–A</span>
      <span class="iso-plate-corner" data-corner="hint">acumulador descargándose</span>
      <span class="iso-plate-corner" data-corner="readout" data-readout></span>
    </div>
    <div class="iso-stage"></div>
  </div>
  <div class="hy-controls">
    <label>alimentación <input type="range" data-ctl="pin" min="0" max="210" step="1" value="200"><output data-out="pin">200 bar</output></label>
    <label>aguja <input type="range" data-ctl="lift" min="0.3" max="2.5" step="0.01" value="1.5"><output data-out="lift">1.50 mm</output></label>
    <span class="hy-mode" role="group" aria-label="compensador">
      <button type="button" data-mode="on" aria-pressed="true">compensada</button>
      <button type="button" data-mode="locked" aria-pressed="false">carrete bloqueado abierto</button>
    </span>
    <button type="button" data-ctl="run">descargar ▸</button>
  </div>
  <ul class="hy-keys">
    <li><i style="background:#f0a63a"></i>aceite: más brillante, más presión</li>
    <li><i style="border-top:1.5px dashed #f0a63a;height:0"></i>caudal, se mueve tan rápido como Q</li>
    <li><i style="border:1px solid #fbf6ec;height:6px"></i>carrete compensador</li>
    <li>manómetros, de izquierda a derecha: entrada, entre orificios, salida</li>
  </ul>
  <figcaption>Medio corte de la válvula. El aceite entra por arriba, pasa por las entallas del carrete, después por la aguja, y sale por el racor de la derecha. La lectura da la caída en la aguja y el caudal. Sola, la figura repite la descarga de un acumulador desde 205 bar; los controles toman el mando.</figcaption>
</figure>

Dejá correr la descarga y mirá los manómetros. El de la entrada baja hasta el fondo; el del medio se queda entre 7 y 8 bar por encima del de salida; el caudal no se mueve. Toda la regulación se ve en el carrete, que a medida que baja la alimentación se va corriendo hacia su tope, empujado por el resorte, y abre las entallas para que pase el mismo caudal con menos presión detrás. Después apretá *carrete bloqueado abierto*: las entallas quedan abiertas del todo, la válvula es solo dos orificios en serie, y el caudal cae con la alimentación como caería por una aguja sola.

## la curva

El mismo modelo, graficado como caudal contra la caída total en la válvula:

<figure class="uq hy-chart">
  <svg viewBox="0 0 600 400" role="img" aria-label="Caudal por la válvula contra la caída de presión en ella: con el compensador el caudal sube hasta un nivel y queda casi plano; con el carrete bloqueado abierto sigue creciendo con la raíz cuadrada de la caída"></svg>
  <p class="uq-readout hy-chart-readout" aria-live="polite"></p>
  <div class="uq-controls">
    <label>aguja <input type="range" data-k="lift" min="0.3" max="2.5" step="0.01" value="1.5"><output data-k="lift">1.50 mm</output></label>
  </div>
  <figcaption>Caudal contra la caída en la válvula. Ámbar: compensada. Gris: la misma válvula con el carrete bloqueado abierto. Sombreado: el carrete está en su tope y no hay nada que regular. El punto sigue el punto de trabajo de la figura anterior. Pasá por encima del gráfico para leer las dos curvas.</figcaption>
</figure>

Hay tres cosas para ver.

**Hay una caída mínima.** Por debajo gana el resorte, el carrete queda en su tope con las entallas abiertas del todo, y la válvula se comporta como la bloqueada. Para regular, la aguja necesita sus 7 bar y las entallas abiertas necesitan un poco más para pasar ese caudal: unos 8,4 bar en total con la aguja a 1,5 mm. Si abrís más la aguja el mínimo sube (10,8 bar a 2,5 mm), porque ahora las entallas tienen que pasar más caudal. Debajo del mínimo la válvula no sostiene nada, y un circuito que cae por debajo pierde el control de velocidad.

**La meseta no es plana.** Desde la caída mínima hasta 200 bar el caudal sube de 22,1 a 24,2 l/min, un 9 %. Eso viene del resorte. Para comerse una caída grande el carrete tiene que cerrar las entallas, y al cerrarlas comprime el resorte, así que $$F_s$$ crece y con ella la caída en la aguja: 7 bar en el tope, 8,4 bar con 200 bar. Un resorte más blando y más largo, o un carrete de más área para la misma fuerza, la aplanan. Las válvulas reales suman un segundo efecto que el modelo deja afuera: el chorro por las entallas tira del carrete hacia el cierre, lo que compensa en parte la subida.

**Sostener el caudal cuesta energía.** Con 200 bar y 24 l/min las entallas estrangulan unos 190 bar, que son

$$
P = \Delta p \; Q = 190 \times 10^5 \ \text{Pa} \times 4{,}0 \times 10^{-4} \ \text{m}^3/\text{s} \approx 7{,}6 \ \text{kW}
$$

convertidos directamente en calor en el aceite. Una válvula compensada consigue su velocidad tirando la presión que no necesita. Para caudales chicos y uso corto está bien, y es la razón por la que los circuitos que trabajan todo el día prefieren variar la bomba.

## el símbolo

En un esquema no se ve nada de esto. La ISO 1219 dibuja la válvula como abajo: a la izquierda la versión detallada, que solo vas a ver en catálogos, y a la derecha la simplificada, que es la que usan los esquemas de circuitos.

<figure class="hy-symfig">
  <svg class="hy-sym" viewBox="0 58 640 204" role="img" aria-label="ISO 1219 symbols of the valve. Left, detailed: a normally open throttling valve whose spool is shut by the intermediate pressure and opened by a spring and the outlet pressure, in series with an adjustable orifice. Right, the simplified symbol: an adjustable orifice in a box with an arrow for pressure compensation."><path class="s-env" d="M92,70H372V252H92Z"/><path class="s-line" d="M40,150H114"/><path class="s-line" d="M176,150H253"/><path class="s-line" d="M287,150H404"/><text class="s-port" x="32" y="154" text-anchor="end">A</text><text class="s-port" x="412" y="154" text-anchor="start">B</text><rect class="s-box-acc" x="120" y="125" width="50" height="50"/><path class="s-acc" d="M114,119V181"/><path class="s-acc" d="M176,119V181"/><path class="s-line" d="M114,150H120"/><path class="s-line" d="M170,150H176"/><path class="s-acc" d="M125,150L166,150"/><path class="s-head" d="M166,150L160.12,152.77L160.12,147.23Z"/><path class="s-acc" d="M139,175L146,178.2L132,181.4L146,184.6L132,187.8L146,191L132,194.2L146,197.4L132,200.6L146,203.8L139,207"/><path class="s-acc" d="M129,207H149"/><circle class="s-dot" cx="212" cy="150" r="2.6"/><circle class="s-dot" cx="330" cy="150" r="2.6"/><path class="s-pilot" d="M212,150V96H145V125"/><path class="s-pilot" d="M330,150V226H157V175"/><path class="s-line" d="M253,141Q270,153 287,141"/><path class="s-line" d="M253,159Q270,147 287,159"/><path class="s-line" d="M255,170L285,130"/><path class="s-head" d="M285,130L283.79,135.88L279.70,132.81Z"/><text class="s-label" x="52" y="140" text-anchor="start">p<tspan class="s-sub" dy="3">in</tspan></text><text class="s-label" x="218" y="140" text-anchor="start">p<tspan class="s-sub" dy="3">m</tspan></text><text class="s-label" x="336" y="140" text-anchor="start">p<tspan class="s-sub" dy="3">out</tspan></text><path class="s-muted" d="M444,146H462"/><path class="s-muted" d="M444,154H462"/><rect class="s-box" x="520" y="117" width="66" height="66"/><path class="s-line" d="M490,150H540"/><path class="s-line" d="M566,150H616"/><path class="s-line" d="M544,142Q557,152 570,142"/><path class="s-line" d="M544,158Q557,148 570,158"/><path class="s-line" d="M545,168L569,132"/><path class="s-head" d="M569,132L568.19,137.44L564.29,134.84Z"/><path class="s-acc" d="M529,166L529,134"/><path class="s-head" d="M529,134L531.34,138.98L526.66,138.98Z"/><text class="s-port" x="482" y="154" text-anchor="end">A</text><text class="s-port" x="624" y="154" text-anchor="start">B</text></svg>
  <figcaption>La válvula en símbolos ISO 1219-1. A la izquierda, detallada: el compensador es una válvula de estrangulación normalmente abierta (las dos líneas laterales indican que puede quedarse en cualquier punto entre sus posiciones extremas), que cierra p<sub>m</sub> y abren el resorte y p<sub>sal</sub>, en serie con el orificio regulable de la aguja; las líneas de trazos son pilotajes. A la derecha, simplificada: la flecha vertical es lo único que dice "compensada".</figcaption>
</figure>

## lo que el modelo deja afuera

Es un modelo estacionario con orificios ideales, así que se pierde todo lo que pasa en el medio:

- **fuerzas de flujo.** El chorro por las entallas sale inclinado y empuja el carrete hacia el cierre. En esta válvula sería una fracción importante de la fuerza del resorte, y los diseñadores le dan forma a las entallas y al carrete para tenerla a raya.
- **el coeficiente de descarga.** No es constante. Con aberturas chicas y poco caudal el chorro es laminar y $$C_d$$ baja. Se usan agujas de arista viva porque, una vez que el flujo es turbulento, casi no dependen de la viscosidad, o sea de la temperatura.
- **dinámica.** El carrete tiene masa, las cámaras tienen aceite compresible y el alojamiento tiene rozamiento. Un compensador real tarda unos milisegundos en reaccionar, puede pasarse después de un escalón de presión y tiene algo de histéresis. La figura, en cambio, lleva el carrete suavemente a su nueva posición.
- **fugas.** El juego entre carrete y alojamiento deja pasar un poco de aceite de la entrada a la salida, y eso pesa con reglajes de caudal muy bajos.

Ninguno cambia la idea, y la idea es lo que sirve: medir la caída que te importa y dejar que un resorte y un carrete la sostengan.

<script src="{{ '/assets/js/flow-control.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>
