---
title: Seeking Thunder
description: A team project testing whether heavy selling in exchange-traded funds leaves a trading signal in the stocks they hold.
order: 3
featured: true
figure: betas
field: Statistics
context: Team project
period: '2024'
question: When investors rush out of a fund, do the stocks it pulls down leave a signal worth trading on?
finding: I estimated how closely stocks moved with their funds. We found stronger correlations within ETFs, but no statistically significant alpha.
part: I estimated how closely each stock follows its fund, then studied unusual behaviour during heavy selling.
links:
  - label: Code on GitHub
    url: https://github.com/ap-13/seeking-thunder
  - label: The 2019 paper we started from
    url: https://doi.org/10.1080/0015198X.2019.1572358
---

## Background

An exchange-traded fund (ETF) lets investors buy a whole basket of stocks at once. When many of them sell the fund together, every stock in the basket can be pulled down, including some that have little to do with the reason for selling. A 2019 paper by Lynch and colleagues argued that these bystanders can be a trading opportunity. Our team of five set out to test and extend the idea.

## My part

I used exponentially weighted regression to estimate each stock’s beta, a measure of how much it tends to move when its ETF moves. The weighting counts recent days more heavily than older ones, so the estimate can follow a relationship that changes. For each fund we picked stocks in the lowest tenth of the beta distribution. We then studied their behaviour after high-volume selling.

The team worked from fund holdings in public SEC filings and daily prices from Yahoo Finance.

## What we found

<p class="key">We found stronger correlations between stocks in the same ETF, but no statistically significant alpha.</p>

Alpha is the return left over after accounting for what the wider market did. Without it, there was no evidence that the strategy earned anything a simpler investment would not.

## Why moving together isn’t enough

Correlation says that prices move together. It doesn’t say which of them are wrong, or where they will go next. To profit from a shared fall, the bystanders have to recover afterwards, by enough and often enough to stand out from ordinary noise and cover the cost of trading.

Our analysis didn’t show that. One null result doesn’t rule the effect out for other funds or periods, but it was a good reason not to trade on this one.
