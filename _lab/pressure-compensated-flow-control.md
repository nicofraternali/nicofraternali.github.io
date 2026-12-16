---
ref: flow-control
lang: en
title: "pressure-compensated flow control"
date: 2026-12-16 12:00
description: "An orifice sets a flow only for one pressure drop. Add a spool, a spring and two pilot lines and it holds the flow whatever the supply does. A hydraulic flow control valve, cut in half."
---

<link rel="stylesheet" href="{{ '/assets/css/flow-control.css' | relative_url }}?v={{ site.time | date: '%s' }}">

The simplest way to set how fast a hydraulic cylinder moves is to put a hole in its way. Make the hole smaller and less oil gets through, so the piston goes slower. Every flow control valve starts there, with an orifice, usually a needle in a conical seat that you screw in and out.

The trouble is that an orifice doesn't set a flow. It sets a relation between flow and pressure drop, and the pressure drop is not up to the orifice. It's whatever the rest of the circuit leaves across it. If the supply pressure falls, or the load on the cylinder changes, the drop changes and so does the speed. A pressure-compensated valve fixes that with one more moving part, and it's a nice piece of mechanical feedback: a spool that measures the drop across the needle and keeps it constant.

This is the first of a few notes on the components of a hydraulic circuit, each one built around a model you can play with. The numbers belong to a generic valve I made up for the figures, not to any real catalogue part.

## an orifice

A sharp-edged orifice obeys the same law as water out of a tank. Accelerating the oil through the narrow section costs pressure, and the energy equation between the inlet and the jet gives

$$
Q = C_d\, A_o \sqrt{\frac{2\,\Delta p}{\rho}}
$$

with $$A_o$$ the open area, $$\rho$$ the oil density (870 kg/m³ here) and $$C_d$$ a discharge coefficient around 0.6 to 0.7 that accounts for the jet contracting after the edge. The flow grows with the square root of the drop, so four times the drop gives twice the flow.

It's easy to read that equation the wrong way round, as if the orifice produced the drop. It doesn't. The geometry fixes $$C_d A_o$$, which is how much drop the orifice needs for a given flow; the circuit decides how much drop it actually gets. Our needle, lifted 1.5 mm off a 6 mm seat with a 30° half-angle, opens

$$
A_o = \pi\, d\, h \sin\alpha = 14.1 \ \text{mm}^2
$$

and with 200 bar across it that is 118 L/min. Feed the same valve from an accumulator that is emptying, and by the time the supply has fallen to 50 bar the flow is down to about half. Whatever that oil was moving slows down in step.

## a second orifice that moves

The fix is to put a second, variable orifice in series with the needle and let a spool adjust it. The spool slides in a bore. Oil from the inlet reaches the needle through two V-notches cut in one of its lands, so sliding the spool opens or closes the notches. Call the pressure between the notches and the needle $$p_m$$. A drilling brings $$p_m$$ to one end of the spool, where it pushes the notches shut. The other end sits in a chamber connected to the outlet, at $$p_{out}$$, and holds a spring that pushes them open. The spool stops moving when the forces balance:

$$
(p_m - p_{out})\, A_s = F_s(x)
$$

But $$p_m - p_{out}$$ is exactly the drop across the needle. So the needle always sees $$F_s / A_s$$, whatever happens at the inlet. With a 16 mm spool, $$A_s$$ is 201 mm², and a spring of 141 to 181 N over the stroke holds the needle at 7 to 9 bar. Everything above that is eaten by the notches: if the supply rises the spool closes them a little, if it falls it opens them, and the flow through the needle stays put.

<figure class="iso hy hy-valve" data-theme="dark">
  <div class="iso-plate">
    <div class="iso-plate-corners" aria-hidden="true">
      <span class="iso-plate-corner" data-corner="fig">flow control valve</span>
      <span class="iso-plate-corner" data-corner="title">section A–A</span>
      <span class="iso-plate-corner" data-corner="hint">accumulator discharging</span>
      <span class="iso-plate-corner" data-corner="readout" data-readout></span>
    </div>
    <div class="iso-stage"></div>
  </div>
  <div class="hy-controls">
    <label>supply <input type="range" data-ctl="pin" min="0" max="210" step="1" value="200"><output data-out="pin">200 bar</output></label>
    <label>needle <input type="range" data-ctl="lift" min="0.3" max="2.5" step="0.01" value="1.5"><output data-out="lift">1.50 mm</output></label>
    <span class="hy-mode" role="group" aria-label="compensator">
      <button type="button" data-mode="on" aria-pressed="true">compensated</button>
      <button type="button" data-mode="locked" aria-pressed="false">spool locked open</button>
    </span>
    <button type="button" data-ctl="run">discharge ▸</button>
  </div>
  <ul class="hy-keys">
    <li><i style="background:#f0a63a"></i>oil: brighter is higher pressure</li>
    <li><i style="border-top:1.5px dashed #f0a63a;height:0"></i>flow, moving as fast as Q</li>
    <li><i style="border:1px solid #fbf6ec;height:6px"></i>compensator spool</li>
    <li>gauges, left to right: inlet, between the orifices, outlet</li>
  </ul>
  <figcaption>Half section through the valve. Oil comes in at the top, passes the spool's notches, then the needle, and leaves through the fitting on the right. The readout gives the drop across the needle and the flow. On its own the figure replays an accumulator discharging from 205 bar; the sliders take over.</figcaption>
</figure>

Let the discharge run and watch the gauges. The inlet one falls all the way down; the middle one stays 7 to 8 bar above the outlet; the flow doesn't move. All the regulating shows up in the spool, which drifts towards its stop as the supply drops, pushed by the spring, opening the notches to let the same flow through with less pressure behind it. Then press *spool locked open*: the notches stay fully open, the valve is just two orifices in series, and the flow falls with the supply like it would through a bare needle.

## the curve

The same model, plotted as flow against the total drop across the valve:

<figure class="uq hy-chart">
  <div class="uq-controls">
    <label>needle <input type="range" data-k="lift" min="0.3" max="2.5" step="0.01" value="1.5"><output data-k="lift">1.50 mm</output></label>
  </div>
  <svg viewBox="0 0 600 400" role="img" aria-label="Flow through the valve against the pressure drop across it: with the compensator the flow rises to a level and stays nearly flat; with the spool locked open it keeps growing with the square root of the drop"></svg>
  <p class="uq-readout hy-chart-readout" aria-live="polite"></p>
  <figcaption>Flow against the drop across the valve. Amber: compensated. Grey: the same valve with the spool locked open. Shaded: the spool is on its stop and there is nothing to regulate. The dot follows the operating point of the previous figure. Move over the plot to read both curves.</figcaption>
</figure>

There are three things to see in it.

**There is a minimum drop.** Below it the spring wins, the spool sits on its stop with the notches wide open, and the valve behaves like the locked one. To regulate, the needle needs its 7 bar and the open notches need a bit more to pass that flow, about 8.4 bar in total with the needle at 1.5 mm. Open the needle further and the minimum goes up (10.8 bar at 2.5 mm), because the notches now have more flow to pass. Below the minimum the valve can't hold anything, and a circuit that drops under it loses its speed control.

**The plateau is not flat.** From the minimum drop to 200 bar the flow rises from 22.1 to 24.2 L/min, about 9 %. That comes from the spring. To eat a large drop the spool has to close the notches, and closing them compresses the spring, so $$F_s$$ grows and with it the drop across the needle: 7 bar at the stop, 8.4 bar at 200 bar. A softer, longer spring, or a bigger spool area for the same force, makes it flatter. Real valves add a second effect the model leaves out: the jet through the notches pulls the spool shut, which partly offsets the rise.

**Holding the flow costs energy.** At 200 bar and 24 L/min the notches throttle about 190 bar of it, which is

$$
P = \Delta p \; Q = 190 \times 10^5 \ \text{Pa} \times 4.0 \times 10^{-4} \ \text{m}^3/\text{s} \approx 7.6 \ \text{kW}
$$

turned straight into heat in the oil. A compensated valve gets its speed by throwing away the pressure it doesn't need. That's fine for small flows and short duty, and it's the reason circuits that run all day prefer to vary the pump instead.

## the symbol

In a circuit drawing none of this is visible. ISO 1219 draws the valve as below: the detailed version on the left, which you will only see in catalogues, and the simplified one on the right, which is what circuit diagrams use.

<figure class="hy-symfig">
  <svg class="hy-sym" viewBox="0 58 640 204" role="img" aria-label="ISO 1219 symbols of the valve. Left, detailed: a normally open throttling valve whose spool is shut by the intermediate pressure and opened by a spring and the outlet pressure, in series with an adjustable orifice. Right, the simplified symbol: an adjustable orifice in a box with an arrow for pressure compensation."><path class="s-env" d="M92,70H372V252H92Z"/><path class="s-line" d="M40,150H114"/><path class="s-line" d="M176,150H253"/><path class="s-line" d="M287,150H404"/><text class="s-port" x="32" y="154" text-anchor="end">A</text><text class="s-port" x="412" y="154" text-anchor="start">B</text><rect class="s-box-acc" x="120" y="125" width="50" height="50"/><path class="s-acc" d="M114,119V181"/><path class="s-acc" d="M176,119V181"/><path class="s-line" d="M114,150H120"/><path class="s-line" d="M170,150H176"/><path class="s-acc" d="M125,150L166,150"/><path class="s-head" d="M166,150L160.12,152.77L160.12,147.23Z"/><path class="s-acc" d="M139,175L146,178.2L132,181.4L146,184.6L132,187.8L146,191L132,194.2L146,197.4L132,200.6L146,203.8L139,207"/><path class="s-acc" d="M129,207H149"/><circle class="s-dot" cx="212" cy="150" r="2.6"/><circle class="s-dot" cx="330" cy="150" r="2.6"/><path class="s-pilot" d="M212,150V96H145V125"/><path class="s-pilot" d="M330,150V226H157V175"/><path class="s-line" d="M253,141Q270,153 287,141"/><path class="s-line" d="M253,159Q270,147 287,159"/><path class="s-line" d="M255,170L285,130"/><path class="s-head" d="M285,130L283.79,135.88L279.70,132.81Z"/><text class="s-label" x="52" y="140" text-anchor="start">p<tspan class="s-sub" dy="3">in</tspan></text><text class="s-label" x="218" y="140" text-anchor="start">p<tspan class="s-sub" dy="3">m</tspan></text><text class="s-label" x="336" y="140" text-anchor="start">p<tspan class="s-sub" dy="3">out</tspan></text><path class="s-muted" d="M444,146H462"/><path class="s-muted" d="M444,154H462"/><rect class="s-box" x="520" y="117" width="66" height="66"/><path class="s-line" d="M490,150H540"/><path class="s-line" d="M566,150H616"/><path class="s-line" d="M544,142Q557,152 570,142"/><path class="s-line" d="M544,158Q557,148 570,158"/><path class="s-line" d="M545,168L569,132"/><path class="s-head" d="M569,132L568.19,137.44L564.29,134.84Z"/><path class="s-acc" d="M529,166L529,134"/><path class="s-head" d="M529,134L531.34,138.98L526.66,138.98Z"/><text class="s-port" x="482" y="154" text-anchor="end">A</text><text class="s-port" x="624" y="154" text-anchor="start">B</text></svg>
  <figcaption>The valve in ISO 1219-1 symbols. Left, detailed: the compensator is a normally open throttling valve (the two side lines mean it can stop anywhere between its end positions), shut by p<sub>m</sub> and opened by the spring and p<sub>out</sub>, in series with the adjustable orifice of the needle; dashed lines are pilot lines. Right, simplified: the vertical arrow is all that says "compensated".</figcaption>
</figure>

## what the model leaves out

It's a steady-state model with ideal orifices, so it misses everything that happens in between:

- **flow forces.** The jet through the notches leaves at an angle and pushes back on the spool, towards closing. In this valve it would be a sizeable fraction of the spring force, and designers shape the notches and the spool to keep it in check.
- **the discharge coefficient.** It isn't constant. At small openings and low flow the jet is laminar and $$C_d$$ drops. Sharp-edged needles are used because, once the flow is turbulent, they are almost insensitive to viscosity, which means to temperature.
- **dynamics.** The spool has mass, the chambers have compressible oil in them, and the bore has friction. A real compensator takes a few milliseconds to react, can overshoot after a step in pressure, and has some hysteresis. The figure eases the spool to its new position instead.
- **leakage.** The clearance between spool and bore leaks a little from inlet to outlet, which matters at very low flow settings.

None of them changes the idea, and the idea is the useful part: measure the drop you care about, and let a spring and a spool hold it.

<script src="{{ '/assets/js/flow-control.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>
