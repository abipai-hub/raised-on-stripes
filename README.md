# Raised on Stripes

**Live:** https://raised-on-stripes.vercel.app

Grow a small patch of visual brain in your browser, choose the world it grows up in, and then look through its eyes.

In 1970 Colin Blakemore and Grahame Cooper raised kittens among stripes of a single angle. The kittens ended up without brain cells for the missing angle. This page repeats the idea with a model that learns live, starting from random wiring, on your own device.

- Six worlds: a forest, a city, upright stripes, level stripes, a cloudy lens, and your own room through the camera.
- A map of 676 model neurons that organises itself, coloured by the angle each neuron answers to.
- A stick to wave at it, with a loudspeaker that crackles like the ones in 1950s labs.
- The same scene as each brain would see it. For a brain raised on upright stripes, a staircase turns into a ramp.
- Nine more brains, moved out of the stripes at different ages, that show the learning window closing.

## How it learns

1. **Eye.** The picture is filtered so that only edges pass (`retina` in `brain.js`).
2. **Glance.** The eye lands on a random spot and drifts a little, giving four 12 by 12 patches.
3. **Neurons.** Each neuron is a pair of filters. Its answer is how much of the patch the pair can carry, whatever the exact position of the edge.
4. **Learning.** The loudest neuron and its neighbours on the sheet move towards what they just saw, then each filter is scaled back to the same total strength. This is Hebbian learning in an adaptive-subspace self-organising map (Kohonen, 1996).
5. **Age.** Learning slows down along a curve that we set. What is lost when it closes is not set by us.

There is no pre-trained model, no server and no data collection. Camera pictures never leave the device.

## Run it

No build step and no dependencies.

    python3 -m http.server 8000     # then open http://localhost:8000
    node --test                     # raises a few dozen brains and checks what they can see

| File | What it does |
|---|---|
| `worlds.js` | draws the worlds by rules, so no photographs are needed |
| `brain.js` | eye, neurons, learning rule, vision tests, look-through |
| `worker.js` | runs the learning in the background |
| `app.js` | the interface |

## What is simplified

- Real kittens aren't born blank. Their maps have a rough layout at two weeks, and stripes shift it rather than erase it. Our sheet starts from nothing, so it shows the extreme case.
- One layer, one eye, no colour and no movement.
- It is a teaching model. It can't test anyone's eyesight.

## Sources

- Hubel and Wiesel, *J. Physiol.*, 1959 and 1962
- Blakemore and Cooper, *Nature*, 1970; Blakemore and Mitchell, *Nature*, 1973
- Sengpiel, Stawinski and Bonhoeffer, *Nature Neuroscience*, 1999
- Crair, Gillespie and Stryker, *Science*, 1998
- Birch and Stager, *Invest. Ophthalmol. Vis. Sci.*, 1996; Birch et al., 2009 (PMC3310432)
- Kohonen, *Biological Cybernetics*, 1996
- Olshausen and Field, *Nature*, 1996
- Typefaces: Monoton and Archivo (SIL Open Font License)

## AI use

Anthropic's Claude created the concept, code and text, working from the student's requests.
