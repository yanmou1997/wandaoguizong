"""Render the four short battle cues into the existing home audio bundle."""
from math import pi, sin, exp
from pathlib import Path
from random import Random
from struct import pack
from wave import open as wave_open

OUT = Path(__file__).resolve().parents[1] / "assets/gameplay-art/home/audio"
RATE = 22050


def render(name, seconds, voice):
    rng = Random(sum(map(ord, name)))
    count = int(RATE * seconds)
    samples = bytearray()
    low = 0.0
    for i in range(count):
        t = i / RATE
        noise = rng.uniform(-1, 1)
        low += (noise - low) * .045
        value = voice(t, seconds, noise, low)
        samples += pack("<h", int(max(-.93, min(.93, value)) * 32767))
    with wave_open(str(OUT / (name + ".wav")), "wb") as stream:
        stream.setnchannels(1)
        stream.setsampwidth(2)
        stream.setframerate(RATE)
        stream.writeframes(samples)


OUT.mkdir(parents=True, exist_ok=True)

# Short air cut followed by a bright steel ring.
render("combat-sword", .31, lambda t, d, n, low:
       .25 * n * sin(pi * t / d) +
       (.38 * sin(2 * pi * (1030 * t + 390 * t * t)) +
        .16 * sin(2 * pi * 1600 * t)) * exp(-20 * max(0, t - .07)) * (t > .07))

# A paper snap and a lower bronze resonance.
render("combat-scholar", .44, lambda t, d, n, low:
       .38 * low * exp(-13 * t) +
       (.27 * sin(2 * pi * 220 * t) + .13 * sin(2 * pi * 443 * t)) * exp(-7 * t))

# Low animal breath with a sharp claw transient.
render("combat-beast", .36, lambda t, d, n, low:
       (.28 * sin(2 * pi * (112 * t - 35 * t * t)) + .22 * low) * sin(pi * t / d) +
       .18 * n * exp(-40 * max(0, t - .16)) * (t > .16))

# Brief red-gold prelude; the live music is ducked while it plays.
render("combat-warning", .83, lambda t, d, n, low:
       (.29 * sin(2 * pi * (92 * t - 18 * t * t)) +
        .13 * sin(2 * pi * 185 * t) + .08 * low) * sin(pi * t / d))

print("generated combat cues in", OUT)
