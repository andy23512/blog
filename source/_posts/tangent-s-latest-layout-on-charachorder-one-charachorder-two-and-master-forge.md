---
title: Tangent's Latest Layout on CharaChorder One, CharaChorder Two and Master Forge
description: Tangent explains his latest layout on CharaChorder One, CharaChorder Two and Master Forge in this article.
date: 2024-11-03T01:08:44.871Z
updated: 2026-11-09T03:18:17.583Z
categories: [Article, Layout]
alias:
  - /2024/11/01/tangent-s-latest-layout-on-charachorder-one-charachorder-two-and-master-forge/
  - /2024/11/02/tangent-s-latest-layout-on-charachorder-one-charachorder-two-and-master-forge/
  - /2024/11/03/tangent-s-latest-layout-on-charachorder-one-charachorder-two-and-master-forge/
  - /2024/11/04/tangent-s-latest-layout-on-charachorder-one-charachorder-two-and-master-forge/
  - /2024/11/05/tangent-s-latest-layout-on-charachorder-one-charachorder-two-and-master-forge/
otherLanguages:
  - text: 繁體中文版
    lang: zh-TW
    path: https://andy23512.github.io/blog-zh-tw/tangent-在-charachorder-one、charachorder-two-和-master-forge-上的最新佈局/
  - text: 日本語版
    lang: ja
    path: https://andy23512.github.io/blog-ja/charachorder-one・charachorder-two・master-forge-における-tangent-の最新レイアウト/
hackMDUrl: https://hackmd.io/@andy23512/rJrX6HEWJe
---
## Preface

I wrote two articles about <a href="{% post_path tangent-s-layout-for-using-bopomofo-chinese-input-method-with-charachorder-one %}">how I designed the layout for Bopomofo input method on CC1</a> and <a href="{% post_path tangent-s-progress-for-finding-a-bopomofo-solution-on-master-forge %}">M4G</a>. They are like progress notes for my layout, including what problems I faced and how I solved them.

However, it may be hard to trace the reason behind each remapped keys on my layout in those two articles, so in this article, I would break down my latest layout (<a href="{% post_path tangent-s-progress-for-finding-a-bopomofo-solution-on-master-forge %}#V2">TC36.V2</a>) and explain why I remap those keys.

## Primary Layer

### Placing Symbols on Home Row

![alhena-1-primary-symbols-on-home-row](/blog/images/ryrWsnATGx.png)

Corresponding Bopomofo layout:
![alhena-2-primary-bopomofo](/blog/images/H1zQo306Mg.png)


The Bopomofo IME can only map character keys (alphabets, numbers, and symbols) to Bopomofo symbols, so some non-character keys on the home row are replaced with symbol keys. Those symbol keys don't hold shift, so that they won't affect the chords (both CC chords and Bopomofo chords).

These symbol keys are also useful when programming.

### Placing the Replaced Non-character Keys

![alhena-3-primary-replaced-non-character-keys](/blog/images/SJOBi2R6zx.png)

Then I should find places for the non-character keys replaced by symbols. Similar to the default layout of M4G, I place them on the ring middle switches.

`LW` and `RW` are `Left GUI` and `Right GUI` keys. （Windows keys on Windows, or Command keys on Mac） They are actually `Ctrl` keys on my Mac since I use the `Command Control Swap` setting on CC1, CC2 and M4G to swap the `Ctrl` and `Command` keys.

### Numeric Layer Lock

![alhena-4-primary-numeric-layer-lock](/blog/images/BkILjnRpfe.png)

Since the mouse switches on the primary layer are occupied by some non-character keys, I use the mouse actions on the numeric layer instead. I remap a numeric layer lock key to lock the device to the numeric layer. (And the original num-shift keys are used to unlock.)

## Numeric Layer

### Placing Function Keys to Left Half

![alhena-5-numeric-function-keys](/blog/images/r1EwihRTfe.png)

To make the function keys more accessible, I remap them to the left half of the numeric layer.

I need F13 for a custom hot key so I also remap it.

### Placing Mouse Actions

![alhena-6-numeric-mouse-actions](/blog/images/BykKsnAafe.png)

- M(arrow): mouse move
- S(arrow): mouse scroll
- LC, MC, RC: mouse left, middle, right click

As mentioned above, I use the mouse actions on the numeric layer. I place the mouse actions on the middle row, so I can shift my hands down to it (i.e. The tips of my thumb, middle finger, and ring finger are on the corresponding middle switches.). I call it `mouse mode`.

There are all three click actions on both the left and right thumb middle switches, so I can access all the mouse actions with one hand.
