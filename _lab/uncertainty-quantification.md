---
ref: uq
lang: en
title: "uncertainty quantification"
date: 2026-11-28 12:00
description: "A spring, a damper and a lot of dice. Propagating an uncertain damping ratio through a frequency response with Monte Carlo, then identifying it back from noisy measurements."
---

Engineering models love exact numbers: this beam has stiffness $$k$$, that damper has coefficient $$c$$. Real parts don't come with exact numbers. Material properties scatter from batch to batch, joints add damping nobody modelled, and every sensor adds its own noise on top. Uncertainty quantification is the habit of taking that seriously: treat the parameters you don't know as random variables, and ask what that does to the answers you care about.

These notes follow a short book by Daniel Alves Castello and Thiago Gamboa Ritto, *Quantificação de incerteza e estimação de parâmetros em dinâmica estrutural*, which builds everything from computational examples in MATLAB. I went through the theory and translated the examples to Python; the notebooks are on [GitHub](https://github.com/nicofraternali/Uncertainty-Quantification). Here is the condensed version, with the two main examples running in the page.

## the recipe

The book frames the whole thing as a loop with six steps:

1. **deterministic model.** Write the physics, and pick which parameters you are unsure about.
2. **stochastic model.** Give each of those parameters a probability distribution. A bad choice here gives a bad answer later, however careful the rest is.
3. **propagation.** Work out the distribution of the outputs. There are theorems that relate the output density to the input one, but they rarely give anything you can compute, so in practice this means Monte Carlo.
4. **identification.** Use measurements to estimate the parameters.
5. **analysis.** Use the stochastic model: envelopes, reliability, robust design.
6. **update.** When new data arrives, revise the distributions (usually with Bayes) and go round again.

The two examples below are steps 3 and 4 on the simplest dynamic system there is.

## a warm-up: one spring

Before anything moves, take a static test. Push on a spring, measure displacement $$d$$ and force $$F$$, and assume Hooke's law. The force sensor is noisy, so what you actually record is

$$
F^{exp}_i = k\, d_i + \nu_i \qquad \nu_i \sim N(0, \sigma_\nu^2)
$$

Least squares picks the $$k$$ that minimises $$\sum (F^{exp}_i - k d_i)^2$$. Setting the derivative to zero gives

$$
\hat{k} = \frac{\mathbf{d}^T \mathbf{F}^{exp}}{\mathbf{d}^T \mathbf{d}}
$$

That is a point estimate, a single number, and it is easy to stop there. But substitute the model for $$\mathbf{F}^{exp}$$ and look at what comes out

$$
\hat{k} = k + \frac{\mathbf{d}^T \boldsymbol{\nu}}{\mathbf{d}^T \mathbf{d}}
\qquad\Longrightarrow\qquad
\hat{k} \sim N\!\left(k,\ \frac{\sigma_\nu^2}{\mathbf{d}^T \mathbf{d}}\right)
$$

The estimate is itself a random variable. It is unbiased, and its spread shrinks with $$\mathbf{d}^T\mathbf{d}$$, so more points, or points at larger displacements, pin it down better. With the notebook's numbers ($$k = 10$$, five points at $$d = 1 \dots 5$$, $$\sigma_\nu = 4$$) the standard deviation of $$\hat{k}$$ is $$4/\sqrt{55} \approx 0.54$$. One run gave $$\hat{k} = 9.09$$, which looks like a poor fit until you see it is well inside that spread. Keep that in mind, it comes back at the end.

## the oscillator

Now a mass on a spring with a damper, the one-degree-of-freedom model behind a surprising amount of structural dynamics

$$
m\ddot{x} + c\dot{x} + kx = f(t)
$$

Fourier-transform it and the derivatives turn into powers of $$j\omega$$, so the ratio between displacement and force at each frequency, the frequency response function, is

$$
H(\omega) = \frac{\tilde{x}(\omega)}{\tilde{f}(\omega)} = \frac{1}{k - m\omega^2 + j c\omega}
= \frac{1}{m}\,\frac{1}{\omega_n^2 - \omega^2 + 2 j \zeta \omega_n \omega}
$$

with natural frequency $$\omega_n = \sqrt{k/m}$$ and damping ratio $$\zeta = c / (2 m \omega_n)$$. Its magnitude peaks near $$\omega_n$$, and the height of the peak is set almost entirely by the damping: at $$\omega = \omega_n$$ exactly, $$|H| = 1/(2\zeta k)$$.

Damping is the parameter we know worst. Stiffness and mass can be computed from drawings; damping comes from friction in joints, material hysteresis and air, and is usually guessed. So we fix $$m = 1$$ and $$\omega_n = 8$$ rad/s, and say all we know about the damping ratio is that it lies between 5 % and 20 %

$$
\Xi \sim U(0.05,\ 0.20)
\qquad
H(\omega, \Xi) = \frac{1}{m}\,\frac{1}{\omega_n^2 - \omega^2 + 2 j \Xi\, \omega_n \omega}
$$

Now $$H$$ is a random function: one curve per value of $$\Xi$$.

## propagating it

Monte Carlo is the bluntest tool that works: draw $$N$$ samples $$\zeta_1 \dots \zeta_N$$ from the distribution, compute the response for each, and treat the pile of curves as a sample of the random output. Means are approximated by averages,

$$
\mathbb{E}\big[\,|H(\omega)|\,\big] \approx \frac{1}{N}\sum_{i=1}^{N} |H(\omega, \zeta_i)|
$$

and an envelope that holds 98 % of the responses is the 1st and 99th percentiles at each frequency.

<figure class="uq uq-mc">
  <div class="uq-controls">
    <label>ζ min <input type="range" data-k="zmin" min="0.01" max="0.40" step="0.01" value="0.05"><output data-k="zmin"></output></label>
    <label>ζ max <input type="range" data-k="zmax" min="0.01" max="0.40" step="0.01" value="0.20"><output data-k="zmax"></output></label>
    <span>samples</span>
    <button type="button" data-n="10" aria-pressed="false">10</button>
    <button type="button" data-n="40" aria-pressed="true">40</button>
    <button type="button" data-n="400" aria-pressed="false">400</button>
    <button type="button" data-n="4000" aria-pressed="false">4000</button>
    <button type="button" data-act="resample">draw again</button>
  </div>
  <svg viewBox="0 0 600 420" role="img" aria-label="Frequency response magnitude of a one degree of freedom oscillator for many random damping ratios, with the 98 percent envelope and the mean response"></svg>
  <p class="uq-readout" aria-live="polite"></p>
  <figcaption>Monte Carlo propagation of ζ ~ U(ζ min, ζ max) into |H(ω)|. Grey: individual samples. Amber: 98 % envelope. Dashed: mean response. Thin white: the response at the mean ζ. Move over the plot to read a frequency.</figcaption>
</figure>
<script src="{{ '/assets/js/uq.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>

What the figure says is more useful than any single curve.

Below about 6 rad/s the envelope is a thin ribbon. The system is quasi-static there, the spring does all the work, and not knowing the damping barely matters: at 6 rad/s the whole band is about 0.030 to 0.035 m/N. Near the resonance it is the opposite. The peak goes from 0.039 m/N at 20 % damping to 0.156 m/N at 5 %, a factor of four. If your loads sit well below $$\omega_n$$, you can stop worrying about damping. If they can reach it, the damping you guessed decides the answer.

The dashed mean and the thin white curve are not the same thing. The white one is the response of the average damping, the dashed one is the average of the responses, and at the peak the second is clearly higher: about 0.072 against 0.0625 m/N. The peak goes as $$1/\zeta$$, which is convex, so low-damping samples pull the average up more than high-damping ones pull it down. Plugging the mean parameter into the model does not give the mean behaviour, and that is the single best argument for doing the propagation at all.

Try 10 samples and press *draw again* a few times: the envelope jumps around. The Monte Carlo estimate is a random quantity too, its error falls like $$1/\sqrt{N}$$, and percentiles in the tails need many more samples than the mean does.

## identifying it back

So far the model has fed itself. Step 4 goes the other way: given measurements of the real system, find the damping. The book makes synthetic ones by taking the true response, with $$\zeta = 0.125$$, and multiplying each point by an independent 15 % error

$$
H^{exp}(\omega_r) = |H(\zeta, \omega_r)|\,(1 + 0.15\,\nu_r) \qquad \nu_r \sim N(0, 1)
$$

and then looks for the damping that makes the model closest to the data

$$
\hat{\zeta} = \arg\min_{\zeta} \sum_{r=1}^{N} \Big( H^{exp}(\omega_r) - |H(\zeta, \omega_r)| \Big)^2
$$

This time the model is not linear in the parameter, so there is no closed formula like the one for $$\hat{k}$$. The usual tool is Levenberg–Marquardt. With the residuals $$r_i(\zeta)$$ and their derivatives $$J_i = \partial |H(\omega_i)| / \partial \zeta$$, each iteration takes the step

$$
\delta\zeta = -\frac{\sum J_i r_i}{(1 + \lambda)\sum J_i^2}
$$

With $$\lambda$$ near zero this is a Gauss–Newton step, which converges fast when you are close. With $$\lambda$$ large it becomes a short step down the gradient, which is safe when you are far. After every step, if the error went down, $$\lambda$$ is divided by ten; if it went up, the step is thrown away and $$\lambda$$ is multiplied by ten. The figure does exactly that, starting from $$\zeta_0 = 0.05$$, the same as the notebook (which calls SciPy's `least_squares` with `method='lm'`).

<figure class="uq uq-id">
  <div class="uq-controls">
    <label>noise <input type="range" data-k="noise" min="0" max="40" step="1" value="15"><output data-k="noise"></output></label>
    <span>points</span>
    <button type="button" data-pts="21" aria-pressed="false">21</button>
    <button type="button" data-pts="101" aria-pressed="true">101</button>
    <button type="button" data-pts="401" aria-pressed="false">401</button>
    <button type="button" data-act="once">measure again</button>
    <button type="button" data-act="many">measure 100 times</button>
  </div>
  <svg viewBox="0 0 600 560" role="img" aria-label="Noisy frequency response measurements with the true and identified curves, and a histogram of the damping ratio identified in repeated experiments"></svg>
  <p class="uq-readout" aria-live="polite"></p>
  <p class="uq-stats"></p>
  <figcaption>Identification of ζ by Levenberg–Marquardt. Top: one experiment, measurements in grey. Bottom: ζ̂ from every experiment so far, on the same range as the prior in the previous figure; the dashed line is the true value.</figcaption>
</figure>

One experiment gives a curve that sits almost on top of the true one, and it is tempting to call the damping identified and move on. Press *measure 100 times* and the spring example comes back. With 101 points and 15 % noise, $$\hat{\zeta}$$ lands around 0.125 with a standard deviation of about 0.006, roughly 5 %. That is much narrower than the 0.05 to 0.20 we started from, but it is still a distribution and not a number. More points narrow it, more noise widens it, and with 21 points at 40 % noise it spreads over most of the original range and starts to drift high: few points near the peak, and multiplicative noise there, is a bad combination.

That is where the loop closes. The spread of $$\hat{\zeta}$$ is exactly the kind of thing step 2 asks for: a better-informed distribution to feed back into the propagation, and making that update properly, combining what we believed before with what the data says, is the job of Bayes' theorem in step 6.
