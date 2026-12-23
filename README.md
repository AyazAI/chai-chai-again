# Chai, Chai Again

**Drink a cup of chai. Score it. Get the next recipe to try. It looks for your perfect chai in ten cups.**

![A made-up drinker scores ten cups of chai, starting at 2 out of 10 and ending at 9](demo.gif)

**[Try it](https://ayazai.github.io/chai-chai-again/)**. Nothing to install, no account, no API key. Your cups are saved in your own browser, so you can come back tomorrow for the next one.

> **Nobody has drunk ten real cups with it yet.** Every number below, and the drinker in the video, is made up by code. If you try it for real, please open an issue and say how it went.

## Use it

1. Pick what you usually drink: doodh patti, karak, masala chai, or not sure. Leave out sugar, ginger or cardamom if you don't take them.
2. Make the cup. It gives you amounts for one to four mugs, the steps and a timer.
3. Score it from 0 to 10, and say what would make it better: stronger, less sugar, more ginger.
4. Do it again with the next recipe.

You can fix an old cup, remove one, or say you made it differently from the recipe. "Copy a link to my cups" moves everything to another phone. One or two cups a day is plenty.

It changes six things: milk, tea, simmering time, sugar, ginger and cardamom. In spoon-sized steps that makes 226,800 different cups.

## Does it work?

On made-up drinkers, yes. Each has a secret favourite and scores in whole numbers, a bit randomly. Here is what they would truly think of the recipe each method ends up with after ten cups. A perfect cup is 9.6.

| How you spend ten cups | Average | 8 or better |
|---|---|---|
| Never change the recipe | 4.4 | 0% |
| Change one thing at a time, keep what's better | 4.9 | 3% |
| Ten random recipes, keep the best | 5.7 | 5% |
| This, with scores only | 6.3 | 13% |
| **This, with scores and "more / less"** | **9.0** | **92%** |
| Fix what you complained about by hand, in smaller and smaller steps | 9.0 | 94% |

Two things to notice:

- **Saying "more" or "less" matters far more than the score.** Ten numbers alone are not enough to pin down six ingredients.
- **A careful person with a notebook does just as well.** The last row is a simple rule: change whatever you complained about by a quarter of its range, and make each change a little smaller. What the AI adds is doing the sums for you, showing how sure it is, and still helping a bit if you only give scores.

Those drinkers complain about the right thing in the right direction most of the time. When a quarter of their complaints point the wrong way, both this and the by-hand rule drop to 7.7.

Each table row is 200 made-up drinkers. Repeat it with `node tools/bench.js 200 5001`, or `node tools/bench.js 200 7001 0.25` for the muddled ones.

## How it works

It assumes you have one favourite cup, and that cups score lower the further they are from it. It doesn't know where the favourite is, how fussy you are about each ingredient, or how steady your scores are. So it keeps 600 different guesses about you, and each cup you score throws out the guesses that don't fit. This is called Bayesian optimization.

- **Next cup:** the recipe expected to beat your best so far by the most, averaged over all the guesses (expected improvement).
- **Cup ten:** the recipe with the best average score across the guesses.
- **Blue bars:** the middle 80% of the guesses for each ingredient.
- **Strength:** more tea and longer simmering both make stronger chai, so it learns "how strong" first and "by which route" more slowly. That's why it can land on more tea and less simmering than your real favourite, for nearly the same cup.

The guesses come from elliptical slice sampling ([Murray, Adams and MacKay, 2010](https://proceedings.mlr.press/v9/murray10a.html)). It takes well under a second and runs in the browser.

It can't know that you bought a different tea or used a bigger mug. Keep those the same.

## Run it yourself

Download the folder and open `index.html`. For the checks, use Node 18 or later: `node test.js`. `node build.js` packs everything into one offline file.

| File | What it does |
|---|---|
| `brain.js` | learns your taste and picks recipes. Also works on its own in Node |
| `drinkers.js` | the made-up drinkers |
| `cup.js` | draws the chai. Its colour comes from the recipe |
| `page.js`, `style.css`, `index.html` | the page |
| `tools/bench.js` | makes the table above |
| `tools/film.js` | films the demo |

Tested in Chrome at phone and computer sizes. Not yet tried in Safari or Firefox, or on a real phone.

## Others who did this

- [Bayesian Optimization for Tea Brewing](https://arxiv.org/abs/2612.16419) by Yuhao Zhang. One person, 55 real cups of black tea, changing the steeping time, sugar and milk. The closest thing to this, and it used real tea.
- [BeanBay](https://github.com/grzonka/BeanBay) does it for coffee, on your own server.
- [Bayesian Optimization for a Better Dessert](https://research.google/pubs/bayesian-optimization-for-a-better-dessert/), Google's chocolate chip cookies.

## Credits

Code: MIT. Fonts: [Bagel Fat One](https://fonts.google.com/specimen/Bagel+Fat+One) and [Onest](https://fonts.google.com/specimen/Onest), SIL Open Font License.
