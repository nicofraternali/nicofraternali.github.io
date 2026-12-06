---
ref: ostwald
lang: en
title: "the ostwald diagram"
date: 2026-11-28
description: "Two numbers from a flue-gas analyser, O2 and CO2, are enough to tell how well a fire is burning. Deriving the Ostwald triangle from a mole balance."
---

Stick a probe in the chimney of a boiler and a flue-gas analyser will give you two numbers: how much $$O_2$$ and how much $$CO_2$$ there is in the dry gas. That's it, two percentages. And yet with only those two you can tell how much air the burner is taking, whether it is wasting fuel as carbon monoxide, and how much of it.

The tool for that is the Ostwald diagram, a triangle drawn on the $$O_2$$–$$CO_2$$ plane where every possible combustion of a given fuel lives. I wanted to understand where it comes from instead of reading it off a textbook chart, so here is the derivation from scratch, with nothing more than counting atoms, and an interactive version at the end.

## the fuel and the air

Take a generic fuel

$$
C_m H_p S_r O_q N_t
$$

burning in dry air, which we treat as $$O_2 + \psi N_2$$ with $$\psi = 3.76$$ (21 % oxygen, 79 % nitrogen by volume). Complete combustion means every element ends in its most oxidised form

$$
\begin{aligned}
C + O_2 &\longrightarrow CO_2 \\
S + O_2 &\longrightarrow SO_2 \\
H + \tfrac{1}{4} O_2 &\longrightarrow \tfrac{1}{2} H_2O
\end{aligned}
$$

The oxygen already in the fuel lowers what we need from the air, and the nitrogen does nothing, it just rides along into the flue gas. So the oxygen required per unit of fuel is

$$
O_{req} = m + r + \tfrac{1}{4}p - \tfrac{1}{2}q
$$

To get rid of the fractions, multiply by four and call it $$B$$

$$
B = 4 O_{req} = 4m + 4r + p - 2q
$$

$$B$$ has a nice reading on its own: it is the number of electrons the fuel gives away when it is fully oxidised. Carbon and sulphur go from 0 to +4, hydrogen from 0 to +1, and every oxygen already in the fuel has taken two electrons in advance.

The air that comes with that oxygen, in the same ×4 units (only ratios matter from here on, so the factor is harmless), is

$$
V_{air} = B (1 + \psi) = 4.76\, B
$$

## the flue gas, burning perfectly

With exactly the stoichiometric air, the dry flue gas (water is condensed out by the analyser) holds the $$CO_2$$, the $$SO_2$$, the fuel nitrogen and the air nitrogen

$$
\begin{aligned}
V_{flg} &= m + r + \tfrac{t}{2} + \psi O_{req} \[4pt]
4 V_{flg} &= 4m + 4r + 2t + \psi B \\
&= (4m + 4r + 2t - B) + (1+\psi) B \\
&= \underbrace{2t + 2q - p}_{A} + V_{air}
\end{aligned}
$$

The new constant $$A$$ is the net change in gas volume that the fuel itself brings: its oxygen and nitrogen add to the flue gas, its hydrogen subtracts, because it leaves as water and the water condenses.

## the flue gas, burning badly

Real burners never get it exactly right. Say we feed $$n$$ times the stoichiometric air ($$n = \lambda = 1 + e$$, with $$e$$ the excess air), and that $$b$$ of the $$m$$ moles of carbon only make it to $$CO$$. Since $$CO$$ takes half the oxygen of $$CO_2$$, some oxygen is left unused, $$d$$ moles of free $$O_2$$

$$
\begin{aligned}
C_m H_p S_r O_q N_t + n O_{req} (O_2 + \psi N_2) \longrightarrow\ & (m-b)\, CO_2 + b\, CO + d\, O_2 \\
&+ r\, SO_2 + \tfrac{p}{2} H_2O \\
&+ \left(n \psi O_{req} + \tfrac{t}{2}\right) N_2
\end{aligned}
$$

To find $$d$$, count oxygen atoms. In: $$q$$ from the fuel and $$2nO_{req}$$ from the air. Out: two per $$CO_2$$, one per $$CO$$, two per $$SO_2$$, one per $$H_2O$$ and two per free $$O_2$$

$$
q + 2 n O_{req} = 2(m-b) + b + 2r + \tfrac{p}{2} + 2d
$$

Multiply by two, use $$4 n O_{req} = nB$$ and solve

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

The two ways of having oxygen left over are right there: too much air ($$n > 1$$) or carbon that stopped halfway ($$b > 0$$).

Adding up every dry gas at the outlet, the $$b$$ moles of carbon count once whether they are $$CO$$ or $$CO_2$$

$$
\begin{aligned}
4 V_{flg} &= 4m + 4r + 4d + 4 n \psi O_{req} + 2t \\
&= 4m + 4r + 2t - B + 2b + nB(1 + \psi) \\
&= A + 2b + n V_{air}
\end{aligned}
$$

## three coordinates

Now every concentration is just moles over $$V_{flg}$$, and the factors of four cancel. Oxygen on the horizontal axis, carbon dioxide on the vertical one, and carbon monoxide as a third quantity

$$
\begin{aligned}
x_{O_2} &= \frac{100\left(B(n-1) + 2b\right)}{A + 2b + n V_{air}} \\[4pt]
y_{CO_2} &= \frac{400\,(m-b)}{A + 2b + n V_{air}} \\[4pt]
z_{CO} &= \frac{400\, b}{A + 2b + n V_{air}}
\end{aligned}
$$

For a given fuel ($$A$$, $$B$$, $$m$$ fixed) these depend only on two things, the air ratio $$n$$ and the unburnt carbon $$b$$. Two unknowns, two measurements: that is why the analyser's two numbers are enough.

## the triangle

The region the fuel can reach is bounded by three corners.

**Perfect combustion**, $$n = 1$$, $$b = 0$$. No free oxygen and the highest $$CO_2$$ the fuel can produce

$$
x = 0 \qquad y = CO_{2,max} = \frac{400\, m}{A + V_{air}}
$$

**Pure air**, $$n \to \infty$$, $$b = 0$$. So much air that the combustion products vanish in it: $$x \to 100B / V_{air} = 21$$, $$y \to 0$$.

**All carbon to CO**, $$n = 1$$, $$b = m$$. Stoichiometric air, but every carbon stops at $$CO$$, so there is no $$CO_2$$ and half the carbon's oxygen is left free

$$
x = \frac{200\, m}{A + 2m + V_{air}} \qquad y = 0
$$

The sides joining them are straight lines, and so is every line of constant excess air ($$n$$ fixed, $$b$$ running from $$0$$ to $$m$$) and every line of constant $$CO$$. That is not obvious from the formulas, but each family is a ratio of expressions linear in a single parameter, and a map like that always sends a parameter to a straight line. For the $$CO$$ lines, fixing $$z$$ ties $$n$$ to $$b$$, and $$x$$ and $$y$$ both end up linear in $$1/b$$.

The top side, from perfect combustion to pure air, is complete combustion with more and more air: a healthy burner sits on it, a little to the right of the corner. The side from perfect combustion down to the $$CO$$ corner is stoichiometric air with growing amounts of $$CO$$. Inside, every point is some mix of both mistakes.

## reading it

Pick a fuel, then move over the diagram (or tap it). The readout solves the three balances backwards, from $$(x, y)$$ to $$n$$, $$b$$ and $$z$$: the equations above are linear in $$V_{flg}$$, $$b$$ and $$n$$ once $$x$$ and $$y$$ are fixed, so it is a 3×3 linear system.

<figure class="ostwald" data-fuel="coal">
  <div class="ostwald-fuel" role="group" aria-label="Fuel">
    <span class="ostwald-presets">
      <button type="button" data-preset="methane">methane</button>
      <button type="button" data-preset="diesel">diesel</button>
      <button type="button" data-preset="coal">coal</button>
      <button type="button" data-preset="wood">dry wood</button>
    </span>
    <span class="ostwald-inputs">
      <label>C <input type="number" inputmode="decimal" data-el="C" min="0" max="100" step="0.1"></label>
      <label>H <input type="number" inputmode="decimal" data-el="H" min="0" max="100" step="0.1"></label>
      <label>S <input type="number" inputmode="decimal" data-el="S" min="0" max="100" step="0.1"></label>
      <label>O <input type="number" inputmode="decimal" data-el="O" min="0" max="100" step="0.1"></label>
      <label>N <input type="number" inputmode="decimal" data-el="N" min="0" max="100" step="0.1"></label>
      <span class="muted">wt %</span>
    </span>
  </div>
  <ul class="ostwald-legend">
    <li><i class="k-complete"></i>complete combustion</li>
    <li><i class="k-stoich"></i>stoichiometric air</li>
    <li><i class="k-excess"></i>excess air, %</li>
    <li><i class="k-co"></i>CO, vol %</li>
  </ul>
  <div class="ostwald-plot">
    <svg viewBox="0 0 600 600" role="img" aria-label="Ostwald diagram: CO2 against O2 in dry flue gas, with lines of constant excess air and constant CO. Move the pointer, or focus it and use the arrow keys, to read a point."></svg>
    <div class="ostwald-tip" aria-hidden="true"></div>
  </div>
  <p class="ostwald-live visually-hidden" aria-live="polite"></p>
  <details class="ostwald-table">
    <summary>values for this fuel</summary>
    <table><tbody></tbody></table>
  </details>
  <figcaption>Ostwald diagram for the selected fuel. Move over the plot (or tap, or focus it and use the arrow keys) to read air ratio, excess air and CO at any point.</figcaption>
</figure>
<script src="{{ '/assets/js/ostwald.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>

A few things fall out of playing with it.

Methane tops out at about 11.7 % $$CO_2$$, diesel at 15.4 %, coal and wood around 20 %. Hydrogen burns to water, which the analyser never sees, so hydrogen-rich fuels make less $$CO_2$$ per unit of flue gas. That is why a $$CO_2$$ reading alone means nothing until you know the fuel, and why the diagram has to be drawn per fuel.

The same $$O_2$$ reading can mean very different things. At 4 % oxygen a coal burner could be running clean with about 20 % excess air, or with less air and a lot of $$CO$$: only the $$CO_2$$ reading tells them apart, which is exactly why you need both numbers.

A point above the complete-combustion line is impossible for that fuel: you cannot have more $$CO_2$$ than complete combustion gives. If the analyser says so, either it needs calibrating or the fuel is not what you think it is. That cross-check is probably the most useful thing the diagram does in practice.

Left of the stoichiometric-air line the burner is starving for air. The model still returns numbers there, but it assumes all the hydrogen burns, and in a real air-starved flame it does not: hydrogen, soot and unburnt fuel show up, so take that region as a warning, not a measurement.

One last detail. The usual recipe turns the mass fractions into an integer formula $$C_m H_p S_r O_q N_t$$ first, but there is no need: every coordinate is a ratio, so the moles in 100 g of fuel work just as well, and the figure uses them directly.
