---
layout: post
title: "speed of light"
date: 2025-06-11
permalink: /speed-of-light/
description: "Light circles the Earth in the blink of an eye, yet would take 124 years to reach K2-18b."
---

Some days ago I stumbled upon this on X

> light really is too slow. when you contemplate the vastness of the universe you realize that the speed of light is essentially a prison.

and it is not wrong at all, light travels through space approximately at $$300\,000\ \mathrm{km/s}$$, that seems fast as fuck for our scale, and it is.

The distance from where I am currently sitting writing this to it's antipode is $$20\,024.3\ \mathrm{km}$$, so

$$
\begin{aligned}
t &= \frac{d}{c} \\
  &= \frac{20\,024.3\ \mathrm{km}}{300\,000\ \mathrm{km/s}} \\
  &= 0.0667\ \mathrm{s}
\end{aligned}
$$

for comparison, the blink of an eye lasts between 0.1 and 0.4 seconds, the light literally circumnavigate the globe in the blink of an eye.

What's cool about the universe is how things are mind-blowing and thought provoking wherever you look. Start by zooming out from Earth, quickly you'll realize how ant-like we are to the vastness of space

<figure class="uq lt" data-km="384400" data-target="the Moon">
  <svg viewBox="0 0 600 150" role="img" aria-label="Earth and the Moon, and a pulse of light going back and forth between them in real time">
    <line class="lt-way" x1="75" y1="75" x2="574" y2="75"/>
    <text class="lt-note" x="324" y="58" text-anchor="middle">384 400 km</text>
    <image href="{{ '/assets/images/earth.svg' | relative_url }}" x="6.0" y="41.0" width="68.0" height="68.0"/>
    <image href="{{ '/assets/images/moon.svg' | relative_url }}" x="575.5" y="65.7" width="18.5" height="18.5"/>
    <text class="lt-name" x="40" y="132" text-anchor="middle">Earth</text>
    <text class="lt-name" x="594" y="132" text-anchor="end">Moon</text>
    <g transform="translate(75 75)"><g class="lt-pulse"><path class="lt-tail" d="M-34 0L0 -2.4V2.4Z"/><circle r="3.5"/></g></g>
  </svg>
  <p class="uq-readout">1.28 s each way</p>
  <figcaption>Earth and the Moon, to scale with each other but drawn four times too big for the distance. The light goes back and forth in real time.</figcaption>
</figure>

The average distance between the Earth and the Moon is $$384\,400\ \mathrm{km}$$, light takes ~1.28 seconds to do this small trip, but let's go a little bit further

<figure class="uq lt" data-km="225000000" data-target="Mars">
  <svg viewBox="0 0 600 150" role="img" aria-label="Earth and Mars, and a pulse of light that takes 12.5 minutes to go from one to the other, in real time">
    <line class="lt-way" x1="75" y1="75" x2="557" y2="75"/>
    <text class="lt-note" x="316" y="58" text-anchor="middle">225 000 000 km</text>
    <image href="{{ '/assets/images/earth.svg' | relative_url }}" x="6.0" y="41.0" width="68.0" height="68.0"/>
    <image href="{{ '/assets/images/mars.svg' | relative_url }}" x="557.8" y="56.9" width="36.2" height="36.2"/>
    <text class="lt-name" x="40" y="132" text-anchor="middle">Earth</text>
    <text class="lt-name" x="594" y="132" text-anchor="end">Mars</text>
    <g transform="translate(75 75)"><g class="lt-pulse"><path class="lt-tail" d="M-34 0L0 -2.4V2.4Z"/><circle r="3.5"/></g></g>
  </svg>
  <p class="uq-readout">12 min 30 s each way</p>
  <figcaption>The same Earth, and Mars at its average distance. This light also travels in real time: it left when you got here and it needs 12 and a half minutes to arrive, so keep reading and come back to check on it.</figcaption>
</figure>

Now we are talking, a whopping 12.5 minutes for light to cover the distance. 

I remember February 18, 2021 watching [Perseverance's landing](https://www.youtube.com/watch?v=4czjS9h4Fpg&ab_channel=NASA) and listening the telecommunications team being worried about the delay they had with the rover, it took me a few seconds to understand why that was the case. 

The landing procedure involved atmospheric reentry, parachute deployment, heat shield and back shell separation, then landing, and it took 7 minutes to complete. Communication in these cases is limited by the speed of light so we are tied to the average 12.5 minutes delay.  The rover was alone and we could only sit and wait for it to do all the procedures right, funny.

Speed of light is not only a prison in the sense of traversing the vastness of space but for communications too, let me illustrate that point with an example. 

Recently, on April 16, 2025 there was a lot of buzzing about a exoplanet named [**K2-18b**](https://en.wikipedia.org/wiki/K2-18b), it was discovered in 2015 and in 2019 the presence of water vapor in it's atmosphere was reported, then in 2023 carbon dioxide and methane followed. The buzzing in 2025 was caused because of the finding of dimethyl sulfide (DMS) in K2-18b atmosphere, this chemical is considered as a biosignature as on Earth is produced by marine phytoplankton and bacteria. DMS was found in concentrations 20 times higher than in our planet, and adding the short-lived behavior of the molecule this amount of concentration suggest that there is a mechanism on the planet that is replenishing DMS, hopefully life.

K2-18b is 124 light-years away from us, even travelling at the speed of light it would take a spaceship or probe 124 years to reach it, and 248 year to say Hi and receive Hi! from the other end, it's crazy. Let me, without any authority, doubt in Einstein's special relativity. I do think that the speed of light limit can and will be broken, because the universe is too magnificent to not be experienced, or maybe the universe just does not care about us and does not care if we can dwell the stars or not, maybe we are supposed to rot in our solar system, but I want to believe, I want to believe that future generations will be able to do the unthinkable to solve this problem.

But for them to do the unthinkable we have to keep doing our part, expand our knowledge, be curious, build and test, and I am sure that in the process we'll break some barriers, opening the field for the next physicists, engineers and mathematicians.

Ad Astra per Aspera!

<figure>
  <video src="/assets/images/perseverance-selfie.mp4" poster="/assets/images/perseverance-selfie-poster.jpg" width="960" height="540" autoplay loop muted playsinline aria-label="Perseverance rover selfie on Mars"></video>
  <figcaption>Perseverance on Mars, 12.5 light-minutes away.</figcaption>
</figure>

---

<script src="{{ '/assets/js/light-travel.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>
